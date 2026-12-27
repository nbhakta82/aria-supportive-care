#!/usr/bin/env python3
"""The map of supportive care against the disease guidelines (AMGs), for the pages "by cancer".

    python3 pipeline/amg_map.py build     sources/carebook/amg-map.json -> content/carebook/by-cancer.json
    python3 pipeline/amg_map.py check     every quote is found on its page (downloads the public AMG PDFs once)

The map is edited in sources/carebook/amg-map.json. Each row names the guideline, the page and a short exact quote.
"""
import hashlib
import json
import sys
import urllib.request
from pathlib import Path

from read_cpr import squash

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'sources' / 'carebook' / 'amg-map.json'
TARGET = ROOT / 'content' / 'carebook' / 'by-cancer.json'
CACHE = ROOT / '.cache' / 'amg'
RELATIONS = ('specific', 'general-repeated', 'pointer', 'mention')
STATUS = ('This map is a draft made by AI agents from the public guidelines. Every quote was checked against its page; '
          'the judgement of where advice belongs has not been reviewed by a clinician.')


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def build():
    data = load(SOURCE)
    catalogue = load(ROOT / 'content' / 'carebook' / 'catalogue.json')
    known = {i['name'] for column in catalogue['columns'] for group in column for part in group['lists'] for i in part['items']}
    diseases = []
    for disease in data['diseases']:
        rows = []
        for row in disease['topics']:
            if row['relation'] not in RELATIONS:
                sys.exit(f'amg_map: unknown relation {row["relation"]}')
            if row['topic'] not in known:
                sys.exit(f'amg_map: "{row["topic"]}" is not a topic of content/carebook/catalogue.json')
            rows.append({k: row.get(k) for k in ('topic', 'relation', 'section', 'pages', 'quote', 'note')})
        amg = {k: disease['amg'][k] for k in ('title', 'version', 'date', 'url')}
        diseases.append({'name': disease['name'], 'slug': disease['slug'], 'amg': amg,
                         'topics': sorted(rows, key=lambda r: (RELATIONS.index(r['relation']), r['topic'], r['pages']))})
    TARGET.write_text(json.dumps({'status': STATUS, 'diseases': diseases}, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'by-cancer.json: {len(diseases)} guidelines, {sum(len(d["topics"]) for d in diseases)} rows')


def check():
    import fitz

    CACHE.mkdir(parents=True, exist_ok=True)
    wrong = 0
    for disease in load(SOURCE)['diseases']:
        amg = disease['amg']
        path = CACHE / amg['url'].rsplit('/', 1)[1]
        if not path.is_file():
            urllib.request.urlretrieve(amg['url'], path)
        if amg.get('sha256') and hashlib.sha256(path.read_bytes()).hexdigest() != amg['sha256']:
            sys.exit(f'amg_map: {path.name} is not the file the map was made from. Make the map again.')
        pdf = fitz.open(path)
        for row in disease['topics']:
            pages = ''.join(squash(pdf[n - 1].get_text()) for n in row['pages'])
            if squash(row['quote']) not in pages:
                wrong += 1
                print(f'  {disease["name"]}, {row["topic"]}, page {row["pages"]}: quote not found: {row["quote"]}')
    if wrong:
        sys.exit(f'amg_map: {wrong} quotes are not on their page')
    print('amg_map: every quote is on its page')


if __name__ == '__main__':
    if sys.argv[1:] == ['build']:
        build()
    elif sys.argv[1:] == ['check']:
        check()
    else:
        sys.exit(__doc__)
