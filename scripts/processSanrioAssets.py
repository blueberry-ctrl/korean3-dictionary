#!/usr/bin/env python3
"""산리오풍 캐릭터/배경 래스터 이미지를 투명 배경 WebP 스프라이트로 가공하고,
선택적으로 단독 HTML 미리보기의 IMGS 데이터를 동기화합니다.

사용법:
  python3 scripts/processSanrioAssets.py
  python3 scripts/processSanrioAssets.py --sync-preview /path/to/korean3_dictionary_game.html
"""
import argparse
import base64
from collections import deque
import glob
import io
import json
import os
from PIL import Image

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT_DIR = os.path.join(ROOT_DIR, 'src', 'assets', 'images')
DEFAULT_ARTIFACT_DIR = (
    '/home/antigravity/.gemini/jetski/brain/v1/default/'
    'jetski_remote_agents_3p_devbox/652ddd7c-6e5f-481e-b939-7af251399aa1'
)

CHAR_SPECS = [
    (
        'customer_bear',
        'bear_normal',
        ['sanrio_bear_normal_*.png', 'sanrio_bear_normal_*.jpg', 'hg_bear_1797079996182.jpg'],
    ),
    (
        'customer_bear_worried',
        'bear_worried',
        [
            'sanrio_bear_worried_*.png',
            'sanrio_bear_worried_*.jpg',
            'hg_bear_worried_1797080031417.jpg',
        ],
    ),
    (
        'customer_bear_angry',
        'bear_angry',
        [
            'sanrio_bear_angry_*.png',
            'sanrio_bear_angry_*.jpg',
            'hg_bear_worried_1797080031417.jpg',
        ],
    ),
    (
        'customer_cat',
        'cat_normal',
        ['sanrio_cat_normal_*.png', 'sanrio_cat_normal_*.jpg', 'hg_cat_1797080005142.jpg'],
    ),
    (
        'customer_cat_worried',
        'cat_worried',
        ['sanrio_cat_worried_*.png', 'sanrio_cat_worried_*.jpg', 'hg_cat_1797080005142.jpg'],
    ),
    (
        'customer_cat_angry',
        'cat_angry',
        ['sanrio_cat_angry_*.png', 'sanrio_cat_angry_*.jpg', 'hg_cat_1797080005142.jpg'],
    ),
    (
        'customer_owl',
        'owl_normal',
        ['sanrio_owl_normal_*.png', 'sanrio_owl_normal_*.jpg', 'hg_owl_1797080001097.jpg'],
    ),
    (
        'customer_owl_worried',
        'owl_worried',
        ['sanrio_owl_worried_*.png', 'sanrio_owl_worried_*.jpg', 'hg_owl_1797080001097.jpg'],
    ),
    (
        'customer_owl_angry',
        'owl_angry',
        ['sanrio_owl_angry_*.png', 'sanrio_owl_angry_*.jpg', 'hg_owl_1797080001097.jpg'],
    ),
    (
        'chef_bunny',
        'chef',
        [
            'sanrio_chef_bunny_*.png',
            'sanrio_chef_bunny_*.jpg',
            'chef_bunny_mascot_1797066012074.jpg',
        ],
    ),
]

BG_PATTERNS = ['sanrio_shop_bg_*.png', 'sanrio_shop_bg_*.jpg', 'hg_shop_bg_1797080004362.jpg']


def find_source(artifact_dir: str, patterns: list[str]) -> str:
    for pattern in patterns:
        matches = sorted(glob.glob(os.path.join(artifact_dir, pattern)))
        if matches:
            return matches[-1]
    raise FileNotFoundError(f'소스를 찾을 수 없습니다 ({artifact_dir}): {patterns}')


def detect_table_line_y(rgb_img: Image.Image) -> int | None:
    """곰 이미지 하단(72%~92%)의 어두운 가로 테이블 선 위쪽 y 좌표를 찾습니다."""
    w, h = rgb_img.size
    px = rgb_img.load()
    y_start = int(h * 0.72)
    y_end = int(h * 0.92)
    sample_xs = range(0, w, 2)
    sample_count = len(sample_xs)

    for y in range(y_start, y_end):
        dark_count = 0
        for x in sample_xs:
            r, g, b = px[x, y]
            if r < 95 and g < 95 and b < 95:
                dark_count += 1
        if dark_count / sample_count >= 0.75:
            return max(10, y - 2)
    return None


def cutout_character(src_path: str, max_size: int = 512) -> Image.Image:
    """테이블 선 제거, 외곽 BFS 투명화, 경계 안티앨리어싱 정리, 여백 크롭 및 리사이즈를 수행합니다."""
    raw_src = Image.open(src_path)
    if 'A' in raw_src.getbands():
        rgba_src = raw_src.convert('RGBA')
        white_bg = Image.new('RGBA', rgba_src.size, (255, 255, 255, 255))
        img = Image.alpha_composite(white_bg, rgba_src).convert('RGB')
    else:
        img = raw_src.convert('RGB')
    cropped_table = False
    table_y = detect_table_line_y(img)
    if table_y is not None:
        img = img.crop((0, 0, img.width, table_y))
        cropped_table = True

    w, h = img.size
    rgba = img.convert('RGBA')
    raw = rgba.tobytes()

    # 네 모서리 안쪽(3,3) 기준 배경색 계산
    corners = [(3, 3), (w - 4, 3), (3, h - 4), (w - 4, h - 4)]
    br = sum(raw[(y * w + x) * 4] for x, y in corners) // 4
    bg = sum(raw[(y * w + x) * 4 + 1] for x, y in corners) // 4
    bb = sum(raw[(y * w + x) * 4 + 2] for x, y in corners) // 4

    # 배경색이 충분히 밝지 않으면 흰색으로 보정
    if min(br, bg, bb) < 220:
        br, bg, bb = 252, 252, 252

    total = w * h
    bg_mask = bytearray(total)
    q: deque[int] = deque()

    def is_bg_pixel(idx: int, tol: int = 26) -> bool:
        off = idx * 4
        r, g, b = raw[off], raw[off + 1], raw[off + 2]
        if min(r, g, b) < 210:
            return False
        return (
            abs(r - br) <= tol
            and abs(g - bg) <= tol
            and abs(b - bb) <= tol
        )

    # 테두리 시드 등록
    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if not bg_mask[idx] and is_bg_pixel(idx):
                bg_mask[idx] = 1
                q.append(idx)
    for y in range(1, h - 1):
        for x in (0, w - 1):
            idx = y * w + x
            if not bg_mask[idx] and is_bg_pixel(idx):
                bg_mask[idx] = 1
                q.append(idx)

    # 4방향 BFS flood-fill (내부 흰자위/안경은 남색 외곽선으로 보호됨)
    while q:
        idx = q.popleft()
        x = idx % w
        y = idx // w
        if x > 0:
            n = idx - 1
            if not bg_mask[n] and is_bg_pixel(n):
                bg_mask[n] = 1
                q.append(n)
        if x + 1 < w:
            n = idx + 1
            if not bg_mask[n] and is_bg_pixel(n):
                bg_mask[n] = 1
                q.append(n)
        if y > 0:
            n = idx - w
            if not bg_mask[n] and is_bg_pixel(n):
                bg_mask[n] = 1
                q.append(n)
        if y + 1 < h:
            n = idx + w
            if not bg_mask[n] and is_bg_pixel(n):
                bg_mask[n] = 1
                q.append(n)

    # 알파 적용 + 1px 경계 밝은 무채색 프린지 완화
    out = bytearray(raw)
    for idx in range(total):
        if bg_mask[idx]:
            out[idx * 4 + 3] = 0

    for y in range(1, h - 1):
        row_off = y * w
        for x in range(1, w - 1):
            idx = row_off + x
            if bg_mask[idx]:
                continue
            if (
                bg_mask[idx - 1]
                or bg_mask[idx + 1]
                or bg_mask[idx - w]
                or bg_mask[idx + w]
            ):
                off = idx * 4
                r, g, b = out[off], out[off + 1], out[off + 2]
                mn = min(r, g, b)
                mx = max(r, g, b)
                if mn >= 205 and (mx - mn) <= 26:
                    # 밝을수록 투명하게 만들어 흰 테두리 잔재 제거
                    alpha = max(0, min(255, int((255 - mn) * 4.5)))
                    out[off + 3] = alpha

    cutout = Image.frombytes('RGBA', (w, h), bytes(out))
    bbox = cutout.getbbox()
    if bbox:
        pad_top_side = 12
        pad_bottom = 2 if cropped_table else 12
        x0 = max(0, bbox[0] - pad_top_side)
        y0 = max(0, bbox[1] - pad_top_side)
        x1 = min(w, bbox[2] + pad_top_side)
        y1 = min(h, bbox[3] + pad_bottom)
        cutout = cutout.crop((x0, y0, x1, y1))

    if max(cutout.size) > max_size:
        cutout.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)

    return cutout


def encode_webp_data_uri(img: Image.Image, max_size: tuple[int, int] | None, quality: int) -> str:
    work = img.copy()
    if max_size is not None:
        work.thumbnail(max_size, Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    work.save(buf, format='WEBP', quality=quality, method=6)
    b64 = base64.b64encode(buf.getvalue()).decode('ascii')
    return f'data:image/webp;base64,{b64}'


def sync_html_preview(
    html_path: str,
    bg_path: str,
    processed_chars: dict[str, Image.Image],
) -> None:
    imgs_map: dict[str, str] = {}
    bg_img = Image.open(bg_path).convert('RGB')
    imgs_map['bg'] = encode_webp_data_uri(bg_img, (960, 540), quality=78)
    for key, char_img in processed_chars.items():
        imgs_map[key] = encode_webp_data_uri(char_img, (340, 340), quality=82)

    new_line = f'    const IMGS = {json.dumps(imgs_map, ensure_ascii=False)};\n'

    with open(html_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    replaced = False
    for idx, line in enumerate(lines):
        if line.lstrip().startswith('const IMGS = '):
            lines[idx] = new_line
            replaced = True
            break

    if not replaced:
        raise RuntimeError(f'{html_path}에서 const IMGS = 라인을 찾지 못했습니다.')

    with open(html_path, 'w', encoding='utf-8') as f:
        f.writelines(lines)
    print(f'Synced IMGS into {html_path} ({len(imgs_map)} assets)')


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--artifact-dir', default=DEFAULT_ARTIFACT_DIR)
    parser.add_argument('--sync-preview', default='')
    args = parser.parse_args()

    os.makedirs(OUT_DIR, exist_ok=True)
    processed_chars: dict[str, Image.Image] = {}

    for out_stem, img_key, patterns in CHAR_SPECS:
        src_path = find_source(args.artifact_dir, patterns)
        cutout = cutout_character(src_path, max_size=512)
        out_path = os.path.join(OUT_DIR, f'{out_stem}.webp')
        cutout.save(out_path, format='WEBP', quality=86, method=6)
        processed_chars[img_key] = cutout
        print(f'Saved {out_stem}.webp ({cutout.size}) <- {os.path.basename(src_path)}')

    bg_src = find_source(args.artifact_dir, BG_PATTERNS)
    bg_dest = os.path.join(OUT_DIR, 'burger_shop_bg.jpg')
    if os.path.abspath(bg_src) != os.path.abspath(bg_dest):
        Image.open(bg_src).convert('RGB').save(bg_dest, format='JPEG', quality=92)
        print(f'Updated burger_shop_bg.jpg <- {os.path.basename(bg_src)}')

    if args.sync_preview:
        sync_html_preview(args.sync_preview, bg_src, processed_chars)


if __name__ == '__main__':
    main()
