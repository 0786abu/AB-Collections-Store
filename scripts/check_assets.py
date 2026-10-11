#!/usr/bin/env python3
"""Check local WebP assets. Pillow optionally adds full image decoding."""

import hashlib
import json
import re
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    Image = None

ROOT = Path(__file__).resolve().parents[1]
catalog = json.loads((ROOT / 'src/data/products.json').read_text())
assert len(catalog) >= 50, 'At least 50 products are required'
assert len({p['slug'] for p in catalog}) == len(catalog), 'Slugs must be unique'
assert len({p['id'] for p in catalog}) == len(catalog), 'IDs must be unique'
checked = set()


def check_webp(path: Path, minimum_size: int = 0) -> bytes:
    raw = path.read_bytes()
    assert raw[:4] == b'RIFF' and raw[8:12] == b'WEBP', f'Invalid WebP: {path}'
    assert int.from_bytes(raw[4:8], 'little') + 8 == len(raw), f'Truncated WebP: {path}'
    if Image:
        with Image.open(path) as image:
            image.load()
            assert image.format == 'WEBP', f'Incorrect image format: {path}'
            assert min(image.size) >= minimum_size, f'Image too small: {path}'
    checked.add(path)
    return raw


for product in catalog:
    images = product['images']
    assert len(images) == 5, f"{product['id']} must have five images"
    hashes = []
    for source in images:
        raw = check_webp(ROOT / 'public' / source.lstrip('/'), minimum_size=400)
        hashes.append(hashlib.sha256(raw).hexdigest())
    assert len(set(hashes)) == 5, f"Duplicate views for {product['id']}"

# Validate all other photography, including files referenced through data.
for path in (ROOT / 'public/images').rglob('*'):
    if path.is_file():
        assert path.suffix == '.webp', f'Photography must use WebP: {path}'
        if path not in checked:
            check_webp(path)

for component in (ROOT / 'src').rglob('*.tsx'):
    sources = re.findall(r'["\'](/images/[^"\']+\.webp)["\']', component.read_text())
    for source in sources:
        assert (ROOT / 'public' / source.lstrip('/')).is_file(), (
            f'Missing {source} in {component.name}'
        )

references = json.loads((ROOT / 'docs/reference-manifest.json').read_text())
assert len(references) == 18, 'All 18 supplied designs must be mapped'
for reference in references:
    check_webp(ROOT / 'docs' / reference['reference'])

print(
    f'PASS: {len(catalog)} products, {len(catalog) * 5} distinct-per-product '
    f'WebP gallery images; other photography and all {len(references)} '
    'reference designs are valid; component assets exist.'
)
