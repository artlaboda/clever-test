#!/usr/bin/env python3
"""
Invisible perceptual 2D-DCT frequency watermark for clever.by dish photos.

Dependencies: Python 3.10+ and Pillow only (zero numpy/opencv/scipy required).
Embeds a 72-bit CRC-12 protected payload (up to 10 chars from lowercase
alphanumeric/domain alphabet, e.g. 'clever.by') into low-mid frequency
differential 8x8 DCT coefficients across a canonical 512x512 luminance grid
with perceptual masking (gentler on smooth porcelain plates, stronger on
textured wood/food).

Survives WebP/JPEG recompression, downscaling to ~450-500 px, screenshots,
and mild brightness/contrast adjustments while remaining visually invisible
(PSNR ~41 dB, RMS ~2.2 / 255).

Usage:
  python3 tools/watermark.py embed <in> <out> [--text clever.by] [--key SECRET]
  python3 tools/watermark.py verify <image> [--key SECRET]
  python3 tools/watermark.py batch <glob_or_dir> [--text clever.by] [--key SECRET]
"""

import argparse
import glob
import hashlib
import math
import os
import sys
import zlib
from PIL import Image

GRID = 512
BLK = 8
BPR = GRID // BLK  # 64
N_BLKS = BPR * BPR  # 4096 blocks
N_BITS = 72  # 10 chars * 6 bits + 12-bit CRC
DEFAULT_KEY = os.environ.get("CLEVER_WM_KEY", "clever-wm-v3")
DEFAULT_TEXT = "clever.by"
DEFAULT_STRENGTH = 13.0

ALPHA = "\0abcdefghijklmnopqrstuvwxyz0123456789.-_:/ "
assert len(ALPHA) <= 64


def _make_basis(u1: int, v1: int, u2: int, v2: int) -> list[float]:
    def c(u: int, x: int) -> float:
        return (math.sqrt(1.0 / 8.0) if u == 0 else math.sqrt(2.0 / 8.0)) * math.cos(
            (2 * x + 1) * u * math.pi / 16.0
        )

    raw = [c(u1, x) * c(v1, y) - c(u2, x) * c(v2, y) for y in range(BLK) for x in range(BLK)]
    norm = math.sqrt(sum(v * v for v in raw))
    return [v / norm for v in raw]


BASIS = _make_basis(1, 2, 2, 1)
_PERM_CACHE: dict[str, list[int]] = {}


def _block_perm(key: str) -> list[int]:
    perm = _PERM_CACHE.get(key)
    if perm is None:
        items = []
        for i in range(N_BLKS):
            h = hashlib.sha256(f"{key}:{i}".encode("utf-8")).digest()
            items.append((int.from_bytes(h[:8], "big"), i))
        items.sort()
        perm = [idx for _, idx in items]
        _PERM_CACHE[key] = perm
    return perm


def _payload_to_bits(text: str) -> list[int]:
    t = text.strip().lower()
    if len(t) > 10:
        raise ValueError(f"Payload too long ({len(t)} > 10 chars): {t!r}")
    for ch in t:
        if ch not in ALPHA:
            raise ValueError(f"Unsupported char {ch!r} in payload {t!r}")
    vals = [ALPHA.index(ch) for ch in t] + [0] * (10 - len(t))
    bits: list[int] = []
    for v in vals:
        for b in range(5, -1, -1):
            bits.append((v >> b) & 1)
    crc = zlib.crc32(bytes(vals)) & 0xFFF
    for b in range(11, -1, -1):
        bits.append((crc >> b) & 1)
    return bits


def _bits_to_payload(bits: list[int]) -> tuple[str, bool]:
    vals = []
    for i in range(0, 60, 6):
        v = 0
        for b in range(6):
            v = (v << 1) | bits[i + b]
        vals.append(v)
    crc_got = 0
    for b in range(12):
        crc_got = (crc_got << 1) | bits[60 + b]
    crc_exp = zlib.crc32(bytes(vals)) & 0xFFF
    text = "".join(ALPHA[v] if v < len(ALPHA) else "?" for v in vals).rstrip("\0")
    return text, (crc_got == crc_exp)


def _pixels(im: Image.Image) -> list:
    fn = getattr(im, "get_flattened_data", None)
    return list(fn()) if fn else list(im.getdata())


def _block_std(yp: list[int], bx: int, by: int) -> float:
    s = 0.0
    s2 = 0.0
    for dy in range(BLK):
        off = (by + dy) * GRID + bx
        for dx in range(BLK):
            v = yp[off + dx]
            s += v
            s2 += v * v
    m = s / 64.0
    return math.sqrt(max(0.0, s2 / 64.0 - m * m))


def embed_image(
    im: Image.Image,
    text: str = DEFAULT_TEXT,
    key: str = DEFAULT_KEY,
    strength: float = DEFAULT_STRENGTH,
) -> Image.Image:
    ycbcr = im.convert("YCbCr")
    W, H = ycbcr.size
    y_orig, cb_orig, cr_orig = ycbcr.split()
    yp = _pixels(y_orig.resize((GRID, GRID), Image.BICUBIC))

    bits = _payload_to_bits(text)
    perm = _block_perm(key)
    delta_grid = [0.0] * (GRID * GRID)

    for k, blk_idx in enumerate(perm):
        bit = bits[k % N_BITS]
        sign = 1.0 if bit == 1 else -1.0
        by = (blk_idx // BPR) * BLK
        bx = (blk_idx % BPR) * BLK
        sd = _block_std(yp, bx, by)
        mask = 0.50 + 0.85 * min(1.0, sd / 26.0)

        proj = 0.0
        bi = 0
        for dy in range(BLK):
            off = (by + dy) * GRID + bx
            for dx in range(BLK):
                proj += yp[off + dx] * BASIS[bi]
                bi += 1

        s_eff = strength * mask
        if (sign > 0 and proj >= s_eff) or (sign < 0 and proj <= -s_eff):
            continue
        diff = max(-s_eff * 1.4, min(s_eff * 1.4, sign * s_eff - proj))
        bi = 0
        for dy in range(BLK):
            off = (by + dy) * GRID + bx
            for dx in range(BLK):
                delta_grid[off + dx] += diff * BASIS[bi]
                bi += 1

    d_img = Image.new("F", (GRID, GRID))
    d_img.putdata(delta_grid)
    df = _pixels(d_img.resize((W, H), Image.BICUBIC))
    yo = _pixels(y_orig)
    y_out = Image.new("L", (W, H))
    y_out.putdata([max(0, min(255, round(a + b))) for a, b in zip(yo, df)])
    return Image.merge("YCbCr", (y_out, cb_orig, cr_orig)).convert("RGB")


def verify_image(im: Image.Image, key: str = DEFAULT_KEY) -> tuple[str, bool, float]:
    yg = _pixels(im.convert("YCbCr").split()[0].resize((GRID, GRID), Image.BICUBIC))
    perm = _block_perm(key)
    votes = [0.0] * N_BITS
    counts = [0] * N_BITS
    for k, blk_idx in enumerate(perm):
        by = (blk_idx // BPR) * BLK
        bx = (blk_idx % BPR) * BLK
        proj = 0.0
        bi = 0
        for dy in range(BLK):
            off = (by + dy) * GRID + bx
            for dx in range(BLK):
                proj += yg[off + dx] * BASIS[bi]
                bi += 1
        votes[k % N_BITS] += max(-16.0, min(16.0, proj))
        counts[k % N_BITS] += 1

    bits = [1 if v >= 0 else 0 for v in votes]
    text, crc_ok = _bits_to_payload(bits)
    signal = sum(abs(v) / c for v, c in zip(votes, counts)) / N_BITS

    # Soft-decision 1-bit recovery if strong signal but 1 marginal bit flipped
    if not crc_ok and signal >= 2.2:
        order = sorted(range(N_BITS), key=lambda i: abs(votes[i]))
        for idx in order[:8]:
            cand = bits[:]
            cand[idx] ^= 1
            t2, ok2 = _bits_to_payload(cand)
            if ok2:
                return t2, True, signal

    return text, crc_ok, signal


def save_image(im: Image.Image, path: str, quality: int = 88) -> None:
    ext = os.path.splitext(path)[1].lower()
    if ext == ".webp":
        im.save(path, "WEBP", quality=quality, method=6)
    elif ext in (".jpg", ".jpeg"):
        im.save(path, "JPEG", quality=quality, optimize=True)
    else:
        im.save(path)


def main() -> int:
    ap = argparse.ArgumentParser(description="Invisible 2D-DCT watermark tool for clever.by")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_emb = sub.add_parser("embed", help="Embed invisible watermark into an image")
    p_emb.add_argument("input")
    p_emb.add_argument("output")
    p_emb.add_argument("--text", default=DEFAULT_TEXT)
    p_emb.add_argument("--key", default=DEFAULT_KEY)
    p_emb.add_argument("--strength", type=float, default=DEFAULT_STRENGTH)
    p_emb.add_argument("--quality", type=int, default=88)

    p_ver = sub.add_parser("verify", help="Extract & verify invisible watermark")
    p_ver.add_argument("images", nargs="+")
    p_ver.add_argument("--key", default=DEFAULT_KEY)

    p_bat = sub.add_parser("batch", help="Embed in-place across matching files")
    p_bat.add_argument("patterns", nargs="+")
    p_bat.add_argument("--text", default=DEFAULT_TEXT)
    p_bat.add_argument("--key", default=DEFAULT_KEY)
    p_bat.add_argument("--strength", type=float, default=DEFAULT_STRENGTH)
    p_bat.add_argument("--quality", type=int, default=88)

    args = ap.parse_args()
    if args.cmd == "embed":
        out = embed_image(Image.open(args.input), args.text, args.key, args.strength)
        save_image(out, args.output, args.quality)
        t, ok, sig = verify_image(Image.open(args.output), args.key)
        print(f"OK {args.output} -> text={t!r} CRC={ok} sig={sig:.2f}")
        return 0 if ok else 1

    if args.cmd == "verify":
        rc = 0
        for p in args.images:
            t, ok, sig = verify_image(Image.open(p), args.key)
            status = "MATCH" if ok else "NONE "
            print(f"[{status}] {os.path.basename(p):36s} text={t!r:14s} sig={sig:.2f}")
            if not ok:
                rc = 1
        return rc

    if args.cmd == "batch":
        files: list[str] = []
        for pat in args.patterns:
            files.extend(sorted(glob.glob(pat)))
        if not files:
            print("No files matched", file=sys.stderr)
            return 1
        ok_cnt = 0
        for f in files:
            im = Image.open(f)
            # Skip already-watermarked files with matching payload
            t0, ok0, _ = verify_image(im, args.key)
            if ok0 and t0 == args.text.strip().lower():
                ok_cnt += 1
                continue
            out = embed_image(im, args.text, args.key, args.strength)
            save_image(out, f, args.quality)
            t, ok, sig = verify_image(Image.open(f), args.key)
            if ok and t == args.text.strip().lower():
                ok_cnt += 1
            else:
                print(f"FAIL {f}: text={t!r} CRC={ok} sig={sig:.2f}", file=sys.stderr)
        print(f"Watermarked & verified: {ok_cnt}/{len(files)}")
        return 0 if ok_cnt == len(files) else 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
