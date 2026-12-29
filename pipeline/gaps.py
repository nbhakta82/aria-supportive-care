"""The list a content expert marks: what a drawing does not say and could harm a child if followed alone.

    python3 pipeline/gaps.py SEPSIS_SUPP PANC_SUPP --out ~/Downloads    a private copy
    python3 pipeline/gaps.py --publish                                  the team's copy, in docs/

Reads sources/<KEY>/cases.json. A private copy is one Word file, in a folder outside the project: it is public.
The team's copy is a page and a Word table of every topic, public by the director's decision of 29 December 2026.
"""
import argparse
import io
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGE = 'docs/MISSING-FROM-THE-DRAWINGS.md'
TABLE = 'docs/Missing-from-the-drawings.docx'
SITE = 'https://nbhakta82.github.io/aria-supportive-care/#/care-book/supportive-care/topics/'
DOWNLOAD = f'https://github.com/nbhakta82/aria-supportive-care/raw/main/{TABLE}'
MARKS = {'D': 'must be on the drawing', 'T': 'the text page is enough', 'X': 'not a real concern'}


def rows(cases, every=False):
    """Items that are not drawn (the harmful ones, or all), each guideline passage once: harmful first, in page order."""
    items = [i for c in cases['cases'] for i in c['must']] + cases.get('warnings', [])
    found = {}
    for item in sorted(items, key=lambda i: i.get('harm') != 'high'):
        if item.get('not_drawn') and (every or item.get('harm') == 'high'):
            found.setdefault((item['page'], re.sub(r'\W+', '', item['quote'].lower())), item)
    return sorted(found.values(), key=lambda i: (i.get('harm') != 'high', i['page']))


def plain(quote):
    """The guideline's words without citation numbers and formatting marks."""
    return re.sub(r'\^\[[\d,–-]+\]\^|\*\*|\^', '', quote)


def read(key, every=False):
    """The recipe of a topic and its lines."""
    recipe = json.loads((ROOT / 'content' / key / 'topic.json').read_text(encoding='utf-8'))
    cases = json.loads((ROOT / 'sources' / key / 'cases.json').read_text(encoding='utf-8'))
    return recipe, rows(cases, every)


def write(topics, path, every=False, team=False):
    """The Word table. The team's copy also has a line for the reader's name and numbers its lines."""
    from docx import Document
    from docx.enum.section import WD_ORIENT
    from docx.shared import Inches, Pt

    doc = Document()
    page = doc.sections[0]
    page.orientation = WD_ORIENT.LANDSCAPE
    page.page_width, page.page_height = Inches(11), Inches(8.5)
    page.left_margin = page.right_margin = page.top_margin = page.bottom_margin = Inches(0.6)
    doc.styles['Normal'].font.name = 'Arial'
    doc.styles['Normal'].font.size = Pt(9)
    doc.add_heading('What the drawings do not say', level=1)
    if team:
        doc.add_paragraph('Name: ______________________    Role: ______________________    Date: ______________')
    doc.add_paragraph(
        f'For each line, please mark one: {"; ".join(f"{mark} = {means}" for mark, means in MARKS.items())}. '
        + ('AI helpers found these and rated each as harmful or not if a team followed only the drawing. '
           'The harmful ones come first. ' if every else
           'AI helpers found these and rated them as possible harm if a team followed only the drawing. '
           'Those they rated harmless are left out. ')
        + 'No clinician has checked the list or the ratings, and a few lines say nearly the same thing twice.')
    widths = [Inches(w) for w in ([0.45, 2.7, 0.5, 5.15, 1.0] if team else [2.8, 0.5, 5.5, 1.0])]
    for name, lines in topics:
        doc.add_heading(f'{name}: {len(lines)} lines', level=2)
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


def page(topics):
    """The team's page. No date of today: the same cases.json give the same text."""
    text = [
        '<!-- Written by pipeline/gaps.py --publish. Do not edit by hand. -->',
        '# What the drawings leave out',
        '',
        '## What this is',
        '',
        'Each pathway drawing is shorter than its Clinical Practice Recommendation (CPR), and AI helpers listed here what '
        'a drawing leaves out that could harm a child if a team followed only the drawing. No clinician has checked the '
        "list or the ratings, and a few lines say nearly the same thing twice. The text pages of each topic hold the CPR's "
        'full words, so the only question is what must be on the drawing.',
        '',
        '## What we ask you to do',
        '',
        'For each line, mark one letter:',
        '',
        *[f'- **{mark}** = {means}' for mark, means in MARKS.items()],
        '',
        '## How',
        '',
        f'1. [Download the Word table]({DOWNLOAD}).',
        '2. Write your name, role and the date at the top, and mark each line in the last column.',
        '3. Email the file to Nickhill. Do not put your answers in an issue or a comment: those are public.',
        '',
        'You may take one topic and leave the others.',
        '',
        '## What happens then',
        '',
        'Nothing changes until the director decides. A D becomes a change to the drawing, which is read a second time '
        '([rule R8](../RULES.md)). How a T or an X is recorded is not built yet and is for the director to decide.',
    ]
    for key, recipe, lines in topics:
        text += [
            '',
            f"## {recipe['name']}: {len(lines)} lines",
            '',
            f"[Open the drawing]({SITE}{recipe['slug']}) · [CPR (PDF)](../public/cpr/{key}.pdf)",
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


def publish():
    """The team's two files, for every topic that has patient cases, in the order of their keys."""
    topics = [(key, *read(key)) for key in sorted(p.parent.name for p in ROOT.glob('sources/*/cases.json'))]
    (ROOT / PAGE).write_bytes(page(topics).encode('utf-8'))
    # A Word file differs in its bytes each time it is saved: write it only when its words change
    new = io.BytesIO()
    write([(recipe['name'], lines) for _, recipe, lines in topics], new, team=True)
    path = ROOT / TABLE
    same = path.is_file() and words(path) == words(new)
    if not same:
        path.write_bytes(new.getvalue())
    print(f'{PAGE} written; {TABLE} {"left as it is (same words)" if same else "written"}: '
          + ', '.join(f"{recipe['name']} {len(lines)}" for _, recipe, lines in topics))


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('topics', nargs='*', metavar='KEY')
    parser.add_argument('--out', type=Path, help='a folder outside the project, for a private copy')
    parser.add_argument('--all', action='store_true', help='also the lines rated harmless, after the harmful ones')
    parser.add_argument('--publish', action='store_true', help=f"write the team's copy: {PAGE} and {TABLE}")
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
        topics.append((recipe['name'], lines))
    path = out / f'Missing from the drawings - {", ".join(n for n, _ in topics)} - {date.today()}.docx'
    write(topics, path, args.all)
    print(f'{path}: ' + ', '.join(f'{name} {len(lines)}' for name, lines in topics))


if __name__ == '__main__':
    main()
