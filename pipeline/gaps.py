"""The list a content expert marks: what a drawing does not say and could harm a child if followed alone.

    python3 pipeline/gaps.py SEPSIS_SUPP PANC_SUPP --out ~/Downloads    a private copy
    python3 pipeline/gaps.py --publish                                  the team's copy, in docs/

Reads sources/<KEY>/cases.json. A private copy is one Word file, in a folder outside the project: it is public.
The team's copy is a page and a Word table of every topic, public by the director's decision of 29 December 2026,
and the same lines for the page #/left-out of the test site.
"""
import argparse
import hashlib
import io
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = 'docs/MISSING-FROM-THE-DRAWINGS.md'
TABLE = 'docs/Missing-from-the-drawings.docx'
LIST = 'src/host/left-out.json'
ON_THE_SITE = 'https://nbhakta82.github.io/aria-supportive-care/#/left-out'
SITE = 'https://nbhakta82.github.io/aria-supportive-care/#/care-book/supportive-care/topics/'
# The kinds of warning a line of cases.json can have; a line without one of these stands under 'other'
KINDS = ('never', 'stop', 'escalate', 'time', 'dose', 'other')
DOWNLOAD = f'https://github.com/nbhakta82/aria-supportive-care/raw/main/{TABLE}'
MARKS = {'D': 'must be on the drawing', 'T': 'the text page is enough', 'X': 'not a real concern'}
PURPOSE = 'For expert review only. Not for clinical use.'
# A short description that drops a condition, shown to the reader as long as the list still holds it
EXAMPLE = ('Delay debridement to 4 weeks', 'If possible, delay debridement until 4 weeks.')


def passage(quote):
    """What makes two quotes the same passage: case, spacing and end punctuation do not; every sign and number does."""
    return ' '.join(quote.lower().split()).rstrip(' .,;:')


def rows(cases, every=False):
    """Items that are not drawn (the harmful ones, or all), each guideline passage once: harmful first, in page order."""
    items = [i for c in cases['cases'] for i in c['must']] + cases.get('warnings', [])
    found = {}
    for item in sorted(items, key=lambda i: i.get('harm') != 'high'):
        if item.get('not_drawn') and (every or item.get('harm') == 'high'):
            found.setdefault((item['page'], passage(item['quote'])), item)
    return sorted(found.values(), key=lambda i: (i.get('harm') != 'high', i['page']))


def plain(quote):
    """The guideline's words without citation numbers and formatting marks."""
    return re.sub(r'\^\[[\d,–-]+\]\^|\*\*|\^', '', quote)


def read(key, every=False):
    """The recipe of a topic and its lines."""
    recipe = json.loads((ROOT / 'content' / key / 'topic.json').read_text(encoding='utf-8'))
    cases = json.loads((ROOT / 'sources' / key / 'cases.json').read_text(encoding='utf-8'))
    # A line that says "this child" means the made-up child of its case: the test site shows who that is
    for case in cases['cases']:
        for item in case['must']:
            item['case'] = {'id': case['id'], 'child': case['child']}
    return recipe, rows(cases, every)


def cpr_version(key):
    info = json.loads((ROOT / 'content' / key / 'cpr-info.json').read_text(encoding='utf-8'))
    return f"CPR version {info['version']}, {info['updated']}"


def list_version(topics):
    """Eight characters that change when any line of any topic changes. topics: (key, lines)."""
    lines = [[key, i['page'], i.get('say', ''), plain(i['quote'])] for key, items in topics for i in items]
    return hashlib.sha256(json.dumps(lines).encode('utf-8')).hexdigest()[:8]


def version_line(version):
    return f'List version: {version} (it changes whenever a line of the list changes)'


def write(topics, path, every=False, version=None):
    """The Word table. topics: (name, lines, CPR version). With a list version it is the team's copy: it says what
    it is for, has a line for the reader's name, numbers its lines and names the CPR versions."""
    from docx import Document
    from docx.enum.section import WD_ORIENT
    from docx.shared import Inches, Pt

    team = version is not None
    doc = Document()
    page = doc.sections[0]
    page.orientation = WD_ORIENT.LANDSCAPE
    page.page_width, page.page_height = Inches(11), Inches(8.5)
    page.left_margin = page.right_margin = page.top_margin = page.bottom_margin = Inches(0.6)
    doc.styles['Normal'].font.name = 'Arial'
    doc.styles['Normal'].font.size = Pt(9)
    if team:
        doc.add_paragraph(PURPOSE)
    doc.add_heading('What the drawings do not say', level=1)
    if team:
        doc.add_paragraph(version_line(version))
        doc.add_paragraph('Name: ______________________    Role: ______________________    Date: ______________')
    marking = f'For each line, please mark one: {"; ".join(f"{mark} = {means}" for mark, means in MARKS.items())}.'
    if team:
        for text in (marking, *about([lines for _, lines, _ in topics]).split('\n\n')):
            doc.add_paragraph(text)
    else:
        doc.add_paragraph(
            f'{marking} '
            + ('AI helpers found these and rated each as harmful or not if a team followed only the drawing. '
               'The harmful ones come first. ' if every else
               'AI helpers found these and rated them as possible harm if a team followed only the drawing. '
               'Those they rated harmless are left out. ')
            + 'No clinician has checked the list or the ratings, and a few lines say nearly the same thing twice.')
    widths = [Inches(w) for w in ([0.45, 2.7, 0.5, 5.15, 1.0] if team else [2.8, 0.5, 5.5, 1.0])]
    for name, lines, cpr in topics:
        doc.add_heading(f'{name}: {len(lines)} lines', level=2)
        if team:
            doc.add_paragraph(cpr)
        table = doc.add_table(rows=1, cols=len(widths))
        table.style = 'Light Grid Accent 1'
        head = ['What is missing', 'Page', "Guideline's words", 'D, T or X']
        for cell, text in zip(table.rows[0].cells, ['No.', *head] if team else head):
            cell.text = text
        for number, item in enumerate(lines, 1):
            line = [item.get('say', ''), str(item['page']), plain(item['quote']), '']
            for cell, text in zip(table.add_row().cells, [str(number), *line] if team else line):
                cell.text = text
        for row in table.rows:
            for cell, width in zip(row.cells, widths):
                cell.width = width
    doc.save(path)


def cell(text):
    """Words for a cell of a Markdown table, shown as they are written."""
    return '<br>'.join(re.sub(r'([\\`*_|<~])', r'\\\1', line) for line in text.split('\n'))


def about(lists):
    """What the list is: the same words on the team's page, in its Word table and on the test site. lists: the lines
    of each topic. A blank line parts the paragraphs."""
    held = any((i.get('say'), plain(i['quote'])) == EXAMPLE for lines in lists for i in lines)
    example = f' For example, "{EXAMPLE[0]}" stands for "{EXAMPLE[1]}"' if held else ''
    return '\n\n'.join((
        'Each pathway drawing is shorter than its Clinical Practice Recommendation (CPR). AI helpers listed what each '
        'drawing leaves out. They rated each line: could it harm a child if a team followed only the drawing? The lines '
        'they rated as possible harm are listed. Those they rated harmless are left out.',
        'No clinician has checked the list or the ratings. A few lines say nearly the same thing twice.',
        'An AI helper wrote the short description of each line. It may leave out a condition.' + example,
        "Each line also shows the guideline's own words and the page of the CPR. Read the full passage in the CPR "
        'before you judge a line.'))


def page(topics):
    """The team's page. topics: (key, recipe, CPR version, lines). No date of today: the same files give the same text."""
    text = [
        '<!-- Written by pipeline/gaps.py --publish. Do not edit by hand. -->',
        '# What the drawings leave out',
        '',
        f'**{PURPOSE}**',
        '',
        version_line(list_version([(key, lines) for key, _, _, lines in topics])),
        '',
        f'The same list can be read on the test site: {ON_THE_SITE}',
        '',
        '## What this is',
        '',
        about([lines for *_, lines in topics]),
        '',
        '## What we ask you to do',
        '',
        'For each line, mark one letter:',
        '',
        *[f'- **{mark}** = {means}' for mark, means in MARKS.items()],
        '',
        '## How',
        '',
        f'1. [Download the Word table]({DOWNLOAD}): a Word file of the same lines, with a column to mark each one.',
        '2. Write your name, role and the date at the top, and mark each line in the last column.',
        '3. If you are unsure about a line, leave it blank or write your question beside it.',
        '4. Write nothing about a real patient.',
        '5. Email the file to Nickhill. Do not put your answers in an issue or a comment: those are public.',
        '',
        'You may take one topic and leave the others.',
        '',
        '## What happens then',
        '',
        'Nothing changes until the director decides. A D that the director accepts becomes a change to the drawing, '
        'which is read a second time ([rule R8](../RULES.md)). How a T or an X is recorded is not built yet and is for '
        'the director to decide.',
    ]
    for key, recipe, cpr, lines in topics:
        text += [
            '',
            f"## {recipe['name']}: {len(lines)} lines",
            '',
            f"{cpr} · [Open the drawing]({SITE}{recipe['slug']}) · [CPR (PDF)](../public/cpr/{key}.pdf)",
            '',
            "| No. | What is missing | Page of the CPR | The guideline's words |",
            '|---|---|---|---|',
            *[f"| {number} | {cell(item.get('say', ''))} | {item['page']} | {cell(plain(item['quote']))} |"
              for number, item in enumerate(lines, 1)],
        ]
    return '\n'.join(text) + '\n'


def words(path):
    """Every paragraph and table cell of a Word file."""
    from docx import Document

    doc = Document(path)
    return ([p.text for p in doc.paragraphs],
            [[[c.text for c in row.cells] for row in table.rows] for table in doc.tables])


def site_list(topics):
    """What the test site shows: the lines of page() under the same numbers, with their kind and what the drawing says."""
    return json.dumps({
        'comment': 'Written by pipeline/gaps.py --publish. Do not edit by hand.',
        'purpose': PURPOSE,
        'version': list_version([(key, lines) for key, _, _, lines in topics]),
        'about': about([lines for *_, lines in topics]),
        'topics': [{
            'key': key, 'slug': recipe['slug'], 'name': recipe['name'], 'cpr': cpr,
            'lines': [{'number': number, 'kind': item.get('type') if item.get('type') in KINDS else 'other',
                       'say': item.get('say', ''), 'page': item['page'], 'quote': plain(item['quote']),
                       'not_drawn': item['not_drawn'], **({'case': item['case']} if 'case' in item else {})}
                      for number, item in enumerate(lines, 1)],
        } for key, recipe, cpr, lines in topics],
    }, ensure_ascii=False, indent=1) + '\n'


def collect():
    """(key, recipe, CPR version, lines) of every topic that has patient cases, in the order of their keys."""
    topics = []
    for key in sorted(p.parent.name for p in ROOT.glob('sources/*/cases.json')):
        recipe, lines = read(key)
        topics.append((key, recipe, cpr_version(key), lines))
    return topics


def publish():
    """The team's three files, for every topic that has patient cases."""
    topics = collect()
    for name, text in ((PAGE, page(topics)), (LIST, site_list(topics))):
        (ROOT / name).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / name).write_bytes(text.encode('utf-8'))
    # A Word file differs in its bytes each time it is saved: write it only when its words change
    new = io.BytesIO()
    write([(recipe['name'], lines, cpr) for _, recipe, cpr, lines in topics], new,
          version=list_version([(key, lines) for key, _, _, lines in topics]))
    path = ROOT / TABLE
    same = path.is_file() and words(path) == words(new)
    if not same:
        path.write_bytes(new.getvalue())
    print(f'{PAGE} and {LIST} written; {TABLE} {"left as it is (same words)" if same else "written"}: '
          + ', '.join(f"{recipe['name']} {len(lines)}" for _, recipe, _, lines in topics))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('topics', nargs='*', metavar='KEY')
    parser.add_argument('--out', type=Path, help='a folder outside the project, for a private copy')
    parser.add_argument('--all', action='store_true', help='also the lines rated harmless, after the harmful ones')
    parser.add_argument('--publish', action='store_true', help=f"write the team's copy: {PAGE}, {TABLE} and {LIST}")
    args = parser.parse_args(argv)
    if args.publish:
        if args.topics or args.out or args.all:
            parser.error('--publish takes nothing else: it writes every topic, the harmful lines only')
        return publish()
    if not args.topics or not args.out:
        parser.error('name the topics and --out, or use --publish')
    out = args.out.expanduser().resolve()
    project = Path(str(ROOT).split('/.worktrees/')[0])
    if out == project or project in out.parents:
        sys.exit('gaps: choose a folder outside the project, which is public')
    topics = []
    for key in args.topics:
        recipe, lines = read(key, args.all)
        topics.append((recipe['name'], lines, None))
    path = out / f'Missing from the drawings - {", ".join(t[0] for t in topics)} - {date.today()}.docx'
    write(topics, path, args.all)
    print(f'{path}: ' + ', '.join(f'{name} {len(lines)}' for name, lines, _ in topics))


if __name__ == '__main__':
    main()
