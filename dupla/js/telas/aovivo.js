// Treino em andamento: o placar dividido, uma raia por pessoa. A casa em destaque é de quem é a vez.
// O estado fica em vivo.js, já junto com o que o par registra no celular dele.

import { html, useEffect, useRef, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import * as A from '../acoes.js';
import * as V from '../motor/vivo.js';
import { feitas, faltam, completo } from '../motor/vivo.js';
import { aoVivo, mudar, escolherVez, comecar, entrar, sair, encerrar, parJunto, treinoDoPar, encerradoPeloPar, fecharResumo } from '../vivo.js';
import { Botao, BotaoIcone, Passo, Opcoes, Ficha, Campo, Confirmar, Alerta, Icone, avise, ir } from '../ui/componentes.js';
import { FichaExercicio, FichaTroca, FichaSomar, textoSerie, textoAlvo } from './exercicio.js';
import { liberarSom, apitar, manterTela } from '../ui/som.js';
import { EX, CARGAS, ARTICULACOES, nomeEx } from '../dados/exercicios.js';
import { paraHoje, faseDe, sugerirCarga, historico, prescrever, incremento } from '../motor/treino.js';
import { recordes, seriesValidas, tonelagem } from '../motor/analise.js';
import { num, plural } from '../motor/base.js';
import { agendar } from '../sync.js';
import { BotaoSync } from './nuvem.js';

function novoExercicio(pid, presc, fase) {
  const alvo = paraHoje(presc, fase);
  const h = historico(presc.ex, pid, E.sessoes(pid));
  return { ex: presc.ex, alvo, sug: sugerirCarga(presc.ex, alvo, h, fase, E.nota(pid, presc.ex)) };
}

export function entrarNoTreino() { liberarSom(); entrar(); ir('ao-vivo'); }
export function iniciarSessao(dia, pids) {
  liberarSom();
  if (aoVivo()) { ir('ao-vivo'); return; }
  // O par já começou este treino no celular dele
  if (treinoDoPar()?.dia === dia.id) { entrarNoTreino(); return; }
  const fase = {}, semana = {};
  for (const p of pids) { const a = A.resumoBloco(p); fase[p] = a?.fase ?? faseDe(2, 6); semana[p] = a?.semana ?? 1; }
  const itens = dia.itens.map((it) => {
    const x = { id: it.id, papel: it.papel };
    pids.forEach((p) => { if (it[p]) x[p] = novoExercicio(p, it[p], fase[p]); });
    return x;
  }).filter((x) => pids.some((p) => x[p]));
  comecar({ plano: E.planoAtual().id, dia: dia.id, nome: dia.nome, pids, itens, fase, semana });
  ir('ao-vivo');
}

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
  const tela = useRef({ sinal: '', minha: 0, trava: 0 });
  // O treino terminou aqui, ou o par encerrou no celular dele
  const doPar = v ? [] : encerradoPeloPar();
  const fim = v ? null : ficha?.t === 'fim' ? ficha.sessoes : doPar.length ? doPar : null;
  const itemId = v?.itens[v.i].id;
  useEffect(() => { manterTela(true); return () => manterTela(false); }, []);
  useEffect(() => { if (!v && !fim) ir('hoje'); }, [!v, !fim]);
  useEffect(() => { scrollTo(0, 0); }, [itemId]);
  if (!v) return fim && html`<${ResumoFinal} sessoes=${fim} doPar=${ficha?.t !== 'fim'} />`;

  const { pids, ativos, meus, vez } = v, eu = E.eu();
  const it = v.itens[v.i];
  const x = it[vez];
  const e = EX[x.ex];
  const chave = `${it.id}:${vez}`;
  const ult = x.series.filter((s) => s.ok).at(-1);
  const padrao = ult ? { ...proximaSerie(x, ult, vez), rir: null, aq: false } : { kg: x.sug.kg, reps: x.sug.reps, rir: null, aq: false, dica: '' };
  const r = { ...padrao, ...ras[chave] };
  const por = (d) => setRas((o) => ({ ...o, [chave]: { ...o[chave], ...d } }));
  const editando = ficha?.t === 'editar' ? ficha : null;
  const pronto = completo(it, meus) && !(v.escolhida && faltam(x));
  // Se o que chegou do par mudou a mesa agora mesmo, o toque que já estava a caminho não vale
  const sinal = `${chave}:${pronto}`;
  if (tela.current.sinal !== sinal) { if (tela.current.sinal && Date.now() - tela.current.minha > 1500) tela.current.trava = Date.now(); tela.current.sinal = sinal; }
  const toque = (f) => (...a) => { if (Date.now() - tela.current.trava < 700) { avise('A tela mudou agora mesmo. Confira e toque de novo.'); return; } tela.current.minha = Date.now(); f(...a); };
  const iguais = pids.filter((p) => it[p]).every((p) => it[p].ex === x.ex);

  const irPara = toque((k) => mudar((n) => V.navegar(n, v.itens[k].id)));
  const registrar = toque(() => {
    liberarSom();
    if (!r.reps) { avise(e.carga === 'cardio' ? 'Informe os minutos.' : 'Informe as repetições.'); return; }
    if (r.kg == null && CARGAS[e.carga].usaKg) { avise('Informe a carga desta série.'); return; }
    navigator.vibrate?.(30);
    mudar((n) => V.registrar(n, { item: it.id, pid: vez, por: eu, kg: CARGAS[e.carga].usaKg ? r.kg ?? 0 : null, reps: r.reps, rir: r.aq ? null : r.rir, ...(r.aq ? { aq: true } : {}) }));
    setRas((o) => ({ ...o, [chave]: undefined }));
  });
  const maisUma = toque(() => mudar((n) => meus.filter((p) => it[p]).reduce((m, p) => V.mudarRaia(m, { item: it.id, pid: p, fora: false, alvo: { ...it[p].alvo, series: feitas(it[p]) + 1 } }), n)));

  const prox = v.itens.findIndex((o, k) => k > v.i && !completo(o, meus));
  const resta = prox < 0 ? v.itens.findIndex((o, k) => k !== v.i && !completo(o, meus)) : prox;
  // Cada um no seu celular: o que ainda falta para o par neste exercício
  const espera = ativos.filter((p) => !meus.includes(p) && faltam(it[p])).map((p) => `${E.nome(p)} faz mais ${plural(faltam(it[p]), 'série', 'séries')}.`).join(' ');
  const notas = pids.filter((p) => it[p]).map((p) => [p, E.nota(p, it[p].ex).texto, it[p].nota]).filter((n) => n[1] || n[2]);

  return html`<main class="vivo">
    <div class="vivo-topo"><${BotaoIcone} n="baixo" rotulo="Minimizar o treino" onClick=${() => ir('hoje')} /><${Tempo} desde=${v.inicio} /><div class="vivo-fim"><${BotaoSync} /><${Botao} tipo="texto" onClick=${() => setFicha({ t: 'encerrar' })}>Encerrar<//></div></div>
    <div class="pontos">${v.itens.map((o, k) => html`<button type="button" key=${o.id} aria-label=${`Exercício ${k + 1}: ${nomeEx(pids.map((p) => o[p]?.ex).find(Boolean))}`} aria-current=${k === v.i ? 'step' : null} data-feito=${completo(o, ativos) ? 'sim' : pids.some((p) => feitas(o[p])) ? 'parte' : 'nao'} onClick=${() => irPara(k)}></button>`)}</div>
    <div class="vivo-corpo">
      <div class="vivo-ex"><h1>${iguais ? nomeEx(x.ex) : 'Foco de cada um'}</h1></div>
      <div class="placar" style=${{ '--raias': pids.length }}>
        ${pids.map((p) => html`<${Raia} key=${p} pid=${p} x=${it[p]} vez=${p === vez && !pronto} mostraEx=${!iguais} saiu=${v.fim[p]} editando=${editando?.pid === p ? editando.id : null}
          aoEscolher=${() => { if (it[p] && ativos.includes(p)) { tela.current.minha = Date.now(); escolherVez(p); } }} aoEditar=${(id) => setFicha({ t: 'editar', pid: p, id })} />`)}
      </div>
      <div class="vivo-acoes">
        ${[['livro', 'Execução', 'info'], ['trocar', 'Trocar', 'trocar'], ['aquecer', 'Aquecer', 'aq'], ['nota', 'Anotar', 'nota'], ['dor', 'Dor', 'dor']].map(([n, t, f]) => html`<button type="button" key=${f} aria-pressed=${f === 'aq' ? (r.aq ? 'true' : 'false') : null} disabled=${f === 'aq' && (pronto || ['cardio', 'tempo'].includes(e.carga))} onClick=${() => (f === 'aq' ? por({ aq: !r.aq }) : setFicha({ t: f }))}><${Icone} n=${n} /><span>${t}</span></button>`)}
      </div>
      ${notas.map(([p, fixa, hoje]) => html`<p class="menor" key=${p} style="margin-top:8px"><strong>${E.nome(p)}:</strong> ${[fixa, hoje].filter(Boolean).join('. ')}</p>`)}
    </div>

    <div class="mesa">${pronto
      ? html`<div class="mesa-topo"><strong>${!meus.some((p) => it[p]) ? 'Você descansa neste' : espera ? 'Você terminou este' : 'Exercício feito'}</strong><${Descanso} v=${v} pid=${vez} curto /></div>
        ${espera && html`<p class="menor">${espera}</p>`}
        ${resta >= 0 ? html`<${Botao} tipo="cheio" class="botao--alto" onClick=${() => irPara(resta)}>Próximo: ${nomeCurto(v.itens[resta], meus)}<//>` : html`<${Botao} tipo="cheio" class="botao--alto" onClick=${toque(() => setFicha({ t: 'encerrar' }))}>Encerrar treino<//>`}
        <div class="lado lado--entre">${meus.some((p) => it[p]) && !it.id.includes('~') && html`<${Botao} tipo="texto" onClick=${maisUma}>Mais uma série<//>`}<${Botao} tipo="texto" onClick=${() => setFicha({ t: 'somar' })}>Outro exercício<//></div>`
      : html`<div class="mesa-topo"><span><strong>${pids.length > 1 && (v.porDois || vez !== eu) ? `Vez de ${E.nome(vez)}` : 'Sua vez'}</strong>, série ${feitas(x) + 1} de ${Math.max(x.alvo.series, feitas(x) + 1)}</span><${Descanso} v=${v} pid=${vez} /></div>
        ${r.aq ? html`<p class="menor">Série leve para preparar. Não conta no volume nem na próxima carga.</p>` : (r.dica || (!ult && x.sug.texto)) && html`<p class="menor">${r.dica || x.sug.texto}</p>`}
        ${e.carga === 'cardio' ? html`<${Passo} key=${chave} rotulo="minutos" legenda="minutos" valor=${r.reps} passo=${1} max=${180} aoMudar=${(reps) => por({ reps })} />`
        : html`<div class="mesa-valores" key=${chave}>
          <${Passo} rotulo=${e.carga === 'elastico' ? 'nível do elástico' : 'carga'} legenda=${CARGAS[e.carga].rotulo} valor=${r.kg} casas=${2} passo=${incremento(x.ex, r.kg ?? 0, E.nota(vez, x.ex))} aoMudar=${(kg) => por({ kg, dica: '' })} />
          <${Passo} rotulo=${e.carga === 'tempo' ? 'segundos' : 'repetições'} legenda=${`${e.carga === 'tempo' ? 'segundos' : 'repetições'}${e.uni ? ' por lado' : ''}, faixa ${x.alvo.min} a ${x.alvo.max}`} valor=${r.reps} passo=${e.carga === 'tempo' ? 5 : 1} max=${600} aoMudar=${(reps) => por({ reps, dica: '' })} />
        </div>
        ${r.aq ? '' : e.carga === 'tempo' ? html`<${Cronometro} aoParar=${(s) => por({ reps: s })} />` : html`<div class="mesa-rir"><span class="menor" id="rir">Quantas ainda dava?</span>
          <div class="opcoes opcoes--iguais" role="radiogroup" aria-labelledby="rir">${[0, 1, 2, 3, 4].map((k) => html`<label class="opcao" key=${k}><input type="radio" name="rir" checked=${r.rir === k} onClick=${() => por({ rir: r.rir === k ? null : k })} />${k === 4 ? '4+' : k}</label>`)}</div></div>`}`}
        <${Botao} tipo="cheio" class="botao--alto" onClick=${registrar}>${r.aq ? 'Registrar aquecimento' : e.carga === 'cardio' ? 'Registrar cardio' : 'Registrar série'}<//>`}
    </div>

    ${ficha?.t === 'info' && html`<${FichaExercicio} ex=${x.ex} pids=${iguais ? pids : [vez]} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'trocar' && html`<${FichaTroca} permiteHoje articulacao=${ficha.articulacao} itens=${Object.fromEntries((ficha.articulacao ? [vez] : ativos).filter((p) => it[p]).map((p) => [p, it[p].ex]))} aoFechar=${() => setFicha(null)} aoEscolher=${(t) => { tela.current.minha = Date.now(); trocar(t, it, v); setRas({}); setFicha(null); }} />`}
    ${ficha?.t === 'somar' && html`<${FichaSomar} titulo="Outro exercício" aoEscolher=${(ex) => { tela.current.minha = Date.now(); incluir(ex, it, v); }} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'nota' && html`<${FichaNota} it=${it} pids=${pids.filter((p) => it[p])} vez=${vez} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'dor' && html`<${FichaDor} pid=${vez} it=${it} aoTrocar=${(articulacao) => setFicha({ t: 'trocar', articulacao })} aoFechar=${() => setFicha(null)} />`}
    ${editando && html`<${FichaSerie} key=${editando.id} pid=${editando.pid} id=${editando.id} it=${it} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'encerrar' && html`<${FichaEncerrar} v=${v} aoFechar=${() => setFicha(null)} aoFim=${(sessoes) => setFicha({ t: 'fim', sessoes })} />`}
  </main>`;
}

const nomeCurto = (it, pids) => { const l = [...new Set(pids.map((p) => it[p]?.ex).filter(Boolean))]; return l.length > 1 ? 'foco de cada um' : nomeEx(l[0]); };

function Raia({ pid, x, vez, mostraEx, saiu, editando, aoEscolher, aoEditar }) {
  if (!x) return html`<div class="raia"><div class="raia-topo"><span class="raia-nome"><span>${E.nome(pid)}</span></span><span class="raia-alvo">Descansa neste</span></div></div>`;
  const ok = x.series;
  const n = saiu ? ok.length : feitas(x) + faltam(x) + ok.filter((s) => s.aq).length;
  let conta = 0;
  return html`<div class="raia">
    <button type="button" class="raia-topo" onClick=${aoEscolher} aria-pressed=${vez ? 'true' : 'false'}>
      <span class="raia-nome"><span>${E.nome(pid)}</span></span>
      <span class="raia-alvo">${mostraEx ? `${nomeEx(x.ex)}, ` : ''}${saiu ? (mostraEx ? 'treino encerrado' : 'Treino encerrado') : `${textoAlvo({ ex: x.ex, ...x.alvo })}${x.alvo.rir != null ? `, sobrando ${x.alvo.rir}` : ''}`}</span></button>
    ${Array.from({ length: n }, (_, k) => {
      const s = ok[k];
      if (s && !s.aq) conta++;
      const rot = s ? (s.aq ? 'A' : conta) : ++conta;
      if (s) return html`<button type="button" key=${k} class=${`serie ${editando === s.id ? 'serie--editando' : ''}`} disabled=${!!saiu} onClick=${() => aoEditar(s.id)} aria-label=${`Editar série ${rot} de ${E.nome(pid)}: ${textoSerie(x.ex, s)}`}><span class="serie-n">${rot}</span><span class="serie-v">${textoSerie(x.ex, s)}</span><${Icone} n="ok" t=${18} /></button>`;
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
function incluir(ex, it, v) {
  const raias = Object.fromEntries(v.ativos.map((p) => [p, novoExercicio(p, prescrever(ex, 'A', E.pessoaTreino(p), E.perfil(p)?.cautela), v.fase[p])]));
  mudar((n) => V.incluir(n, { depoisDe: it.id, raias, por: E.eu() }));
}

function trocar({ novo, pids, fixo }, it, v) {
  const raias = Object.fromEntries(pids.map((p) => {
    const presc = prescrever(novo, it.papel === 'P' ? 'P' : 'A', E.pessoaTreino(p), E.perfil(p)?.cautela);
    return [p, novoExercicio(p, { ...presc, series: it[p].alvo.series }, { ...v.fase[p], id: v.fase[p].id === 'aliviar' ? 'progredir' : v.fase[p].id })];
  }));
  mudar((n) => V.trocar(n, { item: it.id, raias, por: E.eu() }));
  if (fixo) A.trocarExercicio({ diaId: v.dia, itemId: it.id.split(/[t~]/)[0], pids, novo });
  avise(`${nomeEx(novo)} no lugar${fixo ? ' até o fim do bloco' : ' só hoje'}.`);
}

function FichaSerie({ pid, id, it, aoFechar }) {
  const x = it[pid], k = x?.series.findIndex((z) => z.id === id) ?? -1, s = x?.series[k];
  const [d, setD] = useState(s ?? {});
  // O par pode ter apagado esta série no celular dele
  useEffect(() => { if (!s) aoFechar(); }, [!s]);
  if (!s) return null;
  const e = EX[x.ex];
  const muda = (o) => mudar((n) => V.mudarSerie(n, { item: it.id, pid, id, ...o }));
  return html`<${Ficha} titulo=${`Série ${k + 1} de ${E.nome(pid)}`} aoFechar=${aoFechar} pe=${html`<${Botao} tipo="leve" class="botao--perigo" onClick=${() => { muda({ ok: false }); aoFechar(); avise('Série apagada.', () => muda({ ok: true })); }}>Apagar<//><${Botao} tipo="cheio" onClick=${() => { muda({ kg: d.kg, reps: d.reps, rir: d.rir }); aoFechar(); }}>Salvar<//>`}>
    <div class="pilha"><div class="mesa-valores">
      ${CARGAS[e.carga].usaKg && html`<${Passo} rotulo="carga" legenda=${CARGAS[e.carga].rotulo} valor=${d.kg} casas=${2} passo=${incremento(x.ex, d.kg ?? 0, E.nota(pid, x.ex))} aoMudar=${(kg) => setD({ ...d, kg })} />`}
      <${Passo} rotulo="repetições" legenda=${CARGAS[e.carga].unidadeReps === 's' ? 'segundos' : e.carga === 'cardio' ? 'minutos' : 'repetições'} valor=${d.reps} max=${600} aoMudar=${(reps) => setD({ ...d, reps })} /></div>
      ${!['cardio', 'tempo'].includes(e.carga) && !d.aq && html`<${Opcoes} rotulo="Quantas ainda dava?" nome="rir-ed" iguais valor=${d.rir == null ? '' : String(d.rir)} opcoes=${[['0', '0'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4+']]} aoMudar=${(z) => setD({ ...d, rir: +z })} />`}</div><//>`;
}

function FichaNota({ it, pids, vez, aoFechar }) {
  const [pid, setPid] = useState(vez);
  const [t, setT] = useState({});
  const val = t[pid] ?? it[pid].nota ?? '';
  const salvar = () => { if (Object.keys(t).length) mudar((n) => Object.entries(t).reduce((m, [p, texto]) => V.anotar(m, { item: it.id, pid: p, nota: texto.trim() }), n)); aoFechar(); };
  return html`<${Ficha} titulo="Anotar" aoFechar=${salvar} pe=${html`<${Botao} tipo="cheio" onClick=${salvar}>Salvar<//>`}><div class="pilha">
    ${pids.length > 1 && html`<${Opcoes} rotulo="De quem" nome="nq" iguais valor=${pid} opcoes=${pids.map((p) => [p, E.nome(p)])} aoMudar=${setPid} />`}
    <${Campo} key=${pid} rotulo=${`Hoje, em ${nomeEx(it[pid].ex).toLowerCase()}`} area valor=${val} aoMudar=${(x) => setT({ ...t, [pid]: x })} ajuda="Fica no histórico deste treino. Para algo que vale sempre, use a anotação fixa em Execução." maxlength="300" /></div><//>`;
}

function FichaDor({ pid, it, aoTrocar, aoFechar }) {
  const x = it[pid];
  const [g, setG] = useState(x.dor ?? 0);
  const arts = EX[x.ex]?.poupar ?? [];
  const marcar = (n) => { setG(n); mudar((s) => V.marcarDor(s, { item: it.id, pid, dor: n })); };
  return html`<${Ficha} titulo="Senti dor" aoFechar=${aoFechar}><div class="pilha">
    <${Opcoes} rotulo=${`${E.nome(pid)}, em ${nomeEx(x.ex).toLowerCase()}`} nome="dor" iguais valor=${String(g)} opcoes=${[['1', 'Leve'], ['2', 'Média'], ['3', 'Forte']]} aoMudar=${(n) => marcar(+n)} />
    ${g === 1 && html`<p>Baixe a carga ou a amplitude até ficar sem dor. Se voltar, troque o exercício.</p>`}
    ${g >= 2 && html`<p>Pare este exercício hoje. Queimação no músculo é normal; dor na articulação ou pontada não é. Se continuar depois do treino, procure avaliação.</p>
      ${arts.length ? html`<div class="pilha pilha--junto"><p><strong>Trocar por algo que poupe:</strong></p><div class="lado">${arts.map((a) => html`<${Botao} key=${a} onClick=${() => aoTrocar(a)}>${ARTICULACOES[a]}<//>`)}</div></div>` : html`<${Botao} icone="trocar" onClick=${() => aoTrocar(null)}>Trocar exercício<//>`}`}
    <${Alerta}><strong>Dor no peito, falta de ar fora do normal, tontura ou desmaio:</strong> pare o treino e procure atendimento. No Brasil, o SAMU atende pelo 192.<//>
  </div><//>`;
}

function FichaEncerrar({ v, aoFechar, aoFim }) {
  const eu = E.eu(), par = v.ativos.find((p) => p !== eu), nomePar = par && E.nome(par);
  // Os dois celulares estão neste treino: dá para encerrar só um lado
  const dois = !!par && v.ativos.includes(eu) && parJunto();
  const pendentes = (p) => v.itens.reduce((t, i) => t + faltam(i[p]), 0);
  const [quem, setQuem] = useState(!dois ? 'dois' : !v.mexeu ? 'sair' : v.porDois || !pendentes(par) ? 'dois' : 'meu');
  const [esf, setEsf] = useState({});
  const [nota, setNota] = useState('');
  const [desc, setDesc] = useState(false);
  const pids = quem === 'dois' ? v.ativos : [eu];
  const feitos = quem === 'sair' ? [] : pids.filter((p) => V.fezSeries(v, p));
  const abertas = quem === 'sair' ? 0 : pids.reduce((t, p) => t + pendentes(p), 0);
  if (desc) return html`<${Confirmar} titulo="Descartar o treino?" texto=${dois ? `As suas séries de hoje se perdem. ${nomePar} continua pelo próprio celular.` : 'As séries registradas hoje se perdem.'} acao="Descartar" perigo aoConfirmar=${() => { encerrar({ pids: dois ? [eu] : v.ativos, descartar: true }); agendar(300); ir('hoje'); }} aoFechar=${() => setDesc(false)} />`;
  const salvar = () => {
    if (quem === 'sair') { sair(); agendar(300); ir('hoje'); return; }
    const novas = encerrar({ pids, esforco: esf, nota: nota.trim() });
    aoFim(novas);
    if (feitos.includes(eu)) A.prepararResumo();
    agendar(300);
    scrollTo(0, 0);
  };
  return html`<${Ficha} titulo="Encerrar treino" aoFechar=${aoFechar} pe=${feitos.length || quem === 'sair' ? html`<${Botao} tipo="leve" onClick=${aoFechar}>Continuar treino<//><${Botao} tipo="cheio" onClick=${salvar}>${quem === 'sair' ? 'Sair' : 'Salvar'}<//>` : null}><div class="pilha">
    ${dois && html`<${Opcoes} rotulo="O que encerrar" nome="quem-encerra" valor=${quem} opcoes=${[['dois', 'Os dois'], ['meu', 'Só o meu'], ['sair', 'Nada, só sair']]} aoMudar=${setQuem}
      ajuda=${{ dois: `Salva o seu treino e o de ${nomePar}, e fecha nos dois celulares.`, meu: `Salva o seu. ${nomePar} continua pelo próprio celular.`, sair: `O treino continua no celular de ${nomePar}, e você volta pela aba Hoje.` }[quem]} />`}
    ${quem === 'sair' ? '' : !feitos.length ? html`<p>Nenhuma série registrada ainda.</p>` : abertas > 0 && html`<p>${plural(abertas, 'série ficou', 'séries ficaram')} em aberto. O treino vale mesmo assim.</p>`}
    ${feitos.map((p) => html`<${Opcoes} key=${p} rotulo=${feitos.length > 1 ? `Esforço de ${E.nome(p)}` : 'Esforço do treino'} ajuda="1 é passeio, 10 é o máximo." nome=${`esf${p}`} iguais valor=${esf[p] ? String(esf[p]) : ''} opcoes=${NOTAS} aoMudar=${(n) => setEsf({ ...esf, [p]: +n })} />`)}
    ${feitos.length > 0 && html`<${Campo} rotulo="Anotação do treino" area valor=${nota} aoMudar=${setNota} maxlength="400" />`}
    ${quem !== 'sair' && html`<${Botao} tipo="texto" class="botao--perigo" onClick=${() => setDesc(true)}>${dois ? 'Descartar o meu treino' : 'Descartar treino'}<//>`}</div><//>`;
}
const NOTAS = Array.from({ length: 10 }, (_, i) => [String(i + 1), String(i + 1)]);

function ResumoFinal({ sessoes, doPar }) {
  const l = sessoes.map((s) => E.ler('sessao', s.pid, s.id) ?? s), eu = E.eu();
  const minha = l.find((s) => s.pid === eu);
  // Quem não encerrou aqui ainda pode dizer como foi. A pergunta fica até a pessoa sair da tela
  const [pergunta] = useState(doPar && !!minha && !minha.esforco);
  const dur = Math.round((l[0].fim - l[0].inicio) / 60000);
  const pronto = () => { fecharResumo(); location.hash = '#/hoje'; };
  return html`<main class="tela tela--cheia"><h1>Treino salvo</h1><p class="quieto" style="margin-top:8px">${l[0].nome}, ${dur} minutos.${doPar ? ` Encerrado no celular de ${E.nome(E.outro())}.` : ''}</p>
    ${l.map((s) => { const rec = recordes(s, E.sessoes(s.pid)), t = tonelagem(s), ns = s.itens.reduce((q, i) => q + seriesValidas(i).length, 0), ne = s.itens.filter((i) => seriesValidas(i).length).length;
      return html`<section class="secao" key=${s.id}><div class="secao-topo"><h2>${E.nome(s.pid)}</h2></div>
        <dl class="numeros"><div><dt>${ns === 1 ? 'série' : 'séries'}</dt><dd class="figura">${ns}</dd></div><div><dt>${ne === 1 ? 'exercício' : 'exercícios'}</dt><dd class="figura">${ne}</dd></div>${t > 0 && html`<div><dt>kg movidos</dt><dd class="figura">${num(t)}</dd></div>`}</dl>
        ${pergunta && s.pid === eu && html`<div style="margin-top:16px"><${Opcoes} rotulo="Seu esforço no treino" ajuda="1 é passeio, 10 é o máximo." nome="esf-fim" iguais valor=${s.esforco ? String(s.esforco) : ''} opcoes=${NOTAS} aoMudar=${(n) => { E.gravar('sessao', eu, s.id, { ...s, esforco: +n }); A.prepararResumo(); }} /></div>`}
        ${rec.length > 0 && html`<ul class="pontos-texto" style="margin-top:16px">${rec.map((r) => html`<li key=${r.ex}><strong>Marca nova:</strong> ${nomeEx(r.ex)}, máxima estimada de ${num(r.para, 1)} kg (antes ${num(r.de, 1)}).</li>`)}</ul>`}</section>`; })}
    <div style="margin-top:40px"><${Botao} tipo="cheio" inteiro onClick=${pronto}>Pronto<//></div></main>`;
}
