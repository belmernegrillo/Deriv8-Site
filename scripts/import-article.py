#!/usr/bin/env python3
"""Turns a magazine-layout article export into the clean HTML the Research page shows.

Usage: python3 scripts/import-article.py content/research/<slug>.source.html

Writes src/site/research/<slug>.html (the text) and <slug>.json (its length and section list).
The source is a print-style page (cover, two columns, page footers). The output keeps the
author's words, tables, lists, quotes and diagrams in reading order, and drops the page
furniture and the source's own styling so the site's type and colours apply.
For a new article, also add its title, date and summary to src/site/research/articles.ts
and its text to src/site/research/bodies.ts.
"""
import html
import json
import os
import re
import sys
from html.parser import HTMLParser

VOID = {'br', 'img', 'meta', 'link', 'input', 'hr'}
INLINE = {'em', 'strong', 'b', 'i', 'sup', 'sub', 'a', 'br'}


class Node:
    def __init__(self, tag, attrs, parent=None):
        self.tag, self.attrs, self.parent, self.children = tag, dict(attrs), parent, []

    @property
    def classes(self):
        return self.attrs.get('class', '').split()

    def text(self):
        return re.sub(r'\s+', ' ', ''.join(c if isinstance(c, str) else c.text() for c in self.children)).strip()


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = self.at = Node('root', [])

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs, self.at)
        self.at.children.append(node)
        if tag not in VOID:
            self.at = node

    def handle_endtag(self, tag):
        node = self.at
        while node.parent and node.tag != tag:
            node = node.parent
        if node.parent:
            self.at = node.parent

    def handle_data(self, data):
        self.at.children.append(data)


def inline(node):
    """The words of a paragraph, keeping emphasis, links and line breaks only."""
    out = []
    for child in node.children:
        if isinstance(child, str):
            out.append(html.escape(child, quote=False))
        elif child.tag == 'br':
            out.append('<br>')
        elif child.tag == 'a' and child.attrs.get('href', '').startswith('http'):
            out.append(f'<a href="{html.escape(child.attrs["href"])}" rel="noopener">{inline(child)}</a>')
        elif child.tag == 'span' and 'badge' in child.classes:
            out.append(f'<span class="badge">{inline(child)}</span>')
        elif child.tag in INLINE and child.tag != 'a':
            tag = {'b': 'strong', 'i': 'em'}.get(child.tag, child.tag)
            out.append(f'<{tag}>{inline(child)}</{tag}>')
        else:
            out.append(inline(child))
    return re.sub(r'\s+', ' ', ''.join(out)).strip()


def slug(text):
    text = re.sub(r'^([ivxlc]+|\d+(\.\d+)*)\.?\s+', '', text.lower())
    return re.sub(r'[^a-z0-9]+', '-', text).strip('-')


def elements(node):
    return [child for child in node.children if not isinstance(child, str)]


def items(node, out):
    """A numbered or bulleted run of titled points."""
    rows = [row for row in elements(node) if row.classes and row.classes[0].endswith('-item')]
    if not rows:
        return
    first = elements(rows[0])[0].text()
    plain = first.isascii() and first.isdigit()
    numbered = plain or first in '①②③④⑤⑥⑦⑧⑨'
    start = int(first) if plain else 1
    out.append(f'<ol start="{start}" class="points">' if numbered and start > 1 else '<ol class="points">' if numbered else '<ul class="points">')
    for row in rows:
        body = elements(row)[1]
        title = next((child for child in elements(body) if child.tag == 'strong'), None)
        paragraphs = [child for child in elements(body) if child.tag == 'p']
        parts = ([f'<strong>{inline(title)}</strong>'] if title else []) + [f'<p>{inline(p)}</p>' for p in paragraphs]
        out.append(f'<li>{"".join(parts)}</li>')
    out.append('</ol>' if numbered else '</ul>')


def table(node, out):
    out.append('<div class="table-scroll"><table>')
    rows = [row for row in walk(node) if row.tag == 'tr']
    for index, row in enumerate(rows):
        cells = [cell for cell in elements(row) if cell.tag in ('th', 'td')]
        head = all(cell.tag == 'th' for cell in cells)
        if index == 0 and head:
            out.append('<thead>')
        mark = ' class="mark"' if 'sixth-row' in row.classes else ''
        out.append(f'<tr{mark}>' + ''.join(f'<{cell.tag}{" scope=col" if cell.tag == "th" else ""}>{inline(cell)}</{cell.tag}>' for cell in cells) + '</tr>')
        if index == 0 and head:
            out.append('</thead><tbody>')
    out.append('</tbody></table></div>')


def walk(node):
    for child in elements(node):
        yield child
        yield from walk(child)


def references(node, out):
    open_list = False
    for child in elements(node):
        if 'ref-category' in child.classes:
            if open_list:
                out.append('</ol>')
                open_list = False
            out.append(f'<h3>{inline(child)}</h3>')
        elif 'ref-item' in child.classes:
            number = elements(child)[0]
            child.children.remove(number)
            if not open_list:
                out.append(f'<ol start="{int(number.text().rstrip("."))}" class="refs">')
                open_list = True
            out.append(f'<li>{inline(child)}</li>')
    if open_list:
        out.append('</ol>')


def note(node, out, kind='note'):
    out.append(f'<aside class="{kind}">')
    for child in elements(node):
        if child.tag == 'div':
            out.append(f'<p class="label">{inline(child)}</p>')
        else:
            block(child, out)
    out.append('</aside>')


def block(node, out, figures=None):
    classes, tag, style = node.classes, node.tag, node.attrs.get('style', '')
    if tag == 'figure-slot':
        out.append(FIGURES[int(node.attrs['n'])])
    elif 'cover' in classes or 'page-footer' in classes:
        return
    elif 'section-label' in classes:
        label = node.text()
        if not label.lower().startswith('feature'):
            out.append(f'<h2 id="{slug(label)}">{html.escape(label, quote=False)}</h2>')
    elif classes and classes[0] in ('tribe-list', 'stage-list'):
        items(node, out)
    elif tag == 'table':
        table(node, out)
    elif 'pull-quote' in classes:
        out.append(f'<blockquote>{"".join(f"<p>{inline(p)}</p>" for p in elements(node))}</blockquote>')
    elif classes and classes[0] in ('lecun-box', 'highlight-box'):
        note(node, out)
    elif 'about-box' in classes:
        note(node, out, 'about')
    elif 'closing-box' in classes:
        out.append('<div class="closing">')
        for child in elements(node):
            block(child, out)
        out.append('</div>')
    elif 'ref-section' in classes:
        references(node, out)
    elif tag == 'div' and 'background:' in style:
        note(node, out)
    elif tag == 'div' and not elements(node):
        if node.text():
            out.append(f'<p class="small">{inline(node)}</p>')
    elif tag in ('div', 'body', 'root', 'html'):
        for child in elements(node):
            block(child, out)
    elif tag in ('h2', 'h3'):
        out.append(f'<{tag} id="{slug(node.text())}">{inline(node)}</{tag}>')
    elif tag == 'p':
        if 'img-caption' in classes and out and out[-1].endswith('</figure>'):
            out[-1] = out[-1][:-len('</figure>')] + f'<figcaption>{inline(node)}</figcaption></figure>'
            return
        kind = 'lead' if 'lead' in classes else 'closing-line' if 'closing-line' in classes else 'small' if 'img-caption' in classes or 'font-size:11px' in style else ''
        out.append(f'<p class="{kind}">{inline(node)}</p>' if kind else f'<p>{inline(node)}</p>')


FIGURES = []


def figure(svg):
    """A diagram, kept as drawn but without the source typefaces so the site's type applies."""
    svg = re.sub(r'<!--.*?-->', '', svg, flags=re.S)
    svg = re.sub(r'\s(font-family|text-transform|class|style|xmlns)="[^"]*"', '', svg)
    title = re.search(r'<text[^>]*>([^<]+)</text>', svg)
    label = html.escape(title.group(1).strip() if title else 'Diagram')
    svg = svg.replace('<svg', f'<svg role="img" aria-label="{label}"', 1)
    svg = re.sub(r'>\s+<', '><', svg).strip()
    return f'<figure>{svg}</figure>'


def main(path):
    source = open(path, encoding='utf-8').read()
    body = source[source.index('<body'):]
    body = re.sub(r'<svg class="cover-bg".*?</svg>', '', body, flags=re.S)

    def slot(match):
        FIGURES.append(figure(match.group(0)))
        return f'<figure-slot n="{len(FIGURES) - 1}"></figure-slot>'
    body = re.sub(r'<svg class="svgblock".*?</svg>', slot, body, flags=re.S)
    tree = Tree()
    tree.feed(body)
    out = []
    block(tree.root, out)
    # A numbered list that the print layout split across two columns reads as one list.
    text = re.sub(r'</ol>\n<ol start="\d+" class="points">\n', '', '\n'.join(out))
    words = len(re.sub(r'<svg.*?</svg>|<[^>]+>', ' ', text, flags=re.S).split())
    sections = [{'id': id, 'title': html.unescape(re.sub(r'<[^>]+>', '', title))} for id, title in re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', text)]
    target = os.path.join('src/site/research', os.path.basename(path).replace('.source.html', ''))
    with open(target + '.html', 'w', encoding='utf-8') as file:
        file.write(text + '\n')
    with open(target + '.json', 'w', encoding='utf-8') as file:
        json.dump({'words': words, 'minutes': max(1, round(words / 230)), 'sections': sections}, file, ensure_ascii=False, indent=2)
        file.write('\n')
    print(f'{target}.html: {words} words, {len(sections)} sections')


if __name__ == '__main__':
    main(sys.argv[1])
