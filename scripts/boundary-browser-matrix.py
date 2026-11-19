"""Keep original Playwright receipts; join only explicitly rerun interrupted cases."""
import hashlib,json
from pathlib import Path

root=Path(__file__).resolve().parents[1]/'.cache/review/FEEDBACK-001D-E'
def read(name):return json.loads((root/name).read_text(encoding='utf-8-sig'))
def cases(report):
    out={}
    def walk(suite):
        for spec in suite.get('specs',[]):
            for test in spec.get('tests',[]):
                key=' | '.join([test['projectName'],spec['id']])
                result=test['results'][-1]
                out[key]={'title':spec['title'],'status':result['status'],'retry':result['retry'],'duration':result['duration'],'file':spec['file'],'line':spec['line']}
        for child in suite.get('suites',[]):walk(child)
    for suite in report['suites']:walk(suite)
    return out
full,resumed=read('full/browser-results.json'),read('resumed/browser-results.json')
base,reruns=cases(full),cases(resumed)
assert len(base)==155 and len(reruns)==11
assert all(k in base and base[k]['status']=='failed' for k in reruns)
assert all(r['status']=='passed' and r['retry']==0 for r in reruns.values())
assert full['stats']['expected']==144 and full['stats']['unexpected']==11
latest={k:{**(reruns[k] if k in reruns else v),'receipt':'resumed/browser-results.json' if k in reruns else 'full/browser-results.json'} for k,v in base.items()}
matrix={'expected':155,'passed':sum(v['status']=='passed' for v in latest.values()),'failed':sum(v['status']!='passed' for v in latest.values()),'missing':0,'automaticRetries':0,'explicitInterruptedCaseReruns':11,
  'fullRun':full['stats'],'resumedRun':resumed['stats'],'note':'This is a final per-case coverage matrix, not a claim that one uninterrupted full run passed. The full repeat was interrupted by network suspension/server loss after 144 passes. All 11 affected cases were explicitly rerun unchanged. Original raw reports and failure counts remain packaged.','cases':latest}
assert matrix['passed']==155 and matrix['failed']==0
(root/'final-browser-matrix.json').write_text(json.dumps(matrix,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in matrix.items() if k!='cases'},indent=2))
