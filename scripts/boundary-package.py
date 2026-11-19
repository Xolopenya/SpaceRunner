"""Exact-commit, offline review archive. Run after committing the verified source."""
from pathlib import Path
import hashlib, html, io, json, os, subprocess, tempfile, zipfile

ROOT = Path(__file__).resolve().parents[1]
BASE = 'fa855c8272bec309270618bce57f061dd1f8eca9'
EVIDENCE = ROOT / '.cache/review/FEEDBACK-001D-E'
OUT = ROOT / 'review-packages/FEEDBACK-001D-E-review.zip'

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)

def sha(data):
    return hashlib.sha256(data).hexdigest()

def tree(commit):
    # Windows core.autocrlf also affects archive exports; verify actual Git bytes.
    with zipfile.ZipFile(io.BytesIO(git('-c','core.autocrlf=false','archive', '--format=zip', commit))) as z:
        return {n: z.read(n) for n in z.namelist() if not n.endswith('/')}

for name, digest in json.loads((EVIDENCE/'verified-inputs.json').read_text()).items():
    assert sha((ROOT/name).read_bytes()) == digest, f'Verified input changed: {name}'

assert not git('diff', '--name-only').strip(), 'Commit tracked changes before packaging'
assert not git('diff', '--cached', '--name-only').strip(), 'Index must match HEAD'
head = git('rev-parse', 'HEAD').decode().strip()
branch = git('branch', '--show-current').decode().strip()
assert branch == 'feature/feedback-001d-e-boundary-readability'
before, after = tree(BASE), tree(head)
changed = sorted(n for n in before.keys() | after.keys() if before.get(n) != after.get(n))
allowed = {'src/main.ts', 'src/world.ts', 'src/visuals/arena-boundaries.ts'}
protected = [n for n in before if n.startswith(('src/', 'public/')) and n not in allowed]
assert all(before[n] == after.get(n) for n in protected), 'Protected gameplay/assets changed'
assert set(n for n in changed if n.startswith('src/') and n in before) <= allowed
patch = git('diff', '--binary', '--full-index', BASE, head, '--')

# Apply the complete patch in a fresh export inside this repository, then reverse
# it. Compare every file with the canonical Git trees, including additions/deletes.
check = Path(tempfile.mkdtemp(prefix='boundary-patch-', dir=EVIDENCE))
for n, data in before.items():
    target = (check / n).resolve()
    assert os.path.commonpath([str(check.resolve()), str(target)]) == str(check.resolve())
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
patch_path = EVIDENCE / 'complete.diff'
patch_path.write_bytes(patch)
env = {**os.environ, 'GIT_CEILING_DIRECTORIES': str(check.parent.resolve())}
def apply(*args):
    subprocess.run(['git', '-c', 'core.autocrlf=false', 'apply', *args, str(patch_path.resolve())], cwd=check, env=env, check=True, capture_output=True)
def verify(expected):
    actual = {p.relative_to(check).as_posix(): p.read_bytes() for p in check.rglob('*') if p.is_file()}
    assert actual == expected, 'Patch export differs from canonical Git tree'
apply('--check');apply();verify(after);apply('--reverse', '--check');apply('--reverse');verify(before)

data = {}
for n, content in after.items():
    if n.startswith('docs/review/FEEDBACK-001D-E/'):
        data[n.rsplit('/', 1)[-1]] = content
for n in changed:
    if n in after:
        data['source/' + n] = after[n]
data['complete.diff'] = patch
for p in EVIDENCE.rglob('*'):
    if not p.is_file() or 'boundary-patch-' in str(p) or 'video-raw' in p.parts:
        continue
    if p.name in {'stills-quick.json','baseline-state.json','candidate-state.json','stills.log','pack.log','package-verification.json'}:
        continue # Superseded exploratory captures; final receipts are checked below.
    rel = p.relative_to(EVIDENCE)
    if rel.parts[0] == 'media':
        data[rel.as_posix()] = p.read_bytes()
    elif p.suffix in ('.json', '.log', '.md'):
        data['evidence/' + rel.as_posix()] = p.read_bytes()

required = ['REPORT.md','BOUNDARY-DESIGN.md','UX-COMPARISON.md','ARCHITECTURE.md','TESTING.md','PERFORMANCE.md','VISUAL-REVIEW.md']
assert all(n in data for n in required)
for name in ['control.json','stills.json','contexts.json','videos.json','performance.json','long.json','full/browser-results.json','final-browser-matrix.json']:
    assert (EVIDENCE / name).is_file(), f'Missing evidence: {name}'
results=json.loads((EVIDENCE/'full/browser-results.json').read_text(encoding='utf-8-sig'))
matrix=json.loads((EVIDENCE/'final-browser-matrix.json').read_text(encoding='utf-8'))
assert matrix['passed']==155 and matrix['failed']==0 and matrix['missing']==0
assert results['stats']['flaky']==0 and results['stats']['skipped']==0
for name in ['stills.json','contexts.json','videos.json','performance.json','long.json']:
    assert not json.loads((EVIDENCE/name).read_text(encoding='utf-8'))['errors']
for name in ['stills.json','contexts.json']:
    for receipt in json.loads((EVIDENCE/name).read_text(encoding='utf-8'))['receipts']:
        assert sha(data['media/'+Path(receipt['path']).name])==receipt['pngHash'], f'Stale PNG receipt: {receipt["path"]}'

metadata = {'task':'FEEDBACK-001D-E','base':BASE,'final':head,'branch':branch,
  'status':git('status','--short').decode('utf-8'), 'changedFiles':changed,
  'protectedRuntimeAssets':len(protected),'completeDiffSha256':sha(patch),
  'forwardPatch':'PASS: complete canonical final tree','reversePatch':'PASS: complete canonical base tree',
  'browserFinalMatrix':matrix,'browserInterruptedRunStats':results['stats'],'note':'Untracked owner paths are preserved. No push/merge. ZIP identity is in the external .sha256 sidecar to avoid a self-referential archive hash.'}
data['metadata/git.json']=json.dumps(metadata,ensure_ascii=False,indent=2).encode()

groups=[]
for name in ['stills.json','contexts.json']:
    receipts=json.loads((EVIDENCE/name).read_text())['receipts']
    for i in range(0,len(receipts),2):
        a,b=receipts[i:i+2]
        assert a['name']==b['name'] and a['stateHash']==b['stateHash'] and a['cameraHash']==b['cameraHash']
        name=html.escape(a['name'])
        figures=''.join(f'<figure><figcaption>{v} · {"Combined C" if v=="A" else "Reactive"}</figcaption><a href="media/{Path(r["path"]).name}"><img loading="lazy" src="media/{Path(r["path"]).name}" alt="{name} — {v}"></a></figure>' for v,r in [('A',a),('B',b)])
        groups.append(f'<section><h2>{name}</h2><div class="pair">{figures}</div><details><summary>Matched-state hashes</summary><code>state {a["stateHash"]}<br>camera {a["cameraHash"]}</code></details></section>')
videos=json.loads((EVIDENCE/'videos.json').read_text())['rows']
clips=[]
for i in range(0,len(videos),2):
    a,b=videos[i:i+2]
    figures=''.join(f'<figure><figcaption>{r["variant"]} · {r["width"]}×{r["height"]}</figcaption><video controls preload="metadata" src="media/{r["file"]}"></video></figure>' for r in [a,b])
    label=html.escape(a.get('scenario','Approach, hold, traverse and retreat'))
    clips.append(f'<section><h2>{label} · {a["width"]}×{a["height"]}</h2><div class="pair">{figures}</div></section>')
links=' · '.join(f'<a href="{n}">{n}</a>' for n in required)
page=f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FEEDBACK-001D-E review</title>
<style>body{{margin:0 auto;padding:24px;max-width:1600px;background:#08111e;color:#d1e3ed;font:16px/1.55 system-ui}}a{{color:#8cdeeb}}header{{max-width:1000px}}h2{{font-size:18px}}section{{margin:36px 0;border-top:1px solid #29445a;padding-top:12px}}.pair{{display:grid;grid-template-columns:1fr 1fr;gap:16px}}figure{{margin:0;min-width:0}}figcaption{{padding:8px;color:#8cdeeb}}img,video{{width:100%;max-height:800px;object-fit:contain;background:#050b19}}code{{overflow-wrap:anywhere;font-size:12px}}@media(max-width:700px){{body{{padding:12px}}.pair{{grid-template-columns:1fr}}}}</style>
<header><h1>Flight boundary readability · A/B</h1><p>A remains the default. B extends the existing ribbon batch. Real normal-Hybrid game captures, equal state/camera hashes within each pair. No human comprehension improvement is claimed.</p><p>Base <code>{BASE}</code><br>Final <code>{head}</code></p><p>{links}</p><p>Open this file locally after extracting the ZIP. Images open at full size. Silent videos include short loading/menu lead-ins; compare the named steering sequence, not the independent recorder's startup timestamps. Main maneuver clips contain the same genuine hazard hit in both variants (hull 2); the near-energy clips retain hull 3 and accelerate their certified prefix. Separate A/B clips have identical checkpoint state hashes. No artificial hazards/shards or camera changes.</p></header>
<h2>Motion examples</h2>{''.join(clips)}<h2>Matched stills</h2>{''.join(groups)}</html>'''
data['index.html']=page.encode()
inventory={n:sha(content) for n,content in sorted(data.items())}
data['SHA256SUMS.txt']=''.join(f'{digest}  {n}\n' for n,digest in inventory.items()).encode()
OUT.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for n,content in sorted(data.items()):z.writestr(n,content)
with zipfile.ZipFile(OUT) as z:
    assert z.testzip() is None
    assert set(z.namelist())==set(data)
    for n,digest in inventory.items():assert sha(z.read(n))==digest
gallery_dir=OUT.parent/'FEEDBACK-001D-E'
for name,content in data.items():
    target=gallery_dir/name
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_bytes(content)
digest=sha(OUT.read_bytes())
OUT.with_suffix('.zip.sha256').write_text(f'{digest}  {OUT.name}\n',encoding='utf-8')
receipt={'zip':str(OUT),'sha256':digest,'entries':len(data),'bytes':OUT.stat().st_size,'crc':'PASS','sha256Inventory':'PASS','forwardReverseCompleteTree':'PASS',**metadata}
(EVIDENCE/'package-verification.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(receipt,ensure_ascii=False,indent=2))
