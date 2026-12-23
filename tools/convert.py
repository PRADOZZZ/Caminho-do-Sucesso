import json,glob,re,os,sys,unicodedata,collections,html
from PIL import Image
SRC=sys.argv[2] if len(sys.argv)>2 else '/tmp/ext/enem-api/public'; OUT=sys.argv[1]
# revisão manual (matéria, assunto, dificuldade, explicação) em tools/meta/*.jsonl
META={}
for mf in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'meta','*.jsonl'))):
    for line in open(mf,encoding='utf-8'):
        line=line.strip()
        if line: m=json.loads(line); META.setdefault(m['id'],{}).update(m)
os.makedirs(OUT+'/data/q',exist_ok=True); os.makedirs(OUT+'/data/img',exist_ok=True)
def norm(s): return unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode()
KW={
'portugues':'variacao linguistica|norma-padrao|norma culta|funcao da linguagem|funcao referencial|funcao conativa|funcao metalinguistica|funcao fatica|genero textual|generos textuais|coesao|coerencia|conectivo|pronome|verbo|substantivo|adjetivo|concordancia|regencia|crase|pontuacao|virgula|sintatic|morfolog|semantic|ambiguidade|neologismo|estrangeirismo|gramatica|lingua portuguesa|registro informal|oralidade|charge|anuncio|publicidade|propaganda|campanha|infografico|reportagem|noticia|tirinha|meme|internet|digital|redes sociais|tecnologia|dialeto|sotaque|falante|lingua',
'literatura':'poema|poeta|poesia|verso|estrofe|soneto|eu lirico|romance|conto|cronica|narrador|personagem|literari|literatura|machado de assis|drummond|bandeira|clarice|guimaraes rosa|graciliano|alencar|castro alves|goncalves dias|cecilia meireles|vinicius|oswald|mario de andrade|joao cabral|lima barreto|aluisio|euclides|gregorio de matos|alvares de azevedo|cruz e sousa|olavo bilac|modernis|romantis|barroc|arcadis|realis|naturalis|parnasian|simbolis|cordel|ferreira gullar|manoel de barros|adelia prado|lygia|rubem braga|jorge amado|rachel de queiroz|ariano|quintana|paulo leminski|conceicao evaristo|metafora',
'artes':'pintura|pintor|obra de arte|artista|escultura|museu|exposicao|teatro|arquitetura|fotografia|cinema|filme|tela |quadro|tarsila|portinari|di cavalcanti|anita malfatti|grafite|instalacao|performance|arte |artes |artistic|musica|cancao|samba|danca|bienal|vanguarda|cubis|surrealis|expressionis|impressionis|semana de arte moderna|design|xilogravura|escultor|aleijadinho|picasso|volpi|helio oiticica|lygia clark|bispo do rosario|op art|pop art|land art|patrimonio|artesanato',
'edfisica':'esporte|esportiv|atividade fisica|exercicio fisico|exercicios fisicos|corpo|corporal|futebol|ginastica|atleta|olimpi|capoeira|luta|jogo|jogos|brincadeira|sedentar|obesidade|academia|musculacao|alongamento|danca|condicionamento|treinamento|skate|surfe|paralimpi|educacao fisica|saude|aptidao',
'historia':'seculo|colonia|colonial|imperio|imperial|republica|ditadura|regime militar|golpe|guerra|revolucao|escrav|abolic|idade media|medieval|feudal|vargas|estado novo|getulio|antiguidade|roma|romano|grecia|grego|atenas|esparta|egito|mesopotamia|iluminis|absolutis|renascimento|reforma protestante|inquisicao|cruzada|bandeirant|jesuita|indigenas|quilombo|independencia|proclamacao|constituicao de|monarquia|nazis|fascis|guerra fria|socialis|comunis|capitalis|industrial|revolta|rebeliao|canudos|inconfidencia|cabanagem|farroupilha|balaiada|sabinada|tenentis|cafe com leite|coronelismo|populis|jk|juscelino|joao goulart|ai-5|diretas ja|redemocratiza|napoleao|frances|mercantilis|feudo|historiador|historico|periodo|era vargas|colonizacao|descobrimento|navegac|apartheid|descolonizacao|imperialismo|primeira guerra|segunda guerra|holocausto',
'geografia':'clima|climatic|relevo|urbaniza|urbano|cidade|metropol|populacao|demograf|migracao|migrant|agricultura|agropecuar|agronegocio|bioma|cerrado|caatinga|amazonia|mata atlantica|pantanal|solo|erosao|rio |rios|bacia|hidrografic|cartograf|mapa|escala|latitude|longitude|fuso|globalizacao|industria|energia|energetic|desmatamento|vegetacao|placas tectonicas|tectonic|vulcan|terremoto|chuva|precipitacao|massa de ar|el nino|aquecimento global|efeito estufa|camada de oznio|ozonio|recursos hidricos|aquifero|territorio|fronteira|regiao|regional|geopolitic|blocos economicos|mercosul|transporte|rodovi|ferrovi|economia|exportacao|commodit|mineracao|petroleo|paisagem|espaco geografico|lugar|meio ambiente|ambiental|sustentab|desenvolvimento|favela|segregacao|campo|rural|reforma agraria|latifundio|geograf',
'filosofia':'filosof|platao|aristoteles|socrates|kant|descartes|hobbes|locke|rousseau|nietzsche|maquiavel|etica|metafisic|hume|sartre|agostinho|tomas de aquino|spinoza|hegel|epicuro|estoic|pre-socratic|heraclito|parmenides|bacon|montesquieu|voltaire|foucault|arendt|habermas|simone de beauvoir|schopenhauer|kierkegaard|wittgenstein|pascal|virtude|razao|racional|empiris|conhecimento|verdade|logica|silogismo|moral|liberdade|existencial|ser humano|alma|mito|sofista|dialetica|contrato social|estado de natureza|epistemolog|ceticismo|felicidade|justica',
'sociologia':'sociolog|durkheim|weber|marx|bourdieu|bauman|sociedade|social|movimentos sociais|cidadania|desigualdade|trabalho|trabalhador|ideologia|etnocentris|industria cultural|adorno|horkheimer|cultura|cultural|antropolog|identidade|genero|feminis|racismo|preconceito|discriminacao|violencia|direitos humanos|democracia|politica|partido|eleicao|voto|estado|poder|classe|consumo|consumismo|midia|comunidade|religiao|instituic|fordismo|toyotismo|taylorismo|precarizacao|globalizacao|modernidade|alienacao|mais-valia',
'biologia':'celula|celular|dna|rna|gene|genetic|cromossomo|especie|ecossistema|ecologi|proteina|enzima|virus|bacteria|fungo|doenca|vacina|evolucao|selecao natural|fotossintese|organismo|cadeia alimentar|teia alimentar|hormonio|sangue|planta|vegetal|animal|animais|mitocondria|respiracao celular|mutacao|heranca|alelo|fenotipo|genotipo|imunidade|anticorpo|parasit|verme|mosquito|dengue|zika|malaria|tecido|orgao|sistema nervoso|digest|reproducao|embriao|biodiversidade|populacoes|nicho|biotecnologia|transgenic|clonagem|celulas-tronco|insulina|glicose|metabolismo|nutriente|vitamina|microorganismo|micro-organismo|decompositor|sucessao ecologica|polinizacao|semente|raiz|folha|flor|inseto|peixe|ave|mamifero|anfibio|reptil|biolog',
'quimica':'reacao|molecula|atomo|atomic|ligacao|acido|base|ph|solucao|concentracao|mol |mols|molar|composto|organic|oxidacao|reducao|eletrolise|pilha|isomer|polimero|combustao|elemento quimico|ion|ions|sal |sais|estequiometr|quimic|hidrocarboneto|alcool|etanol|metanol|ester|cetona|aldeido|amina|amida|carboxil|funcao organica|catalisador|equilibrio|entalpia|exotermic|endotermic|radioativ|isotopo|meia-vida|tabela periodica|eletronegativ|soluto|solvente|titulacao|precipitado|oxido|hidroxido|carbonato|sulfato|nitrato|cloreto|sodio|potassio|calcio|ferro|cobre|aluminio|chumbo|mercurio|gas carbonico|co2|oxigenio|hidrogenio|nitrogenio|enxofre|decantacao|destilacao|filtracao|mistura|densidade',
'fisica':'velocidade|aceleracao|forca|energia cinetica|energia potencial|potencia|corrente eletrica|tensao eletrica|resistor|resistencia eletrica|circuito|onda|frequencia|luz|lente|espelho|calor|temperatura|pressao|campo magnetico|campo eletrico|joule|watt|newton|m/s|km/h|movimento|trajetoria|queda|gravidade|gravitacional|atrito|inercia|impulso|quantidade de movimento|colisao|trabalho de uma forca|termodinamica|dilatacao|calorimetria|optica|refracao|reflexao|difracao|interferencia|som|acustic|decibel|eletrico|eletrica|eletricidade|voltagem|volt|ampere|ohm|lampada|chuveiro|motor|gerador|transformador|indução|inducao|ima|fisic|hidrostatic|empuxo|polia|alavanca|rendimento|kwh|satelite|orbita|radiacao|fotons|espectro'}
GROUP={'linguagens':['portugues','literatura','artes','edfisica'],'ciencias-humanas':['historia','geografia','filosofia','sociologia'],'ciencias-natureza':['biologia','quimica','fisica']}
REG={k:re.compile(v) for k,v in KW.items()}
AREA={'linguagens':'linguagens','ciencias-humanas':'humanas','ciencias-natureza':'natureza','matematica':'matematica'}
def area_of(d):
    i=d['index']; y=d['year']
    if d['language']: return 'linguagens'
    if y==2009: order=['ciencias-natureza','ciencias-humanas','linguagens','matematica']
    elif y<=2016: order=['ciencias-humanas','ciencias-natureza','linguagens','matematica']
    else: order=['linguagens','ciencias-humanas','ciencias-natureza','matematica']
    return order[min((i-1)//45,3)]
def classify(d):
    if d['discipline']=='matematica': return 'matematica'
    if d['language']: return {'ingles':'ingles','espanhol':'espanhol'}[d['language']]
    t=norm(' '.join([d['context'] or '',d['alternativesIntroduction'] or '']+[a['text'] or '' for a in d['alternatives']]))
    # stronger weight to stem
    s=norm(d['alternativesIntroduction'] or '')
    sc={}
    for k in GROUP[d['discipline']]:
        sc[k]=len(REG[k].findall(t))+2*len(REG[k].findall(s))
    best=max(sc,key=sc.get)
    if sc[best]==0: best=GROUP[d['discipline']][0]
    return best
def conv_img(url,year,idx):
    fn=url.rsplit('/',1)[1]; src=f'{SRC}/{year}/questions/{idx}/{fn}'
    if not os.path.exists(src): return None
    rel=f'data/img/{year}/{idx}-{fn.rsplit(".",1)[0][:8]}.webp'
    dst=OUT+'/'+rel
    if not os.path.exists(dst):
        os.makedirs(os.path.dirname(dst),exist_ok=True)
        im=Image.open(src); im=im.convert('RGBA' if im.mode in('RGBA','LA','P') else 'RGB')
        if im.width>960: im=im.resize((960,round(im.height*960/im.width)),Image.LANCZOS)
        im.save(dst,'WEBP',quality=72,method=4)
    w,h=Image.open(dst).size
    return rel,w,h
out=collections.defaultdict(list); stats=collections.Counter(); miss=0
for f in sorted(glob.glob(SRC+'/*/questions/*/details.json')):
    d=json.load(open(f)); y=d['year']; dirn=f.split('/')[-2]; d['discipline']=area_of(d)
    if len(d['alternatives'])!=5: stats['skip']+=1; continue
    ctx=d['context'] or ''
    ctx=html.unescape(re.sub(r'</?(p|strong|span|em|b|i|br|div)\b[^>]*>','',ctx))
    def rep(m):
        global miss
        r=conv_img(m.group(1),y,dirn)
        if not r: miss+=1; return ''
        return f'![]({r[0]}|{r[1]}x{r[2]})'
    ctx=re.sub(r'!\[[^\]]*\]\((https?://[^)]+)\)',rep,ctx)
    alts=[]
    for a in d['alternatives']:
        o={'t':(a['text'] or '').strip()}
        if a.get('file'):
            r=conv_img(a['file'],y,dirn)
            if r: o['img']=f'{r[0]}|{r[1]}x{r[2]}'
            else: miss+=1
        alts.append(o)
    subj=classify(d)
    q={'id':f'e{y}-{dirn}','y':y,'n':d['index'],'area':AREA[d['discipline']],'s':subj,'ctx':ctx.strip(),'stem':(d['alternativesIntroduction'] or '').strip(),'alts':alts,'ans':'ABCDE'.index(d['correctAlternative'])}
    m=META.get(q['id'])
    if m and m.get('x'): stats['excluida']+=1; continue
    if m:
        if m.get('s'): q['s']=subj=m['s']
        for k in ('t','d','exp','trap'):
            if m.get(k): q[k]=m[k]
        for k,v in (m.get('fixalt') or {}).items(): q['alts'][int(k)]['t']=v
        if m.get('fixstem'): q['stem']=m['fixstem']
        for a,b in (m.get('fixctx') or []): q['ctx']=q['ctx'].replace(a,b)
        if m.get('ans'): q['ans']='ABCDE'.index(m['ans'])  # gabarito conferido com a fonte oficial
    out[subj].append(q); stats[subj]+=1
for s,qs in out.items():
    qs.sort(key=lambda q:(-q['y'],q['n']))
    json.dump(qs,open(f'{OUT}/data/q/{s}.json','w'),ensure_ascii=False,separators=(',',':'))
print(stats,'missing imgs',miss)
