#!/usr/bin/env python3
"""Start a new topic from its CPR, as a text page. A pathway is added later, after global review.

    python3 pipeline/new_topic.py MUC_SUPP mucositis "Mucositis" CPR.docx CPR.pdf [--review global|high-income]

The topic key is ARIA's library key (METH_SUPP, TLS_SUPP, ...). The name must be the one in the Care Book list.
Writes sources/<KEY>/cpr.docx, cpr.pdf, cpr.json and a first content/<KEY>/topic.json from the CPR's headings; then
run pipeline/build.py <KEY>. Check the recipe: the tab names and which heading goes where.
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

import read_cpr
from build import heading_paths

ROOT = Path(__file__).resolve().parent.parent
FRONT = ('Preface', 'Tall Man Lettering', 'Abbreviations List', 'List of Abbreviations', 'Methodology', 'How to use this Document',
         'Appendix I. Methodology', 'A Word About the Global Partners')
# CPR chapter -> ARIA tab code and name, in the order ARIA shows them
TABS = [('Background', 'SUPP15', 'Background'), ('Diagnosis', 'SUPP2', 'Diagnosis'),
        ('Prevention', 'SUPP3', 'Prevention & Prophylaxis'), ('Treatment', 'SUPP4', 'Treatment'),
        ('Initial Management', 'SUPP4', 'Initial Management'), ('Ongoing Management', 'SUPP7', 'Ongoing Management'),
        ('Management', 'SUPP7', 'Management'), ('Monitoring', 'SUPP5', 'Monitoring & Assessment'),
        ('Resources', 'SUPP6', 'Resources')]


def code_for(title, used):
    base = re.sub(r'[^A-Za-z0-9]', '', title).upper()[:18] or 'SECTION'
    code, n = base, 2
    while code in used:
        code, n = f'{base}{n}', n + 1
    used.add(code)
    return code


def recipe(cpr, key, slug, name, review):
    blocks = cpr['blocks']
    paths = heading_paths(blocks)
    chapters = list(dict.fromkeys(b['section'] for b in blocks if b['section'] not in FRONT))
    tabs, used = [], set()
    for chapter in chapters:
        tab = next((t for t in TABS if chapter.startswith(t[0])), None)
        if not tab:
            sys.exit(f'new_topic: the chapter "{chapter}" has no ARIA tab. Add it to TABS in pipeline/new_topic.py.')
        sections = []
        seconds = list(dict.fromkeys(p.split(' > ')[1] for p in paths if p.startswith(chapter + ' > ')))
        if not seconds or tab[1] in ('SUPP15', 'SUPP6'):
            label = 'Patient and Family Education' if tab[1] == 'SUPP6' else chapter
            sections.append({'code': code_for('RESOURCES' if tab[1] == 'SUPP6' else chapter, used), 'label': label,
                             'from': [chapter]})
        else:
            intro = [i for i, p in enumerate(paths) if p == chapter and blocks[i]['kind'] != 'h1']
            for n, heading in enumerate(seconds):
                entry = ([f'{chapter}/'] if n == 0 and intro else []) + [f'{chapter} > {heading}']
                sections.append({'code': code_for(heading, used), 'label': heading, 'from': entry})
        tabs.append({'code': tab[1], 'label': tab[2], 'sections': sections})
    order = [t[1] for t in TABS]
    tabs.sort(key=lambda t: order.index(t['code']))
    return {
        'comment': 'The recipe of this topic: which parts of the CPR go to which tab and section. See docs/ADD-A-TOPIC.md.',
        'key': key, 'slug': slug, 'name': name, 'itemCode': None, 'stage': 'text',
        'review': {'level': review, 'note': 'Pages built from the CPR; the pages themselves are not yet reviewed.'},
        'pagesVersion': '0.1.0', 'reviewed': False, 'tabs': tabs,
        'about': {'from': [s for s in FRONT if any(b['section'] == s for b in blocks)]}, 'leftOut': [],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('key')
    parser.add_argument('slug')
    parser.add_argument('name')
    parser.add_argument('docx')
    parser.add_argument('pdf')
    parser.add_argument('--review', choices=('global', 'high-income'), default='high-income')
    args = parser.parse_args()
    source, content = ROOT / 'sources' / args.key, ROOT / 'content' / args.key
    if (content / 'topic.json').exists():
        sys.exit(f'new_topic: content/{args.key} exists already. For a new CPR version, replace the two CPR files.')
    source.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(args.docx, source / 'cpr.docx')
    shutil.copyfile(args.pdf, source / 'cpr.pdf')
    read_cpr.main(args.key)
    cpr = json.loads((source / 'cpr.json').read_text(encoding='utf-8'))
    content.mkdir(parents=True, exist_ok=True)
    topic = recipe(cpr, args.key, args.slug, args.name, args.review)
    (content / 'topic.json').write_text(json.dumps(topic, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'Recipe written: content/{args.key}/topic.json ({len(topic["tabs"])} tabs). Now: python3 pipeline/build.py {args.key}')


if __name__ == '__main__':
    main()
