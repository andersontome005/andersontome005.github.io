// Treino em andamento, que os dois celulares podem registrar ao mesmo tempo.
// Cada celular publica a própria cópia inteira. Cada pedaço (uma série, o alvo de um exercício, uma anotação)
// leva a hora da última mudança, e juntar duas cópias fica com o mais novo de cada pedaço. Assim nenhuma
// série se perde, e tanto faz a ordem em que as cópias chegam.

import { seriesValidas } from './analise.js';
import { nomeEx } from '../dados/exercicios.js';

/** Sem nada de novo por esse tempo, o treino foi esquecido aberto. */
export const PARADO = 4 * 3600e3;
/** Prazo para ser a mesma série, marcada nos dois celulares. */
const MESMA_SERIE = 60e3;

const copia = (v) => structuredClone(v);
const texto = (x) => JSON.stringify(x ?? null);
/** O mais novo dos dois. No empate, os dois celulares precisam escolher o mesmo. */
const maisNovo = (a, b) => {
  if (!a || !b) return a ?? b;
  const x = a.em ?? 0, y = b.em ?? 0;
  return x !== y ? (x > y ? a : b) : texto(a) >= texto(b) ? a : b;
};
/** Hora de uma mudança. Fica sempre depois da que substitui, mesmo com um relógio atrasado. */
const depois = (t, em) => Math.max(t, (em ?? 0) + 1);

// ───────── Juntar cópias ─────────
const cabecalho = ({ ex, alvo, sug, fora, em }) => ({ ex, alvo, sug, ...(fora ? { fora: true } : {}), em: em ?? 0 });
function juntarRaia(a, b) {
  if (!a || !b) return a ?? b;
  const nota = maisNovo({ v: a.nota ?? '', em: a.notaEm ?? 0 }, { v: b.nota ?? '', em: b.notaEm ?? 0 });
  const dor = maisNovo({ v: a.dor ?? 0, em: a.dorEm ?? 0 }, { v: b.dor ?? 0, em: b.dorEm ?? 0 });
  const series = new Map();
  for (const s of [...a.series, ...b.series]) series.set(s.id, maisNovo(series.get(s.id), s));
  return {
    ...maisNovo(cabecalho(a), cabecalho(b)),
    ...(nota.em ? { nota: nota.v, notaEm: nota.em } : {}), ...(dor.em ? { dor: dor.v, dorEm: dor.em } : {}),
    series: [...series.values()].sort(porHora),
  };
}
const porHora = (a, b) => a.t - b.t || (a.id < b.id ? -1 : 1);
const porLugar = (a, b) => a.pos - b.pos || (a.id < b.id ? -1 : 1);

/** Junta duas cópias do mesmo treino. O que é só deste celular (onde a pessoa está) vem de a. */
export function juntar(a, b) {
  if (!a || !b || a.id !== b.id) return a;
  const itens = new Map(a.itens.map((it) => [it.id, it]));
  for (const it of b.itens) {
    const x = itens.get(it.id);
    if (!x) { itens.set(it.id, it); continue; }
    const y = { id: x.id, papel: x.papel, pos: Math.min(x.pos, it.pos) };
    for (const p of a.pids) { const r = juntarRaia(x[p], it[p]); if (r) y[p] = r; }
    itens.set(it.id, y);
  }
  const fim = {};
  for (const p of a.pids) { const f = maisNovo(a.fim?.[p], b.fim?.[p]); if (f) fim[p] = f; }
  return { ...a, itens: [...itens.values()].sort(porLugar), fim };
}

// ───────── O que as telas mostram ─────────
export const feitas = (x) => (x ? seriesValidas(x).length : 0);
/** Raia encerrada (exercício trocado) não pede mais série. */
export const faltam = (x) => (x && !x.fora ? Math.max(0, x.alvo.series - feitas(x)) : 0);
const igual = (a, b) => a.por !== b.por && a.kg === b.kg && a.reps === b.reps && !a.aq === !b.aq && Math.abs(a.t - b.t) < MESMA_SERIE;
const semDobro = (l) => l.reduce((r, s) => (r.some((z) => igual(z, s)) ? r : [...r, s]), []);

/** Tela do treino a partir da cópia já junta: só o que vale, com a vez e o exercício deste celular. */
export function ver(v, eu) {
  const itens = [];
  for (const it of v.itens) {
    const y = { id: it.id, papel: it.papel, pos: it.pos };
    const antes = {};
    for (const p of v.pids) {
      const x = it[p];
      if (!x) continue;
      const boas = semDobro(x.series.filter((s) => s.ok));
      // Série marcada no exercício antigo enquanto o outro celular trocava: continua no nome dele
      for (const s of boas) if (s.ex && s.ex !== x.ex) { const z = (antes[s.ex] ??= { id: `${it.id}~${s.ex}`, papel: it.papel, pos: it.pos }); (z[p] ??= { ex: s.ex, alvo: x.alvo, sug: { kg: null, reps: null }, fora: true, series: [] }).series.push(s); }
      const series = boas.filter((s) => !s.ex || s.ex === x.ex);
      if (!x.fora || series.length) y[p] = { ...x, series };
    }
    itens.push(...Object.values(antes));
    if (v.pids.some((p) => y[p])) itens.push(y);
  }
  const ultima = {}, quem = {};
  for (const it of itens) for (const p of v.pids) for (const s of it[p]?.series ?? []) if (s.t > (ultima[p] ?? 0)) { ultima[p] = s.t; quem[p] = s.por; }
  const ativos = v.pids.filter((p) => !v.fim?.[p]);
  // Um celular só para os dois alterna a vez; cada um no seu fica na própria raia
  const par = ativos.find((p) => p !== eu);
  const porDois = !ativos.includes(eu) || !par || (ultima[par] ? (quem[par] ?? eu) === eu : !v.entrou);
  const meus = porDois ? ativos : [eu];
  let i = itens.findIndex((it) => it.id === v.item);
  if (i < 0) { const pos = v.itens.find((it) => it.id === v.item)?.pos ?? 0; i = itens.findIndex((it) => it.pos >= pos); if (i < 0) i = itens.length - 1; }
  const it = itens[i];
  const naVez = [...meus].filter((p) => it?.[p]).sort((a, b) => (ultima[a] ?? 0) - (ultima[b] ?? 0) || (a === eu ? -1 : 1));
  const vez = v.vez && it?.[v.vez] && ativos.includes(v.vez) ? v.vez : naVez.find((p) => faltam(it[p])) ?? naVez[0] ?? v.pids.find((p) => it?.[p]);
  return { ...v, itens, i, vez, escolhida: v.vez === vez, ultima, ativos, porDois, meus };
}
export const completo = (it, pids) => pids.every((p) => !faltam(it[p]));

// ───────── Mudanças ─────────
// Cada uma recebe a cópia e devolve outra, já com a hora no pedaço que mudou
const limpa = ({ ex, alvo, sug }) => ({ ex, alvo, sug });
const itemDe = (v, id) => v.itens.find((it) => it.id === id.split('~')[0]);
const raiaDe = (v, { item, pid }) => itemDe(v, item)[pid];
function lugarDepois(v, id) {
  const l = [...v.itens].sort(porLugar), k = l.findIndex((it) => it.id === id.split('~')[0]);
  return k < 0 ? (l.at(-1)?.pos ?? 0) + 1000 : (l[k].pos + (l[k + 1]?.pos ?? l[k].pos + 2000)) / 2;
}

/** itens: [{ id, papel, p1: { ex, alvo, sug }, p2 }] na ordem do treino. */
export function criar({ por, t = Date.now(), itens, pids, ...x }) {
  const l = itens.map((it, k) => { const y = { id: it.id, papel: it.papel, pos: (k + 1) * 1000 }; for (const p of pids) if (it[p]) y[p] = { ...limpa(it[p]), series: [], em: t }; return y; });
  return { ...x, id: `v${t.toString(36)}${por}`, inicio: t, pids, itens: l, fim: {}, item: l[0].id, vez: null, onde: { item: l[0].id, em: t } };
}
export function registrar(v, { item, pid, por, t = Date.now(), ...s }) {
  const n = copia(v), x = raiaDe(n, { item, pid });
  x.series.push({ id: `${por}${t.toString(36)}`, ex: x.ex, ...s, ok: true, t, em: t, por });
  n.vez = null;
  n.mexeu = true;
  return n;
}
/** Corrige, apaga (ok: false) ou devolve uma série. A cópia dela marcada no outro celular sai junto. */
export function mudarSerie(v, { item, pid, id, t = Date.now(), ...d }) {
  const n = copia(v), l = raiaDe(n, { item, pid }).series, s = l.find((z) => z.id === id);
  if (!s) return v;
  for (const z of l) if (z !== s && z.ok && igual(z, s)) Object.assign(z, { ok: false, em: depois(t, z.em) });
  Object.assign(s, d, { em: depois(t, s.em) });
  n.mexeu = true;
  return n;
}
export function mudarRaia(v, { item, pid, t = Date.now(), ...d }) {
  const n = copia(v), x = raiaDe(n, { item, pid });
  Object.assign(x, d, { em: depois(t, x.em) });
  return n;
}
export function anotar(v, { item, pid, nota, t = Date.now() }) {
  const n = copia(v), x = raiaDe(n, { item, pid });
  Object.assign(x, { nota, notaEm: depois(t, x.notaEm) });
  return n;
}
export function marcarDor(v, { item, pid, dor, t = Date.now() }) {
  const n = copia(v), x = raiaDe(n, { item, pid });
  Object.assign(x, { dor, dorEm: depois(t, x.dorEm) });
  return n;
}
/**
 * Troca o exercício de uma ou das duas raias. raias: { p1: { ex, alvo, sug } }.
 * Sem série feita, o novo entra no lugar. Com série, o antigo fica no registro e o novo entra logo depois.
 */
export function trocar(v, { item, raias, por, t = Date.now() }) {
  const n = copia(v), velho = itemDe(n, item), quem = Object.keys(raias);
  if (!quem.some((p) => feitas(velho[p]))) {
    for (const p of quem) Object.assign(velho[p], limpa(raias[p]), { em: depois(t, velho[p].em) });
  } else {
    const y = { id: `${velho.id.split('t')[0]}t${t.toString(36)}${por}`, papel: velho.papel, pos: lugarDepois(n, item) };
    for (const p of quem) {
      const x = velho[p], resta = Math.max(1, faltam(x));
      Object.assign(x, { fora: true, em: depois(t, x.em) });
      y[p] = { ...limpa(raias[p]), alvo: { ...raias[p].alvo, series: resta }, series: [], em: t };
    }
    n.itens = [...n.itens, y].sort(porLugar);
    if (completo(velho, n.pids.filter((p) => !n.fim?.[p]))) irPara(n, y.id, t);
  }
  n.vez = null;
  n.mexeu = true;
  return n;
}
export function incluir(v, { depoisDe, raias, por, t = Date.now() }) {
  const n = copia(v), y = { id: `x${t.toString(36)}${por}`, papel: 'A', pos: lugarDepois(n, depoisDe) };
  for (const p of Object.keys(raias)) y[p] = { ...limpa(raias[p]), series: [], em: t };
  n.itens = [...n.itens, y].sort(porLugar);
  irPara(n, y.id, t);
  n.mexeu = true;
  return n;
}
function irPara(n, item, t) { n.item = item; n.vez = null; n.onde = { item, em: depois(t, n.onde?.em) }; }
/** A pessoa foi para outro exercício neste celular. */
export function navegar(v, item, t = Date.now()) { const n = copia(v); irPara(n, item, t); n.mexeu = true; return n; }
export function encerrar(v, { pids, por, modo = 'salvo', t = Date.now() }) {
  const n = copia(v);
  n.fim = { ...n.fim };
  for (const p of pids) n.fim[p] = { em: t, por, modo };
  return n;
}

/**
 * Acompanha o par quando ele passa para outro exercício. Só muda a tela de quem já terminou as próprias
 * séries aqui, ou de quem entrou só para olhar: ninguém perde o exercício no meio de um registro.
 */
export function seguir(v, dele, eu) {
  const la = dele?.id === v.id && !dele.fim?.[dele.por] ? dele.onde : null;
  if (!la || la.em <= Math.max(v.seguiu ?? 0, v.onde?.em ?? 0)) return null;
  const tela = ver(v, eu), it = tela.itens[tela.i];
  if (!tela.itens.some((x) => x.id === la.item)) return null;
  if (la.item === it?.id) return { ...v, item: la.item, seguiu: la.em, mudou: false };
  if (v.mexeu && it && !completo(it, tela.meus)) return null;
  return { ...v, item: la.item, vez: null, seguiu: la.em, mudou: true };
}

// ───────── Fim ─────────
const series = (v) => v.itens.flatMap((it) => v.pids.flatMap((p) => it[p]?.series ?? []));
export const idsDasSeries = (v) => series(v).map((s) => s.id);
export const ultimaSerie = (v) => Math.max(0, ...series(v).filter((s) => s.ok).map((s) => s.t));
/** Última vez que alguém mexeu no treino. */
export const atividade = (v) => Math.max(v.inicio, v.onde?.em ?? 0, ...series(v).map((s) => s.em ?? s.t));
export const fezSeries = (v, pid) => v.itens.some((it) => it[pid]?.series.some((s) => s.ok));

/** Registro definitivo de uma pessoa. O id sai do treino: os dois celulares gravam o mesmo registro. */
export function sessaoDe(v, pid, { esforco = null, nota = '', fim, par } = {}) {
  const itens = ver(v, pid).itens.filter((it) => it[pid] && (it[pid].series.length || it[pid].dor)).map((it) => {
    const { ex, alvo, series: l, nota: n, dor } = it[pid];
    return { ex, nome: nomeEx(ex), alvo, series: l.map(({ em, por, ex: _, ...s }) => s), ...(n ? { nota: n } : {}), ...(dor ? { dor } : {}) };
  });
  return { id: `${v.id}-${pid}`, pid, par: par ?? v.pids.length > 1, plano: v.plano, dia: v.dia, nome: v.nome, inicio: v.inicio, fim, fase: v.fase[pid].id, semana: v.semana[pid], esforco, nota, itens };
}

/** Cópia que vai para o outro celular: sem o que é só desta tela. */
export function publico(v, por) {
  const { item, vez, seguiu, mudou, mexeu, entrou, viuPar, saiu, ...x } = v;
  return { ...x, por };
}

/** Treino começado em uma versão anterior do app, quando só um celular registrava. */
export function atualizar(v, por) {
  if (!v || v.id) return v;
  const t = v.inicio;
  const itens = v.itens.map((it, k) => {
    const y = { id: it.id, papel: it.papel, pos: (k + 1) * 1000 };
    for (const p of v.pids) if (it[p]) { const { nota, dor, series: l = [], ...x } = it[p]; y[p] = { ...x, em: t, ...(nota ? { nota, notaEm: t } : {}), ...(dor ? { dor, dorEm: t } : {}), series: l.map((s, j) => ({ ...s, id: `${por}${(s.t ?? t).toString(36)}${k}${j}`, t: s.t ?? t, em: s.t ?? t, por })) }; }
    return y;
  });
  const item = itens[Math.min(v.i ?? 0, itens.length - 1)].id;
  return { id: `v${t.toString(36)}${por}`, inicio: t, plano: v.plano, dia: v.dia, nome: v.nome, pids: v.pids, fase: v.fase, semana: v.semana, itens, fim: {}, item, vez: null, onde: { item, em: t }, mexeu: true };
}
