import json,glob,os,sys,collections
R=sys.argv[1]
idx={'total':0,'subjects':{},'where':{},'years':[],'exams':{}}
exams=collections.defaultdict(list)
for f in sorted(glob.glob(R+'/data/q/*.json')):
    s=os.path.basename(f)[:-5]; qs=json.load(open(f))
    yrs=collections.Counter(q['y'] for q in qs); tops=collections.Counter(q.get('t') for q in qs if q.get('t'))
    idx['subjects'][s]={'n':len(qs),'years':dict(sorted(yrs.items())),'topics':dict(tops.most_common()),'exp':sum(1 for q in qs if q.get('exp'))}
    idx['total']+=len(qs)
    for q in qs:
        idx['where'][q['id']]=s
        if q['y']>=2009 and q['id'].startswith('e'): exams[(q['y'],1 if q['n']<=90 else 2)].append(q)
os.makedirs(R+'/data/provas',exist_ok=True)
for (y,d),qs in sorted(exams.items()):
    qs.sort(key=lambda q:(q['n'],q['s']))
    json.dump(qs,open(f'{R}/data/provas/{y}-d{d}.json','w'),ensure_ascii=False,separators=(',',':'))
    idx['exams'].setdefault(str(y),{})['d%d'%d]=len(qs)
idx['years']=sorted({int(y) for y in idx['exams']},reverse=True)
json.dump(idx,open(R+'/data/index.json','w'),ensure_ascii=False,separators=(',',':'))
print(idx['total'],{y:v for y,v in idx['exams'].items()})
