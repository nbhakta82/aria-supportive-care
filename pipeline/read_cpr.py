#!/usr/bin/env python3
"""Read a CPR Word file into sources/<TOPIC>/cpr.json, word for word.

    python3 pipeline/read_cpr.py METH_SUPP

The CPR is written with ARIA's template, so the Word styles say what each paragraph is. Citations that are still
EndNote placeholders ({Ramsey, 2018 #369}) become the numbers of the CPR's reference list. Nothing is rewritten:
superscripts are written ^x^, bold **x**, links [words](address), reference numbers ^[2]^.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

import docx
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parent.parent
HEADINGS = {'CPR Heading1': 1, 'CPR Subheading1': 2, 'CPR Subheading 2': 3, 'CPR subheading 12 pt bold': 3,
            'CPR heading level 4': 4}
BULLETS = ('CPR bulleted list', 'CPR body copy bulleted list')
# People lists and the table of contents are not clinical content and are not copied.
SKIP_SECTIONS = ('Table of Contents', 'About the ARIA Guide Supportive Care Contributors')
# The "adapted" symbol in ARIA's CPR template is this picture (two circling arrows).
ADAPTED_MARK = 'image4.svg'


def fail(message):
    sys.exit(f'read_cpr: {message}')


def heading_level(style):
    for name, level in HEADINGS.items():
        if style.startswith(name + ' ') or style == name:
            return level
    return None


def plain(text):
    return unicodedata.normalize('NFKD', text).encode('ascii', 'ignore').decode()


class Reader:
    def __init__(self, path, declared=None):
        self.declared = declared or {}
        self.doc = docx.Document(path)
        self.rels = self.doc.part.rels
        self.references = []
        self.unmatched = set()

    def link(self, rid):
        rel = self.rels.get(rid)
        return rel.target_ref if rel is not None and rel.is_external else None

    def runs(self, p):
        """Pieces of a paragraph: (text, superscript, bold, link), skipping text boxes and field codes."""
        out = []
        field = []  # open Word fields: [instruction, past the separator]

        def walk(el, href):
            for child in el:
                tag = child.tag
                if tag in (qn('w:pPr'), qn('w:del'), qn('w:txbxContent')) or tag.endswith('}AlternateContent'):
                    continue
                if tag == qn('w:hyperlink'):
                    walk(child, self.link(child.get(qn('r:id'))) or href)
                elif tag == qn('w:r'):
                    run(child, href)
                else:
                    walk(child, href)

        def run(r, href):
            rpr = r.find(qn('w:rPr'))
            sup = bold = False
            if rpr is not None:
                va = rpr.find(qn('w:vertAlign'))
                sup = va is not None and va.get(qn('w:val')) == 'superscript'
                b = rpr.find(qn('w:b'))
                bold = b is not None and b.get(qn('w:val')) not in ('0', 'false')
            for child in r:
                tag = child.tag
                if tag.endswith('}AlternateContent'):
                    continue
                if tag == qn('w:fldChar'):
                    kind = child.get(qn('w:fldCharType'))
                    if kind == 'begin':
                        field.append(['', False])
                    elif kind == 'separate' and field:
                        field[-1][1] = True
                    elif kind == 'end' and field:
                        field.pop()
                elif tag == qn('w:instrText') and field:
                    field[-1][0] += child.text or ''
                elif tag in (qn('w:t'), qn('w:tab'), qn('w:br'), qn('w:noBreakHyphen'), qn('w:sym')):
                    if field and not field[-1][1]:
                        continue
                    if tag == qn('w:sym'):
                        fail(f'a symbol character (w:sym {child.get(qn("w:char"))}) has no plain text; type it as text')
                    text = {qn('w:tab'): '\t', qn('w:br'): '\n', qn('w:noBreakHyphen'): '-'}.get(tag, child.text or '')
                    link = href
                    for instruction, _ in field:
                        found = re.search(r'HYPERLINK\s+"([^"]+)"', instruction)
                        link = found.group(1) if found else link
                    out.append((text, sup, bold, link))

        walk(p, None)
        return out

    def cite(self, inner):
        """'Ramsey, 2018 #369; Khera, 2020 #516' -> '2,12', from the reference list."""
        numbers = []
        for part in inner.split(';'):
            m = re.match(r'\s*(.+?),\s*(\d{4})?\s*#(\d+)', part)
            if not m:
                fail(f'cannot read the citation {{{inner}}}')
            author, year, record = m.groups()
            if record in self.declared:
                numbers.append(self.declared[record])
                continue
            key = plain(author).split()[0].strip(',').lower()
            found = [r['n'] for r in self.references
                     if year and plain(r['text']).lower().startswith(key) and year in r['text']]
            if len(found) != 1:
                self.unmatched.add(part.strip())
                numbers.append(0)
            else:
                numbers.append(found[0])
        return ','.join(str(n) for n in sorted(numbers))

    def text(self, p, cite=True):
        grouped = []  # one group per link, so that a link over several runs stays one link
        for text, sup, bold, link in self.runs(p):
            if not grouped or grouped[-1][0] != link:
                grouped.append((link, []))
            members = grouped[-1][1]
            if members and members[-1][1:] == [sup, bold]:
                members[-1][0] += text
            else:
                members.append([text, sup, bold])
        out = ''
        for link, members in grouped:
            part = ''
            for text, sup, bold in members:
                core = text.strip()
                if core:
                    if sup:
                        core = f'^{core}^'
                    if bold:
                        core = f'**{core}**'
                    part += text[:len(text) - len(text.lstrip())] + core + text[len(text.rstrip()):]
                else:
                    part += text
            if link and part.strip():
                out += part[:len(part) - len(part.lstrip())] + f'[{part.strip()}]({link})' + part[len(part.rstrip()):]
            else:
                out += part
        out = out.replace('****', '').replace('^^', '')
        if cite:
            out = re.sub(r'\^?\{([^{}]*#\d+[^{}]*)\}\^?', lambda m: f'^[{self.cite(m.group(1))}]^', out)
        return re.sub(r'[ \u00a0]{2,}', ' ', out.replace('\t', ' ')).strip()

    def adapted(self, el):
        for node in el.iter():
            for key, value in node.attrib.items():
                if key == qn('r:embed') and value in self.rels and self.rels[value].target_ref.endswith(ADAPTED_MARK):
                    return True
        return False

    def table(self, el):
        """Rows of cells. A cell merged downwards repeats its text, so that every row can be read on its own."""
        rows, above = [], {}
        for tr in el.findall(qn('w:tr')):
            row, col = [], 0
            for tc in tr.findall(qn('w:tc')):
                tcpr = tc.find(qn('w:tcPr'))
                span, merge = 1, None
                if tcpr is not None:
                    gs = tcpr.find(qn('w:gridSpan'))
                    span = int(gs.get(qn('w:val'))) if gs is not None else 1
                    vm = tcpr.find(qn('w:vMerge'))
                    merge = None if vm is None else (vm.get(qn('w:val')) or 'continue')
                cell = {'text': '\n'.join(t for t in (self.text(p) for p in tc.iter(qn('w:p'))) if t)}
                if span > 1:
                    cell['span'] = span
                if self.adapted(tc):
                    cell['adapted'] = True
                if merge == 'continue':
                    if col not in above:
                        fail('a merged table cell has nothing above it')
                    if cell['text']:
                        fail(f'a cell merged downwards holds text of its own: {cell["text"]!r}')
                    cell = dict(above[col], merged=True)
                elif merge == 'restart':
                    above[col] = cell
                else:
                    above.pop(col, None)
                row.append(cell)
                col += span
            rows.append(row)
        return rows

    def reference_table(self, el):
        for number, tr in enumerate(el.findall(qn('w:tr'))[1:], start=1):
            cells = tr.findall(qn('w:tc'))
            text = ' '.join(t for t in (self.text(p, cite=False) for p in cells[0].iter(qn('w:p'))) if t)
            level = ' '.join(t for t in (self.text(p, cite=False) for p in cells[-1].iter(qn('w:p'))) if t)
            self.references.append({'n': number, 'text': text.replace('**', ''), 'level': level.replace('**', '')})

    def figure_boxes(self, body):
        """The words in the boxes of drawn figures, each once, in document order."""
        seen = []
        for box in body.iter(qn('w:txbxContent')):
            words = ' / '.join(t for t in (self.text(p, cite=False) for p in box.iter(qn('w:p'))) if t)
            if words and words not in seen:
                seen.append(words)
        return seen

    def read(self):
        body = self.doc.element.body
        children = [c for c in body.iterchildren() if c.tag in (qn('w:p'), qn('w:tbl'))]
        section = None
        for el in children:
            if el.tag == qn('w:p'):
                if heading_level(docx.text.paragraph.Paragraph(el, self.doc).style.name) == 1:
                    section = self.text(el, cite=False).replace('**', '').strip()
            elif section == 'References':
                self.reference_table(el)
        if not self.references:
            fail('no reference list found under the heading "References"')

        meta, blocks, section = {}, [], None
        for el in children:
            if el.tag == qn('w:p'):
                style = docx.text.paragraph.Paragraph(el, self.doc).style.name
                if style.startswith('toc '):
                    continue
                level = heading_level(style)
                text = self.text(el)
                bare = text.replace('**', '')
                if level and level > 1 and re.search(r'\]\(https?:', text):
                    level = None  # a line of links set in a heading's style, as under "Additional Resources"
                if section is None and level != 1:
                    version = re.fullmatch(r'Version\s+([\d.]+)', bare)
                    updated = re.fullmatch(r'This topic last updated:\s*(.+)', bare)
                    if version:
                        meta['version'] = version.group(1)
                    elif updated:
                        meta['updated'] = updated.group(1)
                    elif bare and 'title' not in meta:
                        meta['title'] = bare
                    elif bare.startswith('in Children'):
                        meta['title'] += ' ' + bare
                    continue
                if level == 1:
                    section = bare.strip()
                if section in SKIP_SECTIONS or section == 'References' or not text:
                    continue
                if level:
                    block = {'kind': f'h{level}', 'text': bare}
                elif style == 'List Paragraph' and re.match(r'Figure \d+\.', bare):
                    block = {'kind': 'caption', 'text': bare}
                elif style.startswith(BULLETS + ('CPR numbered list', 'List Paragraph')):
                    block = {'kind': 'li', 'level': self.list_level(el, style), 'text': text}
                    if style.startswith('CPR numbered') or (style.startswith(BULLETS) and self.numbered(el)):
                        block['ordered'] = True
                elif style.startswith('CPR Table header'):
                    block = {'kind': 'caption', 'text': bare}
                elif style.startswith('CPR Footnote'):
                    block = {'kind': 'foot', 'text': text}
                else:
                    block = {'kind': 'p', 'text': text}
                if self.adapted(el):
                    block['adapted'] = True
            else:
                if section in SKIP_SECTIONS or section in (None, 'References'):
                    continue
                block = {'kind': 'table', 'rows': self.table(el)}
            block['section'] = section
            blocks.append(block)
        for index, block in enumerate(blocks, start=1):
            block['id'] = f'b{index:03d}'
        if self.unmatched:
            fail('citations without exactly one match in the reference list. Say which reference each record number '
                 f'is in citations.json beside the CPR, after checking the PDF: {sorted(self.unmatched)}')
        return {'meta': meta, 'blocks': blocks, 'references': self.references, 'figureBoxes': self.figure_boxes(body)}

    def numbered(self, el):
        """Whether a list paragraph with a numbering of its own counts 1, 2, 3 instead of showing bullets."""
        own = el.find(f'{qn("w:pPr")}/{qn("w:numPr")}/{qn("w:numId")}')
        if own is None:
            return False
        lists = self.doc.part.numbering_part.element
        found = {n.get(qn('w:numId')): n.find(qn('w:abstractNumId')).get(qn('w:val')) for n in lists.findall(qn('w:num'))}
        for kind in lists.findall(qn('w:abstractNum')):
            if kind.get(qn('w:abstractNumId')) == found.get(own.get(qn('w:val'))):
                return kind.find(f'{qn("w:lvl")}/{qn("w:numFmt")}').get(qn('w:val')) == 'decimal'
        return False

    @staticmethod
    def list_level(el, style):
        # An indent set on the paragraph itself wins over its style: 720 twips for level 1, 540 more for each deeper one
        indent = el.find(f'{qn("w:pPr")}/{qn("w:ind")}')
        left = indent.get(qn('w:left')) if indent is not None else None
        if left and style.startswith(BULLETS) and el.find(f'{qn("w:pPr")}/{qn("w:numPr")}') is not None:
            return max(1, 1 + round((int(left) - 720) / 540))
        m = re.search(r'level (\d)', style)
        if m:
            return int(m.group(1))
        ilvl = el.find(f'{qn("w:pPr")}/{qn("w:numPr")}/{qn("w:ilvl")}')
        if ilvl is not None:
            return int(ilvl.get(qn('w:val'))) + 1
        return 2 if style == 'List Paragraph' else 1


def squash(text):
    """For comparing Word with PDF: no spaces, no line breaks, one kind of quote and dash."""
    text = unicodedata.normalize('NFKC', text)
    text = text.translate(str.maketrans({'’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '‐': '-', '‑': '-', '\u00ad': None}))
    return re.sub(r'\s+', '', text)


def bare_words(text):
    """A block's words as the PDF shows them, without superscripts (they are compared separately) and marks."""
    text = re.sub(r'\[((?:[^\[\]]|\[[^\]]*\])*)\]\([^)]*\)', r'\1', text)
    text = re.sub(r'\^\s*([,;–-])\s*\^', r'\1', text)  # a comma between two raised numbers is raised in the PDF too
    text = re.sub(r'\^[^^]*\^', '', text)
    return squash(text.replace('**', ''))


def pdf_pages(path):
    """The text of each PDF page without running header, footer and superscripts."""
    import fitz

    pages = []
    for page in fitz.open(path):
        height, out = page.rect.height, []
        for block in page.get_text('dict')['blocks']:
            for line in block.get('lines', []):
                y = line['bbox'][1]
                if y < height * 0.075 or y > height * 0.885:
                    continue
                out.append(''.join(s['text'] for s in line['spans'] if not s['flags'] & 1))
        pages.append(squash('\n'.join(out)))
    return pages


def check_pdf(result, path):
    """Every block of the Word file must stand in the published PDF. Adds the page where each block starts."""
    pages = pdf_pages(path)
    whole = ''.join(pages)
    starts, total = [], 0
    for text in pages:
        starts.append(total)
        total += len(text)
    missing, cursor = [], 0
    for block in result['blocks']:
        parts = ([c['text'] for row in block['rows'] for c in row if not c.get('merged')]
                 if block['kind'] == 'table' else [block['text']])
        page = None
        for part in parts:
            for line in part.split('\n'):
                words = bare_words(line)
                if not words:
                    continue
                at = whole.find(words, cursor)
                if at < 0:
                    at = whole.find(words)
                if at < 0:
                    missing.append((block['id'], line))
                    continue
                if page is None:
                    page = max(i for i, s in enumerate(starts) if s <= at) + 1
                    if block['kind'] != 'table' and len(words) > 40:
                        cursor = at
        if page is None and missing and missing[-1][0] == block['id']:
            continue
        block['page'] = page or block.get('page')
    return missing


def printed_marks(path):
    """Where the "adapted" symbol is printed: (page, the words of the line beside it). It is six small shapes in a circle."""
    import fitz

    found = []
    for number, page in enumerate(fitz.open(path), start=1):
        small = [d['rect'] for d in page.get_drawings() if d['rect'].width < 9 and d['rect'].height < 9]
        lines = []
        for block in page.get_text('dict')['blocks']:
            for line in block.get('lines', []):
                words = re.sub(r'^(?:[o•\uf0b7\uf0a7▪§]\s+)', '', ''.join(s['text'] for s in line['spans'] if not s['flags'] & 1).strip())
                if len(words) > 3:
                    lines.append(((line['bbox'][1] + line['bbox'][3]) / 2, squash(words)))
        for shape in small:
            near = [s for s in small if abs(s.x0 - shape.x0) < 14 and abs(s.y0 - shape.y0) < 14]
            if 4.5 < shape.width < 6 and 4.5 < shape.height < 6 and len(near) == 6 and lines:
                found.append((number, min(lines, key=lambda line: abs(line[0] - shape.y0 - 4))[1]))
    return found


def place_marks(result, path):
    """Put the "adapted" symbol where the published PDF prints it. In Word the symbol floats, and is often tied to the
    paragraph before the one it stands beside."""
    in_word = sum(1 for b in result['blocks'] if b.pop('adapted', None))
    marks = printed_marks(path)
    for page, words in marks:
        beside = [b for b in result['blocks'] if b['kind'] != 'table' and b.get('page') in (page, page - 1) and words in bare_words(b['text'])]
        if len(beside) != 1:
            fail(f'page {page}: the "adapted" symbol stands beside "{words[:60]}", which is in {len(beside)} passages. Look at the page')
        beside[0]['adapted'] = True
    if len(marks) < in_word:
        fail(f'the PDF shows {len(marks)} "adapted" symbols, the Word file {in_word}. Look at the pages')


def main(topic):
    folder = ROOT / 'sources' / topic
    source = folder / 'cpr.docx'
    if not source.is_file():
        fail(f'{source.relative_to(ROOT)} is missing')
    declared = folder / 'citations.json'
    declared = json.loads(declared.read_text(encoding='utf-8'))['records'] if declared.is_file() else {}
    result = Reader(source, declared).read()
    published = folder / 'cpr.pdf'
    if not published.is_file():
        fail(f'{published.relative_to(ROOT)} is missing')
    missing = check_pdf(result, published)
    accepted = folder / 'pdf-differences.json'
    accepted = json.loads(accepted.read_text(encoding='utf-8'))['blocks'] if accepted.is_file() else {}
    open_ones = [(i, line) for i, line in missing if i not in accepted]
    if open_ones:
        for block_id, line in open_ones:
            print(f'  {block_id}: not found in the PDF: {line[:160]}')
        fail(f'{len(open_ones)} passages of the Word file are not in the PDF. Look each one up on the page. '
             'Say in pdf-differences.json why it is right, or get the two files made the same.')
    marks = folder / 'adapted-marks.json'
    if not marks.is_file() or json.loads(marks.read_text(encoding='utf-8'))['from'] == 'pdf':
        place_marks(result, published)
    (folder / 'cpr.json').write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{topic}: CPR version {result["meta"].get("version")}, {len(result["blocks"])} blocks, '
          f'{len(result["references"])} references, {len(result["figureBoxes"])} figure boxes')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
