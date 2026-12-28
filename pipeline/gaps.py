"""The list a content expert marks: what a drawing does not say and could harm a child if followed alone.

    python3 pipeline/gaps.py SEPSIS_SUPP PANC_SUPP --out ~/Downloads

Reads sources/<KEY>/cases.json and writes one Word file. The folder must lie outside the project: it is public.
"""
import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def rows(cases, every=False):
    """Items that are not drawn (the harmful ones, or all), each guideline passage once: harmful first, in page order."""
    items = [i for c in cases['cases'] for i in c['must']] + cases.get('warnings', [])
    found = {}
    for item in sorted(items, key=lambda i: i.get('harm') != 'high'):
        if item.get('not_drawn') and (every or item.get('harm') == 'high'):
            found.setdefault((item['page'], re.sub(r'\W+', '', item['quote'].lower())), item)
    return sorted(found.values(), key=lambda i: (i.get('harm') != 'high', i['page']))


def write(topics, path, every=False):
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
    doc.add_paragraph(
        'For each line, please mark one: D = must be on the drawing; T = the text page is enough; X = not a real concern. '
        + ('AI helpers found these and rated each as harmful or not if a team followed only the drawing. '
           'The harmful ones come first. ' if every else
           'AI helpers found these and rated them as possible harm if a team followed only the drawing. '
           'Those they rated harmless are left out. ')
        + 'No clinician has checked the list or the ratings, and a few lines say nearly the same thing twice.')
    widths = [Inches(2.8), Inches(0.5), Inches(5.5), Inches(1.0)]
    for name, lines in topics:
        doc.add_heading(f'{name}: {len(lines)} lines', level=2)
        table = doc.add_table(rows=1, cols=4)
        table.style = 'Light Grid Accent 1'
        for cell, text in zip(table.rows[0].cells, ['What is missing', 'Page', "Guideline's words", 'D, T or X']):
            cell.text = text
        for item in lines:
            quote = re.sub(r'\^\[[\d,–-]+\]\^|\*\*|\^', '', item['quote'])
            for cell, text in zip(table.add_row().cells, [item.get('say', ''), str(item['page']), quote, '']):
                cell.text = text
        for row in table.rows:
            for cell, width in zip(row.cells, widths):
                cell.width = width
    doc.save(path)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument('topics', nargs='+', metavar='KEY')
    parser.add_argument('--out', required=True, type=Path, help='a folder outside the project')
    parser.add_argument('--all', action='store_true', help='also the lines rated harmless, after the harmful ones')
    args = parser.parse_args(argv)
    out = args.out.expanduser().resolve()
    project = Path(str(ROOT).split('/.worktrees/')[0])
    if out == project or project in out.parents:
        sys.exit('gaps: choose a folder outside the project, which is public')
    topics = []
    for key in args.topics:
        name = json.loads((ROOT / 'content' / key / 'topic.json').read_text(encoding='utf-8'))['name']
        cases = json.loads((ROOT / 'sources' / key / 'cases.json').read_text(encoding='utf-8'))
        topics.append((name, rows(cases, args.all)))
    path = out / f'Missing from the drawings - {", ".join(n for n, _ in topics)} - {date.today()}.docx'
    write(topics, path, args.all)
    print(f'{path}: ' + ', '.join(f'{name} {len(lines)}' for name, lines in topics))


if __name__ == '__main__':
    main()
