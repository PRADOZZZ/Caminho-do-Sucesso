# monta data/trilhas/<matéria>.json a partir de tools/trilhas/<matéria>.md
# cada aula começa com "# Título", seguido de "t: assunto" e "min: minutos"
import json,glob,os,re,sys,unicodedata
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T=json.load(open(R+'/tools/topics.json'))
def slug(s):
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+','-',s).strip('-')[:48]
os.makedirs(R+'/data/trilhas',exist_ok=True); bad=0
for f in sorted(glob.glob(R+'/tools/trilhas/*.md')):
    sid=os.path.basename(f)[:-3]; lessons=[]
    for blk in re.split(r'^# ',open(f).read(),flags=re.M)[1:]:
        head,_,body=blk.partition('\n\n'); lines=head.split('\n')
        L={'id':slug(lines[0]),'title':lines[0].strip()}
        for ln in lines[1:]:
            k,_,v=ln.partition(':'); v=v.strip()
            if k=='t': L['t']=v
            if k=='min': L['min']=int(v)
        L['body']=body.strip()
        if L.get('t') and L['t'] not in T.get(sid,[]): print(sid,L['title'],'assunto?',L['t']); bad+=1
        if '—' in L['body']: print(sid,L['title'],'travessão'); bad+=1
        lessons.append(L)
    json.dump({'lessons':lessons},open(f'{R}/data/trilhas/{sid}.json','w'),ensure_ascii=False,separators=(',',':'))
    print(sid,len(lessons),'aulas')
print('erros',bad)
