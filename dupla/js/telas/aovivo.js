// Treino em andamento: o placar dividido, uma raia por pessoa. A casa em destaque é de quem é a vez.

import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import * as A from '../acoes.js';
import { Botao, BotaoIcone, Passo, Opcoes, Ficha, Campo, Confirmar, Alerta, Icone, avise, ir } from '../ui/componentes.js';
import { FichaExercicio, FichaTroca, FichaSomar, textoSerie, textoAlvo } from './exercicio.js';
import { liberarSom, apitar, manterTela } from '../ui/som.js';
import { EX, CARGAS, ARTICULACOES, nomeEx } from '../dados/exercicios.js';
import { paraHoje, faseDe, sugerirCarga, historico, prescrever, incremento } from '../motor/treino.js';
import { recordes, seriesValidas, tonelagem } from '../motor/analise.js';
import { num, novoId, plural, limitar } from '../motor/base.js';
import { agendar } from '../sync.js';

export const aoVivo = () => E.pref('aoVivo', null);
const guardar = (v) => E.definirPref('aoVivo', v);

function novoExercicio(pid, presc, fase) {
  const alvo = paraHoje(presc, fase);
  const h = historico(presc.ex, pid, E.sessoes(pid));
  return { ex: presc.ex, alvo, series: [], sug: sugerirCarga(presc.ex, alvo, h, fase, E.nota(pid, presc.ex)) };
}

export function iniciarSessao(dia, pids) {
  liberarSom();
  if (aoVivo()) { ir('ao-vivo'); return; }
  const fase = {}, semana = {};
  for (const p of pids) { const a = A.resumoBloco(p); fase[p] = a?.fase ?? faseDe(2, 6); semana[p] = a?.semana ?? 1; }
  const itens = dia.itens.map((it) => {
    const x = { id: it.id, papel: it.papel };
    pids.forEach((p) => { if (it[p]) x[p] = novoExercicio(p, it[p], fase[p]); });
    return x;
  }).filter((x) => pids.some((p) => x[p]));
  const eu = E.eu();
  guardar({ inicio: Date.now(), plano: E.planoAtual().id, dia: dia.id, nome: dia.nome, pids, i: 0, vez: pids.includes(eu) ? eu : pids[0], itens, ultima: {}, fase, semana });
  ir('ao-vivo');
}

const feitas = (x) => (x ? seriesValidas(x).length : 0);
const faltam = (x) => (x ? Math.max(0, x.alvo.series - feitas(x)) : 0);
const completo = (it, pids) => pids.every((p) => !faltam(it[p]));

const relogio = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ''}${String(Math.floor((s % 3600) / 60)).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
};
function useAgora(ms = 500) {
  const [t, set] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => set(Date.now()), ms); return () => clearInterval(i); }, []);
  return t;
}
const Tempo = ({ desde }) => html`<span class="relogio" role="timer" aria-label="Tempo de treino">${relogio(useAgora(1000) - desde)}</span>`;

/** Correção para a próxima série, a partir da que acabou de sair. */
function proximaSerie(x, s, pid) {
  const e = EX[x.ex], a = x.alvo;
  if (!e || ['cardio', 'tempo', 'elastico', 'corpo'].includes(e.carga) || s.aq || !s.kg) return { kg: s.kg, reps: s.reps, dica: '' };
  const inc = incremento(x.ex, s.kg, E.nota(pid, x.ex)), k = e.inverso ? -1 : 1;
  if (s.reps < a.min - 1) return { kg: Math.max(0, s.kg - k * inc), reps: a.min, dica: `Ficou abaixo de ${a.min}. A próxima vem ${num(inc, 2)} kg mais leve.` };
  if (s.reps >= a.max && s.rir >= 4) return { kg: s.kg + k * inc, reps: a.min, dica: `Sobrou bastante. A próxima vem ${num(inc, 2)} kg mais pesada.` };
  return { kg: s.kg, reps: s.reps, dica: '' };
}

export function TelaAoVivo() {
  const v = aoVivo();
  const [ficha, setFicha] = useState(null);
  const [ras, setRas] = useState({});
  useEffect(() => { manterTela(true); return () => manterTela(false); }, []);
  useEffect(() => { if (!v && !ficha) ir('hoje'); }, [!v, !ficha]);
  if (!v) return ficha?.t === 'fim' ? html`<${ResumoFinal} sessoes=${ficha.sessoes} />` : null;

  const { pids } = v;
  const it = v.itens[v.i];
  const vez = it[v.vez] ? v.vez : pids.find((p) => it[p]);
  const x = it[vez];
  const e = EX[x.ex];
  const mudar = (f) => { const n = structuredClone(aoVivo()); f(n); guardar(n); };
  const chave = `${v.i}:${vez}`;
  const ult = x.series.filter((s) => s.ok).at(-1);
  const padrao = ult ? { ...proximaSerie(x, ult, vez), rir: null, aq: false } : { kg: x.sug.kg, reps: x.sug.reps, rir: null, aq: false, dica: '' };
  const r = { ...padrao, ...ras[chave] };
  const por = (d) => setRas((o) => ({ ...o, [chave]: { ...o[chave], ...d } }));
  const editando = ficha?.t === 'editar' ? ficha : null;
  const pronto = completo(it, pids);
  const iguais = pids.filter((p) => it[p]).every((p) => it[p].ex === x.ex);

  const irPara = (i) => { mudar((n) => { n.i = limitar(i, 0, n.itens.length - 1); const alvo = n.itens[n.i]; const ordem = [...n.pids].sort((a, b) => (n.ultima[a] ?? 0) - (n.ultima[b] ?? 0)); n.vez = ordem.find((p) => faltam(alvo[p])) ?? ordem.find((p) => alvo[p]); }); scrollTo(0, 0); };
  const registrar = () => {
    liberarSom();
    if (!r.reps) { avise(e.carga === 'cardio' ? 'Informe os minutos.' : 'Informe as repetições.'); return; }
    if (r.kg == null && CARGAS[e.carga].usaKg) { avise('Informe a carga desta série.'); return; }
    navigator.vibrate?.(30);
    mudar((n) => {
      const y = n.itens[n.i][vez];
      y.series.push({ kg: CARGAS[e.carga].usaKg ? r.kg ?? 0 : null, reps: r.reps, rir: r.aq ? null : r.rir, ok: true, ...(r.aq ? { aq: true } : {}), t: Date.now() });
      n.ultima[vez] = Date.now();
      const par = n.pids.find((p) => p !== vez && n.itens[n.i][p]);
      if (par && faltam(n.itens[n.i][par])) n.vez = par;
      else if (!faltam(y) && par) n.vez = vez;
    });
    setRas((o) => ({ ...o, [chave]: undefined }));
  };

  const prox = v.itens.findIndex((o, k) => k > v.i && !completo(o, pids));
  const resta = prox < 0 ? v.itens.findIndex((o, k) => k !== v.i && !completo(o, pids)) : prox;
  const notas = pids.filter((p) => it[p]).map((p) => [p, E.nota(p, it[p].ex).texto, it[p].nota]).filter((n) => n[1] || n[2]);

  return html`<main class="vivo">
    <div class="vivo-topo"><${BotaoIcone} n="baixo" rotulo="Minimizar o treino" onClick=${() => ir('hoje')} /><${Tempo} desde=${v.inicio} /><${Botao} tipo="texto" onClick=${() => setFicha({ t: 'encerrar' })}>Encerrar<//></div>
    <div class="pontos">${v.itens.map((o, k) => html`<button type="button" key=${o.id} aria-label=${`Exercício ${k + 1}: ${nomeEx(pids.map((p) => o[p]?.ex).find(Boolean))}`} aria-current=${k === v.i ? 'step' : null} data-feito=${completo(o, pids) ? 'sim' : pids.some((p) => feitas(o[p])) ? 'parte' : 'nao'} onClick=${() => irPara(k)}></button>`)}</div>
    <div class="vivo-corpo">
      <div class="vivo-ex"><h1>${iguais ? nomeEx(x.ex) : 'Foco de cada um'}</h1></div>
      <div class="placar" style=${{ '--raias': pids.length }}>
        ${pids.map((p) => html`<${Raia} key=${p} pid=${p} x=${it[p]} vez=${p === vez && !pronto} mostraEx=${!iguais} editando=${editando?.pid === p ? editando.k : -1}
          aoEscolher=${() => it[p] && mudar((n) => { n.vez = p; })} aoEditar=${(k) => setFicha({ t: 'editar', pid: p, k })} />`)}
      </div>
      <div class="vivo-acoes">
        ${[['livro', 'Execução', 'info'], ['trocar', 'Trocar', 'trocar'], ['aquecer', 'Aquecer', 'aq'], ['nota', 'Anotar', 'nota'], ['dor', 'Dor', 'dor']].map(([n, t, f]) => html`<button type="button" key=${f} aria-pressed=${f === 'aq' ? (r.aq ? 'true' : 'false') : null} disabled=${f === 'aq' && (pronto || ['cardio', 'tempo'].includes(e.carga))} onClick=${() => (f === 'aq' ? por({ aq: !r.aq }) : setFicha({ t: f }))}><${Icone} n=${n} /><span>${t}</span></button>`)}
      </div>
      ${notas.map(([p, fixa, hoje]) => html`<p class="menor" key=${p} style="margin-top:8px"><strong>${E.nome(p)}:</strong> ${[fixa, hoje].filter(Boolean).join('. ')}</p>`)}
    </div>

    <div class="mesa">${pronto
      ? html`<div class="mesa-topo"><strong>Exercício feito</strong><${Descanso} v=${v} pid=${vez} curto /></div>
        ${resta >= 0 ? html`<${Botao} tipo="cheio" class="botao--alto" onClick=${() => irPara(resta)}>Próximo: ${nomeCurto(v.itens[resta], pids)}<//>` : html`<${Botao} tipo="cheio" class="botao--alto" onClick=${() => setFicha({ t: 'encerrar' })}>Encerrar treino<//>`}
        <div class="lado lado--entre"><${Botao} tipo="texto" onClick=${() => mudar((n) => { n.pids.forEach((p) => { if (n.itens[n.i][p]) n.itens[n.i][p].alvo.series++; }); n.vez = vez; })}>Mais uma série<//><${Botao} tipo="texto" onClick=${() => setFicha({ t: 'somar' })}>Outro exercício<//></div>`
      : html`<div class="mesa-topo"><span><strong>${pids.length > 1 ? `Vez de ${E.nome(vez)}` : 'Sua vez'}</strong>, série ${feitas(x) + 1} de ${x.alvo.series}</span><${Descanso} v=${v} pid=${vez} /></div>
        ${r.aq ? html`<p class="menor">Série leve para preparar. Não conta no volume nem na próxima carga.</p>` : (r.dica || (!ult && x.sug.texto)) && html`<p class="menor">${r.dica || x.sug.texto}</p>`}
        ${e.carga === 'cardio' ? html`<${Passo} rotulo="minutos" legenda="minutos" valor=${r.reps} passo=${1} max=${180} aoMudar=${(reps) => por({ reps })} />`
        : html`<div class="mesa-valores">
          <${Passo} rotulo=${e.carga === 'elastico' ? 'nível do elástico' : 'carga'} legenda=${CARGAS[e.carga].rotulo} valor=${r.kg} casas=${2} passo=${incremento(x.ex, r.kg ?? 0, E.nota(vez, x.ex))} aoMudar=${(kg) => por({ kg, dica: '' })} />
          <${Passo} rotulo=${e.carga === 'tempo' ? 'segundos' : 'repetições'} legenda=${`${e.carga === 'tempo' ? 'segundos' : 'repetições'}${e.uni ? ' por lado' : ''}, faixa ${x.alvo.min} a ${x.alvo.max}`} valor=${r.reps} passo=${e.carga === 'tempo' ? 5 : 1} max=${600} aoMudar=${(reps) => por({ reps, dica: '' })} />
        </div>
        ${r.aq ? '' : e.carga === 'tempo' ? html`<${Cronometro} aoParar=${(s) => por({ reps: s })} />` : html`<div class="mesa-rir"><span class="menor" id="rir">Quantas ainda dava?</span>
          <div class="opcoes opcoes--iguais" role="radiogroup" aria-labelledby="rir">${[0, 1, 2, 3, 4].map((k) => html`<label class="opcao" key=${k}><input type="radio" name="rir" checked=${r.rir === k} onClick=${() => por({ rir: r.rir === k ? null : k })} />${k === 4 ? '4+' : k}</label>`)}</div></div>`}`}
        <${Botao} tipo="cheio" class="botao--alto" onClick=${registrar}>${r.aq ? 'Registrar aquecimento' : e.carga === 'cardio' ? 'Registrar cardio' : 'Registrar série'}<//>`}
    </div>

    ${ficha?.t === 'info' && html`<${FichaExercicio} ex=${x.ex} pids=${iguais ? pids : [vez]} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'trocar' && html`<${FichaTroca} permiteHoje articulacao=${ficha.articulacao} itens=${Object.fromEntries((ficha.articulacao ? [vez] : pids).filter((p) => it[p]).map((p) => [p, it[p].ex]))} aoFechar=${() => setFicha(null)} aoEscolher=${(t) => { trocar(t, it, mudar); setRas({}); setFicha(null); }} />`}
    ${ficha?.t === 'somar' && html`<${FichaSomar} titulo="Outro exercício" aoEscolher=${(ex) => incluir(ex, mudar)} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'nota' && html`<${FichaNota} v=${v} it=${it} pids=${pids.filter((p) => it[p])} vez=${vez} mudar=${mudar} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'dor' && html`<${FichaDor} pid=${vez} x=${x} mudar=${mudar} aoTrocar=${(articulacao) => setFicha({ t: 'trocar', articulacao })} aoFechar=${() => setFicha(null)} />`}
    ${editando && html`<${FichaSerie} pid=${editando.pid} k=${editando.k} x=${it[editando.pid]} mudar=${mudar} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'encerrar' && html`<${FichaEncerrar} v=${v} aoFechar=${() => setFicha(null)} aoFim=${(sessoes) => setFicha({ t: 'fim', sessoes })} />`}
  </main>`;
}

const nomeCurto = (it, pids) => { const l = [...new Set(pids.map((p) => it[p]?.ex).filter(Boolean))]; return l.length > 1 ? 'foco de cada um' : nomeEx(l[0]); };

function Raia({ pid, x, vez, mostraEx, editando, aoEscolher, aoEditar }) {
  if (!x) return html`<div class="raia"><div class="raia-topo"><span class="raia-nome"><span>${E.nome(pid)}</span></span><span class="raia-alvo">Descansa neste</span></div></div>`;
  const ok = x.series.filter((s) => s.ok);
  const n = Math.max(x.alvo.series + ok.filter((s) => s.aq).length, ok.length);
  let conta = 0;
  return html`<div class="raia">
    <button type="button" class="raia-topo" onClick=${aoEscolher} aria-pressed=${vez ? 'true' : 'false'}>
      <span class="raia-nome"><span>${E.nome(pid)}</span></span>
      <span class="raia-alvo">${mostraEx ? `${nomeEx(x.ex)}, ` : ''}${textoAlvo({ ex: x.ex, ...x.alvo })}${x.alvo.rir != null ? `, sobrando ${x.alvo.rir}` : ''}</span></button>
    ${Array.from({ length: n }, (_, k) => {
      const s = ok[k];
      if (s && !s.aq) conta++;
      const rot = s ? (s.aq ? 'A' : conta) : ++conta;
      if (s) return html`<button type="button" key=${k} class=${`serie ${editando === k ? 'serie--editando' : ''}`} onClick=${() => aoEditar(k)} aria-label=${`Editar série ${rot} de ${E.nome(pid)}: ${textoSerie(x.ex, s)}`}><span class="serie-n">${rot}</span><span class="serie-v">${textoSerie(x.ex, s)}</span><${Icone} n="ok" t=${18} /></button>`;
      const atual = vez && k === ok.length;
      return html`<div key=${k} class=${`serie ${atual ? 'serie--vez' : 'serie--espera'}`}><span class="serie-n">${rot}</span><span class="serie-v">${atual ? 'agora' : textoPlano(x)}</span></div>`;
    })}</div>`;
}
const textoPlano = (x) => {
  const u = x.series.filter((s) => s.ok).at(-1);
  const kg = u?.kg ?? x.sug.kg;
  return EX[x.ex]?.carga === 'cardio' ? `${x.alvo.max} min` : kg ? `${num(kg, 2)} × ${x.alvo.min}` : `${x.alvo.min}–${x.alvo.max}`;
};

function Descanso({ v, pid, curto }) {
  const agora = useAgora();
  const tocou = useRef(null);
  const t0 = v.ultima[pid];
  const alvo = (v.itens[v.i][pid]?.alvo.desc ?? 60) * 1000;
  const resta = t0 ? t0 + alvo - agora : 0;
  useEffect(() => {
    if (!t0 || tocou.current === t0) return;
    if (resta <= 0) { if (resta > -3000 && tocou.current !== null) apitar(); tocou.current = t0; } else if (tocou.current === null) tocou.current = 0;
  }, [resta <= 0, t0]);
  if (!t0) return null;
  if (resta <= 0) return curto ? null : html`<span class="descanso" role="status">pode ir</span>`;
  return html`<span class="lado" style="flex-wrap:nowrap"><span class="menor">descanse</span><span class="descanso" role="timer">${relogio(resta)}</span></span>`;
}

function Cronometro({ aoParar }) {
  const [ini, setIni] = useState(null);
  const agora = useAgora(200);
  return html`<${Botao} icone="tempo" onClick=${() => { if (ini) { aoParar(Math.max(1, Math.round((Date.now() - ini) / 1000))); setIni(null); } else setIni(Date.now()); }}>${ini ? `Parar em ${relogio(agora - ini)}` : 'Contar o tempo'}<//>`;
}

/** Exercício extra, só no treino de hoje. Entra logo depois do atual. */
function incluir(ex, mudar) {
  mudar((n) => {
    const x = { id: `x${Date.now()}`, papel: 'A' };
    n.pids.forEach((p) => { x[p] = novoExercicio(p, prescrever(ex, 'A', E.pessoaTreino(p), E.perfil(p)?.cautela), n.fase[p]); });
    n.itens.splice(n.i + 1, 0, x);
    n.i++;
    n.vez = n.pids[0];
  });
  scrollTo(0, 0);
}

function trocar({ novo, pids, fixo }, it, mudar) {
  mudar((n) => {
    const item = n.itens[n.i];
    const come = pids.some((p) => feitas(item[p]));
    // Se já saiu série no exercício antigo, ele fica no registro e o novo entra logo depois
    const alvo = come ? { id: `${item.id}t${Date.now()}`, papel: item.papel } : item;
    for (const p of pids) {
      const velho = item[p];
      const presc = prescrever(novo, item.papel === 'P' ? 'P' : 'A', E.pessoaTreino(p), E.perfil(p)?.cautela);
      const y = novoExercicio(p, { ...presc, series: velho.alvo.series }, { ...n.fase[p], id: n.fase[p].id === 'aliviar' ? 'progredir' : n.fase[p].id });
      if (come) { y.alvo.series = Math.max(1, faltam(velho)); velho.alvo.series = Math.max(1, feitas(velho)); if (!feitas(velho)) delete item[p]; }
      alvo[p] = y;
    }
    if (come) { n.itens.splice(n.i + 1, 0, alvo); if (completo(item, n.pids)) n.i++; }
    n.vez = n.pids.find((p) => faltam(n.itens[n.i][p])) ?? n.vez;
  });
  if (fixo) A.trocarExercicio({ diaId: aoVivo().dia, itemId: it.id.split('t')[0], pids, novo });
  avise(`${nomeEx(novo)} no lugar${fixo ? ' até o fim do bloco' : ' só hoje'}.`);
}

function FichaSerie({ pid, k, x, mudar, aoFechar }) {
  const s = x.series.filter((z) => z.ok)[k];
  const [d, setD] = useState(s ?? {});
  if (!s) return null;
  const e = EX[x.ex];
  const alvo = (n) => n.itens[n.i][pid].series;
  return html`<${Ficha} titulo=${`Série ${k + 1} de ${E.nome(pid)}`} aoFechar=${aoFechar} pe=${html`<${Botao} tipo="leve" class="botao--perigo" onClick=${() => { mudar((n) => { alvo(n).splice(k, 1); }); aoFechar(); avise('Série apagada.', () => mudar((n) => { alvo(n).splice(k, 0, s); })); }}>Apagar<//><${Botao} tipo="cheio" onClick=${() => { mudar((n) => { Object.assign(alvo(n)[k], d); }); aoFechar(); }}>Salvar<//>`}>
    <div class="pilha"><div class="mesa-valores">
      ${CARGAS[e.carga].usaKg && html`<${Passo} rotulo="carga" legenda=${CARGAS[e.carga].rotulo} valor=${d.kg} casas=${2} passo=${incremento(x.ex, d.kg ?? 0, E.nota(pid, x.ex))} aoMudar=${(kg) => setD({ ...d, kg })} />`}
      <${Passo} rotulo="repetições" legenda=${CARGAS[e.carga].unidadeReps === 's' ? 'segundos' : e.carga === 'cardio' ? 'minutos' : 'repetições'} valor=${d.reps} max=${600} aoMudar=${(reps) => setD({ ...d, reps })} /></div>
      ${!['cardio', 'tempo'].includes(e.carga) && !d.aq && html`<${Opcoes} rotulo="Quantas ainda dava?" nome="rir-ed" iguais valor=${d.rir == null ? '' : String(d.rir)} opcoes=${[['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4+']]} aoMudar=${(z) => setD({ ...d, rir: +z })} />`}</div><//>`;
}

function FichaNota({ v, it, pids, vez, mudar, aoFechar }) {
  const [pid, setPid] = useState(vez);
  const [t, setT] = useState({});
  const val = t[pid] ?? it[pid].nota ?? '';
  const salvar = () => { mudar((n) => { for (const [p, texto] of Object.entries(t)) if (n.itens[v.i][p]) n.itens[v.i][p].nota = texto.trim(); }); aoFechar(); };
  return html`<${Ficha} titulo="Anotar" aoFechar=${salvar} pe=${html`<${Botao} tipo="cheio" onClick=${salvar}>Salvar<//>`}><div class="pilha">
    ${pids.length > 1 && html`<${Opcoes} rotulo="De quem" nome="nq" iguais valor=${pid} opcoes=${pids.map((p) => [p, E.nome(p)])} aoMudar=${setPid} />`}
    <${Campo} key=${pid} rotulo=${`Hoje, em ${nomeEx(it[pid].ex).toLowerCase()}`} area valor=${val} aoMudar=${(x) => setT({ ...t, [pid]: x })} ajuda="Fica no histórico deste treino. Para algo que vale sempre, use a anotação fixa em Execução." maxlength="300" /></div><//>`;
}

function FichaDor({ pid, x, mudar, aoTrocar, aoFechar }) {
  const [g, setG] = useState(x.dor ?? 0);
  const arts = EX[x.ex]?.poupar ?? [];
  const marcar = (n) => { setG(n); mudar((s) => { s.itens[s.i][pid].dor = n; }); };
  return html`<${Ficha} titulo="Senti dor" aoFechar=${aoFechar}><div class="pilha">
    <${Opcoes} rotulo=${`${E.nome(pid)}, em ${nomeEx(x.ex).toLowerCase()}`} nome="dor" iguais valor=${String(g)} opcoes=${[['1', 'Leve'], ['2', 'Média'], ['3', 'Forte']]} aoMudar=${(n) => marcar(+n)} />
    ${g === 1 && html`<p>Baixe a carga ou a amplitude até ficar sem dor. Se voltar, troque o exercício.</p>`}
    ${g >= 2 && html`<p>Pare este exercício hoje. Queimação no músculo é normal; dor na articulação ou pontada não é. Se continuar depois do treino, procure avaliação.</p>
      ${arts.length ? html`<div class="pilha pilha--junto"><p><strong>Trocar por algo que poupe:</strong></p><div class="lado">${arts.map((a) => html`<${Botao} key=${a} onClick=${() => aoTrocar(a)}>${ARTICULACOES[a]}<//>`)}</div></div>` : html`<${Botao} icone="trocar" onClick=${() => aoTrocar(null)}>Trocar exercício<//>`}`}
    <${Alerta}><strong>Dor no peito, falta de ar fora do normal, tontura ou desmaio:</strong> pare o treino e procure atendimento. No Brasil, o SAMU atende pelo 192.<//>
  </div><//>`;
}

function FichaEncerrar({ v, aoFechar, aoFim }) {
  const [esf, setEsf] = useState({});
  const [nota, setNota] = useState('');
  const [sair, setSair] = useState(false);
  const feitos = v.pids.filter((p) => v.itens.some((i) => i[p]?.series.some((s) => s.ok)));
  const abertas = v.itens.reduce((t, i) => t + v.pids.reduce((q, p) => q + faltam(i[p]), 0), 0);
  if (sair) return html`<${Confirmar} titulo="Descartar o treino?" texto="As séries registradas hoje se perdem." acao="Descartar" perigo aoConfirmar=${() => { E.definirPref('aoVivo', undefined); ir('hoje'); }} aoFechar=${() => setSair(false)} />`;
  const salvar = () => {
    const fim = Date.now();
    const novas = feitos.map((pid) => {
      const s = {
        id: novoId('s'), pid, par: feitos.length > 1, plano: v.plano, dia: v.dia, nome: v.nome, inicio: v.inicio, fim, fase: v.fase[pid].id, semana: v.semana[pid],
        esforco: esf[pid] ?? null, nota: nota.trim(),
        itens: v.itens.filter((i) => i[pid] && (i[pid].series.length || i[pid].dor)).map((i) => { const { ex, alvo, series, nota: n, dor } = i[pid]; return { ex, nome: nomeEx(ex), alvo, series, ...(n ? { nota: n } : {}), ...(dor ? { dor } : {}) }; }),
      };
      E.gravar('sessao', pid, s.id, s);
      return s;
    });
    // O fim fica na tela antes de limpar o treino em andamento
    aoFim(novas);
    E.definirPref('aoVivo', undefined);
    if (feitos.includes(E.eu())) A.prepararResumo();
    agendar(300);
    scrollTo(0, 0);
  };
  return html`<${Ficha} titulo="Encerrar treino" aoFechar=${aoFechar} pe=${feitos.length ? html`<${Botao} tipo="leve" onClick=${aoFechar}>Continuar treino<//><${Botao} tipo="cheio" onClick=${salvar}>Salvar<//>` : null}><div class="pilha">
    ${!feitos.length ? html`<p>Nenhuma série registrada ainda.</p>` : abertas > 0 && html`<p>${plural(abertas, 'série ficou', 'séries ficaram')} em aberto. O treino vale mesmo assim.</p>`}
    ${feitos.map((p) => html`<${Opcoes} key=${p} rotulo=${feitos.length > 1 ? `Esforço de ${E.nome(p)}` : 'Esforço do treino'} ajuda="1 é passeio, 10 é o máximo." nome=${`esf${p}`} iguais valor=${esf[p] ? String(esf[p]) : ''} opcoes=${Array.from({ length: 10 }, (_, i) => [String(i + 1), String(i + 1)])} aoMudar=${(n) => setEsf({ ...esf, [p]: +n })} />`)}
    ${feitos.length > 0 && html`<${Campo} rotulo="Anotação do treino" area valor=${nota} aoMudar=${setNota} maxlength="400" />`}
    <${Botao} tipo="texto" class="botao--perigo" onClick=${() => setSair(true)}>Descartar treino<//></div><//>`;
}

function ResumoFinal({ sessoes }) {
  const dur = Math.round((sessoes[0].fim - sessoes[0].inicio) / 60000);
  return html`<main class="tela tela--cheia"><h1>Treino salvo</h1><p class="quieto" style="margin-top:8px">${sessoes[0].nome}, ${dur} minutos.</p>
    ${sessoes.map((s) => { const rec = recordes(s, E.sessoes(s.pid)); const t = tonelagem(s);
      return html`<section class="secao" key=${s.id}><div class="secao-topo"><h2>${E.nome(s.pid)}</h2></div>
        <dl class="numeros"><div><dt>séries</dt><dd class="figura">${s.itens.reduce((q, i) => q + seriesValidas(i).length, 0)}</dd></div><div><dt>exercícios</dt><dd class="figura">${s.itens.filter((i) => seriesValidas(i).length).length}</dd></div>${t > 0 && html`<div><dt>kg movidos</dt><dd class="figura">${num(t)}</dd></div>`}</dl>
        ${rec.length > 0 && html`<ul class="pontos-texto" style="margin-top:16px">${rec.map((r) => html`<li key=${r.ex}><strong>Marca nova:</strong> ${nomeEx(r.ex)}, máxima estimada de ${num(r.para, 1)} kg (antes ${num(r.de, 1)}).</li>`)}</ul>`}</section>`; })}
    <div style="margin-top:40px"><${Botao} tipo="cheio" inteiro onClick=${() => { location.hash = '#/hoje'; }}>Pronto<//></div></main>`;
}
