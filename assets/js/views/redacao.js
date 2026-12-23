import { P, save } from '../store.js';
import { addXP, checkAchievements } from '../game.js';
import { $, $$, fmt, modal, toast } from '../ui.js';
import { esc } from '../md.js';

// Temas oficiais da redação do ENEM (aplicação regular)
const TEMAS = [
  [2026, 'A valorização do Sistema Único de Saúde (SUS) como direito universal'],
  [2025, 'Perspectivas acerca do envelhecimento na sociedade brasileira'],
  [2024, 'Desafios para a valorização da herança africana no Brasil'],
  [2023, 'Desafios para o enfrentamento da invisibilidade do trabalho de cuidado realizado pela mulher no Brasil'],
  [2022, 'Desafios para a valorização de comunidades e povos tradicionais no Brasil'],
  [2021, 'Invisibilidade e registro civil: garantia de acesso à cidadania no Brasil'],
  [2020, 'O estigma associado às doenças mentais na sociedade brasileira'],
  [2019, 'Democratização do acesso ao cinema no Brasil'],
  [2018, 'Manipulação do comportamento do usuário pelo controle de dados na internet'],
  [2017, 'Desafios para a formação educacional de surdos no Brasil'],
  [2016, 'Caminhos para combater a intolerância religiosa no Brasil'],
  [2015, 'A persistência da violência contra a mulher na sociedade brasileira'],
  [2014, 'Publicidade infantil em questão no Brasil'],
  [2013, 'Efeitos da implantação da Lei Seca no Brasil'],
  [2012, 'O movimento imigratório para o Brasil no século XXI'],
  [2011, 'Viver em rede no século XXI: os limites entre o público e o privado'],
  [2010, 'O trabalho na construção da dignidade humana'],
];
// Temas de treino (originais, no formato do ENEM)
const TREINO = [
  'Desafios para combater a desinformação sobre vacinas no Brasil',
  'Caminhos para reduzir a evasão escolar no ensino médio brasileiro',
  'O impacto do uso excessivo de telas na saúde mental dos jovens brasileiros',
  'Desafios para garantir a segurança alimentar no Brasil',
  'Caminhos para a valorização do professor na sociedade brasileira',
  'Desafios para a inclusão de pessoas idosas no mundo digital',
  'O desperdício de alimentos e seus impactos no Brasil',
  'Caminhos para ampliar o acesso ao saneamento básico no Brasil',
  'Desafios para combater o trabalho análogo à escravidão no Brasil',
  'A importância da preservação da memória histórica no Brasil',
];

const COMP = [
  { t: 'Norma-padrão', d: 'Domínio da escrita formal: ortografia, acentuação, concordância, regência, pontuação e escolha de palavras.',
    lv: ['Desconhece a norma-padrão', 'Muitos desvios, e frequentes', 'Domínio mediano, com vários desvios', 'Domínio adequado, alguns desvios', 'Bom domínio, poucos desvios', 'Excelente domínio; desvios só como exceção'] },
  { t: 'Tema e tipo textual', d: 'Entender a proposta, desenvolver o tema sem tangenciar e usar repertório de outras áreas no texto dissertativo-argumentativo.',
    lv: ['Fuga ao tema ou outro tipo de texto', 'Tangencia o tema ou cópia dos textos motivadores', 'Desenvolve o tema com repertório previsível', 'Desenvolve bem, repertório pertinente mas pouco produtivo', 'Desenvolve bem, repertório legitimado e pertinente', 'Desenvolve com excelência, repertório legitimado, pertinente e produtivo'] },
  { t: 'Argumentação', d: 'Selecionar, relacionar e organizar informações e opiniões em defesa de um ponto de vista (projeto de texto).',
    lv: ['Sem relação com o tema ou sem ponto de vista', 'Pouco relacionado, desorganizado', 'Limitado a ideias dos textos motivadores', 'Organizado, com alguma autoria', 'Organizado, com indícios de autoria', 'Consistente, organizado, com autoria e projeto claro'] },
  { t: 'Coesão', d: 'Uso de conectivos e recursos de coesão entre frases e parágrafos, sem repetições e com bom encadeamento.',
    lv: ['Não articula as ideias', 'Articulação precária', 'Articulação insuficiente, com inadequações', 'Articulação mediana, com algumas inadequações', 'Boa articulação, poucas inadequações', 'Articula bem as partes, repertório diversificado de conectivos'] },
  { t: 'Proposta de intervenção', d: 'Propor uma solução detalhada que respeite os direitos humanos: agente, ação, meio/modo, finalidade e detalhamento.',
    lv: ['Sem proposta ou fere direitos humanos', 'Proposta vaga ou sem relação com o tema', 'Proposta insuficiente', 'Proposta razoável, pouco articulada', 'Proposta bem elaborada', 'Proposta muito bem elaborada, detalhada e articulada à discussão'] },
];
const VAL = [0, 40, 80, 120, 160, 200];

function analyze(txt) {
  const clean = txt.trim();
  const words = clean ? clean.split(/\s+/).length : 0;
  const paras = clean ? clean.split(/\n\s*\n|\n/).filter(x => x.trim().length > 30).length : 0;
  const lines = Math.ceil(clean.length / 68); // ~68 caracteres por linha da folha
  const low = clean.toLowerCase();
  const conect = ['além disso', 'ademais', 'portanto', 'dessa forma', 'desse modo', 'entretanto', 'contudo', 'todavia', 'no entanto', 'logo', 'assim', 'outrossim', 'em suma', 'visto que', 'uma vez que', 'nesse sentido', 'por conseguinte', 'sob essa ótica', 'em primeiro lugar', 'em segundo lugar', 'por fim', 'diante disso', 'consequentemente'];
  const usedC = conect.filter(c => low.includes(c));
  const agents = ['governo', 'estado', 'ministério', 'escola', 'escolas', 'mídia', 'ong', 'sociedade civil', 'família', 'congresso', 'poder público', 'prefeitura', 'empresas', 'instituições'];
  const prop = {
    agente: agents.some(a => low.includes(a)),
    acao: /\b(deve|devem|cabe a|é preciso|é necessário|urge)\b/.test(low),
    meio: /(por meio de|mediante|através de|por intermédio de|com o auxílio de)/.test(low),
    fim: /(a fim de|para que|com o objetivo de|com a finalidade de|de modo a|com o intuito de)/.test(low),
  };
  const freq = {};
  for (const w of low.match(/[a-zà-ú]{5,}/g) || []) freq[w] = (freq[w] || 0) + 1;
  const rep = Object.entries(freq).filter(([, n]) => n >= 4).sort((a, b) => b[1] - a[1]).slice(0, 5);
  return { words, paras, lines, usedC, prop, rep };
}

export default async function (el) {
  const p = P();
  el.dataset.title = 'Redação';
  const draft = p.essayDraft || { tema: TEMAS[0][1], text: '' };
  el.innerHTML = `
    <div class="head"><div><p class="meta">REDAÇÃO</p><h1 class="h1" style="margin-top:6px">Mil pontos se constroem <em>em cinco partes</em>.</h1>
    <p class="lead">A redação do ENEM é dissertativo-argumentativa, com até 30 linhas, e vale até 1.000 pontos: cada uma das 5 competências vale de 0 a 200.</p></div></div>
    <div class="grid g2">
      <section class="card stack">
        <label class="field">Tema<select id="tema">
          <optgroup label="Temas oficiais do ENEM">${TEMAS.map(([y, t]) => `<option value="${esc(t)}" ${t === draft.tema ? 'selected' : ''}>${y} · ${esc(t)}</option>`).join('')}</optgroup>
          <optgroup label="Temas de treino">${TREINO.map(t => `<option value="${esc(t)}" ${t === draft.tema ? 'selected' : ''}>${esc(t)}</option>`).join('')}</optgroup></select></label>
        <label class="field">Seu texto<textarea id="txt" spellcheck="true" placeholder="Introdução: apresente o tema e a sua tese.&#10;&#10;Desenvolvimento 1: primeiro argumento com repertório.&#10;&#10;Desenvolvimento 2: segundo argumento.&#10;&#10;Conclusão: proposta de intervenção completa.">${esc(draft.text)}</textarea></label>
        <div class="between wrap"><span class="meta" id="cnt"></span><button class="btn p" id="eval">Avaliar minha redação</button></div>
      </section>
      <div class="stack">
        <section class="card" id="chk"><h2 class="h2">Checagem automática</h2><div id="an" style="margin-top:8px"></div></section>
        <section class="card"><h2 class="h2">A proposta de intervenção completa</h2>
          <p class="muted" style="font-size:15px">Uma conclusão nota 200 tem os 5 elementos:</p>
          <table class="table"><tbody>
            <tr><td><strong>Agente</strong></td><td class="muted">Quem vai agir: Ministério da Educação, escolas, mídia…</td></tr>
            <tr><td><strong>Ação</strong></td><td class="muted">O que será feito.</td></tr>
            <tr><td><strong>Meio/modo</strong></td><td class="muted">Como: “por meio de campanhas…”.</td></tr>
            <tr><td><strong>Finalidade</strong></td><td class="muted">Para quê: “a fim de…”.</td></tr>
            <tr><td><strong>Detalhamento</strong></td><td class="muted">Um detalhe a mais sobre qualquer um dos elementos.</td></tr>
          </tbody></table></section>
      </div>
    </div>
    <section class="card" style="margin-top:22px"><h2 class="h2">As 5 competências</h2>
      <div class="grid g3" style="margin-top:12px">${COMP.map((c, i) => `<div><p class="meta">COMPETÊNCIA ${i + 1}</p><p class="h3" style="margin:4px 0">${c.t}</p><p class="muted" style="font-size:15px;margin:0">${c.d}</p></div>`).join('')}</div></section>
    ${p.essays.length ? `<section class="card" style="margin-top:22px"><h2 class="h2">Suas redações</h2><table class="table" style="margin-top:8px"><thead><tr><th>Data</th><th>Tema</th><th style="text-align:right">Nota (autoavaliação)</th></tr></thead><tbody>
      ${[...p.essays].reverse().map(e => `<tr><td class="mono">${new Date(e.date).toLocaleDateString('pt-BR')}</td><td>${esc(e.tema)}</td><td class="n">${e.total}</td></tr>`).join('')}</tbody></table></section>` : ''}`;

  const txt = $('#txt', el), tema = $('#tema', el);
  const upd = () => {
    const a = analyze(txt.value);
    $('#cnt', el).textContent = `${fmt(a.words)} palavras · ~${a.lines} linhas${a.lines > 30 ? ' (passou de 30)' : a.lines && a.lines < 7 ? ' (mínimo de 7)' : ''}`;
    const ok = (b, t) => `<li style="display:flex;gap:10px;padding:6px 0"><span class="chk ${b ? 'on' : ''}" aria-hidden="true"></span><span>${t}</span></li>`;
    $('#an', el).innerHTML = `<ul style="list-style:none;padding:0;margin:0;font-size:15px">
      ${ok(a.lines >= 20 && a.lines <= 30, 'Tamanho entre 20 e 30 linhas')}
      ${ok(a.paras >= 4 && a.paras <= 5, `Estrutura em 4 ou 5 parágrafos (você tem ${a.paras})`)}
      ${ok(a.usedC.length >= 4, `Conectivos variados (${a.usedC.length}: ${a.usedC.slice(0, 5).join(', ') || 'nenhum'})`)}
      ${ok(a.prop.agente, 'Proposta com agente')}${ok(a.prop.acao, 'Proposta com ação')}${ok(a.prop.meio, 'Proposta com meio/modo')}${ok(a.prop.fim, 'Proposta com finalidade')}
      ${ok(!a.rep.length, a.rep.length ? `Palavras repetidas: ${a.rep.map(([w, n]) => `${w} (${n}×)`).join(', ')}` : 'Sem repetições excessivas')}
      </ul><p class="meta" style="margin-top:10px">A checagem automática ajuda, mas não substitui a leitura de um corretor.</p>`;
    p.essayDraft = { tema: tema.value, text: txt.value }; save();
  };
  txt.oninput = upd; tema.onchange = upd; upd();

  $('#eval', el).onclick = () => {
    if (analyze(txt.value).words < 80) { toast('Escreva pelo menos alguns parágrafos antes de avaliar.'); return; }
    const m = modal(`<form id="ev" class="stack" style="max-height:80vh;overflow:auto"><h2 class="h2">Autoavaliação guiada</h2>
      <p class="muted" style="font-size:15px;margin:0">Leia seu texto com calma e escolha, em cada competência, a descrição mais honesta.</p>
      ${COMP.map((c, i) => `<label class="field"><span><strong>C${i + 1} · ${c.t}</strong></span><select name="c${i}">${c.lv.map((l, j) => `<option value="${VAL[j]}" ${j === 3 ? 'selected' : ''}>${VAL[j]} · ${l}</option>`).join('')}</select></label>`).join('')}
      <div class="actions"><button type="button" class="btn" data-close>Cancelar</button><button class="btn p">Salvar nota</button></div></form>`);
    m.el.querySelector('#ev').onsubmit = e => {
      e.preventDefault();
      const f = new FormData(e.target), c = COMP.map((_, i) => +f.get('c' + i));
      const total = c.reduce((a, b) => a + b, 0);
      p.essays.push({ date: Date.now(), tema: tema.value, text: txt.value, c, total });
      p.essayDraft = { tema: tema.value, text: '' };
      save(true); addXP(60, 'Redação avaliada'); checkAchievements(); m.close();
      toast(`Redação salva: <b>${total}</b> pontos`); location.reload();
    };
  };
}
