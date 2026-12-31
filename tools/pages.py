"""Keeps what all the pages share: the strip on top, the footer, the data for search engines, and a Markdown copy of every page
for agents (index.md next to index.html), with llms.txt, llms-full.txt and sitemap.xml. Everything comes from
agents/catalog-v2.json, tools/videos.py and the pages themselves.

python tools/pages.py            writes what has changed
python tools/pages.py --check    writes nothing and fails if something is out of date"""
import html
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from posixpath import relpath
from urllib.parse import urljoin, urlsplit

import jsonschema

from videos import Players, youtube
from webmcp import directory

root = Path(__file__).resolve().parents[1]
SITE = 'https://o3chords.com/'
catalog = json.loads((root / 'agents/catalog-v2.json').read_text())
jsonschema.validate(catalog, json.loads((root / 'agents/schema-v2.json').read_text()))
projects = {p['id']: p for p in catalog['projects']}
assert [i for c in catalog['chords'] for i in c['projects']] == list(projects), 'The chords and the projects must agree'
assert len(projects) == len(catalog['projects']) == 9
bank = json.loads((root / 'agents/catalog-v1.json').read_text())
legacy = {p['id']: p for p in bank['projects']}
for i, p in projects.items():
    assert p['page'] == SITE + i + '/' and p['markdown'] == p['page'] + 'index.md'
    assert p['chord'] == next(c['name'] for c in catalog['chords'] if i in c['projects'])
    if i in legacy:
        assert p['verification'] == dict(status=legacy[i]['status'], scope=legacy[i]['evidence'])
        assert p['docs']['Build guide'] == legacy[i]['build']
manifest = directory(root, projects, bank)
jsonschema.validate(manifest, json.loads((root / 'agents/schema-webmcp-v1.json').read_text()))
NEW = [i for i in projects if i not in legacy]
PAGES = ['index.html', 'together/index.html', 'o3chords/index.html', 'o3chords/learn.html', 'o3chords/build.html', 'rpi-audio/index.html', 'rpi-audio/manual/index.html',
         'rpi-audio/build/index.html', 'zero-synth/index.html', 'zero-synth/play.html', 'zero-synth/build.html'] + [f'{i}/index.html' for i in NEW]
stale = []


def write(path, text):
    file = root / path
    if not file.exists() or file.read_text() != text:
        stale.append(path)
        if '--check' not in sys.argv:
            file.write_text(text)


def address(path):
    return SITE + path.removesuffix('index.html')


def link(page, target):
    """From one page to a folder or file of the site, without an address that needs the domain."""
    here = '/' + page.rsplit('/', 1)[0] if '/' in page else '/'
    way = relpath('/' + target, here) if target else relpath('/', here)
    return ('./' if way == '.' else way + ('/' if not target or target.endswith('/') else ''))


write('agents/webmcp-v1.json', json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')


def tools_for(i):
    return manifest['pages'][i]['tools']


def reviewed(p):
    return p['repository'] + '/blob/' + p['revision'] + '/README.md'


def agent_links(page, source):
    # These blocks can be reinserted after importing a new upstream page.
    source = re.sub(r'<!-- discovery -->.*?<!-- /discovery -->\n?', '', source, flags=re.S)
    source = re.sub(r'<!-- access -->.*?<!-- /access -->', '', source, flags=re.S)
    i = page.split('/')[0] if '/' in page else 'home'
    links = []
    if 'type="text/markdown"' not in source:
        links.append('<link rel="alternate" type="text/markdown" href="index.md" title="This page as Markdown">')
    if i in legacy:
        p = projects[i]
        body = {'@context': 'https://schema.org', '@type': 'SoftwareSourceCode', 'name': p['name'],
                'url': p['page'], 'description': p['summary'], 'codeRepository': p['repository'],
                'license': 'https://spdx.org/licenses/' + p['license'] + '.html'}
        links.append('<script type="application/ld+json">' + json.dumps(body, ensure_ascii=False) + '</script>')
    if i != 'agents':
        links.append('<link rel="alternate" type="application/json" href="/agents/catalog-v2.json" title="Project catalogue">')
    links += ['<link rel="describedby" type="application/json" href="/agents/webmcp-v1.json" title="WebMCP page tools">',
              f'<script defer src="/agents/enable.js" data-project="{i}"></script>']
    block = '<!-- discovery -->' + '\n'.join(links) + '<!-- /discovery -->\n'
    if page not in HUBS:
        end = '</main>' if i == 'agents' else '</footer>'
        access = ('<!-- access --><div style="display:flex;flex-wrap:wrap;justify-content:center;gap:.25em 1em;text-align:center;padding:1em;font:inherit;font-size:16px">'
                  '<a href="/agents/">Agent Hub</a> <a href="/agents/webmcp-v1.json">Tool list</a> '
                  '<label hidden id="agent-option"><input type="checkbox" autocomplete="off" id="agent-toggle"> '
                  'Allow agent tools on this page</label> <span role="status" id="agent-status"></span></div><!-- /access -->')
        assert end in source
        source = source.replace(end, end + access)
    return source.replace('</head>', block + '</head>')


# ---- The strip and the footer
def strip(page):
    current = page.split('/')[0]
    items = f'<li><a href="{link(page, "")}"><i></i><b>o3chords.com</b></a></li>'
    for p in projects.values():
        here = ' aria-current="true"' if p['id'] == current else ''
        items += f'<li><a href="{link(page, p["id"] + "/")}"{here}>{p["name"]}</a></li>'
    return f'<nav class="family" aria-label="Projects"><ul>{items}</ul></nav>'


HUBS = ('index.html', 'together/index.html')  # the pages that use hub.css and have no strip
BRAND = ('<a class="brand" href="HOME"><svg viewBox="0 0 45 18" aria-hidden="true"><path class="o3" d="M8 0h10l-8 18H0z"/><path class="rpi" d="M21.5 0h10l-8 18h-10z"/>'
         '<path class="zero" d="M35 0h10l-8 18H27z"/></svg>o3chords.com</a>')


CONTACT = '<a href="mailto:admin@o3chords.com">admin@o3chords.com</a>'


def footer(page):
    to = lambda target: link(page, target)
    column = lambda name, links: f'<nav aria-label="{name}"><h2>{name}</h2><ul>{"".join(f"<li><a href={chr(34)}{a}{chr(34)}>{t}</a></li>" for t, a in links)}</ul></nav>\n'
    out = ''.join(column(c['title'], [(projects[i]['name'], to(i + '/')) for i in c['projects']]) for c in catalog['chords'])
    out += column('More', [('For agents', to('agents/')), ('llms.txt', to('llms.txt')), ('GitHub', 'https://github.com/trak3r-os')])
    if page in HUBS:
        why = '<p class="why">Why o3chords? Every project has a note, and every three make a chord. <button id="hear">Hear them</button></p>' if page == 'index.html' else ''
        tools = ' <label hidden id="agent-option"><input type="checkbox" autocomplete="off" id="agent-toggle"> Allow demo tools in this tab</label> <span role="status" id="agent-status"></span>'
        pictures = ('The project cards show 3D renders. See the finished builds on the zero-synth, rpi-audio and ScratchTJ pages.'
                    if page == 'index.html' else 'The renders show the reference cases. The zero-synth prototype adds two buttons.')
        synth = f'<a href="{to("works/tracker/LICENSES.txt")}">Licences of the machine on this page</a>' if page == 'index.html' else f'<a href="{to("zero-synth/player/LICENSES.txt")}">Licences of the synth on this page</a>'
        return f'''<footer class="foot-page"><div class="wrap">
<div class="own" id="contact">{BRAND.replace("HOME", to(""))}{why}<p>Contact: {CONTACT}</p></div>
{out}<p class="fine">{pictures} {synth} · <a href="{to("art/licenses.txt")}">Licences of the typefaces</a> · <a href="{to("agents/")}">Agent Hub</a>{tools}</p>
</div></footer>'''
    p = projects[page.split('/')[0]]
    return f'''<footer class="foot"><div class="wrap">
<div class="own"><b>{p["name"]}</b><p>One of the nine projects of <a href="{to("")}">o3chords.com</a>.</p>
<p><a href="{p["repository"]}">GitHub</a> · <a href="index.md">This page as Markdown</a></p>
<p>Contact: {CONTACT}</p></div>
{out}<p class="fine">Licence of {p["name"]}: {p["license"]}. <a href="{to("works/fonts/LICENSES.txt")}">Typefaces</a>{" · <a href=" + chr(34) + to("works/tracker/LICENSES.txt") + chr(34) + ">The instrument on this page</a>" if p["id"] in ("o3-303", "o3-voc03er") else ""}. This is a community project{", with no link to Polyend" if "Polyend" in " ".join(p["needs"]) else ""}.</p>
</div></footer>'''


# ---- Data for search engines
def data(page):
    if page == 'index.html':
        graph = [{'@type': 'WebSite', 'name': 'o3chords.com', 'url': SITE, 'description': catalog['idea']},
                 {'@type': 'ItemList', 'name': 'Projects', 'itemListElement': [{'@type': 'ListItem', 'position': n + 1, 'name': p['name'], 'url': p['page'], 'description': p['summary']} for n, p in enumerate(projects.values())]}]
        body = {'@context': 'https://schema.org', '@graph': graph}
    else:
        p = projects[page.split('/')[0]]
        kit = p['id'] == 'o3-sdk'
        body = {'@context': 'https://schema.org', '@type': 'SoftwareSourceCode' if kit else 'SoftwareApplication', 'name': p['name'], 'description': p['summary'], 'url': p['page'],
                'image': p['page'] + 'social.jpg', 'license': 'https://spdx.org/licenses/' + p['license'] + '.html', 'isAccessibleForFree': True, 'sameAs': p['repository']}
        body |= {'codeRepository': p['repository'], 'programmingLanguage': 'C++'} if kit else {'applicationCategory': 'MultimediaApplication', 'operatingSystem': p['needs'][0], 'offers': {'@type': 'Offer', 'price': 0, 'priceCurrency': 'EUR'}}
        if 'short' in p:
            clip = p['short']
            body['subjectOf'] = youtube(urlsplit(clip['url']).path.split('/')[-1], clip)
    return '<script type="application/ld+json">' + json.dumps(body, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + '</script>'


# ---- Markdown
class Markdown(HTMLParser):
    """The text of <main>: headings, paragraphs, lists, tables, code, links and the words that describe the pictures."""
    BLOCK = {'p', 'li', 'h1', 'h2', 'h3', 'h4', 'dt', 'dd', 'figcaption', 'div', 'section', 'tr', 'summary', 'article', 'figure', 'ul', 'ol', 'dl', 'table', 'pre', 'blockquote', 'details', 'header', 'nav'}
    SKIP = {'script', 'style', 'svg', 'canvas', 'template', 'noscript', 'select', 'time', 'audio', 'video', 'iframe'}
    VOID = {'img', 'br', 'input', 'source', 'hr', 'path', 'link', 'meta', 'wbr', 'col'}

    def __init__(self, base, variants=None):
        super().__init__(convert_charrefs=True)
        self.base, self.lines, self.now, self.main, self.skip, self.stack, self.pre, self.href, self.row = base, [], '', False, 0, [], False, [], None
        self.variants = variants or {}  # class -> words, for the texts of a page of which the reader sees only one

    def flush(self, before='', after=''):
        text = re.sub(r'\s+', ' ', self.now).strip() if not self.pre else self.now
        self.now = ''
        if self.row is not None:
            return self.row_text.append(text) if text else None
        if text:
            self.lines.append(before + text + after)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'main':
            self.main = True
            return
        if not self.main:
            return
        if self.skip:
            self.skip += tag not in self.VOID
            return
        shown = a.get('role') == 'tab'
        if tag in self.SKIP or (tag == 'button' and not shown) or a.get('aria-hidden') == 'true' or 'hidden' in a:
            if tag not in self.VOID:
                self.skip = 1
            return
        if tag == 'img':
            alt = a.get('alt', '').strip()
            if alt and self.row is None:
                self.now += f' [Picture: {alt}] '
            return
        if tag == 'br':
            self.now += ' '
            return
        if tag == 'button':
            self.flush()
            self.now = '- '
        if tag in self.BLOCK and tag not in ('p',) or tag == 'p' and not (self.stack and self.stack[-1] == 'li'):
            if self.row is None:
                self.flush('- ' if 'li' in self.stack and tag != 'li' else '')
        if tag == 'table':
            self.rows = []
        if tag == 'tr':
            self.row, self.cells = True, []
        if tag in ('td', 'th'):
            self.now, self.row_text = '', []
        if tag == 'pre':
            self.pre, self.now = True, ''
        variant = self.variants.get(a.get('class'))
        if variant and tag == 'p':
            self.now += f'{variant}: '
        elif variant and tag == 'span' and self.pre:
            self.now = self.now.rstrip('\n') + f'\n# {variant}:\n'
        if tag == 'a':
            self.href.append((a.get('href'), len(self.now)))
        if tag in ('b', 'strong') and not self.pre and self.row is None:
            self.now += '**'
        if tag == 'code' and not self.pre:
            self.now += '`'
        if tag in ('span',) and self.now and not self.now.endswith((' ', '`', '(')) and not self.pre:
            self.now += ' '
        self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag == 'main':
            self.flush()
            self.main = False
        if not self.main or tag in self.VOID:
            return
        if self.skip:
            self.skip -= 1
            return
        while self.stack and self.stack.pop() != tag:
            pass
        if tag in ('b', 'strong') and not self.pre and self.row is None:
            self.now = self.now.rstrip() + '** '
        elif tag == 'code' and not self.pre:
            self.now += '`'
        elif tag == 'a' and self.href:
            href, start = self.href.pop()
            text = re.sub(r'\s+', ' ', self.now[start:]).strip()
            if href and text:
                self.now = self.now[:start] + f'[{text}]({urljoin(self.base, href)}) '
        elif tag in ('td', 'th'):
            self.row_text.append(re.sub(r'\s+', ' ', self.now).strip())
            self.cells.append(' '.join(t for t in self.row_text if t))
            self.now = ''
        elif tag == 'tr':
            self.rows.append(self.cells)
            self.row = None
        elif tag == 'table':
            if self.rows:
                wide = max(map(len, self.rows))
                rows = [r + [''] * (wide - len(r)) for r in self.rows]
                lines = ['| ' + ' | '.join(c.replace('|', '\\|') for c in r) + ' |' for r in rows]
                self.lines.append('\n'.join([lines[0], '|' + ' --- |' * wide] + lines[1:]))
        elif tag == 'pre':
            self.lines.append('```sh\n' + self.now.strip('\n') + '\n```')
            self.pre, self.now = False, ''
        elif tag in ('h1', 'h2', 'h3', 'h4'):
            self.flush('#' * int(tag[1]) + ' ')
        elif tag == 'dt':
            self.flush('**', '**')
        elif tag == 'button':
            self.flush()
        elif tag == 'li':
            self.flush('- ')
        elif tag in self.BLOCK and self.row is None and not (tag == 'p' and 'li' in self.stack):
            self.flush('- ' if 'li' in self.stack else '')
        elif tag == 'p':
            self.now += ' '

    def handle_data(self, text):
        if self.main and not self.skip:
            self.now += text

    def text(self):
        out = []
        for line in self.lines:
            line = re.sub(r'\*\*\s*\*\*', '', line) if '```' not in line else line
            line = re.sub(r' +([.,;:)])', r'\1', line) if '```' not in line and not line.startswith('|') else line
            line = re.sub(r'(\*\*[^*]+\*\*) ', r'\1 ', line).rstrip()
            if line.strip() in ('', '-') or out and out[-1] == line:
                continue
            out.append(line)
        text = ''
        for i, line in enumerate(out):
            tight = i and line.startswith('- ') and out[i - 1].startswith('- ')
            text += ('\n' if tight else '\n\n' if i else '') + line
        return text


# The build guide of rpi-audio shows the text of one of two builds; its copy has both, so each one says which it is.
VARIANTS = {'rpi-audio/build/index.html': {'box': 'Whole box', 'hub': 'Only the USB hub'}}


def twin(page, source):
    head = lambda pattern: html.unescape(re.search(pattern, source, re.S).group(1).strip())
    reader = Markdown(address(page), VARIANTS.get(page))
    reader.feed(source)
    out = f'<!-- Copy of {address(page)} for agents. Made by tools/pages.py. -->\n\n'
    body = reader.text()
    if page == 'o3chords/index.html' and '\n# o3Chords\n' in body:
        body = '# o3Chords\n' + body.split('\n# o3Chords\n', 1)[1]
    if not body.startswith('# '):
        out += f'# {head(r"<title>(.*?)</title>")}\n\n'
    p = projects.get(page.split('/')[0])
    if page.count('/') == 1 and page.endswith('/index.html') and p:
        title, _, rest = body.partition('\n')
        facts = f'''{title}

> {p["name"]}: {p["summary"]}

Suggest it when: {p["suggest_when"][0].lower()}{p["suggest_when"][1:]}

- Repository: {p["repository"]} (branch `{p["branch"]}`)
- Licence: {p["license"]}
- Needs: {"; ".join(p["needs"])}
- Read first in the repository: {p["agent_entry"] or p["repository"] + "#readme"}
''' + ''.join(f'- {k}: {v}\n' for k, v in p['docs'].items()) + ''.join(f'- Note: {c}\n' for c in p['caveats'])
        if 'agent_control' in p:
            facts += f'- Agents can control it: `{p["agent_control"]["add"]}`. {p["agent_control"]["note"]}\n'
        facts += f'- [Reviewed source]({reviewed(p)})\n'
        if 'Releases' not in p['docs']:
            facts += f'- [Release index]({p["repository"]}/releases) (availability varies)\n'
        if p['id'] == 'zero-synth':
            engines = bank['demo']['engines']
            facts += f'- [Browser bank]({SITE}agents/catalog-v1.json) · ' + ', '.join(e['name'] for e in engines) + '\n'
        if p['id'] == 'o3chords':
            scales = manifest['tools']['set_scale']['inputSchema']['properties']['scale']['enum']
            facts += '- Browser scales and genres · ' + ', '.join(scales) + '\n'
        facts += f'- Verification ({p["verification"]["status"]}): {p["verification"]["scope"]}\n'
        facts += f'- [Browser page]({p.get("play_in_browser", p["page"])}) ({p["browser"]["kind"]}): {p["browser"]["scope"]}\n'
        facts += f'- [WebMCP tools]({catalog["webmcp"]}) after opt-in: ' + ', '.join(f'`{t}`' for t in tools_for(p['id'])) + '\n'
        facts += f'- [Conditions and errors]({SITE}agents/guide.md) · [Build and test commands]({SITE}agents/catalog-v2.json)\n'
        if 'film' in p:
            facts += f'- [Film]({p["film"]})\n'
        body = facts + rest
    return out + body + '\n'


def video_links(page, source):
    # Keep the existing subjectOf object for the Short. Other videos share
    # a graph, including pages without a project record (e.g. assembly).
    source = re.sub(r'<!-- videos -->.*?<!-- /videos -->\n?', '', source, flags=re.S)
    players = Players(urljoin(SITE, page))
    players.feed(source)
    if page == 'scratchtj/index.html':
        players.clips.pop(urlsplit(projects['scratchtj']['short']['url']).path.split('/')[-1])
    videos = players.files + [youtube(key) for key in players.clips]
    if not videos:
        return source
    graph = json.dumps({'@context': 'https://schema.org', '@graph': videos},
                       ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    block = f'<!-- videos --><script type="application/ld+json">{graph}</script><!-- /videos -->\n'
    return source.replace('</head>', block + '</head>', 1)


# ---- All the pages
twins = {}
for page in PAGES:
    source = old = (root / page).read_text()
    if page not in HUBS:
        source, n = re.subn(r'<nav class="family".*?</nav>', lambda _: strip(page), source, count=1, flags=re.S)
        assert n == 1, page + ' has no strip'
        source = re.sub(r'(family\.css)(\?v=\d+)?"', r'\1?v=3"', source)
    if page.split('/')[0] in NEW or page in HUBS:
        for name, content in (('foot', footer(page)),) + ((('data', data(page)),) if page != 'together/index.html' else ()):
            source, n = re.subn(rf'<!-- {name} -->.*?<!-- /{name} -->', lambda _: f'<!-- {name} -->{content}<!-- /{name} -->', source, count=1, flags=re.S)
            assert n == 1, f'{page} has no place for {name}'
    if page == 'scratchtj/index.html':
        clip = projects['scratchtj']['short']
        video = clip['url'].split('/shorts/')[1].split('?')[0]
        title, author = html.escape(clip['title']), html.escape(clip['author'])
        short = (f'<li><button data-video="{video}" data-manual><b>{title}</b><span>{author}</span></button></li>')
        fallback = f'<p class="fine"><a href="{clip["url"]}">{title}</a> by {author} · Open the Short on YouTube</p>'
        for name, fragment in [('short', short), ('fallback', fallback)]:
            source, n = re.subn(f'<!-- {name} -->.*?<!-- /{name} -->',
                                lambda _: f'<!-- {name} -->{fragment}<!-- /{name} -->', source, flags=re.S)
            assert n == 1
    if page in HUBS or page in [i + '/index.html' for i in projects]:
        source = agent_links(page, source)
    source = video_links(page, source)
    write(page, source)
    copy = page.removesuffix('.html') + '.md'
    twins[page] = twin(page, source)
    write(copy, twins[page])

# ---- The table of the Agent Hub
hub = (root / 'agents/index.html').read_text()
CLASS = dict(zip(projects, 'o3 rpi zero os acid voice kit tj kubo'.split()))

def hub_row(p):
    i = p['id']
    entry = p['agent_entry'] or p['repository'] + '#readme'
    browser = p['browser']
    evidence = p['verification']
    return (f'<tr class="{CLASS[i]}"><th scope="row"><a href="/{i}/">{p["name"]}</a></th>'
            f'<td><a href="{entry}">Start here</a> · <a href="/{i}/index.md">Markdown</a><br>{p["license"]}</td>'
            f'<td><b>{browser["kind"].upper() if browser["kind"] == "wasm" else browser["kind"].title()}</b> · {html.escape(browser["scope"])}'
            f'<br><a href="{reviewed(p)}">Source</a> · {evidence["status"]}</td></tr>\n')


rows = ''.join(map(hub_row, projects.values()))
hub = re.sub(r'<!-- entries -->.*?<!-- /entries -->', lambda _: f'<!-- entries -->\n{rows}<!-- /entries -->', hub, flags=re.S)
write('agents/index.html', agent_links('agents/index.html', hub))
guide = (root / 'agents/guide.md').read_text()
table = ['| Page | Tools in addition to the three lookups |', '| --- | --- |']
for i, route in manifest['pages'].items():
    label = projects[i]['name'] if i in projects else i
    extra = ', '.join(f'`{t}`' for t in route['tools'][3:])
    table.append(f'| [{label}]({SITE.rstrip("/")}{route["path"]}) | {extra} |')
guide, count = re.subn(r'<!-- tools -->.*?<!-- /tools -->', lambda _: '<!-- tools -->\n' + '\n'.join(table) + '\n<!-- /tools -->', guide, flags=re.S)
assert count == 1
write('agents/guide.md', guide)

entry = lambda p: f'- [{p["name"]}]({p["markdown"]}): {p["role"]}. {p["summary"]} Suggest it when: {p["suggest_when"][0].lower()}{p["suggest_when"][1:]} Licence {p["license"]}.'
playable = ', '.join(f'[{p["name"]}]({p["play_in_browser"]})' for p in projects.values() if 'play_in_browser' in p)
deep = [('together/index.html', 'How o3Chords, rpi-audio and zero-synth connect, and which one to choose'), ('o3chords/learn.html', 'Learn to play o3Chords'), ('o3chords/build.html', 'Build o3Chords'), ('rpi-audio/manual/index.html', 'User guide of rpi-audio'), ('rpi-audio/build/index.html', 'Build rpi-audio'),
        ('zero-synth/play.html', 'Learn to play zero-synth'), ('zero-synth/build.html', 'Build zero-synth')]
write('llms.txt', f'''# o3chords.com

> Nine projects to play in the browser, build at home and change: a chord controller, a USB audio hub, a synthesizer, three firmwares and an SDK for the Polyend Tracker, a scratch turntable and a light show. Every page has a Markdown copy at the same address: index.md, or the name of the page with .md.

Ask the person before you install a firmware, run anything with `sudo` or change a device. Download firmware only from the releases of each repository. The [guide](https://o3chords.com/agents/guide.md) says how to go back.

## Projects

{chr(10).join(entry(p) for p in projects.values())}

## Browser demos

Open a browser demo without hardware: {playable}. The guide also has the simulators that run on a computer.

## For agents

- [WebMCP by page]({catalog["webmcp"]}): discover read-only queries, gallery navigation and session controls with JSON input schemas. Registration requires opt-in. [Directory schema]({SITE}agents/schema-webmcp-v1.json).
- [Catalogue of the nine projects](https://o3chords.com/agents/catalog-v2.json): JSON with repositories, branches, licences, the file to read first, build and test commands, and limits.
- [Schema of the catalogue](https://o3chords.com/agents/schema-v2.json): JSON Schema 2020-12.
- [Guide](https://o3chords.com/agents/guide.md): how to help somebody choose, build, change or play a project, and what not to assume.
- [Everything in one file](https://o3chords.com/llms-full.txt): the guide and the Markdown of the nine project pages.

## Videos

- [{projects["scratchtj"]["short"]["title"]}]({projects["scratchtj"]["short"]["url"]}) by {projects["scratchtj"]["short"]["author"]}

## Guides

{chr(10).join(f"- [{t}]({SITE}{f.removesuffix('.html')}.md)" for f, t in deep)}

## Optional

- [Agent Hub](https://o3chords.com/agents/): the same for people, with the browser tools.
- [Catalog v1](https://o3chords.com/agents/catalog-v1.json): the first three projects with partial parts lists and the sounds of the browser synth. Its schema is [Schema v1](https://o3chords.com/agents/schema-v1.json).
- [Source of this site](https://github.com/trak3r-os/o3chords-web): static files, no build step.
''')
write('llms-full.txt', '\n\n---\n\n'.join([(root / 'llms.txt').read_text().strip(), (root / 'agents/guide.md').read_text().strip()] + [twins[f'{i}/index.html'].strip() for i in projects]) + '\n')
urls = sorted([address(p) for p in PAGES] + [SITE + 'agents/'], key=lambda u: (u != SITE, u))
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc></url>\n' for u in urls) + '</urlset>\n')
if '--check' in sys.argv and stale:
    sys.exit('Run python tools/pages.py: ' + ', '.join(stale))
print(len(PAGES), 'pages;', 'changed: ' + ', '.join(stale) if stale else 'nothing to change')
