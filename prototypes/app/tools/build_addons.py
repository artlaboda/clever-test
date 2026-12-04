#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Генератор и аудитор графа кросс-селлинга, апселлинга и сервиса для всех 127 заведений Витебска (clever.by).
Создаёт единый файл prototypes/app/addons.json с декларативными правилами и направленными связями для всех блюд.

Запуск:
    python3 prototypes/app/tools/build_addons.py
    python3 prototypes/app/tools/build_addons.py --audit
"""

import glob
import json
import math
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data", "v")
INDEX_HTML = os.path.join(ROOT, "index.html")
OUT_JSON = os.path.join(ROOT, "addons.json")

# ═══════════════════════════════════════════════════════════════════════════════
# 1. АРХЕТИПЫ ВСЕХ 127 ЗАВЕДЕНИЙ ВИТЕБСКА (19 ВЕРТИКАЛЕЙ)
# ═══════════════════════════════════════════════════════════════════════════════
ARCHETYPES = {
    # Суши / японская кухня
    "vilkoi_ne_est": "sushi",
    "sushi_mafia": "sushi",
    "sushimafiabilevo": "sushi",
    "sushi_papa": "sushi",
    "sushidom": "sushi",
    "sushi_crabs": "sushi",
    "na_nozjah": "sushi",
    "volna": "sushi",
    "sushkobar": "sushi",
    "kapibaravtb": "sushi",
    "kurumebistro": "sushi",
    "sushiwokvitebsk": "sushi",
    # Мультикухня (суши + пицца / стритфуд)
    "tunecvtb": "multi_sushi_pizza",
    "foodex": "multi_sushi_pizza",
    "easypizzavit": "multi_sushi_pizza",
    "sushi_pizza_market": "multi_sushi_pizza",
    "toko": "multi_sushi_pizza",
    "kansai": "multi_sushi_pizza",
    "minta": "multi_sushi_pizza",
    # Пиццерии
    "dominos_pizza": "pizza",
    "pizzasmile": "pizza",
    "seventhsouth": "pizza",
    "trattoria": "pizza",
    # Шаурма / донер / стритфуд
    "arm_shaurma": "shawarma",
    "arabistavtb": "shawarma",
    "schaurma": "shawarma",
    "madaniatfrunz": "shawarma",
    "vkusno": "shawarma",
    "ne_pro100_shaurma_2_0": "shawarma",
    "papa_chef": "shawarma",
    "papa_cheff": "shawarma",
    "papajarit": "shawarma",
    "papazharit": "shawarma",
    "chesnok": "shawarma",
    "club_kebab": "shawarma",
    "mustafa": "shawarma",
    "damask": "shawarma",
    "donerroyalfood": "shawarma",
    "donermask": "shawarma",
    "shawerma2": "shawarma",
    "shaurmavtb": "shawarma",
    "shaurmanauglu": "shawarma",
    "shava_kava": "shawarma",
    "crazy": "shawarma",
    "tochka": "shawarma",
    "royalburum": "shawarma",
    "nakolesahvtb": "shawarma",
    "foodparkvit": "shawarma",
    "pharaonvitebsk": "shawarma",
    "beirutvitebsk": "shawarma",
    "dabl_u": "shawarma",
    "rozabarvit": "shawarma",
    "bystyperekus": "shawarma",
    "chmel": "shawarma",
    "zodiak": "shawarma",
    # Бургеры и фастфуд
    "burgerking": "burger_fastfood",
    "formula_edy": "burger_fastfood",
    "worldstreetfood": "burger_fastfood",
    "naraionevit": "burger_fastfood",
    "burgerok": "burger_fastfood",
    "tsypavitebsk": "burger_fastfood",
    "kousai": "burger_fastfood",
    # Грузинская / кавказская / гриль / мангал
    "iberivtb": "georgian_caucasian",
    "nino": "georgian_caucasian",
    "granatvitebsk": "georgian_caucasian",
    "talysh": "georgian_caucasian",
    "na_ugliach": "georgian_caucasian",
    "koster": "georgian_caucasian",
    "rebrovitebsk": "georgian_caucasian",
    "unclestep": "georgian_caucasian",
    # Белорусская / домашняя / обеды / пельмени
    "vasilki": "belarusian_home",
    "bulbaizpechi": "belarusian_home",
    "avtovkus": "belarusian_home",
    "dtimeobed": "belarusian_home",
    "nostalgia": "belarusian_home",
    "liamus": "belarusian_home",
    "horoshemesto": "belarusian_home",
    "katusha_vorony": "belarusian_home",
    "pelmeniki": "belarusian_home",
    # Европейская / бистро / лаунж / гастробар
    "garage": "european_bistro",
    "gb": "european_bistro",
    "gorod": "european_bistro",
    "humans": "european_bistro",
    "marvin": "european_bistro",
    "momocafe": "european_bistro",
    "nimbus_bar": "european_bistro",
    "one_million": "european_bistro",
    "pchela": "european_bistro",
    "pitvitebsk": "european_bistro",
    "prichalvit": "european_bistro",
    "royal": "european_bistro",
    "salsavitebsk": "european_bistro",
    "shagal": "european_bistro",
    "soho": "european_bistro",
    "sova": "european_bistro",
    "uklima": "european_bistro",
    "zakoltsovo": "european_bistro",
    "atelier_culinaire": "european_bistro",
    "madagaskar": "european_bistro",
    # Паназия / Тай / Китай
    "padtaivit": "asian_pan",
    "manao": "asian_pan",
    "barbeqtsilin": "asian_pan",
    # Индийская
    "shafran": "indian",
    # Узбекская / плов
    "plovman": "uzbek_plov",
    # Выпечка / чебуреки / блины / пончики
    "blinnydvor": "bakery_pancakes",
    "cheburekmi_vtb": "bakery_pancakes",
    "te_samie_chebyreki": "bakery_pancakes",
    "lebon": "bakery_pancakes",
    "zdoba": "bakery_pancakes",
    "korkakrosh": "bakery_pancakes",
    "nastbakery": "bakery_pancakes",
    "melange": "bakery_pancakes",
    "chic_ponchic": "bakery_pancakes",
    "pon_pushkavtb": "bakery_pancakes",
    # Чайная / бабл-ти
    "chasu": "tea_bubble",
    # Магазин кофе, чая, сиропов и шоколада
    "kapuchinoby": "coffee_tea_shop",
    # Десерты / сладости / шоколад
    "belayastsaplyavitebsk": "desserts_sweets",
    "nastindessertss": "desserts_sweets",
    "jberrichocolate": "desserts_sweets",
    "malva": "desserts_sweets",
    # Цветы и зефирные букеты
    "liliyavitebsk": "flowers_gifts",
    "asalodavitebsk": "flowers_gifts",
    "sladkiyflorist": "flowers_gifts",
    # Кейтеринг / фуршеты
    "caterbox": "catering",
    # Супермаркеты
    "gippo": "grocery",
    "belmarket": "grocery",
    # Копчёности / деликатесы
    "kopchenka": "deli_smoked",
}

ROLE_CODE = {
    "service_kit": "sk",
    "service_condiment": "sc",
    "service_cutlery": "ct",
    "service_exclude": "ex",
    "sauce_savory": "sa",
    "sauce_cream": "sm",
    "sauce_sweet": "sw",
    "addon_mod": "ad",
    "bread": "br",
    "drink_cold": "dc",
    "drink_hot": "dh",
    "side": "sd",
    "starter": "st",
    "salad": "sl",
    "soup": "sp",
    "main": "mn",
    "dessert": "ds",
    "flower_gift": "fl",
    "plant": "pl",
    "gift_extra": "ge",
    "shop_coffee": "cf",
    "shop_tea": "te",
    "shop_syrup": "sy",
    "shop_choco": "ch",
    "shop_gear": "gr",
    "groc_ready": "g1",
    "groc_produce": "g2",
    "groc_dairy": "g3",
    "groc_bread": "g4",
    "groc_meat": "g5",
    "groc_fish": "g6",
    "groc_drink": "g7",
    "groc_frozen": "g8",
    "groc_icecream": "g9",
}

REASON_LEGEND = {
    "sk": "Набор к суши и роллам (соевый, имбирь, васаби) — сервис №1",
    "sc": "Базовый японский комплимент (соевый соус / имбирь / васаби)",
    "ct": "Приборы или палочки под тип блюда",
    "dp": "Идеальный соус-дип к блюду",
    "cr": "Сметана к супу, драникам, пельменям или блинам",
    "sw": "Сладкий топпинг к десерту, сырникам или сладким блинам",
    "ad": "Популярная добавка-апгрейд к шаурме, блинам или картофелю",
    "br": "Хлеб, лаваш, шоти или наан к супу, грилю или карри",
    "dr": "Освежающий напиток в пару к основному блюду",
    "hc": "Горячий напиток (кофе/чай) к десерту или завтраку",
    "sd": "Классический гарнир к бургеру, мясу, грилю или шаурме",
    "st": "Хрустящая закуска или стартер к заказу",
    "sl": "Свежий салат для баланса вкуса к сытному блюду",
    "sp": "Тёплый суп для завершения обеда",
    "mc": "Основное блюдо для завершения трапезы",
    "hc2": "Контраст температур и текстур (тёплый/запечённый ↔ холодный)",
    "fc": "Вкусовой контраст для компании или второго гостя",
    "ds": "Сладкий финал — импульсный десерт с высокой маржинальностью",
    "up": "Апсейл / выгодный формат или хит заведения",
    "gf": "Подарочное дополнение (открытка, шар, мини-набор)",
    "cf": "Пара к кофе/чаю (сироп, шоколад, трюфели, посуда)",
    "gm": "Продуктовая связка для готового приёма пищи",
}

# ═══════════════════════════════════════════════════════════════════════════════
# 2. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ И ЧТЕНИЕ index.html
# ═══════════════════════════════════════════════════════════════════════════════

def norm_text(s):
    if not s:
        return ""
    s = s.lower().replace("ё", "е")
    s = re.sub(r"[«»\"„“”'’`()\[\]]", " ", s)
    s = re.sub(r"[\u2010-\u2015\-‑]+", "-", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def norm_base_name(s):
    t = norm_text(s)
    t = re.sub(r"\b\d+(?:[.,]\d+)?\s*(?:г|гр|кг|мл|л|см|шт)\.?\b", "", t)
    t = re.sub(r"\bсоус(?:а|ы)?\b", "", t)
    t = re.sub(r"\s+", " ", t).strip()
    return t


def parse_vitebsk_meta():
    html = open(INDEX_HTML, encoding="utf-8").read()
    m = re.search(r"var VITEBSK_RESTS = \[(.*?)\];", html, re.S)
    meta = {}
    for line in m.group(1).splitlines():
        im = re.search(r"id:\s*'([^']+)'", line)
        if not im:
            continue
        rid = im.group(1)
        nm = re.search(r"name:\s*'([^']+)'", line)
        fm = re.search(r"fee:\s*([\d.]+)", line)
        ff = re.search(r"freeFrom:\s*([\d.]+)", line)
        mn = re.search(r"min:\s*([\d.]+)", line)
        cm = re.search(r"cats:\s*\[([^\]]*)\]", line)
        meta[rid] = {
            "name": nm.group(1) if nm else rid,
            "fee": float(fm.group(1)) if fm else 0.0,
            "freeFrom": float(ff.group(1)) if ff else 0.0,
            "min": float(mn.group(1)) if mn else 0.0,
            "cats": re.findall(r"'([^']+)'", cm.group(1)) if cm else [],
        }

    dm = re.search(r"var DEAL_RULES = \{(.*?)\n    \};", html, re.S)
    deals = {}
    if dm:
        for line in dm.group(1).splitlines():
            rm = re.match(r"\s*(v_[a-z0-9_]+):\s*\[(.*)", line)
            if not rm:
                continue
            rid = rm.group(1)
            gd = re.search(r"dish:\s*'([^']+)'", line)
            gf = re.search(r"from:\s*(\d+)", line)
            if gd:
                deals[rid] = {"giftDish": gd.group(1), "from": int(gf.group(1)) if gf else 0}
    return meta, deals


# ═══════════════════════════════════════════════════════════════════════════════
# 3. ТОЧНАЯ КЛАССИФИКАЦИЯ КАЖДОГО ИЗ 7 746 БЛЮД
# ═══════════════════════════════════════════════════════════════════════════════

RE_MEAT = re.compile(
    r"\b(свинин|говядин|баранин|телятин|бекон|ветчин|салями|пепперони|колбас|сосиск|"
    r"буженин|ростбиф|шашлык|люля|ребр|стейк|котлет|фарш|вырезк|шея|шейк|грудинк|печень\b|печени\b|печенью\b|печеноч|"
    r"холодец|рульк|щек[аи]|щечк|карбонад|чоризо|пармск|хамон|балык|мясн|мясо|говяж|свин|шпик|сало|смальц)\w*",
    re.I,
)
RE_POULTRY = re.compile(
    r"\b(куриц|курин|курочк|цыплен|индейк|утк[аи]|утин|филе\s+птиц|наггетс|стрипс|крыл|чикен|птиц)\w*",
    re.I,
)
RE_FISH = re.compile(
    r"\b(лосос|семг|форел|тунец|тунц|угр|угор|кревет|краб|миди|кальмар|осьминог|"
    r"икр[аы]|рыб|сельдь|селедк|скумбр|сибас|дорад|судак|треск|морепрод|сяке|эби|унаги|"
    r"бонито|чука\s+с\s+угр|вонголе|шримп|фиш|рольмопс|горбуш)\w*",
    re.I,
)
RE_STRICT_VEG = re.compile(
    r"\b(веган|вегетариан|постн|маргарита|4\s*сыра|5\s*сыров|тофу|фалафел|хумус|панир|палак|дал\b)\w*",
    re.I,
)
RE_SPICY = re.compile(
    r"\b(остр|спайси|чили|халапеньо|кимчи|шрирач|диавол|дьябол|пепперони|пикант|аджик|"
    r"том[\s-]*ям|мексикан|карри|васаби|горчиц|хрен|барбекю\s+остр|чили\s+перец|сычуан)\w*",
    re.I,
)
RE_SWEET_WORDS = re.compile(
    r"\b(сладк|десерт|торт|чизкейк|тирамису|брауни|маффин|капкейк|трайфл|моти|синнабон|"
    r"пончик|донат|эклер|наполеон|медовик|штрудел|пирожок\s+с\s+(вишн|яблок|клубник|малин|ягод)|"
    r"пирожок\s+«?(клубник|вишн|яблок)|вафл|сырник|сгущен|нутелл|шоколад|карамел|клубник|"
    r"банан|малин|вишн|персик|манго|ананас|ягод|пахлав|гулаб|зефир|меренг|морожен|джем|"
    r"крем-ролл|байтсы\s+с\s+джем|сметанник|творог|печень(?:е|ем|я|ями)\b|шоколадн\w*\s+трюфел|конфет|ролл\s+сладк|"
    r"сладкие\s+ролл|блин\w*\s+с\s+(творогом|бананом|шоколад|клубник|вишн|ягод|сгущен|джем|нутелл|яблок|маком))\w*",
    re.I,
)


def detect_flavor_family(name_n, role, sub):
    """Группирует схожие вкусы и номерные клоны («Кактус №1..4», «Капкейк №1..2»), чтобы карусель была разнообразной."""
    # Номерные серии («Кактус №1», «Капкейк №2», «Трайфл №1», «Букет №5»)
    m_num = re.match(r"^([а-яa-zё\-]+(?:\s+[а-яa-zё\-]+)?)\s*(?:№\s*\d+|\d+\b)", name_n)
    if m_num and role in ("plant", "flower_gift", "dessert", "starter"):
        stem = m_num.group(1).strip()
        if stem in ("кактус", "капкейк", "трайфл", "бенто-торт", "букет", "набор с тюльпанами", "зефирное ассорти", "сет брускетт", "круассан-сет", "сет"):
            return f"series_{stem}"

    if role in ("drink_cold", "groc_drink"):
        if re.search(r"кола|cola|пепси|pepsi", name_n):
            return "cola"
        if re.search(r"фанта|fanta|миринд|mirinda|апельсин", name_n):
            return "orange_soda"
        if re.search(r"спрайт|sprite|7up|лайм|мохито", name_n):
            return "lime_soda"
        if re.search(r"вода|bonaqua|бонакв|аура|aura|святой\s+источ|боржоми|borjomi|минерал", name_n):
            return "water"
        if re.search(r"морс|компот|клюкв|брусник|облепих", name_n):
            return "mors"
        if re.search(r"сок|rich|рич|добрый|фреш", name_n):
            return "juice"
        if re.search(r"тархун|дюшес|байкал|лимонад|натахтар|казбег", name_n):
            return "lemonade"
        if re.search(r"айран|тан\b", name_n):
            return "ayran"
        if re.search(r"квас", name_n):
            return "kvass"
        if re.search(r"бабл|bubble", name_n):
            if re.search(r"кофе|карамел|шоколад|матч|молоч|сливоч|таро", name_n):
                return "bubble_creamy"
            return "bubble_fruit"
        if re.search(r"молочн\w*\s+коктейл|милкшейк|шейк", name_n):
            return "milkshake"
    if role == "drink_hot":
        if re.search(r"латте|капучино|раф|флэт|flat|моккач|мокко|макиато", name_n):
            return "coffee_milk"
        if re.search(r"американо|эспрессо", name_n):
            return "coffee_black"
        if re.search(r"чай|облепих|имбир", name_n):
            return "tea"
    if role == "service_kit":
        return "sushi_kit"
    if role in ("sauce_savory", "sauce_cream", "sauce_sweet", "service_condiment"):
        for fam, pat in [
            ("soy", r"соев"),
            ("ginger", r"имбир"),
            ("wasabi", r"васаби"),
            ("cheese_sc", r"сырн|пармез|блю\s*чиз"),
            ("garlic_sc", r"чесноч|ранч|тар[\s-]*тар|цацик|белый"),
            ("bbq_sc", r"барбекю|bbq"),
            ("tomato_sc", r"кетчуп|томат|сацебел|красн"),
            ("sweet_chili_sc", r"сладк\w*\s+чили|свит\s+чили|кисло[\s-]*сладк"),
            ("spicy_sc", r"спайси|остр|шрирач|кимчи|аджик|халапеньо"),
            ("nut_sc", r"орехов|кунжут"),
            ("teriyaki_sc", r"терияки|унаги|устрич"),
            ("mustard_sc", r"горчич|медов"),
            ("berry_sc", r"бруснич|клюкв|гранат|наршараб|ткемал"),
            ("cream_sc", r"сметан|майонез|цезар|1000|тысяч|тейсти|бургер"),
            ("sweet_sc", r"джем|сгущен|шоко|мед|мёд|карамел"),
        ]:
            if re.search(pat, name_n):
                return fam
    if sub in ("roll_cold", "roll_hot"):
        for fam, pat in [
            ("phila", r"филадельф"),
            ("calif", r"калифорн"),
            ("canada", r"канад"),
            ("dragon", r"дракон"),
            ("bonito", r"бонито"),
            ("chakin", r"чакин"),
            ("maki", r"\bмаки\b"),
            ("tataki", r"татаки"),
        ]:
            if re.search(pat, name_n):
                return f"{sub}_{fam}"
    if sub == "pizza":
        for fam, pat in [
            ("pepp", r"пепперони|дьябол|диавол|остр"),
            ("cheese", r"сыр|маргарит|кватро"),
            ("bbq_meat", r"барбекю|мясн|охотнич|баварск|салями|ветчин"),
            ("chicken_ranch", r"цыплен|куриц|ранч|цезар|карбонар|жульен|гриб"),
            ("hawaii", r"гавайск|ананас"),
            ("sea", r"лосос|кревет|морепрод|тунец"),
        ]:
            if re.search(pat, name_n):
                return f"pizza_{fam}"
    return f"{role}_{sub}"


def parse_contains(name_n, desc_n, sec_n):
    c = set()
    full = f"{name_n} {desc_n}"
    if re.search(r"со\s+сметаной|и\s+сметаной|\+\s*сметана|сметанн\w*\s+соус", name_n) or (
        "сметан" in desc_n and any(w in name_n for w in ["драник", "блин", "сырник", "вареник", "пельмен", "борщ"])
    ):
        c.add("sour_cream")
    if re.search(r"с\s+джемом|с\s+вареньем|со\s+сгущен|с\s+вареной\s+сгущен|с\s+шококрем|с\s+шоколадн\w*\s+паст|с\s+нутелл|с\s+топ?пинг|с\s+карамел|с\s+медом|с\s+мёдом", name_n):
        c.add("sweet_dip")
    if re.search(r"с\s+сырн\w*\s+соус", name_n):
        c.add("sauce_cheese")
    if re.search(r"с\s+кетчуп", name_n):
        c.add("sauce_ketchup")
    if re.search(r"с\s+чесночн\w*\s+соус", name_n):
        c.add("sauce_garlic")
    if re.search(r"с\s+соусом\s+барбекю|с\s+барбекю\s+соус", name_n):
        c.add("sauce_bbq")
    if re.search(r"с\s+(?:черным\s+|ржаным\s+|чесночным\s+)?хлебом|с\s+гренками|с\s+пампушками|с\s+лавашом|в\s+лаваше", name_n):
        c.add("bread")
    if any(w in sec_n or w in name_n for w in ["комбо", "комплекс", "ланч", "бокс", "сет", "набор"]):
        if re.search(r"напиток|кола|фанта|спрайт|сок|морс|чай|кофе|лимонад|вода", full):
            c.add("drink")
        if re.search(r"картофел\w*\s+фри|картошк\w*\s+фри|дольк|фри\b", full):
            c.add("fries")
        if re.search(r"соус\s+на\s+выбор|соус\s*\(|с\s+соусом|\+\s*соус", full):
            c.add("sauce")
        if re.search(r"соев\w*\s+соус.*имбир|имбир.*васаби|прибор\w*\s+включ", full):
            c.add("soy_kit")
        if re.search(r"\bсуп\b|том[\s-]*ям|рамен|борщ|бульон", full):
            c.add("soup")
        if re.search(r"десерт|пирожок|торт|чизкейк|синнабон", full):
            c.add("dessert")
    if re.search(r"(?:с|и)\s+картофелем\s+фри|с\s+фри\b|с\s+овощами\s+гриль", name_n):
        c.add("fries")
    if re.search(r"с\s+рисом|на\s+рисе", name_n):
        c.add("rice")
    return sorted(c)


def classify_dish(slug, archetype, sec_name, did, d, rest_median_price):
    name = d.get("name", "")
    desc = d.get("desc", "") or ""
    price = float(d.get("price", 0) or 0)
    wt = str(d.get("wt", "") or "")
    tags = d.get("tags") or []
    name_n = norm_text(name)
    desc_n = norm_text(desc)
    sec_n = norm_text(sec_name)
    full_n = f"{name_n} {desc_n}"

    role = "main"
    sub = "generic"
    cuisine = {
        "sushi": "jp",
        "multi_sushi_pizza": "eu",
        "pizza": "it",
        "shawarma": "ff",
        "burger_fastfood": "ff",
        "georgian_caucasian": "ge",
        "belarusian_home": "by",
        "european_bistro": "eu",
        "asian_pan": "as",
        "indian": "in",
        "uzbek_plov": "ge",
        "bakery_pancakes": "by",
        "tea_bubble": "as",
        "coffee_tea_shop": "cf",
        "desserts_sweets": "eu",
        "flowers_gifts": "fl",
        "catering": "ct",
        "grocery": "gr",
        "deli_smoked": "by",
    }.get(archetype, "eu")

    # ── A. СПЕЦИАЛЬНЫЕ ВЕРТИКАЛИ ──────────────────────────────────────────────
    if archetype == "grocery":
        cuisine = "gr"
        if "готов" in sec_n:
            role, sub = "groc_ready", "ready_meal"
        elif "фрукт" in sec_n or "овощ" in sec_n:
            role = "groc_produce"
            if re.search(r"яблок|банан|апельсин|мандарин|виноград|груш|киви|лимон|манго|ягод|клубник|голубик|малин", name_n):
                sub = "fruit"
            elif re.search(r"тимьян|базилик|мята|розмарин|кинз|укроп|петрушк|лук\s+.*зелен", name_n):
                sub = "herbs"
            else:
                sub = "salad_veggie"
        elif "молоч" in sec_n:
            role = "groc_dairy"
            if re.search(r"сыр\b|творожн\w*\s+сыр|масло\s+слив|греческ\w*\s+нат|б/сах", name_n):
                sub = "dairy_savory"
            else:
                sub = "dairy_sweet"
        elif "хлеб" in sec_n or "выпечк" in sec_n:
            role = "groc_bread"
            sub = "sweet_bake" if re.search(r"десертн|баранк|сушк|круассан|пирож|торт|кекс|сладк|слоен|фундук", name_n) else "bread"
        elif "колбас" in sec_n or "мяс" in sec_n:
            role, sub = "groc_meat", "meat_deli"
        elif "рыб" in sec_n or "морепрод" in sec_n:
            role, sub = "groc_fish", "fish_deli"
        elif "вода" in sec_n or "напитк" in sec_n:
            role, sub = "groc_drink", "beverage"
        elif "заморозк" in sec_n or "морожен" in sec_n:
            if re.search(r"морожен|эскимо|пломбир|рожок|на\s+палочк|фрамбини|малина\s+в.*шоколад", name_n):
                role, sub = "groc_icecream", "icecream"
            elif re.search(r"пельмен|вареник|блин|котлет|наггетс|пицц|хинкал", name_n):
                role, sub = "groc_frozen", "frozen_meal"
            else:
                role, sub = "groc_frozen", "frozen_berry"

    elif archetype == "coffee_tea_shop":
        cuisine = "cf"
        if "сироп" in sec_n or "сироп" in name_n:
            role, sub = "shop_syrup", "syrup"
        elif "аксессуар" in sec_n or "посуд" in sec_n:
            role, sub = "shop_gear", "porcelain" if "посуд" in sec_n else "coffee_gear"
        elif "шоколад" in sec_n or "трюфел" in sec_n or "конфет" in sec_n:
            if "какао" in sec_n or "горячий шоколад" in sec_n:
                role, sub = "shop_coffee", "cocoa"
            else:
                role, sub = "shop_choco", "truffle" if "трюфел" in sec_n else "chocolate"
        elif "чай" in sec_n:
            role = "shop_tea"
            sub = "tea_fruit" if ("фрукт" in sec_n or "травян" in sec_n) else ("tea_green" if "зелен" in sec_n else "tea_black")
        else:
            role = "shop_coffee"
            if "цикорий" in name_n:
                sub = "chicory"
            elif "капсул" in sec_n or "монодоз" in sec_n:
                sub = "capsules"
            elif "растворим" in sec_n:
                sub = "instant"
            else:
                sub = "beans"

    elif archetype == "flowers_gifts":
        cuisine = "fl"
        if "подарк" in sec_n or re.search(r"открытк|шар|игруш|овечк|индивидуальн\w*\s+упаков", name_n):
            role, sub = "gift_extra", "gift_addon"
        elif "горшеч" in sec_n or "растен" in sec_n:
            role, sub = "plant", "potted_plant"
        elif "десерт" in sec_n:
            role, sub = "dessert", "sweet_box"
        elif "набор" in sec_n or "набор" in name_n or "ассорти" in name_n:
            role, sub = "flower_gift", "zephyr_box"
        else:
            role, sub = "flower_gift", "bouquet"

    elif archetype == "desserts_sweets":
        cuisine = "eu"
        if re.search(r"открытк", name_n):
            role, sub = "gift_extra", "choco_card"
        elif "моти" in sec_n or "моти" in name_n:
            role, sub = "dessert", "dessert_mochi"
        elif "торт" in sec_n or "бенто" in name_n or "торт" in name_n:
            role, sub = "dessert", "dessert_cake"
        elif "шоколад" in sec_n or "клубник" in name_n or "набор" in sec_n or "бокс" in name_n:
            role, sub = "dessert", "dessert_choco"
        else:
            role, sub = "dessert", "dessert_pastry"

    elif archetype == "tea_bubble":
        cuisine = "as"
        role = "drink_cold"
        if re.search(r"кофейн|карамел|шоколад|матч|молоч|таро|тирамису|крем|сливоч|орео|пломбир|сырн\w*\s+пенк", name_n):
            sub = "bubble_creamy"
        else:
            sub = "bubble_fruit"

    elif archetype == "deli_smoked":
        cuisine = "by"
        role = "main"
        if "колбас" in sec_n or "колбас" in name_n:
            sub = "smoked_sausage"
        elif "холодн" in sec_n or "х/к" in name_n:
            sub = "smoked_cold"
        else:
            sub = "smoked_hot"

    elif archetype == "catering":
        cuisine = "ct"
        if "напитк" in sec_n:
            role, sub = "drink_cold", "cater_drink"
        elif "десерт" in sec_n:
            role, sub = "dessert", "cater_dessert"
        elif "фрукт" in sec_n:
            role, sub = "salad", "cater_fruit"
        elif "салат" in sec_n:
            role, sub = "salad", "cater_salad"
        elif "сет" in sec_n:
            role, sub = "main", "cater_kids_set" if "детск" in sec_n else "cater_set"
        elif "шашлык" in sec_n or "бургер" in sec_n or "горяч" in sec_n:
            role, sub = "main", "cater_hot"
        elif "канапе" in sec_n or "брускетт" in sec_n or "рулетик" in sec_n or "тарталетк" in sec_n or "холодн" in sec_n:
            role, sub = "starter", "cater_cold_box"
        elif "круассан" in sec_n or "блин" in sec_n:
            role, sub = "starter", "cater_bakery_box"
        else:
            role, sub = "starter", "cater_cold_box"

    # ── B. РЕСТОРАНЫ И КАФЕ ──────────────────────────────────────────────────
    else:
        # 1. Исключаемые технические позиции (упаковка, чаевые, салфетки, пустые ланч-боксы)
        if (
            re.search(r"чаев\w*\s+повар|влажн\w*\s+салфетк|упаковк\w*\s*$|контейнер", name_n)
            or (re.search(r"^ланч[\s-]*бокс\b", name_n) and price <= 2.5)
        ):
            role, sub = "service_exclude", "excluded"

        # 2. Приборы и палочки
        elif re.search(r"^палочки(\s|$)|бамбуков\w*\s+палоч|палочки\s+для\s+суши", name_n):
            role, sub, cuisine = "service_cutlery", "chopsticks", "jp"
        elif re.search(r"^приборы$|^вилка(\s|$)|^ложка(\s|$)|^нож(\s|$)", name_n) or "приборы" in sec_n:
            role = "service_cutlery"
            if "ложк" in name_n:
                sub = "cutlery_spoon"
            elif "вилк" in name_n:
                sub = "cutlery_fork"
            elif "нож" in name_n:
                sub = "cutlery_knife"
            else:
                sub = "cutlery_set"
            if archetype in ("sushi", "multi_sushi_pizza"):
                cuisine = "jp"

        # 3. Японские сервисные наборы (соевый + имбирь + васаби)
        elif (
            re.search(r"набор\s+к\s+суши|комплект\s+(стандарт|макси)|^японский\s+гарнир$|набор\s+топпинг|комбо\s+с\s+соусом.*имбир|соус.*соев.*имбир.*васаби", name_n)
            or (re.search(r"соев.*имбир.*васаби|васаби.*имбир.*соев", desc_n) and price <= 10.0)
        ):
            role = "service_kit"
            sub = "sushi_kit_max" if re.search(r"макси|больш|xl|дво|компан", name_n) or price >= 5.5 else "sushi_kit_std"
            cuisine = "jp"

        # 4. Отдельные японские базовые комплименты («Соевый соус», «Соус соевый», «Имбирь», «Васаби»)
        elif (
            price <= 5.0
            and not re.search(r"чай|суп|салат|бобы|эдамаме|картофел|ролл|маки|нигири|гунк|майо", name_n)
            and re.search(r"^(?:соус\s+)?соев\w*(?:\s+соус)?$|^(?:маринован\w*\s+)?имбир\w*(?:\s+маринован\w*)?$|^(?:мусс\s+)?васаби$", name_n)
        ):
            role, cuisine = "service_condiment", "jp"
            if "соев" in name_n:
                sub = "soy"
            elif "имбир" in name_n:
                sub = "ginger"
            else:
                sub = "wasabi"

        # 5. Приправа к картофелю
        elif re.search(r"^приправа\b", name_n):
            role, sub, cuisine = "addon_mod", "fries_seasoning", "ff"

        # 6. Сладкие соусы/топпинги
        elif price <= 4.5 and re.search(r"^джем\b|^сгущен|^молоко\s+сгущен|^паста\s+шоколад|^шококрем|^мед$|^мёд$|^топпинг\s+(ягод|шоколад|карамел|клубник|вишн|малин)", name_n):
            role, sub = "sauce_sweet", "sweet_dip"

        # 7. Сметана
        elif price <= 4.5 and re.search(r"^сметан[аы]?(\s+\d+.*)?$", name_n):
            role, sub = "sauce_cream", "sour_cream"

        # 8. Хлеб / Лаваш / Шоти / Наан / Роти / Фокачча / Булочка
        elif (
            (sec_n in ("хлеб", "лаваш", "хлебобулочные изделия", "хлеб, выпечка", "хлеб и багеты")
             or re.search(r"^хлеб\b|^лаваш\b|^шоти\b|^наан\b|naan|\broti\b|paratha|^фокачч|^чиабатт|^багет\b|^булочк\w*\s+(пшенич|ржан|чесноч|француз|баварск)|^хлебн\w*\s+корзин|^гриссини|^тост$|^свежеиспеченная\s+лепешка|^домашняя\s+лепешка$|^лепешка\s+тортилья|^пикантная\s+лепешка", name_n))
            and not re.search(r"шаурм|шаверм|донер|сэндвич|бургер|пирог|хачапур|лепешка\s+с\s+(томлен|цыплен|колбас|ветчин)", name_n)
            and price <= 14.0
        ):
            role = "bread"
            if re.search(r"naan|roti|paratha", name_n):
                sub, cuisine = "naan", "in"
            elif re.search(r"лаваш|шоти|лепешк", name_n):
                sub = "lavash"
            elif re.search(r"чесноч|фокачч|чиабатт|багет|булочк", name_n):
                sub = "garlic_bread"
            else:
                sub = "rye_bread"

        # 9. Добавки (в шаурмичных и блинных)
        elif sec_n == "добавки":
            if re.search(r"соус|кетчуп|майонез|горчиц|сметан", name_n):
                role = "sauce_cream" if "сметан" in name_n else "sauce_savory"
                sub = "sauce_garlic" if "чесноч" in name_n else ("sauce_cheese" if "сырн" in name_n else ("sauce_bbq" if "барбекю" in name_n else "sauce_universal"))
            elif re.search(r"джем|сгущен|шоколад", name_n):
                role, sub = "sauce_sweet", "sweet_dip"
            else:
                role, sub = "addon_mod", "topping_extra"

        # 10. Соусы
        elif (
            (sec_n in ("соусы", "соус", "соуса", "соус к бортику", "соуса в соуснике")
             and not re.search(r"\bсалат\b|\bчука\b", name_n))
            or (sec_n in ("топпинги", "дополнительно", "японский гарнир", "гарниры")
                and re.search(r"соус|кетчуп|майонез|горчиц|барбекю|терияки|унаги|спайси|шрирач|чили|орехов|кунжут|сырн|чесноч|тартар|цезар|ранч|сацебел|аджик|ткемал|наршараб|васаби|имбир|соев|бруснич|кимчи|манго-маракуй|тейсти", name_n)
                and not re.search(r"салат|чука|суп|палочк|фри|дольк|наггетс|крыл|стрипс|кревет|ролл|картофел", name_n)
                and price <= 7.0)
            or (re.search(r"^соус\b|^кетчуп$|^майонез|^горчиц|^аджик|^сацебел|^ткемал|^наршараб|^чатни|^райта|^тартар$", name_n) and price <= 7.0)
        ):
            role = "sauce_savory"
            if sec_n == "соус к бортику":
                cuisine = "it"
            elif re.search(r"унаги|терияки|орехов|кунжут|спайси|шрирач|кимчи|устрич|азиат|васаби|поке", name_n):
                cuisine = "jp" if archetype in ("sushi", "multi_sushi_pizza", "european_bistro") else cuisine
                sub = "sauce_asian"
            elif re.search(r"сацебел|аджик|ткемал|наршараб|гранат|мацони", name_n):
                cuisine = "ge"
                sub = "sauce_caucasian"
            elif re.search(r"чатни|райта|карри|тамаринд|мятн", name_n) and archetype == "indian":
                cuisine = "in"
                sub = "sauce_indian"
            elif re.search(r"чесноч|ранч|цезар|тартар|белый", name_n):
                sub = "sauce_garlic"
            elif re.search(r"сырн|пармез|блю\s*чиз", name_n):
                sub = "sauce_cheese"
            elif re.search(r"барбекю|bbq", name_n):
                sub = "sauce_bbq"
            elif re.search(r"сладк\w*\s+чили|свит\s+чили|кисло[\s-]*сладк|медов|бруснич|манго", name_n):
                sub = "sauce_sweet_chili"
            elif re.search(r"кетчуп|томат", name_n):
                sub = "sauce_ketchup"
            elif re.search(r"остр|халапеньо|чили", name_n):
                sub = "sauce_spicy"
            else:
                sub = "sauce_universal"

        # 11. Напитки (горячие и холодные — включая Моккачино / Мокко / Макиато / Глясе, строго исключая газировки/воду/соки из горячих!)
        elif (
            any(w in sec_n for w in ["напитк", "соки", "морсы", "кофе", "коктейл", "бабл-ти", "бабл ти"])
            or (re.search(r"\b(кока[\s-]*кол|coca|пепси|pepsi|фанта|fanta|спрайт|sprite|7up|миринд|швепс|schweppes|бонакв|bonaqua|дарид|боржоми|borjomi|натахтар|казбег|вода\s+|морс\b|квас\b|компот\b|айран\b|лимонад\b|бабл[\s-]*ти|сок\s+|американо|капучино|моккач\w*|мокко|латте|эспрессо|флэт\s*уайт|раф\b|макиато|глясе|чай\s+|какао|горяч\w*\s+напиток|молочн\w*\s+коктейл|милкшейк)", name_n)
                and not re.search(r"торт|пирог|пицц|ролл|сет|комбо|суп|салат|блин|сырник|чизкейк|моти|десерт|бургер|шаурм|маринад|соус", name_n))
        ):
            if (
                "горячие напитки" in sec_n
                or sec_n == "кофе"
                or re.search(r"американо|капучино|моккач\w*|мокко|латте|эспрессо|флэт\s*уайт|раф\b|макиато|глясе|какао|горяч\w*\s+(напиток|шоколад)|^чай\b|чай\s+(черн|зелен|фрукт|имбир|облепих|травян|мята|клюкв)", name_n)
            ) and not re.search(r"айс|ice|холодн|бабл|фраппе|тоник|лимонад|коктейл|вода|бонакв|bonaqua|дарид|аква|кола|кока|пепси|фанта|спрайт|\bсок\b|рич|добрый|морс|компот|квас|пиво|энерг|газирован", name_n):
                role = "drink_hot"
                sub = "drink_tea" if ("чай" in name_n or "облепих" in name_n) else "drink_coffee"
            else:
                role = "drink_cold"
                if re.search(r"бабл|bubble", name_n):
                    sub = "drink_bubble"
                elif re.search(r"коктейл|милкшейк|шейк|фраппе", name_n):
                    sub = "drink_milkshake"
                elif re.search(r"морс|компот|квас", name_n):
                    sub = "drink_mors"
                elif re.search(r"вода|бонакв|bonaqua|дарид|аква\s*минер|фрост|аура|aura|святой\s+источ|боржоми|borjomi|набеглав", name_n):
                    sub = "drink_water"
                elif re.search(r"сок|rich|рич|добрый|фреш|смузи", name_n):
                    sub = "drink_juice"
                elif re.search(r"тархун|дюшес|лимонад|натахтар|казбег|байкал|айран|тан\b", name_n):
                    sub = "drink_lemonade"
                else:
                    sub = "drink_cola"

        # 12. Десерты (строго исключаем мясо/птицу/рыбу, печень, кисло-сладкое, трюфельные пасты/айоли, солёные сырники/вафли и хлеб!)
        elif (
            not (RE_MEAT.search(name_n) or RE_POULTRY.search(name_n) or RE_FISH.search(name_n))
            and not re.search(r"кисло[\s-]*сладк|солен|омлет|батат\s+фри|айоли|паштет|брускетт|картофельн\w*\s+вафл|печень\b|печени\b|печенью\b", name_n)
            and (
                (any(w in sec_n for w in ["десерт", "сладк", "сырники", "моти", "торты", "пирожки сладкие"])
                 and not re.search(r"^хлеб\b|с\s+куриц|с\s+гриб|с\s+мяс|с\s+говядин|с\s+ветчин|с\s+лосос|с\s+сыром\s+и\s+ветч", name_n))
                or (RE_SWEET_WORDS.search(name_n)
                    and not re.search(r"пицц|шаурм|бургер|салат|суп|во[кк]|лапш|куриц|курочк|свинин|говядин|лосос|кревет|утк|бекон|ветчин|колбас|соус|бабл|чай|кофе|лимонад|коктейл|сок|морс|ролл\s+с\s+(лосос|кревет|угр|краб|тунц|куриц)|маки|гунк|нигир|боул|поке", name_n))
            )
        ):
            role = "dessert"
            if re.search(r"блин|оладь|сырник|вафл", name_n):
                sub = "bliny_sweet"
            elif re.search(r"торт|чизкейк|тирамису|наполеон|медовик|брауни", name_n):
                sub = "dessert_cake"
            elif re.search(r"моти", name_n):
                sub = "dessert_mochi"
            elif re.search(r"пончик|синнабон|байтс|крем-ролл|пирожок|маффин|круассан|штрудел|сметанник|пахлав|гулаб", name_n):
                sub = "dessert_pastry"
            else:
                sub = "dessert_other"

        # 13. Супы (исключаем домстеры, чизи паи, салаты, сэндвичи, мидии и стейки с соусом том-ям/мисо!)
        elif (
            (any(w in sec_n for w in ["суп", "рамен"]) and not re.search(r"лапша\s+быстрого", name_n))
            or (re.search(r"\b(суп\w*|борщ|солянк|харчо|шурп|лагман|мастав|уха\b|окрошк|холодник|бульон|рамен|том[\s-]*ям|том[\s-]*кха|мисо|фо[\s-]*бо|крем[\s-]*суп|гаспач|минестроне|щи\b|рассольник)", name_n)
                and not re.search(r"паста\s+«?том\s*ям|домстер|чизи\s*пай|салат|круассан|сэндвич|мидии|стейк|шаурм|бургер|донер|пицц|ролл|комбо|сет\b|набор\b|соус\w*\s+«?(?:том|мисо)|в\s+соусе\s+«?том", name_n))
        ):
            role = "soup"
            if re.search(r"рамен|мисо", name_n):
                sub, cuisine = "ramen_miso", "jp"
            elif re.search(r"том[\s-]*ям|том[\s-]*кха|фо[\s-]*бо|гэда|нори", name_n):
                sub, cuisine = "tomyum_asian", "as"
            elif re.search(r"борщ|солянк|холодник|окрошк|щи\b|рассольник|грибн|уха|фасолев", name_n):
                sub, cuisine = "borscht_home", "by"
            elif re.search(r"харчо|шурп|лагман|мастав|пити|бозбаш", name_n):
                sub, cuisine = "kharcho_east", "ge"
            else:
                sub = "soup_cream"

        # 14. Салаты (включая Чука, но НЕ гункан чука и НЕ фри/наггетсы/сырные палочки/брускетты!)
        elif (
            (any(w in sec_n for w in ["салат"]) and "боул" not in sec_n and "поке" not in sec_n and "закуск" not in sec_n
             and not re.search(r"фри\b|наггетс|сырн\w*\s+палоч|крыл|стрипс|кольц|брускетт", name_n))
            or (re.search(r"\bсалат\b|^чука\b|цезар|греческ|коул[\s-]*слоу|винегрет|оливье|капрезе|табуле|чичук|ачичук|тбилиси", name_n)
                and not re.search(r"маки|гунка|нигир|пицц|шаурм|бургер|ролл|блин|сэндвич|круассан|пирог|соус|брускетт", name_n))
        ):
            role = "salad"
            if re.search(r"чука|хияши|вакам|токийск|хару", name_n):
                sub, cuisine = "chuka", "jp"
            elif re.search(r"грузин|чичук|ачичук|тбилиси|свеж|овощ|греческ|коул|капуст|помидор|огурц", name_n):
                sub = "salad_fresh"
            else:
                sub = "salad_hearty"

        # 15. Комбо и наборы
        elif (
            sec_n in ("комбо", "комбо-наборы", "комплекс", "ланчи", "ланч-боксы", "обеденные сеты", "пивное комбо", "набор", "бокс", "боксы")
            or (re.search(r"\bкомбо\b|комплексн|ланч[\s-]*бокс|бенто[\s-]*сет|kids\s*box|детское\s+комбо|сет\s+«?4в1", name_n)
                and archetype not in ("sushi",))
        ):
            if archetype == "bakery_pancakes" and slug == "pon_pushkavtb":
                role, sub = "dessert", "donut_box"
            else:
                role, sub = "main", "combo"

        # 16. Суши-сеты
        elif (
            (archetype in ("sushi", "multi_sushi_pizza") and any(w in sec_n for w in ["сет", "набор"]))
            or re.search(r"^сет\b|суши[\s-]*сет|микс[\s-]*сет|набор\s+ролл", name_n)
        ) and not re.search(r"пивн|закус|брускет|бургер|детск|шашлык|обеден", name_n):
            role, sub, cuisine = "main", "sushi_set", "jp"

        # 17. Роллы, суши, нигири, гунканы, онигири
        elif (
            (any(w in sec_n for w in ["ролл", "урамаки", "маки", "татаки", "гунк", "нигир", "суши", "темпур", "запечен", "с лососем", "с угр", "с креветк", "с крабом", "онигир"])
             and slug not in ("burgerking", "tsypavitebsk", "pchela")
             and "шаурм" not in sec_n and "бургер-ролл" not in sec_n)
            or (re.search(r"\b(ролл\w*|филадельф|калифорн|канада\b|маки\b|урамаки|татаки|темпур|гунка|нигир|онигир|суши[\s-]*бургер|суши[\s-]*дог|суширрито|суши[\s-]*болл|сяке\b|унаги\b|дракон\b|бонито)", name_n)
                and not re.search(r"крем[\s-]*ролл|спринг[\s-]*ролл|роллини|фиш\s+ролл|шримп\s+ролл|смоки[\s-]*ролл|шавоппер|чикен\s+ролл|цезарь\s+ролл|биф\s+ролл|шаурм|пицц|бургер|кревет\w*\s+в\s+темпур", name_n))
        ):
            role, cuisine = "main", "jp"
            if re.search(r"запеч|темпур|горяч|тепл|тёпл|татаки|жарен|хот\b|hot\b", sec_n + " " + name_n):
                sub = "roll_hot"
            elif re.search(r"нигир|гунк|онигир|^суши\b", sec_n + " " + name_n):
                sub = "sushi_nigiri"
            else:
                sub = "roll_cold"

        # 18. Поке и боулы
        elif "поке" in sec_n or "боул" in sec_n or re.search(r"\bпоке\b|\bбоул\b", name_n):
            role, sub, cuisine = "main", "poke_bowl", "jp"

        # 19. Пицца / кальцоне / пидэ (проверяем ДО карри/вок, чтобы пицца «Чикен Карри» не ушла в индийское карри!)
        elif (
            (any(w in sec_n for w in ["пицц", "кальцоне", "пидэ", "от шефа"])
             and (slug != "dominos_pizza" or sec_n in ("пиццы", "от шефа")))
            or re.search(r"\b(пицц|пиццет|кальцоне|пидэ|маргарита|пепперони|четыре\s+сыра|4\s*сыра|5\s*сыров|гавайская|диавола|дьябола|кватро|капричоза)", name_n)
        ) and not re.search(r"чебурек[\s-]*пицц|бургер|ролл|салат|соус|комбо|сет", name_n):
            role, sub, cuisine = "main", "pizza", "it"

        # 20. WOK / лапша / карри / пибимпап
        elif (
            any(w in sec_n for w in ["wok", "вок", "лапш", "пибимпап", "стир-фрай", "карри"])
            or re.search(r"\b(wok\b|вок\b|пад\s*тай|pad\s*thai|удон|соба\b|фунчоз|рамен\s+жарен|пибимпап|стир[\s-]*фрай|жареный\s+рис|рис\s+с\s+кимчи|карри|масала|тикка|бирьяни|виндалу|корма\b)", name_n)
        ):
            role = "main"
            if archetype == "indian" or re.search(r"карри|масала|тикка|бирьяни|корма|дал\b|панир|палак", name_n):
                sub, cuisine = "curry", "in"
            else:
                sub, cuisine = "wok_noodle", "as"

        # 21. Паста
        elif "паст" in sec_n or re.search(r"\b(паста|карбонар|болоньез|тальятелл|фетучин|пенне|спагетти|лазанья|ризотто|равиоли)", name_n):
            role, sub, cuisine = "main", "pasta", "it"

        # 22. Блины несладкие (проверяем ДО закусок, чтобы «Блинчики с говядиной» в Domino's получили сметану!)
        elif re.search(r"\bблинчик|\bблины\b|\bблин\b", name_n) and not re.search(r"хот[\s-]*дог", name_n):
            role, sub, cuisine = "main", "bliny_savory", "by"

        # 23. Гарниры (картофель фри, пюре, дольки, рис, гречка, овощи гриль, батат)
        elif (
            (sec_n in ("гарниры", "гарнир", "картофель", "овощи, гарниры", "овощи")
             and archetype not in ("sushi",))
            or (re.search(r"^(?:картофел|картошк|батат)\w*\s+(?:фри|по[\s-]*деревенск|дольк|пюре|отварн|запечен|бэби|кинг\s+фри)|^пюре\b|^гречк|^рис(?:\s|$)|^овощи[\s-]*(?:на\s+)?гриль|^овощи\s+печен|^фасоль\s+(?:стручков|спаржев)|^брокколи|^кукурузн\w*\s+полент|^крискат|^цветная\s+капуста|^луковые\s+кольца", name_n)
                and not re.search(r"с\s+мясом|с\s+куриц|с\s+говядин|с\s+беконом|букет|комбо|сет|бокс|шаурм|бургер|драник", name_n))
        ):
            role = "side"
            if re.search(r"фри|дольк|крискат|батат|кольца|по-деревенск", name_n):
                sub = "fries"
            elif re.search(r"овощ|брокколи|фасол|капуст|шампиньон", name_n):
                sub = "veg_side"
            elif re.search(r"\bрис\b", name_n):
                sub = "rice"
            else:
                sub = "potato_side"

        # 24. Закуски и стартеры
        elif (
            any(w in sec_n for w in ["закуск", "снеки", "стартер", "фритюр", "гёдза", "брускетт", "пивная рубрика", "спринг-роллы", "креветки", "чикен дип"])
            or re.search(r"\b(наггетс|стрипс|крыл\w*|сырн\w*\s+палоч|лососев\w*\s+палоч|луков\w*\s+кольц|гёдза|гедза|эдамаме|битые\s+огурц|кимчи|спринг[\s-]*ролл|брускетт|гренк|начос|чипсы|кальмар\w*\s+в\s+кляр|креветк\w*\s+(?:в\s+темпур|в\s+кляр|темпур)|попкорн|сыр\s+фри|камамбер|тартар|карпаччо|антипасти|сырн\w*\s+тарелк|мясн\w*\s+тарелк|ассорти\s+закус|пхали|рулетик\w*\s+из\s+баклаж|самоса|пакора|цыбрик|роллини)", name_n)
        ) and not re.search(r"шаурм|бургер|пицц|суп|борщ|шашлык|стейк|ланч[\s-]*бокс|комбо|сет\b", name_n):
            role = "starter"
            if re.search(r"гёдза|гедза|эдамаме|битые\s+огурц|кимчи|спринг|кревет.*(?:темпур|кляр)|карааге|креветочн\w*\s+чипс", name_n):
                sub, cuisine = "asian_starter", "jp" if archetype in ("sushi", "multi_sushi_pizza") else "as"
            elif re.search(r"наггетс|стрипс|попкорн|чикен", name_n):
                sub = "chicken_snack"
            elif re.search(r"крыл", name_n):
                sub = "wings"
            elif re.search(r"сырн\w*\s+палоч|лососев\w*\s+палоч|сыр\s+фри|кольц|гренк|начос|чипс|цыбрик", name_n):
                sub = "fried_snack"
            elif re.search(r"брускетт|тартар|карпаччо|пхали|баклаж|тарелк|нарезк", name_n):
                sub = "cold_starter"
            else:
                sub = "hot_starter"

        # 25. Основные блюда
        else:
            role = "main"
            if any(w in sec_n for w in ["шаурм", "донер", "бурум", "пита", "тортиль", "шаверм"]) or re.search(r"\b(шаурм|шаверм|донер|бурум|кебаб\s+в\s+лаваш|шавоппер|гирос)", name_n):
                sub, cuisine = "shawarma", "ff"
            elif any(w in sec_n for w in ["бургер", "хот-дог", "ход-дог", "сэндвич", "панини", "буррито", "буритто", "чимичанг", "street-food", "фастфуд"]) or re.search(r"\b(бургер|чизбургер|гамбургер|воппер|ангус|биг\s+кинг|хот[\s-]*дог|френч[\s-]*дог|сэндвич|панини|буррито|чимичанг|кесадиль|тако\b|смоки[\s-]*ролл|фиш\s+ролл|шримп\s+ролл)", name_n):
                sub = "burger" if re.search(r"бургер|воппер|ангус|биг\s+кинг|чикен\s+пармезан", name_n) or "бургер" in sec_n else "hotdog_sandwich"
                cuisine = "ff"
            elif "хинкал" in sec_n or "хинкал" in name_n:
                sub, cuisine = "khinkali", "ge"
            elif "хачапур" in sec_n or "хачапур" in name_n or "кубдари" in name_n:
                sub, cuisine = "khachapuri", "ge"
            elif any(w in sec_n for w in ["шашлык", "мангал", "гриль", "хоспер", "рёбр", "ребр", "стейк", "барбекю"]) or re.search(r"\b(шашлык|люля|стейк|рёбр|ребр|оджахури|чашушули|чкмерули|долма|говурма|кюфта)", name_n):
                sub = "grill_shashlik"
                if archetype in ("georgian_caucasian", "uzbek_plov") or "грузин" in sec_n or "азербайдж" in sec_n:
                    cuisine = "ge"
                elif archetype == "asian_pan":
                    cuisine = "as"
            elif "плов" in sec_n or "плов" in name_n:
                sub, cuisine = "plov", "ge"
            elif "драник" in sec_n or "драник" in name_n or "бульба" in sec_n or "колдун" in name_n or "мачанк" in name_n:
                sub, cuisine = "draniki", "by"
            elif any(w in sec_n for w in ["пельмен", "вареник"]) or re.search(r"\b(пельмен|вареник|цзяоцзы|манты)", name_n):
                sub = "pelmeni_vareniki"
                cuisine = "as" if "цзяоцзы" in name_n else "by"
            elif any(w in sec_n for w in ["чебурек", "пирож", "пирог", "выпечк", "слойк", "багет"]) or re.search(r"\b(чебурек|пирог|пирожок|самса|беляш|смаженк|сосиска\s+в\s+тесте)", name_n):
                sub = "cheburek_pie"
                cuisine = "ge" if "хачапур" in name_n else "by"
            elif any(w in sec_n for w in ["завтрак", "бранч"]):
                sub = "breakfast"
            elif any(w in sec_n for w in ["детск", "детям"]):
                sub = "kids"
            elif any(w in sec_n for w in ["рыб"]) or RE_FISH.search(name_n):
                sub = "hot_fish"
            elif RE_MEAT.search(name_n) or RE_POULTRY.search(name_n):
                sub = "hot_meat"
            else:
                sub = "hot_other"

    # В multi-cuisine уточняем кухню из названия раздела (Royal и др.)
    if "грузин" in sec_n or "азербайдж" in sec_n:
        cuisine = "ge"
    elif "белорус" in sec_n:
        cuisine = "by"
    elif "японск" in sec_n and role not in ("drink_cold", "drink_hot", "dessert"):
        cuisine = "jp"

    # ── C. ДИЕТА (meat / poultry / fish / vegan / veg / neutral) ─────────────
    # Важно: картофель фри / рис / обычный хлеб / соусы = neutral (их заказывают и мясоеды, и вегетарианцы!),
    # а ЯВНО веганские/вегетарианские блюда (Веган меню, Вегетарианская шаурма, Маргарита, панир, тофу) = vegan / veg!
    if role in ("service_kit", "service_condiment", "service_cutlery", "service_exclude", "drink_cold", "drink_hot", "bread", "side", "flower_gift", "plant", "gift_extra", "shop_coffee", "shop_tea", "shop_syrup", "shop_gear", "groc_drink"):
        diet = "neutral"
    elif "веган" in sec_n or "веган" in name_n:
        diet = "vegan"
    elif "вегетариан" in sec_n or "veg" in tags or "вегетариан" in name_n:
        diet = "veg"
    elif RE_FISH.search(name_n) and not re.search(r"свинин|говядин|баранин|телятин|бекон|ветчин|колбас|куриц|курин|курочк", name_n):
        diet = "fish"
    elif RE_MEAT.search(name_n):
        diet = "meat"
    elif RE_FISH.search(name_n):
        diet = "fish"
    elif RE_POULTRY.search(name_n):
        diet = "poultry"
    elif RE_MEAT.search(desc_n) and role not in ("dessert", "sauce_savory", "sauce_cream", "sauce_sweet"):
        diet = "meat"
    elif RE_FISH.search(desc_n) and role not in ("dessert", "sauce_savory", "sauce_cream", "sauce_sweet"):
        diet = "fish"
    elif RE_POULTRY.search(desc_n) and role not in ("dessert", "sauce_savory", "sauce_cream", "sauce_sweet"):
        diet = "poultry"
    elif role == "sauce_savory":
        diet = "fish" if re.search(r"устрич|анчоус|рыбн", full_n) else "neutral"
    elif RE_STRICT_VEG.search(name_n):
        diet = "veg"
    else:
        diet = "neutral"

    # ── D. ТЕМПЕРАТУРА, ВКУС, МАСШТАБ, ПОВОД ─────────────────────────────────
    if role in ("drink_cold", "groc_drink", "groc_icecream", "salad"):
        temp = "cold"
    elif role in ("drink_hot", "soup", "side") or sub in ("roll_hot", "pizza", "burger", "shawarma", "grill_shashlik", "khinkali", "khachapuri", "draniki", "pelmeni_vareniki", "cheburek_pie", "pasta", "wok_noodle", "curry", "plov", "hot_meat", "hot_fish", "wings", "chicken_snack", "fried_snack", "hot_starter"):
        temp = "hot"
    elif sub in ("roll_cold", "sushi_nigiri", "poke_bowl", "cold_starter", "cater_cold_box", "smoked_cold"):
        temp = "cold"
    else:
        temp = "room"

    is_spicy = bool(d.get("hot")) or bool(RE_SPICY.search(name_n)) or ("халапеньо" in desc_n) or ("чили" in desc_n)
    if role in ("dessert", "sauce_sweet", "shop_choco", "groc_icecream") or sub in ("bliny_sweet", "bubble_creamy", "donut_box", "sweet_box", "dairy_sweet"):
        taste = "sweet"
    elif is_spicy:
        taste = "spicy"
    elif role == "salad" or sub in ("chuka", "salad_fresh", "poke_bowl", "veg_side", "cater_fruit", "fruit", "salad_veggie", "bubble_fruit"):
        taste = "fresh"
    elif sub in ("fries", "wings", "chicken_snack", "fried_snack", "cheburek_pie", "smoked_hot", "smoked_cold", "smoked_sausage", "burger", "shawarma", "pizza"):
        taste = "salty"
    elif re.search(r"сыр|сливоч|филадельф|карбонар|крем|майонез|бекон", name_n):
        taste = "creamy"
    else:
        taste = "savory"

    # Масштаб порции (mini / solo / share) — включая «Кинг Букет» и «Биг Чикен бокс»!
    if role in ("service_kit", "service_condiment", "service_cutlery", "sauce_savory", "sauce_cream", "sauce_sweet", "addon_mod"):
        scale = "mini"
    elif (
        sub in ("sushi_set", "cater_set", "cater_kids_set", "donut_box")
        or re.search(r"кинг\s+букет|биг\s+чикен\s+бокс|на\s+(дво|тро|компан|5|10|15|20|25|30)|\bxxl\b|большой\s+микс|комбо.*дво|комбо.*тро|сет\s+№|сет\s+\d|1[.,]5\s*л|2\s*л|\b1\s*л\b|1000\s*мл|43\s*см|36\s*см|\bпирог\b", name_n + " " + wt.lower())
        or (sub == "pizza" and price >= 25.0)
        or (role == "main" and price >= max(35.0, rest_median_price * 2.0) and archetype not in ("flowers_gifts", "desserts_sweets", "catering"))
    ):
        scale = "share"
    else:
        scale = "solo"

    # Повод / тема (Baymard Rule #4)
    if any(w in sec_n for w in ["детск", "детям", "kids"]) or re.search(r"\bдетск|\bkids\b", name_n):
        occasion = "kids"
    elif any(w in sec_n for w in ["завтрак", "бранч"]) or sub == "breakfast":
        occasion = "breakfast"
    elif any(w in sec_n for w in ["пивн", "к пиву"]) or re.search(r"к\s+пиву|пивн", name_n):
        occasion = "beer"
    elif re.search(r"23\s*феврал|мужик|мужск|джент|самому\s+сильн|лучшему", name_n + " " + sec_n):
        occasion = "male"
    elif re.search(r"8\s*март|тюльпан|для\s+тебя|цветоч|розов|сердц", name_n + " " + sec_n):
        occasion = "female"
    else:
        occasion = "everyday"

    contains = parse_contains(name_n, desc_n, sec_n)
    flavor_fam = detect_flavor_family(name_n, role, sub)

    has_pic = bool(d.get("pic"))
    is_pop = bool(d.get("pop")) or ("hit" in tags)
    is_sale = bool(d.get("sale"))
    rating = float(d.get("rating") or 0)
    votes = int(d.get("votes") or 0)
    has_opts = bool(d.get("sizes"))
    is_plain_water = (
        role == "drink_cold"
        and sub == "drink_water"
        and not re.search(r"боржоми|borjomi|набеглав|саирме", name_n)
    )

    qual = 1.0
    if has_pic:
        qual *= 1.06
    elif role not in ("service_kit", "service_condiment", "service_cutlery", "bread"):
        qual *= 0.86
    if is_pop:
        qual *= 1.12
    if is_sale:
        qual *= 1.08
    # Плавная популярность по реальным голосам clever.by (105/127 заведений имеют реальные votes!)
    if votes > 0:
        qual *= 1.0 + min(0.22, 0.055 * math.log1p(votes))
    if votes >= 3:
        bayes = (rating * votes + 4.5 * 5) / (votes + 5)
        if bayes >= 4.75:
            qual *= 1.06
        elif bayes < 4.0:
            qual *= 0.84

    # Мягкий tie-breaker для 1-tap: выбор размера пиццы или 0,5/1 л Колы не должен проигрывать Бонакве!
    friction = 0.98 if has_opts else 1.02

    return {
        "id": did,
        "name": name,
        "name_n": name_n,
        "base_name": norm_base_name(name),
        "desc_n": desc_n,
        "sec_n": sec_n,
        "price": price,
        "role": role,
        "sub": sub,
        "cuisine": cuisine,
        "diet": diet,
        "temp": temp,
        "taste": taste,
        "scale": scale,
        "occasion": occasion,
        "contains": contains,
        "fam": flavor_fam,
        "qual": qual,
        "friction": friction,
        "has_pic": has_pic,
        "is_pop": is_pop,
        "is_sale": is_sale,
        "has_opts": has_opts,
        "votes": votes,
        "is_plain_water": is_plain_water,
    }


# ═══════════════════════════════════════════════════════════════════════════════
# 4. МАТРИЦА ВЕРОЯТНОСТЕЙ, КУЛИНАРНЫЕ ПАРЫ И ЖЁСТКИЕ ФИЛЬТРЫ
# ═══════════════════════════════════════════════════════════════════════════════

BASE_ROLE_MATRIX = {
    ("main", "service_kit"): (1.06, "S", "sk"),
    ("main", "service_condiment"): (0.98, "S", "sc"),
    ("main", "service_cutlery"): (0.84, "S", "ct"),
    ("main", "sauce_savory"): (0.80, "C", "dp"),
    ("main", "sauce_cream"): (0.88, "C", "cr"),
    ("main", "sauce_sweet"): (0.76, "C", "sw"),
    ("main", "addon_mod"): (0.72, "U", "ad"),
    ("main", "bread"): (0.76, "A", "br"),
    ("main", "drink_cold"): (0.84, "B", "dr"),
    ("main", "drink_hot"): (0.44, "B", "hc"),
    ("main", "side"): (0.80, "A", "sd"),
    ("main", "starter"): (0.72, "A", "st"),
    ("main", "salad"): (0.69, "A", "sl"),
    ("main", "soup"): (0.64, "M", "sp"),
    ("main", "dessert"): (0.64, "D", "ds"),
    ("main", "main"): (0.44, "P", "fc"),

    ("soup", "bread"): (0.90, "A", "br"),
    ("soup", "sauce_cream"): (0.92, "C", "cr"),
    ("soup", "service_cutlery"): (0.84, "S", "ct"),
    ("soup", "main"): (0.82, "M", "mc"),
    ("soup", "salad"): (0.74, "A", "sl"),
    ("soup", "starter"): (0.76, "A", "st"),
    ("soup", "drink_cold"): (0.68, "B", "dr"),
    ("soup", "drink_hot"): (0.44, "B", "hc"),
    ("soup", "side"): (0.50, "A", "sd"),
    ("soup", "dessert"): (0.58, "D", "ds"),
    ("soup", "sauce_savory"): (0.44, "C", "dp"),

    ("salad", "main"): (0.84, "M", "mc"),
    ("salad", "soup"): (0.78, "M", "sp"),
    ("salad", "bread"): (0.74, "A", "br"),
    ("salad", "drink_cold"): (0.76, "B", "dr"),
    ("salad", "drink_hot"): (0.50, "B", "hc"),
    ("salad", "starter"): (0.66, "A", "st"),
    ("salad", "service_cutlery"): (0.76, "S", "ct"),
    ("salad", "dessert"): (0.62, "D", "ds"),
    ("salad", "sauce_savory"): (0.50, "C", "dp"),
    ("salad", "side"): (0.54, "A", "sd"),

    ("starter", "sauce_savory"): (0.86, "C", "dp"),
    ("starter", "drink_cold"): (0.84, "B", "dr"),
    ("starter", "main"): (0.82, "M", "mc"),
    ("starter", "side"): (0.72, "A", "sd"),
    ("starter", "salad"): (0.64, "A", "sl"),
    ("starter", "soup"): (0.62, "M", "sp"),
    ("starter", "bread"): (0.62, "A", "br"),
    ("starter", "dessert"): (0.56, "D", "ds"),
    ("starter", "starter"): (0.50, "P", "fc"),
    ("starter", "service_kit"): (0.76, "S", "sk"),
    ("starter", "service_condiment"): (0.72, "S", "sc"),
    ("starter", "service_cutlery"): (0.72, "S", "ct"),
    ("starter", "addon_mod"): (0.68, "U", "ad"),

    ("side", "sauce_savory"): (0.88, "C", "dp"),
    ("side", "addon_mod"): (0.82, "U", "ad"),
    ("side", "main"): (0.86, "M", "mc"),
    ("side", "drink_cold"): (0.80, "B", "dr"),
    ("side", "starter"): (0.74, "A", "st"),
    ("side", "salad"): (0.70, "A", "sl"),
    ("side", "soup"): (0.64, "M", "sp"),
    ("side", "service_cutlery"): (0.72, "S", "ct"),
    ("side", "dessert"): (0.54, "D", "ds"),
    ("side", "bread"): (0.54, "A", "br"),

    ("dessert", "main"): (0.90, "M", "mc"),
    ("dessert", "drink_hot"): (0.88, "B", "hc"),
    ("dessert", "drink_cold"): (0.76, "B", "dr"),
    ("dessert", "starter"): (0.72, "A", "st"),
    ("dessert", "side"): (0.68, "A", "sd"),
    ("dessert", "sauce_cream"): (0.68, "C", "cr"),
    ("dessert", "dessert"): (0.64, "P", "fc"),
    ("dessert", "sauce_sweet"): (0.62, "C", "sw"),
    ("dessert", "gift_extra"): (0.84, "G", "gf"),

    ("drink_hot", "dessert"): (0.90, "D", "ds"),
    ("drink_hot", "main"): (0.82, "M", "mc"),
    ("drink_hot", "starter"): (0.68, "A", "st"),
    ("drink_hot", "side"): (0.58, "A", "sd"),
    ("drink_hot", "salad"): (0.54, "A", "sl"),
    ("drink_hot", "drink_cold"): (0.36, "B", "dr"),

    ("drink_cold", "main"): (0.88, "M", "mc"),
    ("drink_cold", "starter"): (0.78, "A", "st"),
    ("drink_cold", "side"): (0.74, "A", "sd"),
    ("drink_cold", "dessert"): (0.70, "D", "ds"),
    ("drink_cold", "salad"): (0.62, "A", "sl"),
    ("drink_cold", "drink_cold"): (0.46, "P", "fc"),

    ("bread", "soup"): (0.84, "M", "sp"),
    ("bread", "main"): (0.86, "M", "mc"),
    ("bread", "sauce_savory"): (0.74, "C", "dp"),
    ("bread", "salad"): (0.70, "A", "sl"),
    ("bread", "drink_cold"): (0.68, "B", "dr"),
    ("sauce_savory", "main"): (0.88, "M", "mc"),
    ("sauce_savory", "starter"): (0.82, "A", "st"),
    ("sauce_savory", "side"): (0.80, "A", "sd"),
    ("sauce_savory", "drink_cold"): (0.68, "B", "dr"),
    ("sauce_cream", "main"): (0.88, "M", "mc"),
    ("sauce_cream", "soup"): (0.82, "M", "sp"),
    ("sauce_cream", "dessert"): (0.72, "D", "ds"),
    ("sauce_sweet", "dessert"): (0.88, "D", "ds"),
    ("sauce_sweet", "main"): (0.74, "M", "mc"),
    ("sauce_sweet", "drink_hot"): (0.76, "B", "hc"),
    ("addon_mod", "main"): (0.88, "M", "mc"),
    ("addon_mod", "side"): (0.78, "A", "sd"),
    ("addon_mod", "drink_cold"): (0.72, "B", "dr"),
    ("service_kit", "main"): (0.90, "M", "mc"),
    ("service_kit", "drink_cold"): (0.72, "B", "dr"),
    ("service_kit", "starter"): (0.70, "A", "st"),
    ("service_condiment", "main"): (0.90, "M", "mc"),
    ("service_condiment", "service_condiment"): (0.88, "S", "sc"),
    ("service_condiment", "service_cutlery"): (0.78, "S", "ct"),
    ("service_condiment", "drink_cold"): (0.68, "B", "dr"),
    ("service_cutlery", "main"): (0.88, "M", "mc"),
    ("service_cutlery", "soup"): (0.82, "M", "sp"),
    ("service_cutlery", "salad"): (0.74, "A", "sl"),
    ("service_cutlery", "drink_cold"): (0.68, "B", "dr"),

    ("flower_gift", "gift_extra"): (0.92, "G", "gf"),
    ("flower_gift", "dessert"): (0.82, "D", "ds"),
    ("flower_gift", "flower_gift"): (0.68, "G", "gf"),
    ("flower_gift", "plant"): (0.60, "G", "gf"),
    ("plant", "gift_extra"): (0.84, "G", "gf"),
    ("plant", "flower_gift"): (0.72, "G", "gf"),
    ("plant", "plant"): (0.62, "P", "fc"),
    ("gift_extra", "flower_gift"): (0.88, "G", "gf"),
    ("gift_extra", "dessert"): (0.84, "D", "ds"),
    ("gift_extra", "plant"): (0.68, "G", "gf"),

    ("shop_coffee", "shop_syrup"): (0.88, "C", "cf"),
    ("shop_coffee", "shop_choco"): (0.89, "D", "cf"),
    ("shop_coffee", "shop_gear"): (0.68, "U", "cf"),
    ("shop_coffee", "shop_tea"): (0.58, "P", "cf"),
    ("shop_coffee", "shop_coffee"): (0.48, "P", "fc"),
    ("shop_tea", "shop_choco"): (0.90, "D", "cf"),
    ("shop_tea", "shop_syrup"): (0.68, "C", "cf"),
    ("shop_tea", "shop_coffee"): (0.62, "P", "cf"),
    ("shop_tea", "shop_gear"): (0.58, "U", "cf"),
    ("shop_tea", "shop_tea"): (0.54, "P", "fc"),
    ("shop_syrup", "shop_coffee"): (0.92, "M", "cf"),
    ("shop_syrup", "shop_tea"): (0.70, "M", "cf"),
    ("shop_syrup", "shop_choco"): (0.76, "D", "cf"),
    ("shop_syrup", "shop_gear"): (0.62, "U", "cf"),
    ("shop_choco", "shop_coffee"): (0.88, "B", "cf"),
    ("shop_choco", "shop_tea"): (0.86, "B", "cf"),
    ("shop_choco", "shop_choco"): (0.62, "P", "fc"),
    ("shop_choco", "shop_syrup"): (0.60, "C", "cf"),
    ("shop_gear", "shop_coffee"): (0.94, "M", "cf"),
    ("shop_gear", "shop_syrup"): (0.76, "C", "cf"),
    ("shop_gear", "shop_choco"): (0.74, "D", "cf"),

    # Супермаркеты
    ("groc_ready", "groc_bread"): (0.85, "A", "gm"),
    ("groc_ready", "groc_drink"): (0.86, "B", "dr"),
    ("groc_ready", "groc_produce"): (0.78, "A", "gm"),
    ("groc_ready", "groc_dairy"): (0.66, "A", "gm"),
    ("groc_ready", "groc_icecream"): (0.62, "D", "ds"),
    ("groc_meat", "groc_bread"): (0.92, "A", "gm"),
    ("groc_meat", "groc_produce"): (0.82, "A", "gm"),
    ("groc_meat", "groc_drink"): (0.78, "B", "dr"),
    ("groc_meat", "groc_dairy"): (0.72, "A", "gm"),
    ("groc_meat", "groc_ready"): (0.62, "M", "gm"),
    ("groc_fish", "groc_bread"): (0.90, "A", "gm"),
    ("groc_fish", "groc_produce"): (0.82, "A", "gm"),
    ("groc_fish", "groc_drink"): (0.76, "B", "dr"),
    ("groc_fish", "groc_dairy"): (0.70, "A", "gm"),
    ("groc_dairy", "groc_frozen"): (0.84, "A", "gm"),
    ("groc_dairy", "groc_bread"): (0.82, "A", "gm"),
    ("groc_dairy", "groc_produce"): (0.78, "A", "gm"),
    ("groc_dairy", "groc_drink"): (0.72, "B", "dr"),
    ("groc_dairy", "groc_icecream"): (0.66, "D", "ds"),
    ("groc_dairy", "groc_ready"): (0.62, "M", "gm"),
    ("groc_bread", "groc_meat"): (0.84, "M", "gm"),
    ("groc_bread", "groc_fish"): (0.78, "M", "gm"),
    ("groc_bread", "groc_dairy"): (0.78, "A", "gm"),
    ("groc_bread", "groc_produce"): (0.74, "A", "gm"),
    ("groc_bread", "groc_drink"): (0.74, "B", "dr"),
    ("groc_produce", "groc_ready"): (0.78, "M", "gm"),
    ("groc_produce", "groc_meat"): (0.74, "M", "gm"),
    ("groc_produce", "groc_fish"): (0.74, "M", "gm"),
    ("groc_produce", "groc_bread"): (0.76, "A", "gm"),
    ("groc_produce", "groc_drink"): (0.74, "B", "dr"),
    ("groc_produce", "groc_dairy"): (0.72, "A", "gm"),
    ("groc_frozen", "groc_dairy"): (0.84, "A", "gm"),
    ("groc_frozen", "groc_drink"): (0.74, "B", "dr"),
    ("groc_frozen", "groc_bread"): (0.70, "A", "gm"),
    ("groc_frozen", "groc_icecream"): (0.68, "D", "ds"),
    ("groc_icecream", "groc_frozen"): (0.76, "A", "gm"),
    ("groc_icecream", "groc_drink"): (0.78, "B", "dr"),
    ("groc_icecream", "groc_bread"): (0.68, "A", "gm"),
    ("groc_icecream", "groc_dairy"): (0.64, "A", "gm"),
    ("groc_drink", "groc_ready"): (0.82, "M", "gm"),
    ("groc_drink", "groc_bread"): (0.76, "A", "gm"),
    ("groc_drink", "groc_produce"): (0.74, "A", "gm"),
    ("groc_drink", "groc_meat"): (0.72, "M", "gm"),
    ("groc_drink", "groc_icecream"): (0.68, "D", "ds"),
}


def is_eligible(src, tgt, archetype):
    if src["id"] == tgt["id"]:
        return False
    if tgt["role"] == "service_exclude":
        return False
    if src["base_name"] and src["base_name"] == tgt["base_name"] and src["role"] == tgt["role"]:
        return False

    sr, tr = src["role"], tgt["role"]
    ss, ts = src["sub"], tgt["sub"]
    sc, tc = src["cuisine"], tgt["cuisine"]

    # 1. Изоляция японского сервиса/соусов
    if tr in ("service_kit", "service_condiment") or ts == "chopsticks":
        if sc not in ("jp", "as"):
            return False
        if sr in ("dessert", "drink_cold", "drink_hot"):
            return False
        if ss in ("ramen_miso", "tomyum_asian", "chuka", "soup_cream"):
            return False

    # 2. К суши и роллам — НИКАКОГО чёрного/европейского хлеба, пюре, гречки и стручковой фасоли!
    if ss in ("roll_cold", "roll_hot", "sushi_nigiri", "sushi_set"):
        if tr == "bread":
            return False
        if tr == "side" and ts in ("potato_side", "veg_side"):
            return False

    # 3. Изоляция соусов к бортику пиццы
    if tr == "sauce_savory" and tgt["sec_n"] == "соус к бортику":
        if sc == "jp" or sr == "dessert":
            return False

    # 4. Изоляция азиатских и кавказских соусов + японского Чука на пицце + исключение уже встроенного соуса того же вкуса
    if ts == "chuka" and sc in ("it", "ge", "by", "in"):
        return False
    if tr == "sauce_savory":
        if ts in src["contains"]:
            return False
        if ts == "sauce_asian" and (sc in ("it", "ge", "by", "in") or sr == "dessert"):
            return False
        if ts == "sauce_caucasian" and (sc == "jp" or sr == "dessert"):
            return False

    # 5. Сладкие соусы/джемы/сгущёнка — ТОЛЬКО к десертам, сладким блинам, завтракам и горячим напиткам (и НЕ если блюдо уже с джемом/сгущёнкой/шококремом!)
    if tr == "sauce_sweet":
        if not (sr == "dessert" or ss in ("bliny_sweet", "breakfast") or sr == "drink_hot"):
            return False
        if "sweet_dip" in src["contains"]:
            return False

    # 6. Сметана — ТОЛЬКО к супам (не азиатским), драникам, пельменям, вареникам, блинам, сырникам, завтракам!
    if tr == "sauce_cream":
        if not (
            (sr == "soup" and ss not in ("ramen_miso", "tomyum_asian"))
            or ss in ("draniki", "pelmeni_vareniki", "bliny_savory", "bliny_sweet", "breakfast")
            or ("блин" in src["name_n"] or "сырник" in src["name_n"] or "драник" in src["name_n"])
        ):
            return False
        if "sour_cream" in src["contains"]:
            return False

    # 7. Приборы под конкретное блюдо
    if tr == "service_cutlery":
        if ts == "cutlery_spoon" and sr not in ("soup", "dessert") and ss != "breakfast":
            return False
        if ts == "cutlery_fork" and sr == "soup":
            return False
        if ts == "cutlery_knife" and ss not in ("grill_shashlik", "hot_meat", "hot_fish", "pizza"):
            return False
        if sr in ("drink_cold", "drink_hot", "sauce_savory", "sauce_cream", "sauce_sweet", "bread"):
            return False

    # 8. Приправа к картофелю — только к картофелю фри
    if ts == "fries_seasoning" and ss != "fries":
        return False

    # 9. К десертам — никаких несладких соусов-дипов, хлеба, суши-приправ и приправ к фри;
    #    но ОСНОВНЫЕ БЛЮДА (пицца, бургер, ролл, горячее) и закуски РАЗРЕШЕНЫ — чтобы гость, начавший с десерта (напр. байтсов), мог собрать полноценный заказ!
    if sr == "dessert" or src["taste"] == "sweet":
        if tr in ("sauce_savory", "soup", "bread", "service_kit", "service_condiment") or ts in ("garlic_bread", "fries_seasoning", "chopsticks"):
            return False
        if tr == "addon_mod" and tgt["diet"] in ("meat", "poultry", "fish"):
            return False

    # 10. В супермаркетах: сладкие йогурты и сладкую выпечку не мешаем с колбасой, рыбой и зеленью!
    if archetype == "grocery":
        if sr in ("groc_meat", "groc_fish", "groc_ready") and ts in ("dairy_sweet", "sweet_bake"):
            return False
        if ss == "dairy_sweet" and ts in ("herbs", "salad_veggie", "meat_deli", "fish_deli"):
            return False
        if sr == "groc_icecream" and ts in ("herbs", "salad_veggie", "meat_deli", "fish_deli"):
            return False

    # 11. К горячему кофе/чаю — никаких соусов, супов, приборов
    if sr == "drink_hot":
        if tr in ("sauce_savory", "sauce_cream", "service_kit", "service_condiment", "service_cutlery", "soup"):
            return False

    # 12. Рис не даём к плову, суши, поке и блюдам «с рисом»
    if ts == "rice" and (ss in ("plov", "poke_bowl", "roll_cold", "roll_hot", "sushi_nigiri", "sushi_set") or "rice" in src["contains"]):
        return False

    # 13. Строгий диетический гейт: веган/вег не получает мясо/птицу/рыбу; веган также не получает сыр/панир/сливочное масло/сметану!
    if src["diet"] == "vegan":
        if tgt["diet"] in ("meat", "poultry", "fish") or tr == "sauce_cream":
            return False
        if re.search(r"\b(панир|cheese|butter|сыр|сливоч|творог|молок|сметан|йогурт|маскарпоне|моцарелл|пармезан)\w*", tgt["name_n"]):
            return False
    elif src["diet"] == "veg":
        if tgt["diet"] in ("meat", "poultry", "fish"):
            return False

    # 14. Изоляция поводов (Baymard Rule #4)
    if src["occasion"] == "kids":
        if tgt["taste"] == "spicy" or tgt["occasion"] == "beer" or ts == "drink_coffee":
            return False
    if src["occasion"] == "male" and tgt["occasion"] == "female":
        return False
    if src["occasion"] == "female" and tgt["occasion"] == "male":
        return False
    if src["occasion"] == "beer" and tgt["occasion"] == "kids":
        return False
    if src["occasion"] == "breakfast" and tgt["occasion"] == "beer":
        return False

    return True


def score_pair(src, tgt, archetype, rest_stats):
    if not is_eligible(src, tgt, archetype):
        return None

    sr, tr = src["role"], tgt["role"]
    ss, ts = src["sub"], tgt["sub"]
    sc, tc = src["cuisine"], tgt["cuisine"]

    base_entry = BASE_ROLE_MATRIX.get((sr, tr))
    if not base_entry:
        if sr == tr and rest_stats["role_count"] <= 2:
            base, edge, reason = 0.56, "P", "fc"
        else:
            return None
    else:
        base, edge, reason = base_entry

    mult = 1.0

    # Взрослому заказу не подсовывать «Детское меню» как основную рекомендацию!
    if src["occasion"] != "kids" and tgt["occasion"] == "kids":
        mult *= 0.32

    # 1A. Суши и роллы
    if ss in ("roll_cold", "roll_hot", "sushi_nigiri", "sushi_set"):
        if tr == "service_kit":
            if ss == "sushi_set" and ts == "sushi_kit_max":
                mult *= 1.32  # Большому сету — «Комплект Макси» строго #1!
            elif ss == "sushi_set" and ts == "sushi_kit_std":
                mult *= 1.02 if rest_stats["has_sushi_kit_max"] else 1.24
            elif ss != "sushi_set" and ts == "sushi_kit_max":
                mult *= 0.58
            else:
                mult *= 1.24
        elif tr == "service_condiment":
            # Соевый, имбирь и васаби вразнобой — топ-продаваемые позиции (многие берут только соевый + имбирь без васаби!)
            if ts == "soy":
                mult *= 1.22
            elif ts == "ginger":
                mult *= 1.14
            elif ts == "wasabi":
                mult *= 1.02
        elif tr == "service_cutlery" and ts == "chopsticks":
            mult *= 1.16
        elif tr == "salad" and ts == "chuka":
            mult *= 1.26
        elif tr == "soup" and ts in ("ramen_miso", "tomyum_asian"):
            mult *= 1.24
        elif tr == "starter" and ts == "asian_starter":
            mult *= 1.24
        elif tr == "side" and ts == "fries":
            mult *= 0.42  # Фри к суши — слабая пара!
        elif tr == "sauce_savory" and ts == "sauce_asian":
            # Ореховый/кунжутный — классическая заправка для Чуки, а к роллам — опциональный соус позади базы и Спайси/Унаги
            if tgt["fam"] == "nut_sc":
                mult *= 0.80
            else:
                mult *= 0.96
        elif tr == "main":
            if ss == "roll_cold" and ts == "roll_hot":
                base, edge, reason = 0.76, "P", "hc2"
                mult *= 1.14
            elif ss == "roll_hot" and ts == "roll_cold":
                base, edge, reason = 0.76, "P", "hc2"
                mult *= 1.14
            elif ss == "sushi_set" and ts == "sushi_set":
                mult *= 0.30
            elif ss == ts:
                if src["fam"] == tgt["fam"]:
                    mult *= 0.36
                else:
                    mult *= 1.06 if rest_stats["role_count"] <= 3 else 0.76
            elif ts == "sushi_nigiri":
                base, edge, reason = 0.65, "P", "fc"
            elif ts == "poke_bowl":
                base, edge, reason = 0.56, "P", "fc"
            elif tc != "jp":
                mult *= 0.48
        elif tr == "drink_cold":
            if ts in ("drink_cola", "drink_lemonade", "drink_bubble", "drink_juice"):
                mult *= 1.12
        elif tr == "drink_hot" and ts == "drink_tea":
            mult *= 1.25
        elif tr == "drink_hot" and ts == "drink_coffee":
            mult *= 0.48

    # 1B. Пицца
    elif ss == "pizza":
        if tr == "sauce_savory":
            if ts in ("sauce_garlic", "sauce_cheese", "sauce_bbq"):
                mult *= 1.26
            elif tgt["sec_n"] == "соус к бортику":
                mult *= 1.24
        elif tr == "drink_cold":
            if ts in ("drink_cola", "drink_lemonade", "drink_juice"):
                mult *= 1.20
        elif tr == "side" and ts == "fries":
            mult *= 1.14
        elif tr == "starter" and ts in ("wings", "chicken_snack", "fried_snack", "cold_starter"):
            mult *= 1.18
        elif tr == "bread":
            mult *= 0.48  # Не предлагать чёрный хлеб/чиабатту к пицце!
        elif tr == "dessert" and ts in ("dessert_pastry", "dessert_cake"):
            mult *= 1.16
        elif tr == "main" and ts == "pizza":
            if src["fam"] == tgt["fam"]:
                mult *= 0.35
            else:
                mult *= 1.38 if rest_stats["role_count"] <= 2 else 0.72
        elif tr == "main" and tc == "jp":
            mult *= 0.42

    # 1C. Бургеры / хот-доги / сэндвичи
    elif ss in ("burger", "hotdog_sandwich"):
        if tr == "side" and ts == "fries":
            mult *= 1.30
        elif tr == "drink_cold":
            if ts in ("drink_cola", "drink_milkshake", "drink_lemonade"):
                mult *= 1.24
        elif tr == "sauce_savory" and ts in ("sauce_cheese", "sauce_bbq", "sauce_garlic", "sauce_ketchup"):
            mult *= 1.18
        elif tr == "starter" and ts in ("fried_snack", "chicken_snack", "wings"):
            mult *= 1.16
        elif tr == "bread":
            mult *= 0.40  # К бургеру (уже в булке) хлеб не нужен!
        elif tr == "dessert":
            mult *= 1.12
        elif tr == "main" and ts == ss:
            mult *= 0.45 if rest_stats["role_count"] > 2 else 0.90

    # 1D. Шаурма / донер / бурум
    elif ss == "shawarma":
        if tr == "drink_cold":
            mult *= 1.26
        elif tr == "side" and ts == "fries":
            mult *= 1.24
        elif tr == "sauce_savory" and ts in ("sauce_garlic", "sauce_cheese", "sauce_bbq", "sauce_ketchup", "sauce_spicy"):
            mult *= 1.22
        elif tr == "addon_mod":
            mult *= 1.22
        elif tr == "bread":
            mult *= 0.42
        elif tr == "starter" and ts in ("fried_snack", "chicken_snack"):
            mult *= 1.14
        elif tr == "main" and ts == "shawarma":
            if src["fam"] == tgt["fam"]:
                mult *= 0.40
            elif rest_stats["role_count"] <= 2:
                if src["diet"] != tgt["diet"] or src["taste"] != tgt["taste"]:
                    mult *= 1.35
                else:
                    mult *= 0.95
            else:
                mult *= 0.45

    # 1E. Шашлык / мангал / хинкали / хачапури / плов
    elif ss in ("grill_shashlik", "khinkali", "khachapuri", "plov"):
        if ss in ("grill_shashlik", "khinkali"):
            if tr == "sauce_savory" and ts in ("sauce_caucasian", "sauce_bbq", "sauce_garlic", "sauce_spicy", "sauce_ketchup"):
                mult *= 1.28
            elif tr == "bread" and ts in ("lavash", "garlic_bread", "rye_bread"):
                mult *= 1.26
            elif tr == "side" and ts == "rice" and archetype == "asian_pan":
                mult *= 1.36  # Китайский BBQ -> рис #1!
            elif tr == "side" and ts in ("veg_side", "fries", "potato_side", "rice"):
                mult *= 1.20
            elif tr == "salad" and ts == "salad_fresh":
                mult *= 1.26
            elif tr == "starter" and "битые огурц" in tgt["name_n"]:
                mult *= 1.42  # Китайский BBQ -> битые огурцы!
            elif ss == "khinkali" and ts == "khachapuri":
                base, edge, reason = 0.82, "P", "fc"
            elif tr == "drink_cold" and ts in ("drink_lemonade", "drink_water", "drink_mors", "drink_cola"):
                mult *= 1.22
        elif ss == "khachapuri":
            if tr == "main" and ts == "khinkali":
                base, edge, reason = 0.80, "P", "mc"
            elif tr == "soup" and ts == "kharcho_east":
                mult *= 1.26
            elif tr == "salad" and ts == "salad_fresh":
                mult *= 1.24
            elif tr == "drink_cold":
                mult *= 1.24
        elif ss == "plov":
            if tr == "salad" and ("чичук" in tgt["name_n"] or ts == "salad_fresh"):
                mult *= 1.40
            elif tr == "bread":
                mult *= 1.22
            elif tr == "drink_cold":
                mult *= 1.20
            elif tr == "soup":
                mult *= 1.10
            elif tr == "dessert":
                mult *= 1.15

    # 1F. Белорусская и домашняя кухня
    elif ss in ("draniki", "pelmeni_vareniki", "hot_meat", "hot_fish", "hot_other"):
        if ss in ("draniki", "pelmeni_vareniki") and tr == "sauce_cream":
            mult *= 1.32
        if ss == "draniki":
            if tr == "side" and ts in ("fries", "potato_side"):
                mult *= 0.25  # Не советовать картошку фри к картофельным драникам!
            if tr == "bread":
                mult *= 0.65
        if ss in ("hot_meat", "hot_fish") and tr == "side":
            mult *= 1.30
        if tr == "bread" and ts == "rye_bread" and ss != "draniki":
            mult *= 1.15
        if tr == "drink_cold" and ts == "drink_mors":
            mult *= 1.22
        if ss == "hot_fish" and tr == "sauce_savory" and ("тартар" in tgt["name_n"] or "сливоч" in tgt["name_n"]):
            mult *= 1.25
        if ss == "draniki" and rest_stats["role_count"] == 1:
            if src["diet"] != tgt["diet"]:
                mult *= 1.35

    # 1G. Индийская кухня
    elif ss == "curry":
        if tr == "bread" and ts == "naan":
            mult *= 1.34
        elif tr == "sauce_savory":
            mult *= 1.22
        elif tr == "salad":
            mult *= 1.18
        elif tr == "soup":
            mult *= 1.12
        elif tr == "dessert":
            mult *= 1.15

    # 1H. Паназия / Вок / Поке
    elif ss in ("wok_noodle", "poke_bowl"):
        if tr == "starter" and ts == "asian_starter":
            mult *= 1.26
        elif tr == "drink_cold" and ts in ("drink_bubble", "drink_lemonade", "drink_cola"):
            mult *= 1.24
        elif tr == "soup" and ts in ("tomyum_asian", "ramen_miso"):
            mult *= 1.20
        elif tr == "sauce_savory" and ts == "sauce_asian":
            mult *= 1.18
        elif tr == "dessert":
            mult *= 1.15

    # 1I. Чебуреки / блины / завтраки / паста / комбо
    elif ss in ("cheburek_pie", "bliny_savory"):
        if tr == "sauce_cream":
            mult *= 1.32
        if tr == "sauce_savory" and ts in ("sauce_garlic", "sauce_cheese", "sauce_ketchup"):
            mult *= 1.22
        if tr == "drink_cold" or tr == "drink_hot":
            mult *= 1.18
        if tr == "addon_mod":
            mult *= 1.18
    elif ss == "breakfast":
        if tr == "drink_hot":
            base, edge, reason = 0.90, "B", "hc"
            mult *= 1.16
        elif tr == "sauce_sweet" or tr == "sauce_cream":
            mult *= 1.22
        elif tr == "dessert" and ts in ("bliny_sweet", "dessert_pastry"):
            mult *= 1.15
    elif ss == "pasta":
        if tr == "salad":
            mult *= 1.22
        elif tr == "bread" and ts == "garlic_bread":
            mult *= 1.26
        elif tr == "starter" and ts == "cold_starter":
            mult *= 1.20
        elif tr == "drink_cold":
            mult *= 1.14
        elif tr == "dessert":
            mult *= 1.18
    elif ss == "combo":
        if tr == "dessert":
            mult *= 1.26
        elif tr == "sauce_savory" and "sauce" not in src["contains"]:
            mult *= 1.20
        elif tr == "main":
            mult *= 0.45

    # 1J. Супы
    if sr == "soup":
        if ss == "ramen_miso":
            if ts == "asian_starter":
                mult *= 1.34
            elif ts in ("roll_cold", "roll_hot", "sushi_nigiri"):
                mult *= 1.20
        elif ss == "borscht_home":
            if tr == "sauce_cream":
                mult *= 1.28
            elif tr == "bread":
                mult *= 1.28
            elif ts in ("draniki", "pelmeni_vareniki", "hot_meat"):
                mult *= 1.20
        elif ss == "tomyum_asian":
            if ts == "rice":
                mult *= 1.30
            elif ts == "asian_starter":
                mult *= 1.25
            elif ts == "drink_bubble":
                mult *= 1.24

    # 1K. Закуски и фри -> конкретные соусы
    if sr in ("starter", "side"):
        if ss == "fries":
            if ts in ("sauce_cheese", "sauce_garlic", "sauce_ketchup", "fries_seasoning"):
                mult *= 1.28
        elif ss == "wings":
            if ts in ("sauce_bbq", "sauce_cheese", "sauce_garlic", "sauce_sweet_chili"):
                mult *= 1.26
        elif ss == "chicken_snack":
            if ts in ("sauce_sweet_chili", "sauce_cheese", "sauce_bbq", "sauce_garlic"):
                mult *= 1.26
        elif ss == "fried_snack":
            if ts in ("sauce_garlic", "sauce_cheese", "sauce_sweet_chili"):
                mult *= 1.26
        elif ss == "asian_starter":
            if ts == "sauce_asian":
                mult *= 1.22

    # 1L. Спецвертикали
    if archetype == "tea_bubble":
        mult *= 1.34 if src["sub"] != tgt["sub"] else 0.80

    if archetype == "deli_smoked":
        mult *= 1.36 if src["sub"] != tgt["sub"] else 0.72

    if archetype == "coffee_tea_shop":
        if sr == "shop_coffee" and tr == "shop_syrup":
            if re.search(r"caramel|карамел|ванил|фундук|орех|миндал|amaretto|амарет|кокос|coconut|прян|speculoos|шоколад", tgt["name_n"]):
                mult *= 1.24
            elif re.search(r"blue\s*curacao|мохито|гренадин|мята", tgt["name_n"]):
                mult *= 0.70
        if sr == "shop_syrup" and tr == "shop_coffee":
            if ts == "beans":
                mult *= 1.24
            elif ts == "chicory":
                mult *= 0.55  # К сиропу Monin рекомендуем настоящий кофе, а не цикорий!
        if sr == "shop_tea" and tr == "shop_syrup":
            if re.search(r"мят|гренадин|малин|ягод|имбир|лимон|манго|маракуй|персик", tgt["name_n"]):
                mult *= 1.20
        if sr == "shop_coffee" and ts == "coffee_gear":
            mult *= 1.15
        if sr == "shop_tea" and ts == "porcelain":
            mult *= 0.90

    if archetype == "catering":
        if tr != "drink_cold":
            ratio_c = tgt["price"] / max(src["price"], 1.0)
            if ratio_c > 1.8:
                mult *= 0.35
            elif ratio_c < 0.25:
                mult *= 0.65
        if ss == "cater_cold_box" and ts in ("cater_hot", "cater_salad", "cater_fruit", "cater_dessert", "cater_drink"):
            mult *= 1.18
        if ss == "cater_kids_set" and tgt["occasion"] == "kids":
            mult *= 1.20
        if ss == "cater_set" and tr in ("drink_cold", "dessert", "salad"):
            mult *= 1.22

    if archetype == "flowers_gifts":
        if src["price"] >= 50 and tgt["price"] <= 40:
            mult *= 1.22
        elif src["price"] >= 80 and tgt["price"] >= 150 and tr == "flower_gift":
            mult *= 0.55

    if archetype == "grocery":
        if sr in ("groc_meat", "groc_fish"):
            if ts == "bread":
                mult *= 1.20
            elif ts == "salad_veggie":
                mult *= 1.18
            elif ts == "dairy_savory":
                mult *= 1.16
        elif ss == "dairy_sweet":
            if ts in ("frozen_berry", "sweet_bake", "fruit"):
                mult *= 1.24
        elif sr == "groc_ready" and ts in ("bread", "salad_veggie", "beverage"):
            mult *= 1.16

    # ── 1M. Спецсвязи: Чука -> ореховый соус, Соевый <-> Имбирь, Десерт -> Основное блюдо ──
    if ss == "chuka" and tr == "sauce_savory" and tgt["fam"] == "nut_sc":
        mult *= 1.42  # Ореховый соус — классическая заправка для салата Чука!
    if sr == "service_condiment" and tr == "service_condiment":
        if ss == "soy" and ts == "ginger":
            mult *= 1.20
        elif ss == "ginger" and ts == "soy":
            mult *= 1.24
    if sr == "dessert" and rest_stats["is_meal_venue"]:
        if tr == "main":
            mult *= 1.18
            if tgt["scale"] == "share" and tgt["price"] >= 42.0:
                mult *= 0.65  # К десерту рекомендуем хит-пиццу/бургер/ролл, а не гигантский сет за 90 BYN!
        elif tr == "sauce_sweet" and tgt["price"] <= 2.0:
            mult *= 0.72  # Мелкий джем за 0,99 не должен перебивать пиццу или капучино!

    # ── 2. СЕНСОРНЫЙ И ВКУСОВОЙ БАЛАНС + ШТРАФ ОБЫЧНОЙ ВОДЫ ПРОТИВ ВКУСОВЫХ НАПИТКОВ ──
    if tgt["is_plain_water"] and rest_stats["has_flavor_drinks"]:
        mult *= 0.66  # Обычная Бонаква/Дарида не должна обгонять Колу, Фанту, Лимонад, Морс, Сок или Чай!

    if src["taste"] == "spicy":
        if tr == "drink_cold":
            mult *= 1.16
            if ts in ("drink_milkshake", "drink_lemonade", "drink_cola", "drink_bubble"):
                mult *= 1.08
        elif tr == "sauce_savory" and ts in ("sauce_garlic", "sauce_cheese"):
            mult *= 1.12
        elif tr == "sauce_savory" and ts == "sauce_spicy":
            mult *= 0.70

    if src["taste"] == "salty":
        if tr == "drink_cold":
            mult *= 1.10
        elif tr == "sauce_savory":
            mult *= 1.08

    if src["taste"] == "creamy" and (tr == "salad" or tgt["taste"] == "fresh"):
        mult *= 1.14

    # ── 3. ШТРАФ ЗА УЖЕ ВКЛЮЧЁННЫЕ КОМПОНЕНТЫ (contains) ─────────────────────
    if "drink" in src["contains"] and tr in ("drink_cold", "drink_hot"):
        mult *= 0.38
    if "fries" in src["contains"] and tr == "side":
        mult *= 0.32
    if "sauce" in src["contains"] and tr == "sauce_savory":
        mult *= 0.52
    if "bread" in src["contains"] and tr == "bread":
        mult *= 0.25  # Борщ уже с чёрным хлебом -> не советовать ещё хлеб!
    if "soy_kit" in src["contains"] and tr in ("service_kit", "service_condiment"):
        mult *= 0.28
    if "soup" in src["contains"] and tr == "soup":
        mult *= 0.28
    if "dessert" in src["contains"] and tr == "dessert":
        mult *= 0.32

    # ── 4. СООТВЕТСТВИЕ МАСШТАБА ПОРЦИИ (solo vs share) ─────────────────────
    p_src = max(src["price"], 1.0)
    p_tgt = max(tgt["price"], 0.1)
    ratio = p_tgt / p_src
    is_building_up = (
        sr in ("drink_cold", "drink_hot", "sauce_savory", "sauce_cream", "sauce_sweet", "bread", "side", "starter", "salad", "service_kit", "service_condiment", "service_cutlery", "addon_mod")
        or (sr == "dessert" and rest_stats["is_meal_venue"])
        or p_src < 9.0
    )

    if src["scale"] == "share":
        if tr == "drink_cold":
            if re.search(r"1[.,]5\s*л|2\s*л|\b1\s*л\b|1000\s*мл|900\s*мл", tgt["name_n"]):
                mult *= 1.18
            elif tgt["price"] <= 1.8 and ts == "drink_juice":
                mult *= 0.70
        if tr in ("starter", "side", "dessert") and tgt["scale"] == "share":
            mult *= 1.10
    elif src["scale"] == "solo":
        if tgt["scale"] == "share" and tr not in ("flower_gift", "dessert"):
            # Обычную пиццу 25–34 BYN к десерту/напитку НЕ режем — режем только гигантские сеты/бакеты!
            if not (is_building_up and ts == "pizza" and tgt["price"] <= 34.0):
                mult *= 0.48

    # ── 5. ЦЕНОВОЕ ЯКОРЕНИЕ («ПРАВИЛО 25%» + ANCHOR-UP ПРИ НЕПОЛНОЙ КОРЗИНЕ) ──
    if tr in ("service_kit", "service_condiment", "service_cutlery", "sauce_savory", "sauce_cream", "sauce_sweet", "addon_mod", "bread"):
        if is_building_up and sr in ("dessert", "drink_cold", "drink_hot") and tr in ("sauce_sweet", "addon_mod") and p_tgt <= 2.5:
            price_m = 0.68  # Не забивать полку 0,99-рублёвыми мелочами, когда в корзине ещё нет основного блюда!
        else:
            price_m = 1.10 if (ratio <= 0.40 or p_tgt <= 5.5) else (0.96 if ratio <= 0.72 else 0.80)
    elif is_building_up:
        if tr == "main":
            price_m = 1.12 if p_tgt <= max(32.0, rest_stats["median_price"] * 1.55) else 0.76
        elif tr in ("starter", "side") and p_tgt >= 6.0:
            price_m = 1.06
        else:
            price_m = 1.04 if p_tgt <= max(24.0, rest_stats["median_price"] * 1.25) else 0.72
    else:
        if 0.08 <= ratio <= 0.42:
            price_m = 1.10
        elif 0.42 < ratio <= 0.75:
            price_m = 1.00
        elif 0.75 < ratio <= 1.10:
            price_m = 0.86
        elif ratio > 1.10:
            price_m = 0.66 if tr != "main" else 0.74
        else:
            price_m = 1.02

    # ── 6. ИТОГОВЫЙ СКОР (с гладкой калибровкой без «слипания» у 98%) ─────────
    raw = base * mult * price_m * tgt["qual"] * tgt["friction"]

    if archetype in ("multi_sushi_pizza", "european_bistro") and tr not in ("drink_cold", "drink_hot", "dessert"):
        if sc == "jp" and tc in ("it", "by", "ge"):
            raw *= 0.50
        elif sc == "it" and tc == "jp":
            raw *= 0.50

    if raw <= 0.05:
        return None
    # Гладкая шкала: raw=0.6->54, raw=0.9->67, raw=1.2->76, raw=1.6->84, raw=2.2->91, raw=3.0->96
    prob = int(round(min(97, max(12, (raw / (raw + 0.62)) * 116))))
    if prob < 26:
        return None
    return (prob, edge, reason)


def select_diverse_links(src, scored_candidates, max_k=14):
    if not scored_candidates:
        return []

    scored_candidates.sort(key=lambda x: (-x["prob"], -x["tgt"]["votes"], x["tgt"]["price"], x["tgt"]["id"]))

    avail_roles = set(c["tgt"]["role"] for c in scored_candidates if c["prob"] >= 40)
    multi_role = len(avail_roles) >= 3
    fam_cap = 1

    chosen = []
    used_roles = Counter()
    used_fams = Counter()
    used_names = set()

    def role_limit(role_name):
        if role_name == "service_kit":
            return 1
        if role_name == "service_condiment":
            return 3  # Соевый + Имбирь + Васаби вразнобой ВСЕГДА доступны рядом с набором!
        if role_name == "sauce_sweet":
            return 1  # Никогда два одинаковых джема/топпинга!
        if role_name == "main":
            return 4 if (src["role"] != "main" or len(avail_roles) <= 3) else 3
        if role_name in ("drink_cold", "drink_hot"):
            return 2 if multi_role else max_k
        return 2 if multi_role else (3 if len(avail_roles) == 2 else max_k)

    def drink_limit_hit(role_name):
        if role_name not in ("drink_cold", "drink_hot"):
            return False
        if not multi_role:
            return False
        return (used_roles["drink_cold"] + used_roles["drink_hot"]) >= 2

    # Проход 1: строгий диверсифицированный каркас — строго по 1 сильнейшему кандидату на роль
    # (плюс все 3 отдельных суши-комплимента: соевый, имбирь, васаби). БЕЗ переключения внутри цикла!
    for c in scored_candidates:
        if len(chosen) >= max_k:
            break
        t = c["tgt"]
        r = t["role"]
        if t["base_name"] in used_names:
            continue
        if drink_limit_hit(r):
            continue
        if used_roles[r] >= role_limit(r):
            continue
        if r != "service_condiment" and used_roles[r] >= 1:
            continue
        if used_fams[t["fam"]] >= fam_cap:
            continue
        chosen.append(c)
        used_roles[r] += 1
        used_fams[t["fam"]] += 1
        used_names.add(t["base_name"])

    # Проход 2: добор до max_k (14 связей) с сохранением fam_cap=1 и строгими лимитами на напитки/джемы
    for c in scored_candidates:
        if len(chosen) >= max_k:
            break
        t = c["tgt"]
        r = t["role"]
        if any(x["tgt"]["id"] == t["id"] for x in chosen):
            continue
        if t["base_name"] in used_names:
            continue
        if drink_limit_hit(r):
            continue
        if used_roles[r] >= role_limit(r):
            continue
        if t["fam"].startswith("series_") and used_fams[t["fam"]] >= 1:
            continue
        if used_fams[t["fam"]] >= fam_cap:
            continue
        chosen.append(c)
        used_roles[r] += 1
        used_fams[t["fam"]] += 1
        used_names.add(t["base_name"])

    # Проход 3: если в крошечном/однородном меню набрали < 4, ослабляем fam_cap (но не для series_ клонов и не для 2-го джема!)
    if len(chosen) < 4:
        for c in scored_candidates:
            if len(chosen) >= min(6, len(scored_candidates)):
                break
            t = c["tgt"]
            if any(x["tgt"]["id"] == t["id"] for x in chosen):
                continue
            if t["base_name"] in used_names:
                continue
            if t["role"] == "sauce_sweet" and used_roles["sauce_sweet"] >= 1:
                continue
            if t["fam"].startswith("series_") and used_fams[t["fam"]] >= 2:
                continue
            chosen.append(c)
            used_roles[t["role"]] += 1
            used_fams[t["fam"]] += 1
            used_names.add(t["base_name"])

    chosen.sort(key=lambda x: (-x["prob"], -x["tgt"]["votes"], x["tgt"]["price"]))
    return chosen


# ═══════════════════════════════════════════════════════════════════════════════
# 5. ДЕКЛАРАТИВНЫЙ БЛОК ПРАВИЛ
# ═══════════════════════════════════════════════════════════════════════════════

def build_rules_block():
    return {
        "methodology": {
            "name": "Clever Cart Completion & Merchandising Graph v2.0",
            "principles": [
                "Service-first + à la carte freedom (Baymard Institute + реальная статистика заказов Витебска: к суши даём И удобный набор в слоте 1, И соевый соус / имбирь / васаби вразнобой — многие берут только соевый и имбирь без васаби; отдельные приправы скрываются только ПОСЛЕ реального добавления набора в корзину)",
                "Unfinished Meal Mission / Anchor-Up (если в корзине пока нет основного блюда — гость начал с десерта вроде байтсов, напитка, фри или соуса в ресторане с основными блюдами — Слот 1 и верхние слоты предлагают хитовые основные блюда и сытные закуски, а не 0,99-рублёвую мелочёвку)",
                "Complements over substitutes (Footprints AI / Google Cloud / S2SRec2: в корзине дополняем незавершённую миссию трапезы; встроенные компоненты «с джемом», «со сметаной», «с хлебом», «с сырным соусом» автоматически исключают дубль)",
                "Position Bias + Rich Scrollable Shelf (первые 3 слота на iPhone 402 px и первые 5 на десктопе собирают 70–80% кликов; при этом прокрутка вправо раскрывает до 10 отобранных позиций без добивки мусором и без повторов напитков/джемов)",
                "Real Popularity & Anti-Water-Filler (плавный учёт реальных голосов clever.by в 105/127 заведениях; обычная негазированная вода вроде Бонаквы не вытесняет Колу, Фанту, Лимонад, Морс, Сок или Чай)",
                "Price Anchoring «25% Rule» + Anchor-Up Bypass (импульсный коридор 8–42% от чека работает, когда основное блюдо уже в корзине; при пустом основном слоте штраф за цену отключается для основных блюд)",
                "Free-Delivery & Min-Order Bridge (90% пользователей добирают позицию ради бесплатной доставки или минимальной суммы, если разрыв ≤ 3× стоимости доставки)",
                "Strict Guardrails (изоляция кухонь в мультименю, строгий веган/вегетарианский фильтр, изоляция поводов 8 марта/23 февраля/детское/завтрак, исключение уже полученного подарка по акции, пустых ланч-боксов, чаевых и салфеток)"
            ],
            "benchmarks": {
                "targetAovLiftPct": [10, 26],
                "targetAcceptRatePct": [25, 40],
                "maxAbandonmentRiskPct": 5,
                "beverageAttachRatePct": [38, 55],
                "sauceCondimentAttachRatePct": [35, 65],
                "dessertAttachRatePct": [15, 28],
                "freeDeliveryNudgeParticipationPct": 90,
                "top3SlotsClickSharePct": [70, 80]
            }
        },
        "carousel": {
            "minSlots": 1,
            "maxSlots": 10,
            "minScoreThreshold": 24,
            "maxPerRole": 2,
            "maxDrinksVisible5": 1,
            "maxDrinksTotal": 2,
            "maxSweetSaucesTotal": 1,
            "maxPerFlavorFamily": 1,
            "slotPlan": [
                {"slot": 1, "name": "service_or_missing_main", "preferEdges": ["S", "M", "C", "B", "A", "G"], "desc": "Если в корзине нет основного блюда (meal venue) → #1 хит-основное; иначе главный сервис (набор к суши / соевый / дип / наан)"},
                {"slot": 2, "name": "thirst_or_alacarte_condiment", "preferEdges": ["S", "B", "A", "C", "M", "G"], "desc": "В суши — Соевый соус (вразнобой); иначе напиток по вкусу/температуре или главная пара другой роли"},
                {"slot": 3, "name": "meal_completion", "preferEdges": ["B", "S", "A", "M", "P", "C"], "desc": "В суши — напиток или Имбирь (вразнобой); иначе завершение трапезы (гарнир, закуска, салат, суп, 2-е основное)"},
                {"slot": 4, "name": "value_bridge_or_condiment", "preferEdges": ["S", "U", "A", "P", "M", "B", "G"], "desc": "Мост до минимальной суммы / бесплатной доставки, остаток базы суши (Имбирь/Васаби/Палочки) или 2-я хит-позиция"},
                {"slot": 5, "name": "sweet_finish_or_contrast", "preferEdges": ["D", "A", "P", "M", "C", "B"], "desc": "Сладкий финал (десерт), Чука/суп/горячая закуска или контрастная пара"},
                {"slot": 6, "name": "discovery_scroll_6", "preferEdges": ["P", "A", "C", "D", "M", "B"], "desc": "Прокрутка вправо: контрастное основное, популярный дип (Спайси/Унаги) или горячая закуска"},
                {"slot": 7, "name": "discovery_scroll_7", "preferEdges": ["A", "P", "C", "M", "D", "B"], "desc": "Дополнительное разнообразие: гарнир, салат, суп или второй вкус"},
                {"slot": 8, "name": "discovery_scroll_8", "preferEdges": ["C", "P", "A", "D", "B", "U"], "desc": "Опциональный соус (включая ореховый/кунжутный), альтернативный напиток или десерт"},
                {"slot": 9, "name": "discovery_scroll_9", "preferEdges": ["P", "A", "D", "C", "M", "B"], "desc": "Резервная разноплановая рекомендация для глубокого скролла"},
                {"slot": 10, "name": "discovery_scroll_10", "preferEdges": ["P", "D", "A", "C", "B", "U"], "desc": "Финальный слот плавной подмены после тапа"}
            ]
        },
        "aggregation": {
            "formula": "noisy_or_consensus",
            "recencyBoostLastItem": 1.10,
            "consensusBonusPerExtraSource": 0.08,
            "maxProb": 99
        },
        "saturationMultipliers": {
            "solo": {
                "sk": 0.0,
                "sk_when_sc": 0.52,
                "sk_when_sc2": 0.30,
                "sc_when_kit": 0.10,
                "sc": 1.0,
                "sc_cobuy_boost": 1.08,
                "sc_2plus": 0.78,
                "ct": 0.05,
                "sa": 0.38,
                "sa_2plus": 0.15,
                "sm": 0.12,
                "sw": 0.15,
                "br": 0.22,
                "dc": 0.26,
                "dh": 0.30,
                "sd": 0.30,
                "st": 0.48,
                "sl": 0.35,
                "sp": 0.32,
                "ds": 0.34,
                "ad": 0.45
            },
            "group": {
                "sk": 0.25,
                "sk_when_sc": 0.65,
                "sk_when_sc2": 0.42,
                "sc_when_kit": 0.28,
                "sc": 1.0,
                "sc_cobuy_boost": 1.08,
                "sc_2plus": 0.82,
                "ct": 0.25,
                "sa": 0.68,
                "sa_2plus": 0.28,
                "sm": 0.40,
                "sw": 0.35,
                "br": 0.45,
                "dc": 0.74,
                "dc_2plus": 0.26,
                "dh": 0.55,
                "sd": 0.58,
                "st": 0.68,
                "sl": 0.55,
                "sp": 0.48,
                "ds": 0.58,
                "ad": 0.60
            },
            "groupDetection": {
                "minCartGoods": 45,
                "minMainItems": 2,
                "shareItemTriggersGroup": True
            }
        },
        "thresholdBridges": {
            "minOrder": {
                "enabled": True,
                "minRatioOfGap": 0.80,
                "maxRatioOfGap": 2.10,
                "maxOverGapByn": 5.0,
                "boost": 1.28
            },
            "freeDelivery": {
                "enabled": True,
                "maxGapFeeMultiplier": 3.2,
                "maxGapByn": 18.0,
                "minRatioOfGap": 0.92,
                "maxOverGapFeeMultiplier": 1.85,
                "boost": 1.25
            }
        },
        "priceAnchoring": {
            "sweetSpotMinRatio": 0.08,
            "sweetSpotMaxRatio": 0.42,
            "sweetSpotBoost": 1.08,
            "expensiveRatioThreshold": 1.15,
            "expensivePenalty": 0.72,
            "smallCartBypassByn": 10.0,
            "anchorUpMainBoost": 1.28,
            "anchorUpTinyFillerPenalty": 0.50
        },
        "guards": {
            "excludeInCartIds": True,
            "excludeNormalizedDuplicates": True,
            "excludeEarnedGiftDish": True,
            "strictVeganCartFilter": True,
            "strictVegetarianCartFilter": True,
            "excludeTechnicalSkus": True
        }
    }


# ═══════════════════════════════════════════════════════════════════════════════
# 6. ОСНОВНАЯ СБОРКА ПО ВСЕМ 127 ЗАВЕДЕНИЯМ И ПОЛНЫЙ АВТОАУДИТ
# ═══════════════════════════════════════════════════════════════════════════════

NON_MEAL_ARCHETYPES = {"desserts_sweets", "tea_bubble", "coffee_tea_shop", "flowers_gifts", "grocery", "deli_smoked"}


def build_all(audit=False):
    vitebsk_meta, vitebsk_deals = parse_vitebsk_meta()
    files = sorted(glob.glob(os.path.join(DATA_DIR, "*.json")))
    assert len(files) == 127, f"Expected 127 Vitebsk JSON files, found {len(files)}"

    restaurants_out = {}
    total_dishes = 0
    total_links = 0
    intentional_empty = []
    role_dist = Counter()
    edge_dist = Counter()
    issues = []
    debug_store = {}

    for fpath in files:
        slug = os.path.basename(fpath)[:-5]
        rid = "v_" + slug
        assert slug in ARCHETYPES, f"Missing archetype for {slug}"
        archetype = ARCHETYPES[slug]
        rmeta = vitebsk_meta[rid]
        data = json.load(open(fpath, encoding="utf-8"))
        dishes = data.get("dishes", {})
        menu = data.get("menu", [])

        prices = sorted(float(d.get("price", 0) or 0) for d in dishes.values() if d.get("price"))
        median_price = prices[len(prices) // 2] if prices else 15.0

        classified = {}
        ordered_ids = []
        for sec in menu:
            sec_name = sec.get("name", "")
            for did in sec.get("items", []):
                if did not in dishes or did in classified:
                    continue
                info = classify_dish(slug, archetype, sec_name, did, dishes[did], median_price)
                classified[did] = info
                ordered_ids.append(did)
                role_dist[info["role"]] += 1

        for did, d in dishes.items():
            if did not in classified:
                info = classify_dish(slug, archetype, "", did, d, median_price)
                classified[did] = info
                ordered_ids.append(did)
                role_dist[info["role"]] += 1

        total_dishes += len(classified)
        rest_roles = set(x["role"] for x in classified.values() if x["role"] != "service_exclude")
        is_meal_venue = (archetype not in NON_MEAL_ARCHETYPES) and any(x["role"] == "main" for x in classified.values())
        has_flavor_drinks = any(
            x["role"] in ("drink_cold", "drink_hot") and not x["is_plain_water"]
            for x in classified.values()
        )
        rest_stats = {
            "role_count": len(rest_roles),
            "median_price": median_price,
            "has_sushi_kit": any(x["role"] == "service_kit" for x in classified.values()),
            "has_sushi_kit_max": any(x["role"] == "service_kit" and x["sub"] == "sushi_kit_max" for x in classified.values()),
            "is_meal_venue": is_meal_venue,
            "has_flavor_drinks": has_flavor_drinks,
        }

        links_out = {}
        dish_meta_out = {}
        diet_code = {"meat": "m", "poultry": "p", "fish": "f", "veg": "v", "vegan": "g", "neutral": "n"}
        scale_code = {"mini": 0, "solo": 1, "share": 2}

        for src_id in ordered_ids:
            src = classified[src_id]
            dm = [ROLE_CODE[src["role"]], diet_code[src["diet"]], scale_code[src["scale"]], src["fam"]]
            if src["contains"]:
                dm.append(src["contains"])
            dish_meta_out[src_id] = dm

            cands = []
            for tgt_id in ordered_ids:
                tgt = classified[tgt_id]
                res = score_pair(src, tgt, archetype, rest_stats)
                if res is None:
                    continue
                prob, edge, reason = res
                cands.append({"tgt": tgt, "prob": prob, "edge": edge, "reason": reason})

            chosen = select_diverse_links(src, cands, max_k=14)

            # Безопасный фоллбэк (никогда не нарушает веган/вег, повод и кухню!)
            if len(chosen) < min(3, len(ordered_ids) - 1):
                fallback = []
                for tgt_id in ordered_ids:
                    tgt = classified[tgt_id]
                    if tgt_id == src_id or tgt["role"] == "service_exclude":
                        continue
                    if any(x["tgt"]["id"] == tgt_id for x in chosen):
                        continue
                    if src["diet"] in ("veg", "vegan") and tgt["diet"] in ("meat", "poultry", "fish"):
                        continue
                    if src["occasion"] == "male" and tgt["occasion"] == "female":
                        continue
                    if src["occasion"] == "female" and tgt["occasion"] == "male":
                        continue
                    if tgt["role"] in ("service_kit", "service_condiment") and src["cuisine"] not in ("jp", "as"):
                        continue
                    if tgt["role"] == "sauce_sweet" and (src["taste"] != "sweet" or "sweet_dip" in src["contains"]):
                        continue
                    p = int(round(36 * tgt["qual"]))
                    edge = "B" if tgt["role"] in ("drink_cold", "drink_hot") else ("D" if tgt["role"] == "dessert" else "P")
                    reason = "dr" if edge == "B" else ("ds" if edge == "D" else "fc")
                    fallback.append({"tgt": tgt, "prob": min(55, max(26, p)), "edge": edge, "reason": reason})
                fallback.sort(key=lambda x: (-x["prob"], -x["tgt"]["votes"], x["tgt"]["price"]))
                for fb in fallback:
                    if len(chosen) >= min(6, len(ordered_ids) - 1):
                        break
                    chosen.append(fb)

            links_out[src_id] = [[c["tgt"]["id"], c["prob"], c["edge"], c["reason"]] for c in chosen]
            total_links += len(chosen)
            for c in chosen:
                edge_dist[c["edge"]] += 1

            # Проверки целостности
            if not chosen:
                compat = [
                    x for x in classified.values()
                    if x["id"] != src_id and x["role"] != "service_exclude"
                    and not (src["diet"] in ("veg", "vegan") and x["diet"] in ("meat", "poultry", "fish"))
                ]
                if compat:
                    issues.append(f"EMPTY links despite {len(compat)} compatible items: {rid} / {src_id} ({src['name']})")
                else:
                    intentional_empty.append(f"{rid} / {src['name']} ({src['diet']} — 0 совместимых позиций в меню)")

            seen_t = set()
            for tgt_id, prob, edge, reason in links_out[src_id]:
                if tgt_id == src_id:
                    issues.append(f"SELF link: {rid} / {src_id}")
                if tgt_id not in classified:
                    issues.append(f"BROKEN target: {rid} / {src_id} -> {tgt_id}")
                if tgt_id in seen_t:
                    issues.append(f"DUP target: {rid} / {src_id} -> {tgt_id}")
                seen_t.add(tgt_id)
                t = classified[tgt_id]
                if t["role"] == "service_exclude":
                    issues.append(f"EXCLUDED target leaked: {rid} / {src_id} -> {t['name']}")
                if src["diet"] in ("veg", "vegan") and t["diet"] in ("meat", "poultry", "fish"):
                    issues.append(f"DIET violation: {rid} / {src['name']} ({src['diet']}) -> {t['name']} ({t['diet']})")
                if src["cuisine"] not in ("jp", "as") and t["role"] in ("service_kit", "service_condiment"):
                    issues.append(f"CUISINE violation: {rid} / {src['name']} ({src['cuisine']}) -> {t['name']}")

        entry = {
            "n": rmeta["name"],
            "a": archetype,
            "hm": 1 if is_meal_venue else 0,
            "m": rmeta["min"],
            "ff": rmeta["freeFrom"],
            "fee": rmeta["fee"],
            "d": dish_meta_out,
            "l": links_out,
        }
        if rid in vitebsk_deals:
            entry["g"] = vitebsk_deals[rid]
        restaurants_out[rid] = entry
        debug_store[rid] = (classified, links_out, rmeta)

    payload = {
        "version": "2.0.0",
        "city": "vitebsk",
        "generated": "2026-12-04",
        "stats": {
            "restaurants": len(restaurants_out),
            "dishes": total_dishes,
            "links": total_links,
            "avgLinksPerDish": round(total_links / max(total_dishes, 1), 2),
            "intentionalDietEmpty": len(intentional_empty),
        },
        "legend": {
            "restaurantKeys": {
                "n": "Название заведения",
                "a": "Архетип / вертикаль заведения",
                "hm": "1 = заведение с основными блюдами (включает anchor-up, когда гость начал с десерта/напитка/соуса)",
                "m": "Минимальная сумма заказа (BYN)",
                "ff": "Порог бесплатной доставки (BYN, 0 = нет)",
                "fee": "Стоимость доставки (BYN)",
                "g": "Акционный подарок {giftDish, from}",
                "d": "Словарь метаданных блюд: dishId -> [roleCode, dietCode, scaleCode, flavorFamily, contains?]",
                "l": "Граф направленных связей: dishId -> [[targetDishId, probabilityPct, edgeType, reasonCode], ...]"
            },
            "roles": {v: k for k, v in ROLE_CODE.items()},
            "diets": {"m": "meat", "p": "poultry", "f": "fish", "v": "vegetarian", "g": "vegan", "n": "neutral"},
            "scales": {"0": "mini", "1": "solo", "2": "share"},
            "edges": {
                "S": "service_essential (сервис: набор к суши, соевый/имбирь/васаби вразнобой, приборы, палочки)",
                "C": "condiment_dip (соус-дип, сметана, сладкий топпинг, сироп)",
                "B": "beverage_match (напиток под температуру, кухню и вкус)",
                "A": "accompaniment_side (гарнир, хлеб/лаваш/наан, стартер, свежий салат)",
                "M": "meal_completion (завершение трапезы: основное блюдо к десерту/супу/салату/напитку)",
                "P": "flavor_contrast_pair (контрастная пара: тёплый↔холодный, вкус↔вкус)",
                "D": "sweet_finish (сладкий финал / десерт / шоколад)",
                "U": "value_upsell (апсейл: добавка-апгрейд, аксессуар, комбо-расширение)",
                "G": "gift_complement (подарочное дополнение к букету/набору)"
            },
            "reasons": REASON_LEGEND,
        },
        "rules": build_rules_block(),
        "restaurants": restaurants_out,
    }

    raw_json = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    with open(OUT_JSON, "w", encoding="utf-8") as out_f:
        out_f.write(raw_json)

    size_kb = os.path.getsize(OUT_JSON) / 1024.0
    print(f"Built {OUT_JSON}")
    print(f"  Restaurants : {len(restaurants_out)} / 127")
    print(f"  Dishes      : {total_dishes}")
    print(f"  Links       : {total_links} (avg {total_links/total_dishes:.2f}/dish)")
    print(f"  File size   : {size_kb:.1f} KB ({size_kb/1024:.2f} MB)")
    print(f"  QA Issues   : {len(issues)}")
    print(f"  Diet-guarded empty (Baymard #1): {len(intentional_empty)} -> {intentional_empty}")
    if issues:
        for iss in issues[:20]:
            print("   !", iss)
    print(f"  Top roles   : {role_dist.most_common(18)}")
    print(f"  Edge dist   : {edge_dist.most_common()}")

    if audit:
        print("\n══════════════════════════════════════════════════════════════")
        print("SPOT-CHECK AUDIT ACROSS ALL 19 VERTICALS (SAMPLE DISH -> TOP 10)")
        print("══════════════════════════════════════════════════════════════")
        samples = [
            ("v_vilkoi_ne_est", ["Филадельфия", "Сет №1"]),
            ("v_sushidom", ["Филадельфия", "Сет"]),
            ("v_dominos_pizza", ["Байтсы с джемом", "Пепперони", "Крем-роллы"]),
            ("v_burgerking", ["Ангус", "Картофель «Кинг фри»", "Пирожок"]),
            ("v_sushi_pizza_market", ["Маргарита", "Филадельфия"]),
            ("v_soho", ["Пиццета", "Филадельфия"]),
            ("v_vasilki", ["Борщ", "Драники"]),
            ("v_iberivtb", ["Хинкали", "Хачапури"]),
            ("v_shafran", ["Веган", "Плов"]),
            ("v_kurumebistro", ["Рамен", "Ролл «Филадельфия»"]),
            ("v_barbeqtsilin", ["Шашлык из баранины", "Битые огурцы"]),
            ("v_plovman", ["Плов «Афганский»"]),
            ("v_arm_shaurma", ["Шаурма"]),
            ("v_vkusno", ["Шаурма"]),
            ("v_horoshemesto", ["Суп", "Котлет"]),
            ("v_nostalgia", ["Борщ", "Драники"]),
            ("v_avtovkus", ["Суп", "Сырники"]),
            ("v_kapuchinoby", ["Зерновой", "Чай", "Сироп"]),
            ("v_gippo", ["Колбаса", "Семга", "Йогурт"]),
            ("v_liliyavitebsk", ["Букет №1"]),
            ("v_asalodavitebsk", ["Букет №1"]),
            ("v_jberrichocolate", ["100% МУЖИК", "Открытка из 3 тюльпанов"]),
            ("v_belayastsaplyavitebsk", ["Торт «Муссовый»"]),
            ("v_chasu", ["кофейный", "жасминовый"]),
            ("v_pizzasmile", ["Пепперони"]),
            ("v_caterbox", ["Детский", "Сет брускетт №1"]),
            ("v_kopchenka", ["Шея «Касслер»"]),
            ("v_talysh", ["Шашлык"]),
            ("v_blinnydvor", ["КУРОЧКОЙ"]),
            ("v_padtaivit", ["Поке комбо", "Том-ям"]),
        ]
        for rid, queries in samples:
            if rid not in debug_store:
                continue
            cls, lks, rmeta = debug_store[rid]
            print(f"\n[{rid}] {rmeta['name']} ({ARCHETYPES[rid[2:]]})")
            for q in queries:
                qn = norm_text(q)
                hit = None
                for did, info in cls.items():
                    if qn in info["name_n"] or qn in info["sec_n"]:
                        hit = info
                        break
                if not hit:
                    hit = next(iter(cls.values()))
                top10 = lks[hit["id"]][:10]
                desc_list = [f"{cls[t]['name']} ({cls[t]['price']}⃅, {p}% {e}/{r})" for t, p, e, r in top10]
                print(f"  + {hit['name']} [{hit['role']}/{hit['sub']}/{hit['diet']}/{hit['price']}⃅]")
                for idx, line in enumerate(desc_list, 1):
                    print(f"      {idx}. {line}")

    assert not issues, f"Found {len(issues)} QA issues!"


if __name__ == "__main__":
    build_all(audit="--audit" in sys.argv)
