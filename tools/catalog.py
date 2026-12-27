"""Generate the public snapshot from curated project records and the shipped bank."""
import json
import sys
from pathlib import Path

import jsonschema

root = Path(__file__).resolve().parents[1]
folder = root / 'agents'
projects = json.loads((folder / 'projects.json').read_text())
bank = 'zero-synth/player/presets.json'
engines = [{'id': e['id'], 'name': e['name'], 'presets': [p[1] for p in e['presets']]}
           for e in json.loads((root / bank).read_text())['engines']]
data = dict(version=1, projects=projects, demo=dict(status='demo', scales=['C major'],
            source='https://o3chords.com/' + bank, engines=engines))
jsonschema.validate(data, json.loads((folder / 'schema-v1.json').read_text()))
for records in (projects, engines):
    if len({r['id'] for r in records}) != len(records):
        sys.exit('Duplicate ID')
for project in projects:
    path = root / project['build'].removeprefix('https://o3chords.com/')
    if not (path / 'index.html' if path.is_dir() else path).is_file():
        sys.exit('Missing guide ' + str(path))
output = folder / 'catalog-v1.json'
content = json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n'
if '--check' in sys.argv:
    if output.read_bytes() != content.encode():
        sys.exit('Regenerate with python tools/catalog.py')
else:
    output.write_bytes(content.encode())
print(len(engines), 'engines,', sum(len(e['presets']) for e in engines), 'presets')
