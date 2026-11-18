import sys, re, json, html
src = open(sys.argv[1], encoding='utf-8').read()
# Comillas dentro de los textos vienen como \\" (doble escape): las cambiamos por comillas tipográficas.
src = src.replace('\\\\"', '”')
dec = json.JSONDecoder()

# 1) Mapa de medios: id -> url más grande
media = {}
for m in re.finditer(r'\{"type":"[A-Z_]+","id":"(M[A-Za-z0-9_-]{10})"', src):
    try:
        obj, _ = dec.raw_decode(src, m.start())
    except Exception:
        continue
    files = obj.get('files') or []
    files = [f for f in files if not f.get('watermarked')] or files
    best = max(files, key=lambda f: (f.get('width') or 0) * (f.get('height') or 0), default=None)
    if best: media[obj['id']] = best

# 2) Documento
i = src.find('"Bj":{"A":{"A":"')
j = src.find('"D":{', i)
doc, _ = dec.raw_decode(src, j + 4)
pages = doc['A']['A']
print('pages', len(pages), 'media', len(media), file=sys.stderr)

def walk(el, out, ox=0, oy=0):
    if isinstance(el, dict):
        x = ox + float(el.get('A', 0) or 0) if isinstance(el.get('A'), (int, float)) else ox
        y = oy + float(el.get('B', 0) or 0) if isinstance(el.get('B'), (int, float)) else oy
        t = el.get('A?')
        a = el.get('a')
        if t == 'K' and isinstance(a, dict) and isinstance(a.get('C'), dict):
            txt = ''.join(s for s in a['C'].get('A', []) if isinstance(s, str)).replace('\n', '\n').strip()
            if txt: out['texts'].append({'t': txt, 'x': x, 'y': y, 'w': el.get('D'), 'h': el.get('C')})
        s = json.dumps(el)
        if t in ('H', 'J', 'C', 'I', 'B'):
            ids = set(re.findall(r'"(M[A-Za-z0-9_-]{10})"', json.dumps({k: v for k, v in el.items() if k != 'E'})))
            for mid in ids:
                if mid in media:
                    out['imgs'].append({'id': mid, 'x': x, 'y': y, 'w': el.get('D'), 'h': el.get('C')})
        for k, v in el.items():
            if k in ('E',) and isinstance(v, list):
                for c in v: walk(c, out, x if t in ('d','I') else ox, y if t in ('d','I') else oy)
            elif isinstance(v, (dict, list)) and k not in ('a',):
                walk(v, out, ox, oy)
    elif isinstance(el, list):
        for c in el: walk(c, out, ox, oy)

result = []
for n, p in enumerate(pages, 1):
    out = {'texts': [], 'imgs': []}
    walk(p.get('E', []), out)
    # quitar duplicados de imagen
    seen=set(); imgs=[]
    for im in out['imgs']:
        k=(im['id'],round(im['x']),round(im['y']))
        if k not in seen: seen.add(k); imgs.append(im)
    result.append({'page': n, 'texts': out['texts'], 'imgs': imgs})
json.dump({'pages': result, 'media': media}, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for r in result:
    print(r['page'], 'textos', len(r['texts']), 'imgs', len(r['imgs']), '|', ' / '.join(t['t'][:30] for t in r['texts'][:8]))
