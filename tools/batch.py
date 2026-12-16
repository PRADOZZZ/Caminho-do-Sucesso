# Imprime o próximo lote de questões ainda sem revisão, em formato compacto
import json,glob,os,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
done=set()
for mf in glob.glob(R+'/tools/meta/*.jsonl'):
    for l in open(mf):
        if l.strip(): done.add(json.loads(l)['id'])
area=sys.argv[1]; n=int(sys.argv[2]); cap=int(sys.argv[3]) if len(sys.argv)>3 else 1500
img_ok = len(sys.argv)>4 and sys.argv[4]=='img'
qs=[]
for f in glob.glob(R+'/data/q/*.json'):
    for q in json.load(open(f)):
        if q['area']!=area or q['id'] in done: continue
        has='![' in q['ctx'] or any(a.get('img') for a in q['alts'])
        if has!=img_ok: continue
        qs.append(q)
qs.sort(key=lambda q:(-q['y'],q['n']))
print('restantes',len(qs))
for q in qs[:n]:
    c=q['ctx'].replace('\n\n','\n').replace('**','')
    if len(c)>cap: c=c[:cap]+' […]'
    print(f"\n## {q['id']} [{q['s']}]\n{c}\n> {q['stem']}")
    for i,a in enumerate(q['alts']): print(f"{'ABCDE'[i]}{'*' if i==q['ans'] else ' '} {a['t']}{' [img]' if a.get('img') else ''}")
