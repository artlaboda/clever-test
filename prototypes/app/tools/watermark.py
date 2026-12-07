#!/usr/bin/env python3
"""
3-Layer Protection Engine for clever.by Restaurant Photography.

Dependencies: Python 3.10+ and Pillow only (zero numpy/opencv/scipy required).

Protection Layers:
  Layer 1 (Visible baked mark — large modal dish image ONLY):
    Monochrome clever.by logo baked directly into pixels at bottom-right corner
    (height ~4.3%, inset ~4.3%, opacity 20%, zero shadow; auto-contrast #000 on
    light/white backgrounds, #fff on dark backgrounds). Never placed on grid
    thumbnails or restaurant covers.
  Layer 2 (Hidden graphic mark — large modal dish image & covers):
    Subtle chroma-only (Cb/Cr) clever.by logo embedded in the TOP-RIGHT corner
    so even if an infringer crops out the bottom visible logo, the hidden
    top-right mark remains intact and can be visually revealed (Cb - Cr / Diff x20).
  Layer 3 (Invisible 2D-DCT frequency watermark — ALL images: modal, 640px grid, covers):
    72-bit CRC-12 protected payload ('clever.by') spread across 4096 8x8 DCT
    blocks on a canonical 512x512 luminance grid with perceptual masking
    (PSNR ~41 dB, survives WebP/JPEG recompression, downscaling, screenshots).

Usage:
  python3 tools/watermark.py protect-dish <in> <out_full.webp> [--thumb <out-s.webp>] [--text clever.by] [--key SECRET]
  python3 tools/watermark.py protect-cover <in> <out_cover.webp> [--text clever.by] [--key SECRET]
  python3 tools/watermark.py verify <image> [--key SECRET]
"""

import argparse
import glob
import hashlib
import math
import os
import sys
import zlib
from PIL import Image, ImageFilter

GRID = 512
BLK = 8
BPR = GRID // BLK  # 64
N_BLKS = BPR * BPR  # 4096 blocks
N_BITS = 72  # 10 chars * 6 bits + 12-bit CRC
THUMB_SIZE = 640  # Ultra-Retina @3x for iPhone Pro Max 2-col grid
DEFAULT_KEY = os.environ.get("CLEVER_WM_KEY", "clever-wm-v3")
DEFAULT_TEXT = "clever.by"
DEFAULT_STRENGTH = 13.0
LOGO_MASK_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "clever_logo_mask.png")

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
_LOGO_ALPHA: Image.Image | None = None


def _get_logo_alpha() -> Image.Image:
    global _LOGO_ALPHA
    if _LOGO_ALPHA is None:
        im = Image.open(LOGO_MASK_PATH).convert("RGBA")
        _LOGO_ALPHA = im.split()[3]
    return _LOGO_ALPHA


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


def detect_wm_tone(im: Image.Image) -> str:
    """Return 'dark' (#000 logo) for light bottom-right backgrounds or 'light' (#fff logo) for dark ones."""
    rgb = im.convert("RGB")
    W, H = rgb.size
    alpha_src = _get_logo_alpha()
    lh = max(16, round(H * 0.043))
    lw = max(36, round(lh * alpha_src.width / alpha_src.height))
    margin_r = round(W * 0.05)
    margin_b = round(H * 0.044)
    x0 = max(0, W - lw - margin_r)
    y0 = max(0, H - lh - margin_b)
    roi = rgb.crop((x0, y0, x0 + lw, y0 + lh)).convert("L")
    roi_px = _pixels(roi)
    avg_luma = sum(roi_px) / max(1, len(roi_px))
    return "dark" if avg_luma > 155 else "light"


def apply_visible_logo(im: Image.Image, opacity: float = 0.20) -> Image.Image:
    """Layer 1: Bake monochrome clever.by logo into bottom-right corner (20% opacity, no shadow).
    margin_r=7.6% compensates for ~3.3% horizontal object-fit:cover crop in desktop .dish__stage
    so the visible right inset (~24px) matches the rating pill's left inset (left: 24px).
    """
    rgb = im.convert("RGB")
    W, H = rgb.size
    alpha_src = _get_logo_alpha()
    lh = max(16, round(H * 0.043))
    lw = max(36, round(lh * alpha_src.width / alpha_src.height))
    margin_r = round(W * 0.076)
    margin_b = round(H * 0.044)
    x0 = max(0, W - lw - margin_r)
    y0 = max(0, H - lh - margin_b)

    # Auto-contrast by sampling real luminance of logo footprint
    roi = rgb.crop((x0, y0, x0 + lw, y0 + lh)).convert("L")
    roi_px = _pixels(roi)
    avg_luma = sum(roi_px) / max(1, len(roi_px))
    color = (0, 0, 0) if avg_luma > 155 else (255, 255, 255)

    logo_a = alpha_src.resize((lw, lh), Image.LANCZOS)
    scaled_a = logo_a.point(lambda a: round(a * opacity))
    overlay = Image.new("RGBA", (lw, lh), color + (0,))
    overlay.putalpha(scaled_a)

    out = rgb.convert("RGBA")
    out.alpha_composite(overlay, (x0, y0))
    return out.convert("RGB")


def apply_hidden_logo(im: Image.Image) -> Image.Image:
    """Layer 2: Bake hidden chroma-only clever.by logo into TOP-RIGHT corner."""
    rgb = im.convert("RGB")
    W, H = rgb.size
    alpha_src = _get_logo_alpha()

    # For wide covers keep logo compact relative to height; for square dishes ~26% of width
    if W > H * 1.25:
        lh = max(44, round(H * 0.14))
        lw = round(lh * alpha_src.width / alpha_src.height)
        margin_r = round(W * 0.04)
    else:
        lw = max(80, round(W * 0.26))
        lh = round(lw * alpha_src.height / alpha_src.width)
        margin_r = round(W * 0.065)

    margin_t = round(H * 0.045)
    x0 = max(0, W - lw - margin_r)
    y0 = max(0, margin_t)

    blur_r = max(0.5, lw / 420.0)
    logo_a = alpha_src.resize((lw, lh), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur_r))

    roi_luma = _pixels(rgb.crop((x0, y0, x0 + lw, y0 + lh)).convert("L"))
    avg_luma = sum(roi_luma) / max(1, len(roi_luma))

    la = logo_a.load()
    if avg_luma > 205:
        # Very light / textured stone background: subtle anti-clip cool micro-shift (imperceptible to eyes, crisp in Cb-Cr)
        out = rgb.copy()
        px = out.load()
        for dy in range(lh):
            for dx in range(lw):
                a = la[dx, dy] / 255.0
                if a > 0.01:
                    r, g, b = px[x0 + dx, y0 + dy]
                    px[x0 + dx, y0 + dy] = (
                        max(0, round(r - 3.4 * a)),
                        max(0, round(g - 0.9 * a)),
                        b,
                    )
        return out

    # Normal / dark background: pure Cb/Cr shift (+4.2 / -4.2, zero Y shift)
    ycbcr = rgb.convert("YCbCr")
    y, cb, cr = ycbcr.split()
    cbp, crp = cb.load(), cr.load()
    for dy in range(lh):
        for dx in range(lw):
            a = la[dx, dy] / 255.0
            if a > 0.01:
                cbp[x0 + dx, y0 + dy] = max(0, min(255, round(cbp[x0 + dx, y0 + dy] + 4.2 * a)))
                crp[x0 + dx, y0 + dy] = max(0, min(255, round(crp[x0 + dx, y0 + dy] - 4.2 * a)))
    return Image.merge("YCbCr", (y, cb, cr)).convert("RGB")


def embed_image(
    im: Image.Image,
    text: str = DEFAULT_TEXT,
    key: str = DEFAULT_KEY,
    strength: float = DEFAULT_STRENGTH,
) -> Image.Image:
    """Layer 3: Embed invisible 2D-DCT frequency watermark with CRC-12."""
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


def protect_dish(
    src_im: Image.Image,
    out_full_path: str,
    out_thumb_path: str | None = None,
    text: str = DEFAULT_TEXT,
    key: str = DEFAULT_KEY,
    quality_full: int = 88,
    quality_thumb: int = 86,
    visible_logo: bool = True,
) -> tuple[float, float]:
    """Apply Layers (1+)2+3 to full modal dish image and Layer 3 to clean 640x640 grid thumb.
    Set visible_logo=False to keep pixels visually clean (2 invisible layers only: hidden top-right
    Cb/Cr logo + 2D-DCT watermark), pairing with the frontend SVG overlay in the enlarged dish modal.
    """
    clean = src_im.convert("RGB")

    # 1. Full modal image: optional Layer 1 (visible) + Layer 2 (top-right hidden) + Layer 3 (DCT)
    full = apply_visible_logo(clean, opacity=0.20) if visible_logo else clean.copy()
    full = apply_hidden_logo(full)
    full = embed_image(full, text=text, key=key)
    save_image(full, out_full_path, quality=quality_full)
    t_f, ok_f, sig_f = verify_image(Image.open(out_full_path), key=key)
    if not (ok_f and t_f == text.strip().lower()):
        raise RuntimeError(f"Full image DCT verify failed for {out_full_path}: {t_f!r} CRC={ok_f}")

    # 2. Clean ultra-Retina 640x640 grid thumbnail (NO visible logo, WITH Layer 3 DCT)
    sig_t = 0.0
    if out_thumb_path:
        thumb = clean.resize((THUMB_SIZE, THUMB_SIZE), Image.LANCZOS) if clean.size[0] > THUMB_SIZE else clean.copy()
        thumb = embed_image(thumb, text=text, key=key)
        save_image(thumb, out_thumb_path, quality=quality_thumb)
        t_t, ok_t, sig_t = verify_image(Image.open(out_thumb_path), key=key)
        if not (ok_t and t_t == text.strip().lower()):
            raise RuntimeError(f"Thumb DCT verify failed for {out_thumb_path}: {t_t!r} CRC={ok_t}")

    return sig_f, sig_t


def apply_visible_logo_rgba(im: Image.Image, opacity: float = 0.30) -> Image.Image:
    """Layer 1 for transparent RGBA dishes: bake neutral mid-grey clever.by logo into bottom-right
    (margin_r=7.6%, margin_b=4.4%, height=4.3%, no shadow) so it reads subtly on BOTH pure white
    light theme (~15% contrast) and dark theme (~13% contrast) without any SVG overlay.
    """
    rgba = im.convert("RGBA")
    W, H = rgba.size
    alpha_src = _get_logo_alpha()
    lh = max(16, round(H * 0.043))
    lw = max(36, round(lh * alpha_src.width / alpha_src.height))
    margin_r = round(W * 0.058)
    margin_b = round(H * 0.048)
    x0 = max(0, W - lw - margin_r)
    y0 = max(0, H - lh - margin_b)

    logo_a = alpha_src.resize((lw, lh), Image.LANCZOS)
    scaled_a = logo_a.point(lambda a: round(a * opacity))
    overlay = Image.new("RGBA", (lw, lh), (124, 124, 124, 0))
    overlay.putalpha(scaled_a)
    return Image.alpha_composite(rgba, _paste_rgba(overlay, (W, H), (x0, y0)))


def _paste_rgba(overlay: Image.Image, size: tuple[int, int], xy: tuple[int, int]) -> Image.Image:
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    layer.paste(overlay, xy)
    return layer


def apply_hidden_logo_rgba(im: Image.Image) -> Image.Image:
    """Layer 2 for transparent RGBA dishes: subtle chroma shift ONLY inside opaque pixels (alpha >= 230)
    near top-right quadrant so transparent corners stay 100% alpha=0 on dark theme.
    """
    rgba = im.convert("RGBA")
    W, H = rgba.size
    r_ch, g_ch, b_ch, a_ch = rgba.split()
    ycbcr = Image.merge("RGB", (r_ch, g_ch, b_ch)).convert("YCbCr")
    y_c, cb_c, cr_c = ycbcr.split()

    alpha_src = _get_logo_alpha()
    lw = max(80, round(W * 0.24))
    lh = round(lw * alpha_src.height / alpha_src.width)
    # Place inside upper-right pizza body so opaque crust/cheese carries the hidden chroma mark
    x0 = max(0, round(W * 0.54))
    y0 = max(0, round(H * 0.14))
    logo_a = alpha_src.resize((lw, lh), Image.LANCZOS).filter(ImageFilter.GaussianBlur(max(0.5, lw / 420.0)))

    la = logo_a.load()
    ap = a_ch.load()
    cbp, crp = cb_c.load(), cr_c.load()
    for dy in range(lh):
        yy = y0 + dy
        if yy >= H:
            break
        for dx in range(lw):
            xx = x0 + dx
            if xx >= W:
                break
            if ap[xx, yy] >= 230:
                a = la[dx, dy] / 255.0
                if a > 0.01:
                    cbp[xx, yy] = max(0, min(255, round(cbp[xx, yy] + 4.2 * a)))
                    crp[xx, yy] = max(0, min(255, round(crp[xx, yy] - 4.2 * a)))

    rgb_out = Image.merge("YCbCr", (y_c, cb_c, cr_c)).convert("RGB")
    out = rgb_out.convert("RGBA")
    out.putalpha(a_ch)
    return out


def embed_image_rgba(
    im: Image.Image,
    text: str = DEFAULT_TEXT,
    key: str = DEFAULT_KEY,
    strength: float = 15.0,
) -> Image.Image:
    """Layer 3 for transparent RGBA dishes: embed 2D-DCT watermark strictly inside opaque object pixels
    (alpha >= 220), preserving exact transparent background & velvety alpha shadow untouched.
    """
    rgba = im.convert("RGBA")
    W, H = rgba.size
    a_orig = rgba.split()[3]
    # Composite on neutral mid-grey for stable DCT projection independent of light/dark theme bg
    comp = Image.alpha_composite(Image.new("RGBA", (W, H), (128, 128, 128, 255)), rgba).convert("YCbCr")
    y_comp, _, _ = comp.split()
    yp = _pixels(y_comp.resize((GRID, GRID), Image.BICUBIC))
    ap_grid = _pixels(a_orig.resize((GRID, GRID), Image.BILINEAR))

    bits = _payload_to_bits(text)
    perm = _block_perm(key)
    delta_grid = [0.0] * (GRID * GRID)

    for k, blk_idx in enumerate(perm):
        by = (blk_idx // BPR) * BLK
        bx = (blk_idx % BPR) * BLK
        # Only embed in blocks that are predominantly opaque object pixels
        op_cnt = 0
        for dy in range(BLK):
            off = (by + dy) * GRID + bx
            for dx in range(BLK):
                if ap_grid[off + dx] >= 220:
                    op_cnt += 1
        if op_cnt < 48:
            continue

        bit = bits[k % N_BITS]
        sign = 1.0 if bit == 1 else -1.0
        sd = _block_std(yp, bx, by)
        mask = 0.55 + 0.85 * min(1.0, sd / 26.0)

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
                if ap_grid[off + dx] >= 220:
                    delta_grid[off + dx] += diff * BASIS[bi]
                bi += 1

    d_img = Image.new("F", (GRID, GRID))
    d_img.putdata(delta_grid)
    df = _pixels(d_img.resize((W, H), Image.BICUBIC))

    rgb_raw = Image.merge("RGB", rgba.split()[:3]).convert("YCbCr")
    y_orig, cb_orig, cr_orig = rgb_raw.split()
    yo = _pixels(y_orig)
    ao = _pixels(a_orig)
    y_out = Image.new("L", (W, H))
    y_out.putdata([
        max(0, min(255, round(yv + dv))) if av >= 220 else yv
        for yv, dv, av in zip(yo, df, ao)
    ])
    out_rgb = Image.merge("YCbCr", (y_out, cb_orig, cr_orig)).convert("RGB")
    out = out_rgb.convert("RGBA")
    out.putalpha(a_orig)
    return out


def protect_dish_rgba(
    src_rgba: Image.Image,
    out_full_path: str,
    out_thumb_path: str | None = None,
    text: str = DEFAULT_TEXT,
    key: str = DEFAULT_KEY,
    quality_full: int = 88,
    quality_thumb: int = 86,
) -> tuple[float, float]:
    """Apply 3-layer protection to transparent RGBA WebP dish (modal + clean 640px grid thumb)
    and verify Layer 3 DCT survives BOTH white (#FFF) and dark (#1F1C19) theme compositing!
    """
    clean = src_rgba.convert("RGBA")

    full_ok = False
    sig_f = 0.0
    last_err = ""
    for st_try in (15.0, 18.5, 22.0):
        full = apply_hidden_logo_rgba(clean)
        full = embed_image_rgba(full, text=text, key=key, strength=st_try)
        full = apply_visible_logo_rgba(full, opacity=0.30)
        save_image(full, out_full_path, quality=quality_full)

        # Verify full image on BOTH white and dark backgrounds
        f_im = Image.open(out_full_path).convert("RGBA")
        sig_min = 999.0
        ok_both = True
        for bg_col in ((255, 255, 255, 255), (31, 28, 25, 255)):
            comp = Image.alpha_composite(Image.new("RGBA", f_im.size, bg_col), f_im).convert("RGB")
            t_f, ok_f, sf = verify_image(comp, key=key)
            if not (ok_f and t_f == text.strip().lower()):
                ok_both = False
                last_err = f"bg={bg_col[:3]} got={t_f!r} CRC={ok_f} sig={sf:.2f}"
                break
            sig_min = min(sig_min, sf)
        if ok_both:
            sig_f = sig_min
            full_ok = True
            break
    if not full_ok:
        raise RuntimeError(f"RGBA full DCT verify failed for {out_full_path}: {last_err}")

    sig_t = 0.0
    if out_thumb_path:
        thumb_base = clean.resize((THUMB_SIZE, THUMB_SIZE), Image.LANCZOS) if clean.size[0] > THUMB_SIZE else clean.copy()
        thumb_ok = False
        last_err_t = ""
        for st_try in (15.0, 18.5, 22.0):
            thumb = embed_image_rgba(thumb_base, text=text, key=key, strength=st_try)
            save_image(thumb, out_thumb_path, quality=quality_thumb)
            t_im = Image.open(out_thumb_path).convert("RGBA")
            sig_min = 999.0
            ok_both = True
            for bg_col in ((255, 255, 255, 255), (31, 28, 25, 255)):
                comp = Image.alpha_composite(Image.new("RGBA", t_im.size, bg_col), t_im).convert("RGB")
                t_t, ok_t, st = verify_image(comp, key=key)
                if not (ok_t and t_t == text.strip().lower()):
                    ok_both = False
                    last_err_t = f"bg={bg_col[:3]} got={t_t!r} CRC={ok_t} sig={st:.2f}"
                    break
                sig_min = min(sig_min, st)
            if ok_both:
                sig_t = sig_min
                thumb_ok = True
                break
        if not thumb_ok:
            raise RuntimeError(f"RGBA thumb DCT verify failed for {out_thumb_path}: {last_err_t}")

    return sig_f, sig_t


def protect_cover(
    src_im: Image.Image,
    out_cover_path: str,
    text: str = DEFAULT_TEXT,
    key: str = DEFAULT_KEY,
    quality: int = 88,
) -> float:
    """Apply Layers 2+3 ONLY to restaurant cover (NO visible logo!)."""
    clean = src_im.convert("RGB")
    cov = apply_hidden_logo(clean)
    cov = embed_image(cov, text=text, key=key)
    save_image(cov, out_cover_path, quality=quality)
    t_c, ok_c, sig_c = verify_image(Image.open(out_cover_path), key=key)
    if not (ok_c and t_c == text.strip().lower()):
        raise RuntimeError(f"Cover DCT verify failed for {out_cover_path}: {t_c!r} CRC={ok_c}")
    return sig_c


def main() -> int:
    ap = argparse.ArgumentParser(description="3-layer photo protection tool for clever.by")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p_d = sub.add_parser("protect-dish", help="Apply Layers (1+)2+3 to dish modal + Layer 3 to 640px thumb")
    p_d.add_argument("input")
    p_d.add_argument("output_full")
    p_d.add_argument("--thumb", default=None)
    p_d.add_argument("--text", default=DEFAULT_TEXT)
    p_d.add_argument("--key", default=DEFAULT_KEY)
    p_d.add_argument("--no-visible", action="store_true", help="Skip baked Layer 1 visible logo (use 2 invisible layers only)")

    p_c = sub.add_parser("protect-cover", help="Apply Layers 2+3 ONLY to restaurant cover (no visible logo)")
    p_c.add_argument("input")
    p_c.add_argument("output")
    p_c.add_argument("--text", default=DEFAULT_TEXT)
    p_c.add_argument("--key", default=DEFAULT_KEY)

    p_ver = sub.add_parser("verify", help="Verify Layer 3 invisible DCT watermark")
    p_ver.add_argument("images", nargs="+")
    p_ver.add_argument("--key", default=DEFAULT_KEY)

    args = ap.parse_args()
    if args.cmd == "protect-dish":
        im = Image.open(args.input)
        sf, st = protect_dish(
            im,
            args.output_full,
            args.thumb,
            args.text,
            args.key,
            visible_logo=not args.no_visible,
        )
        tone = detect_wm_tone(im)
        print(f"OK dish {args.output_full} (sig={sf:.2f}, tone={tone}) thumb={args.thumb} (sig={st:.2f})")
        return 0
    if args.cmd == "protect-cover":
        sc = protect_cover(Image.open(args.input), args.output, args.text, args.key)
        print(f"OK cover {args.output} (sig={sc:.2f})")
        return 0
    if args.cmd == "verify":
        rc = 0
        for p in args.images:
            t, ok, sig = verify_image(Image.open(p), args.key)
            print(f"[{'MATCH' if ok else 'NONE '}] {os.path.basename(p):38s} text={t!r:14s} sig={sig:.2f}")
            if not ok:
                rc = 1
        return rc
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
