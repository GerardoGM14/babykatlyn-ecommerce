"""Convierte los catálogos de Canva (parsed.json) en el catálogo inicial de la tienda."""
import json, re, sys, unicodedata

CATALOGS = [
    # (carpeta, slug categoría, nombre categoría)
    ('canva1', 'accesorios', 'Accesorios'),
    ('canva2', 'bebe-1-3', 'Prendas de bebé 1–3 años'),
    ('canva3', 'nina-3-10', 'Prendas de niña 3–10 años'),
    ('canva4', 'ninos', 'Niños'),
]

# Título de sección en Canva → subcategoría de la dueña
SUB = {
    'medias': 'Medias', 'pantimedias': 'Pantimedias', 'gorros y sombreros': 'Sombreros y gorros',
    'zapatitos': 'Zapatos', 'coronas y vinchas': 'Coronas y vinchas', 'decoracion': 'Decoración',
    'accesorios de cabello': 'Accesorios de cabello',
    'vintage y minimalista': 'Vintage', 'conjuntos jeans': 'Conjuntos jeans', 'tematicas cumplemes': 'Temáticas cumplemes',
    'romper de verano': 'Rompers de verano', 'vestidos elegantes': 'Vestidos elegantes', 'vestidos de tul': 'Vestidos de tul',
    'vestidos para bautizo': 'Vestidos para bautizo', 'vestidos de bautizo': 'Vestidos para bautizo',
    'vestidos coreanos': 'Vestidos coreanos', 'prendas de verano': 'Prendas de verano', 'casacas jeans': 'Casacas jeans',
    'overoles': 'Overoles', 'ropa de bano': 'Ropa de baño', 'trajes de bano': 'Ropa de baño', 'prenditas en packs': 'Packs',
    'pantalones y short': 'Pantalones y short', 'pijamas': 'Pijamas', 'prendas de invierno': 'Prendas invierno',
    'sueter y cardigan': 'Cárdigan y suéteres', 'cardigan y sueter': 'Cárdigan y suéteres',
    'outfit navidad': 'Navideños', 'liquidacion': 'Liquidación', 'blusas y camisas': 'Blusas y camisas',
}

def norm(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return ' '.join(re.sub(r'[^a-z0-9 ]', ' ', s).split())

def clean(s):
    s = s.replace('\\n', '\n').replace('\n', '\n')
    return s

def slugify(s):
    return '-'.join(norm(s).split())[:70]

def nice_name(s):
    s = ' '.join(clean(s).split())
    s = s.replace('”', '"')
    # Canva usa comillas sueltas: "rosseta" → “Rosseta”
    s = re.sub(r'"\s*([^"]+?)\s*"', lambda m: '“' + m.group(1) + '”', s)
    s = s.replace('"', '')
    s = re.sub(r'\s*\(\d+\)\s*', ' ', s).strip()  # "(3)": numeración/cantidad del Canva, no va en el nombre
    if s.count('“') != s.count('”'):
        s = s.replace('“', '').replace('”', '')
    if s.isupper() or (sum(c.isupper() for c in s) > len(s) * 0.6):
        s = s.lower()
    return s[:1].upper() + s[1:]

def sizes_from(text):
    body = re.split(r'tallas?\s*:', clean(text), flags=re.I)[-1]
    out = []
    for line in body.split('\n'):
        line = ' '.join(line.split())
        if not line: continue
        line = re.sub(r'\(\d+\)', '', line).strip()  # "(2)" = cantidad en Canva, no es talla
        line = re.sub(r'\s*-\s*', ' - ', line)
        if line and line.lower() not in [s.lower() for s in out]: out.append(line)
    return out

CODE = re.compile(r'^[A-Za-z]{2,4}\d{2,4}$')
products, images = [], []
seen_slugs = {}
for folder, cat_slug, cat_name in CATALOGS:
    d = json.load(open(f'{folder}/parsed.json', encoding='utf-8'))
    media = d['media']
    section = None
    for p in d['pages']:
        texts = [clean(t['t']).strip() for t in p['texts'] if clean(t['t']).strip()]
        if not any(re.search(r'S/\s?\d', t) for t in texts):
            if len(texts) == 1:
                key = norm(texts[0])
                if key in SUB: section = SUB[key]
            continue
        price = name = material = code = None; sizes = []
        for t in texts:
            flat = ' '.join(t.split())
            if price is None and re.fullmatch(r'S/\s?\d+(\.\d{1,2})?', flat):
                price = float(flat.replace('S/', '').strip()); continue
            if re.match(r'tallas?\s*:', flat, re.I): sizes = sizes_from(t); continue
            if flat.lower().startswith('material'):
                material = flat.split(':', 1)[-1].strip().rstrip('.').strip() or None; continue
            if CODE.match(flat): code = flat.upper(); continue
            if re.fullmatch(r'\(\d+\)', flat): continue
            if name is None or len(flat) > len(name): name = flat
        if price is None or not name: continue
        photos = [i for i in p['imgs'] if media.get(i['id'], {}).get('mimeType') in ('image/jpeg', 'image/png') and (i['w'] or 0) > 250]
        photo = max(photos, key=lambda i: (i['w'] or 0) * (i['h'] or 0)) if photos else None
        pretty = nice_name(name)
        base = code.lower() if code else slugify(pretty)
        n = seen_slugs.get(base, 0) + 1; seen_slugs[base] = n
        slug = base if n == 1 else f'{base}-{n}'
        image = None
        if photo:
            image = f'/catalogo/{slug}.webp'
            images.append({'url': media[photo['id']]['url'], 'file': f'{slug}.webp'})
        products.append({
            'slug': slug, 'code': code, 'name': pretty, 'category': cat_slug, 'categoryName': cat_name,
            'subcategory': section, 'price': price, 'sizes': sizes, 'material': material,
            'image': image, 'exclusive': False, 'source': f'{folder} p{p["page"]}',
        })

json.dump(products, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(images, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
from collections import Counter
print('productos', len(products), 'con foto', len(images))
for (c, s), n in sorted(Counter((p['categoryName'], p['subcategory']) for p in products).items(), key=lambda x: (x[0][0], str(x[0][1]))):
    print(f'  {c:28s} {str(s):24s} {n}')
print('sin subcategoría:', [p['source'] for p in products if not p['subcategory']][:10])
print('sin tallas:', len([p for p in products if not p['sizes']]), ' códigos duplicados:', [c for c, n in Counter(p['code'] for p in products if p['code']).items() if n > 1][:10])
