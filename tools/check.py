# valida as linhas de revisão: matéria, assunto, dificuldade, tamanho
import json,glob,os,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T=json.load(open(R+'/tools/topics.json')); bad=0; n=0
ids=set()
for f in glob.glob(R+'/data/q/*.json'):
    for q in json.load(open(f)): ids.add(q['id'])
for mf in sorted(glob.glob(R+'/tools/meta/*.jsonl')):
    for i,l in enumerate(open(mf)):
        if not l.strip(): continue
        m=json.loads(l); n+=1
        if m.get('x'): continue
        err=[]
        if m['id'] not in ids: err.append('id?')
        if m.get('s') not in T: err.append('s?')
        elif m.get('t') not in T[m['s']]: err.append('t='+str(m.get('t')))
        if m.get('d') not in (1,2,3): err.append('d?')
        if not m.get('exp') or len(m['exp'])<40: err.append('exp curta')
        if err: bad+=1; print(os.path.basename(mf),i+1,m['id'],err)
print('linhas',n,'erros',bad)
