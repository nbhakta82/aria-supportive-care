#!/usr/bin/env python3
"""Write the documents of a topic, in ARIA's format, from its recipe and the CPR as read.

    python3 pipeline/build.py METH_SUPP        one topic
    python3 pipeline/build.py --all            every topic in content/

Reads content/<TOPIC>/topic.json and sources/<TOPIC>/cpr.json. Writes content/<TOPIC>/documents/*.json,
the CPR's figures as pictures, and public/cpr/<TOPIC>.pdf. Never edit what it writes: change the recipe or the CPR.
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# ARIA's documents for a supportive care topic, and the list inside each: tab code -> (document, list, field)
TABS = {
    'SUPP2': ('SUPPORTIVE_CARE_DIAGNOSIS', 'supportive_care_diagnosis_val', 'diagnosis'),
    'SUPP3': ('SUPPORTIVE_CARE_PREVENTION_N_PROPHYLAXIS', 'supportive_care_prevention_n_prophylaxis_val', 'Prevention_N_Prophylaxis'),
    'SUPP4': ('SUPPORTIVE_CARE_TREATMENT', 'supportive_care_treatment_val', 'treatment'),
    'SUPP5': ('SUPPORTIVE_CARE_MONITORING_N_ASSESSMENT', 'supportive_care_monitoring_n_assessment_val', 'monitoringNAssessment'),
    'SUPP6': ('SUPPORTIVE_CARE_RESOURCES', 'supportive_care_resources_val', 'resources'),
    'SUPP7': ('SUPPORTIVE_CARE_MANAGEMENT', 'supportive_care_management_val', 'management'),
    'SUPP8': ('SUPPORTIVE_CARE_RISK_STRATIFICATION', 'supportive_care_risk_stratification_val', 'riskStratification'),
    'SUPP15': ('SUPPORTIVE_CARE', 'supportive_care_val', 'landingPageDetail'),
}
CLINICAL_KINDS = ('p', 'li', 'table', 'foot', 'caption', 'h2', 'h3', 'h4')


def fail(message):
    sys.exit(f'build: {message}')


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def move_links(value, moved, numbers):
    """The CPR's words stay; only where an address has moved does the link go to the new one. Reference numbers are
    left off unless the recipe says "showCitations": ARIA shows them only in the CPR."""
    if isinstance(value, str):
        for old, new in moved.items():
            value = value.replace(f']({old})', f']({new})')
        return value if numbers else re.sub(r'\^\[[\d,–-]+\]\^', '', value)
    if isinstance(value, list):
        return [move_links(v, moved, numbers) for v in value]
    if isinstance(value, dict):
        return {k: move_links(v, moved, numbers) for k, v in value.items()}
    return value


def heading_paths(blocks):
    """For each block, the heading path it stands under, such as 'Diagnosis > Acute Kidney Injury'."""
    stack, paths = {}, []
    for block in blocks:
        kind = block['kind']
        if kind in ('h1', 'h2', 'h3', 'h4'):
            level = int(kind[1])
            stack = {k: v for k, v in stack.items() if k < level}
            stack[level] = block['text']
        paths.append(' > '.join(stack[k] for k in sorted(stack)))
    return paths


def select(blocks, paths, wanted):
    """Positions of the blocks of one 'from' entry."""
    only = wanted.endswith('/')
    target = wanted.rstrip('/')
    found = [i for i, path in enumerate(paths)
             if path == target or (not only and path.startswith(target + ' > '))]
    if not found:
        fail(f'the CPR has no heading "{target}". Its headings are:\n  ' + '\n  '.join(sorted(set(paths))))
    return found


def table_row(cells, code, number):
    row = {'displayCode': code, 'sNo': number}
    column, merged = 1, []
    for cell in cells:
        for _ in range(cell.get('span', 1)):
            row[f'tableCol{column}'] = cell['text']
            if cell.get('merged'):
                merged.append(f'tableCol{column}')
            column += 1
        if cell.get('adapted'):
            row['adapted'] = 'Y'
    if merged:
        row['rowMerge'] = merged
    return row


def rows(blocks, chosen, label):
    """ARIA's text rows for the chosen blocks. A heading that only repeats the section's name is left out, and so are
    the reference lists printed under tables: the references are all under Resources."""
    out, caption, listing = [], None, False
    for i in chosen:
        block = blocks[i]
        kind = block['kind']
        if kind == 'h1' or (kind in ('h2', 'h3', 'h4') and (i == chosen[0] or block['text'].casefold() == label.casefold())):
            continue
        if kind == 'foot':
            words = re.sub(r'\*\*', '', block['text'])
            if re.match(r'References?:', words) or (listing and re.match(r'\d+\.\s', words)):
                listing = True
                continue
        listing = False
        if caption and kind != 'table':
            # A line in the style of a table title that stands over text, such as "OR" between two criteria, or the title
            # of a figure that is a picture
            figure = f' (see page {caption.get("page")} of the CPR)' if caption['text'].startswith('Figure ') else ''
            out.append({'sNo': len(out) + 1, 'blockId': caption['id'], 'page': caption.get('page'), 'displayType': 'PARAGRAPH',
                        'description': f'**{caption["text"]}**{figure}'})
            caption = None
        row = {'sNo': len(out) + 1, 'blockId': block['id'], 'page': block.get('page')}
        if block.get('adapted'):
            row['adapted'] = 'Y'
        if kind == 'caption':
            caption = block
            continue
        if kind in ('h2', 'h3', 'h4'):
            row.update(displayType='PARAGRAPH', description=f'**{block["text"]}**', heading=int(kind[1]))
        elif kind == 'li':
            row.update(displayType='ORDEREDLIST' if block.get('ordered') else 'BULLET',
                       description=block['text'], bulletHierarchy=str(block['level']))
        elif kind == 'foot':
            row.update(displayType='FOOTNOTE', description=block['text'])
        elif kind == 'table':
            # The CPR writes a table's column headings in bold. Table 1 has none: every row of it is content.
            head = all(c['text'].startswith('**') for c in block['rows'][0])
            first = table_row([dict(c, text=c['text'].replace('**', '')) for c in block['rows'][0]] if head else [],
                              'TABLEHEADER', 1)
            details = [dict(first, tableTitle=caption['text'] if caption else '')]
            details += [table_row(cells, 'RECORD', n) for n, cells in enumerate(block['rows'][1 if head else 0:], start=2)]
            row.update(displayType='TABLE', tableDetails=details)
            caption = None
        else:
            row.update(displayType='PARAGRAPH', description=block['text'])
        out.append(row)
    if caption:
        # A title over a drawing or picture that has no words of its own, such as the methodology pyramid.
        print(f'  check: "{caption["text"]}" (page {caption.get("page")}) has no table under it. '
              'If the CPR draws something there, the page only names it.')
        out.append({'sNo': len(out) + 1, 'blockId': caption['id'], 'page': caption.get('page'), 'displayType': 'PARAGRAPH',
                    'description': f'**{caption["text"]}** (see page {caption.get("page")} of the CPR)'})
    return out


def figure_pictures(topic, cpr, folder, target):
    """Cut each figure that the CPR draws out of its page, so that the original can be shown beside our pathway."""
    import fitz

    captions = [b for b in cpr['blocks'] if b['text' if 'text' in b else 'kind'].startswith('**Figure ')]
    if not captions:
        return {}
    pdf = fitz.open(folder / 'cpr.pdf')
    found = {}
    for number, block in enumerate(captions, start=1):
        title = block['text'].replace('**', '')
        page = pdf[block['page'] - 1]
        top = page.search_for(title[:30])
        below = [r for r in page.search_for('Abbreviations:') if top and r.y0 > top[0].y1]
        if not top or not below:
            fail(f'cannot find where "{title}" begins and ends on page {block["page"]}')
        clip = fitz.Rect(page.rect.x0 + 40, top[0].y1 + 4, page.rect.x1 - 40, below[0].y0 - 4)
        name = f'figure-{number}.png'
        page.get_pixmap(clip=clip, dpi=150).save(target / name)
        found[block['id']] = {'file': name, 'title': title, 'page': block['page']}
    return found


def build(key):
    folder = ROOT / 'content' / key
    source = ROOT / 'sources' / key
    topic = load(folder / 'topic.json')
    cpr = load(source / 'cpr.json')
    updates = source / 'link-updates.json'
    moved = load(updates)['moved'] if updates.is_file() else {}
    if topic['key'] != key:
        fail(f'content/{key}/topic.json names another topic: {topic["key"]}')
    if topic['stage'] not in ('text', 'pathway'):
        fail('"stage" is "text" (high-income review only) or "pathway" (after global review)')
    if topic['stage'] == 'pathway' and topic['review']['level'] != 'global':
        fail('a pathway page needs a CPR that has completed global review ("review": {"level": "global"})')
    blocks = cpr['blocks']
    paths = heading_paths(blocks)
    used = {}

    def take(entries, label):
        chosen = []
        for wanted in entries:
            chosen += select(blocks, paths, wanted)
        chosen = sorted(set(chosen))
        for i in chosen:
            if i in used:
                fail(f'"{blocks[i].get("text", blocks[i]["id"])[:60]}" is used twice: {used[i]} and {label}')
            used[i] = label
        return chosen

    documents = {}
    target = folder / 'documents'
    if target.exists():
        shutil.rmtree(target)
    target.mkdir(parents=True)
    pictures = figure_pictures(topic, cpr, source, target)
    item = topic['itemCode'] or key
    tab_rows = []
    for number, tab in enumerate(topic['tabs'], start=1):
        if tab['code'] not in TABS:
            fail(f'unknown tab code {tab["code"]}')
        name, list_name, field = TABS[tab['code']]
        sections = []
        for section in tab['sections']:
            if not section['code'].isalnum():
                fail(f'section code {section["code"]}: letters and numbers only, ARIA cuts codes at "_"')
            chosen = take(section['from'], section['code'])
            details = rows(blocks, chosen, section['label'])
            for row in details:
                if row['blockId'] in pictures:
                    row['figure'] = pictures[row['blockId']]
            sections.append({
                'subMenu': tab['code'], 'sidebarCategory': section['label'], 'sidebarCategoryCode': section['code'],
                'section': section['label'],
                ('landingPageFullDetail' if tab['code'] == 'SUPP15' else 'sectiondetails'): details,
            })
        if tab['code'] == 'SUPP6' and cpr['references']:
            sections.append({
                'subMenu': 'SUPP6', 'sidebarCategory': 'References', 'sidebarCategoryCode': 'REFERENCES',
                'section': 'References',
                'sectiondetails': [{'sNo': r['n'], 'displayType': 'ORDEREDLIST', 'bulletHierarchy': '1',
                                    'description': r['text'], 'level': r['level']} for r in cpr['references']],
            })
        documents[name] = {'_id': name, list_name: [{'itemCode': item, field: sections}]}
        if tab['code'] != 'SUPP15':
            tab_rows.append({'subMenu': tab['label'], 'subMenuCode': tab['code'], 'tabSno': str(number),
                             'display': 'Visible', 'itemCodeMapList': item})

    about = take(topic['about']['from'], 'about')
    documents['ABOUT'] = {'_id': 'ABOUT', 'sections': [
        {'title': title, 'sectiondetails': rows(blocks, [i for i in about if blocks[i]['section'] == title], title)}
        for title in dict.fromkeys(blocks[i]['section'] for i in about)]}
    for entry in topic['leftOut']:
        take(entry['from'], 'leftOut')
    unused = [b for i, b in enumerate(blocks) if i not in used and b['kind'] in CLINICAL_KINDS]
    if unused:
        fail('parts of the CPR are on no page. Add their headings to the recipe:\n  '
             + '\n  '.join(f'{b["id"]} ({paths[blocks.index(b)]}): {b.get("text", "table")[:60]}' for b in unused[:20]))

    documents['CAREBOOK_ENTRY'] = {
        '_id': 'CAREBOOK_ENTRY',
        'carebook_val': {'itemCode': item, 'itemName': topic['name'], 'isDataAvailable': 'true',
                         'tabOrder': ','.join(t['subMenuCode'] for t in tab_rows)},
        'carebook_tabs_val': tab_rows,
    }
    for name, document in documents.items():
        save(target / f'{name}.json', move_links(document, moved, topic.get('showCitations', False)))
    save(folder / 'cpr-info.json', {
        'comment': 'Written by pipeline/build.py from the CPR.',
        'title': cpr['meta']['title'], 'version': cpr['meta']['version'], 'updated': cpr['meta']['updated'],
        'references': len(cpr['references']),
    })
    public = ROOT / 'public' / 'cpr'
    public.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source / 'cpr.pdf', public / f'{key}.pdf')
    print(f'{key}: {len(documents)} documents, {len(used)} of {len(blocks)} parts of the CPR placed, '
          f'{len(pictures)} figure(s)')


def topics():
    return sorted(p.parent.name for p in (ROOT / 'content').glob('*/topic.json'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('topic', nargs='?')
    parser.add_argument('--all', action='store_true')
    args = parser.parse_args()
    if not args.all and not args.topic:
        parser.error('name a topic, or --all')
    for key in topics() if args.all else [args.topic]:
        build(key)


if __name__ == '__main__':
    main()
