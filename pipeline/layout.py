#!/usr/bin/env python3
"""Lay out a pathway: measure its words, size every box to them, and place boxes and lines.

    python3 pipeline/layout.py PANC_SUPP       then: npm run pathway && npm run check:content

Reads content/<TOPIC>/pathway-plan.json and writes content/<TOPIC>/pathway.json. A topic without a plan (methotrexate)
keeps its pathway.json by hand. The plan says what each box says and where it stands in words; nobody counts units:

  nodes   id, kind, opens, source, url as in pathway.json
          title (cards, tools, diamonds: their lines), heading and text (paragraphs; lines are broken here)
          x or cx (left edge or middle), w; y, or under: [ids] with gap, or middle: id (same height as that box)
  rows    lists of ids whose text panels get the same height
  edges   from, to, out and into (top, right, bottom, left), at (where the line turns) or
          before (how far above the box it ends on it turns); via and row (down
          between two boxes of a row, to a box below it), label, labelAt, style
Needs pipeline/requirements.txt.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# As in scripts/pathway.mjs: size, line height, and the font file a browser takes for the weight
BODY, NOTE, TITLE, DECISION, HEAD, SMALL = (
    (11, 14, 'sjs-regular'), (11, 14, 'sjs-book'), (18, 23, 'sjs-medium'), (12, 16, 'sjs-medium'), (12, 16, 'sjs-medium'), (10, 13, 'sjs-regular'))
BLANK = 6
# The same font measures a little wider on some computers, where a full box then overflows: keep 2% to spare.
# A plan may set "spare": 0 where its drawing already passed the browser check without it.
SPARE = 0.02
spare = SPARE
fonts = {}


def width(text, style):
    size, _, name = style
    if name not in fonts:
        from fontTools.ttLib import TTFont
        font = TTFont(ROOT / 'public' / 'fonts' / f'{name}.woff2')
        fonts[name] = (font.getBestCmap(), font['hmtx'], font['head'].unitsPerEm)
    cmap, advance, em = fonts[name]
    return (1 + spare) * sum(advance[cmap[ord(c)]][0] / em if ord(c) in cmap else 0.6 for c in text) * size


def wrap(paragraphs, style, room):
    out = []
    for paragraph in paragraphs:
        if paragraph == '':
            out.append('')
            continue
        line = ''
        for word in paragraph.split(' '):
            if width(word, style) > room:
                sys.exit(f'layout: "{word}" is wider than its box ({room} units)')
            if line and width(f'{line} {word}', style) > room:
                out.append(line)
                line = word
            else:
                line = f'{line} {word}'.strip()
        out.append(line)
    # No single short word alone on the last line, where the line above can spare one
    for i in range(1, len(out)):
        last = i == len(out) - 1 or out[i + 1] == ''
        if last and out[i] and ' ' not in out[i] and out[i - 1].count(' ') > 2 and len(out[i]) < 8:
            head, moved = out[i - 1].rsplit(' ', 1)
            if width(f'{moved} {out[i]}', style) <= room:
                out[i - 1], out[i] = head, f'{moved} {out[i]}'
    return out


def tall(lines, style):
    return sum(BLANK if line == '' else style[1] for line in lines)


def size(node):
    """Break the lines of a box and give it the height they need."""
    kind, n = node['kind'], {k: node[k] for k in ('id', 'kind') if k in node}
    n.update(x=0, y=0, w=node.get('w', 0), h=0)
    text = node.get('text', [])
    if kind in ('title', 'section', 'tool'):
        n['lines'] = node['title']
        n['h'] = node.get('h', 60 if len(n['lines']) == 1 else 20 + 23 * len(n['lines']))
        if max(width(line, TITLE) for line in n['lines']) > n['w'] - 24:
            sys.exit(f'layout: the title of {n["id"]} is wider than its box')
        if text:
            n['body'] = wrap(text, BODY, n['w'] - 30)
            n['bodyH'] = 20 + tall(n['body'], BODY)
    elif kind == 'decision':
        n['lines'] = node['title']
        need, count = 0, len(n['lines'])
        for i, line in enumerate(n['lines']):
            off = max(abs((i - count / 2) * 16), abs((i + 1 - count / 2) * 16))
            need = max(need, width(line, DECISION) / 2 + off + 8)
        n['w'] = n['h'] = max(node.get('w', 0), int(need * 2 / 10 + 1) * 10)
    elif kind == 'note':
        n['lines'] = wrap(text, NOTE, n['w'] - 24)
        n['h'] = 20 + tall(n['lines'], NOTE)
    elif kind == 'adaptation':
        n['heading'] = wrap(node['heading'], HEAD, n['w'] - 46)
        n['lines'] = wrap(text, NOTE, n['w'] - 26)
        n['h'] = 32 + 16 * len(n['heading']) + tall(n['lines'], NOTE)
    elif kind == 'text':
        n['lines'] = wrap(text, SMALL, n['w'])
        n['h'] = 6 + tall(n['lines'], SMALL)
    else:
        sys.exit(f'layout: unknown kind {kind} in {n["id"]}')
    if node.get('align'):
        n['align'] = node['align']
    n['opens'] = node.get('opens')
    if node.get('url'):
        n['url'] = node['url']
    n['source'] = node.get('source')
    return n


def full(n):
    return n['h'] + n.get('bodyH', 0)


def side(n, where, card=True):
    middle = n['y'] + n['h'] / 2
    return {'top': (n['x'] + n['w'] / 2, n['y']), 'bottom': (n['x'] + n['w'] / 2, n['y'] + full(n)),
            'left': (n['x'], middle), 'right': (n['x'] + n['w'], middle)}[where]


def line(edge, nodes):
    a, b = nodes[edge['from']], nodes[edge['to']]
    out, into = edge.get('out', 'bottom'), edge.get('into', 'top')
    (x1, y1), (x2, y2) = side(a, out), side(b, into)
    x1, y1 = edge.get('startX', x1), edge.get('startY', y1)
    x2, y2 = edge.get('endX', x2), edge.get('endY', y2)
    up, across = ('top', 'bottom'), ('left', 'right')
    if 'via' in edge:  # along the lines that lead to a row, down between two of its boxes, then into a box below
        bus = nodes[edge['row']]['y'] - edge['before']
        points = [(x1, y1), (x1, bus), (edge['via'], bus), (edge['via'], y2), (x2, y2)]
    elif abs(x1 - x2) < 1 and out in up and into in up:
        points = [(x1, y1), (x1, y2)]
    elif abs(y1 - y2) < 1 and out in across and into in across:
        points = [(x1, y1), (x2, y1)]
    elif out in up and into in up:
        at = y2 - edge['before'] if 'before' in edge else edge.get('at', (y1 + y2) / 2)
        points = [(x1, y1), (x1, at), (x2, at), (x2, y2)]
    elif out in across and into in across:
        at = edge.get('at', (x1 + x2) / 2)
        points = [(x1, y1), (at, y1), (at, y2), (x2, y2)]
    elif out in across:
        points = [(x1, y1), (x2, y1), (x2, y2)]
    else:
        points = [(x1, y1), (x1, y2), (x2, y2)]
    if edge.get('style', 'flow') == 'flow':  # the arrowhead stops just short of the box
        (px, py), (ex, ey) = points[-2], points[-1]
        points[-1] = (ex - (3 if ex > px else -3 if ex < px else 0), ey - (3 if ey > py else -3 if ey < py else 0))
    done = {'from': edge['from'], 'to': edge['to'], 'points': [[round(x, 1), round(y, 1)] for x, y in points]}
    if edge.get('style'):
        done['style'] = edge['style']
    if edge.get('label'):
        (px, py), (ex, ey) = points[0], points[1]
        done['label'] = edge['label']
        # On the first stretch of the line; on a straight arrow a little nearer to the question than to the arrowhead
        part = 0.5 if len(points) > 2 else 0.4
        done['labelAt'] = edge.get('labelAt') or [round(px + (ex - px) * part, 1), round(py + (ey - py) * part, 1)]
    return done


def layout(plan):
    global spare
    spare = plan.get('spare', SPARE)
    nodes = {n['id']: size(n) for n in plan['nodes']}
    for row in plan.get('rows', []):
        high = max(nodes[i].get('bodyH', 0) for i in row)
        for i in row:
            if nodes[i].get('body'):
                nodes[i]['bodyH'] = high
    done = set()
    for node in plan['nodes']:
        n = nodes[node['id']]
        n['x'] = node['x'] if 'x' in node else node['cx'] - n['w'] / 2
        for ask in [*node.get('under', []), *([node['middle']] if 'middle' in node else [])]:
            if ask not in done:
                sys.exit(f'layout: {node["id"]} refers to {ask}, which does not stand before it')
        if 'middle' in node:
            m = nodes[node['middle']]
            n['y'] = m['y'] + m['h'] / 2 - n['h'] / 2
        elif 'under' in node:
            n['y'] = max(nodes[i]['y'] + full(nodes[i]) for i in node['under']) + node.get('gap', 40)
        else:
            n['y'] = node['y']
        n['x'], n['y'] = round(n['x'], 1), round(n['y'], 1)
        done.add(node['id'])
    high = int(max(n['y'] + full(n) for n in nodes.values()) + 16)
    return {'meta': plan['meta'], 'width': plan['width'], 'height': high, 'nodes': list(nodes.values()),
            'edges': [line(e, nodes) for e in plan['edges']]}


def words(pathway):
    return sum(len(' '.join([*n.get('heading', []), *n['lines'], *n.get('body', [])]).split()) for n in pathway['nodes'])


def main(topic):
    folder = ROOT / 'content' / topic
    result = layout(json.loads((folder / 'pathway-plan.json').read_text(encoding='utf-8')))
    (folder / 'pathway.json').write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{topic}: {len(result["nodes"])} boxes, {len(result["edges"])} lines, {words(result)} words, {result["width"]} x {result["height"]}')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
