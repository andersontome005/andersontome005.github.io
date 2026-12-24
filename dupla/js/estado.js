// Estado do app: tudo fica primeiro no aparelho (IndexedDB) e depois sincroniza.
// Cada informação é um documento { id, pid, tipo, em, apagado, dados }, e vence a versão mais nova.

import { useEffect, useState } from './vendor/preact-htm.js';
import { calcularMetas } from './motor/nutricao.js';
import { avaliarSaude } from './motor/saude.js';
import { semRepetidas } from './motor/analise.js';
import { hojeISO, novoId } from './motor/base.js';

const docs = new Map();
const meta = {};
const ouvintes = new Set();
let banco = null;
let aoMudar = () => {};

export const PESSOAS = ['p1', 'p2'];

// ───────── IndexedDB ─────────
function abrir() {
  return new Promise((ok, erro) => {
    const r = indexedDB.open('dupla', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('docs', { keyPath: 'id' });
      r.result.createObjectStore('meta');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => erro(r.error);
    r.onblocked = () => erro(new Error('banco bloqueado'));
  });
}
const lerTudo = (loja, comChave) => new Promise((ok, erro) => {
  const t = banco.transaction(loja).objectStore(loja);
  const v = t.getAll(), k = comChave ? t.getAllKeys() : null;
  t.transaction.oncomplete = () => ok(comChave ? k.result.map((c, i) => [c, v.result[i]]) : v.result);
  t.transaction.onerror = () => erro(t.transaction.error);
});
function persistir(loja, valor, chave) {
  if (!banco) return Promise.resolve();
  return new Promise((ok) => {
    const t = banco.transaction(loja, 'readwrite');
    if (valor === undefined) t.objectStore(loja).delete(chave);
    else if (chave === undefined) t.objectStore(loja).put(valor);
    else t.objectStore(loja).put(valor, chave);
    t.oncomplete = () => ok(true);
    t.onerror = () => { meta.erroDisco = true; avisar(); ok(false); };
  });
}

export async function carregar() {
  try {
    banco = await abrir();
    for (const d of await lerTudo('docs')) docs.set(d.id, d);
    for (const [k, v] of await lerTudo('meta', true)) meta[k] = v;
    navigator.storage?.persist?.();
  } catch (e) {
    // Aba anônima ou disco cheio: o app funciona, mas avisa que não guarda nada.
    meta.erroDisco = true;
  }
  meta.eu ??= 'p1';
  meta.desde ??= 0;
  versao++;
}

// ───────── Avisos de mudança ─────────
let versao = 0;
let agendado = false;
export function avisar() {
  versao++;
  if (agendado) return;
  agendado = true;
  queueMicrotask(() => { agendado = false; ouvintes.forEach((f) => f(versao)); });
}
/** Redesenha o componente sempre que algum dado muda. */
export function useDados() {
  const [, set] = useState(0);
  useEffect(() => { ouvintes.add(set); return () => ouvintes.delete(set); }, []);
  return versao;
}
export const definirAoMudar = (f) => { aoMudar = f; };

// ───────── Preferências do aparelho ─────────
export const pref = (k, padrao) => meta[k] ?? padrao;
export function definirPref(k, v) {
  if (v === undefined) delete meta[k]; else meta[k] = v;
  persistir('meta', v, k);
  avisar();
}
export const eu = () => meta.eu;
export const outro = () => (meta.eu === 'p1' ? 'p2' : 'p1');
/** Sem conexão, um celular só atende os dois: muda de quem são as telas, sem mexer nos dados. */
export function verComo(pid) {
  if (meta.dono == null) definirPref('dono', meta.eu);
  definirPref('eu', pid);
}
export function voltarAoDono() {
  if (meta.dono != null && meta.dono !== meta.eu) definirPref('eu', meta.dono);
  definirPref('dono', undefined);
}

// ───────── Documentos ─────────
const TIPOS_CASA = new Set(['plano', 'cardapio', 'compras', 'config']);
// Condições de saúde ficam só neste celular: não vão para a planilha nem para o par
const SO_AQUI = new Set(['saude']);
const idDe = (tipo, pid, chave) => [tipo, TIPOS_CASA.has(tipo) ? 'casa' : pid, chave].filter(Boolean).join('/');

export function ler(tipo, pid, chave) {
  const d = docs.get(idDe(tipo, pid, chave));
  return d && !d.apagado ? d.dados : null;
}
export function gravar(tipo, pid, chave, dados) {
  const id = idDe(tipo, pid, chave);
  const antes = docs.get(id);
  const d = { id, tipo, pid: TIPOS_CASA.has(tipo) ? 'casa' : pid, em: Math.max(Date.now(), (antes?.em ?? 0) + 1), dados, pend: !SO_AQUI.has(tipo) };
  docs.set(id, d);
  persistir('docs', d);
  avisar();
  aoMudar(tipo);
  return dados;
}
export const mudar = (tipo, pid, chave, f) => gravar(tipo, pid, chave, f(structuredClone(ler(tipo, pid, chave) ?? {})));
export function apagar(tipo, pid, chave) {
  const id = idDe(tipo, pid, chave);
  const antes = docs.get(id);
  if (!antes) return;
  const d = { ...antes, em: Math.max(Date.now(), antes.em + 1), dados: null, apagado: true, pend: true };
  docs.set(id, d);
  persistir('docs', d);
  avisar();
  aoMudar(tipo);
}
export function listarDocs(tipo, pid) {
  const r = [];
  for (const d of docs.values()) if (d.tipo === tipo && !d.apagado && (!pid || d.pid === pid)) r.push(d);
  return r;
}

// ───────── Leituras prontas ─────────
export const perfil = (pid) => ler('perfil', pid);
/** Dados do corpo com a parte de saúde deste aparelho. semSaude: falta responder aqui. */
export function corpo(pid) {
  const c = ler('corpo', pid);
  if (!c) return null;
  const s = ler('saude', pid);
  return { ...c, condicoes: s?.condicoes ?? [], liberado: !!s?.liberado, semSaude: !s };
}
export const temPerfil = (pid) => !!perfil(pid)?.pronto;
export const pessoas = () => PESSOAS.filter(temPerfil);
export const nome = (pid) => perfil(pid)?.nome || (pid === eu() ? 'Você' : 'Par');
export const config = () => ler('config', 'casa') ?? {};
export const emDupla = () => pessoas().length === 2 && config().modo !== 'solo';

let guardadas = { versao: -1 };
/** Treinos da mais recente para a mais antiga. Refaz a lista só quando algum dado muda. */
export function sessoes(pid = 'todos') {
  if (guardadas.versao !== versao) guardadas = { versao };
  guardadas[pid] ??= semRepetidas(listarDocs('sessao', pid === 'todos' ? undefined : pid).map((d) => d.dados));
  return guardadas[pid];
}
export const planoAtual = () => (config().plano ? ler('plano', 'casa', config().plano) : null);
export const cardapioAtual = () => (config().cardapio ? ler('cardapio', 'casa', config().cardapio) : null);
export const medidas = (pid) => listarDocs('medida', pid).map((d) => d.dados).sort((a, b) => a.data.localeCompare(b.data));
export const diario = (pid, data = hojeISO()) => ler('diario', pid, data) ?? { data, refeicoes: {}, extras: [], agua: 0 };
export const diarios = (pid) => Object.fromEntries(listarDocs('diario', pid).map((d) => [d.dados.data, d.dados]));
export const nota = (pid, ex) => ler('nota', pid, ex) ?? {};

/** Metas da pessoa. O corpo é privado: do par vale a cópia que ele publicou no perfil. */
export function metas(pid) {
  const p = perfil(pid), c = corpo(pid);
  if (!p) return null;
  return !c || c.semSaude || (pid !== eu() && p.metas) ? p.metas ?? null : calcular(pid, p, c);
}
function calcular(pid, p, c) {
  const ult = medidas(pid).filter((m) => m.peso).at(-1);
  return calcularMetas({ ...c, peso: ult?.peso ?? c.peso }, { ...p.treino, objetivo: p.objetivo, ajusteKcal: p.ajusteKcal, alimentacao: p.alimentacao }, hojeISO());
}
export const saude = (pid) => avaliarSaude(corpo(pid)?.condicoes ?? [], !!corpo(pid)?.liberado);

/** Dados que o motor de treino recebe. */
export function pessoaTreino(pid) {
  const p = perfil(pid);
  return p && { pid, ...p.treino, objetivo: p.objetivo, cautela: !!p.cautela, naoGosta: evitados(pid), favoritos: favoritos(pid) };
}
const favoritos = (pid) => listarDocs('nota', pid).filter((d) => d.dados.gosto === 1).map((d) => d.dados.ex);
const evitados = (pid) => listarDocs('nota', pid).filter((d) => d.dados.gosto === -1).map((d) => d.dados.ex);
export const pessoaComida = (pid) => {
  const m = metas(pid), p = perfil(pid);
  return m && !m.bloqueado && p ? { pid, metas: m, alimentacao: p.alimentacao ?? {} } : null;
};

/** Guarda no perfil o que o par precisa para montar treino e porções, sem expor peso nem saúde. */
export function publicarMetas(pid) {
  const p = perfil(pid), c = corpo(pid);
  if (!p || !c || c.semSaude) return;
  const m = calcular(pid, p, c);
  const s = avaliarSaude(c.condicoes ?? [], !!c.liberado);
  const pub = m.bloqueado ? { bloqueado: true, semNumeros: m.semNumeros, avisos: [] } : { kcal: m.kcal, p: m.p, c: m.c, g: m.g, semNumeros: m.semNumeros, objetivo: m.objetivo, avisos: [] };
  if (JSON.stringify(p.metas) !== JSON.stringify(pub) || p.cautela !== s.cautela || p.treinoOk !== s.treino) {
    gravar('perfil', pid, null, { ...p, metas: pub, cautela: s.cautela, treinoOk: s.treino });
  }
}

export function salvarPlano(plano, extra = {}) {
  const id = plano.id ?? novoId('b');
  gravar('plano', 'casa', id, { ...plano, id, criado: plano.criado ?? hojeISO() });
  gravar('config', 'casa', null, { ...config(), plano: id, ...extra });
  return id;
}
export function salvarCardapio(c) {
  const id = c.id ?? novoId('c');
  gravar('cardapio', 'casa', id, { ...c, id, criado: c.criado ?? hojeISO() });
  if (config().cardapio !== id) gravar('config', 'casa', null, { ...config(), cardapio: id });
  return id;
}

// ───────── Sincronização e cópia ─────────
export const pendentes = () => [...docs.values()].filter((d) => d.pend);
// O que este celular também pode gravar em nome do par
const DOS_DOIS = new Set(['sessao', 'nota']);
/** Junta o que veio do servidor. Devolve true quando o par passou a mostrar peso e feedback: falta buscar o passado. */
export function receber(lista) {
  let mudou = false, buscarTudo = false;
  for (const r of lista) {
    const l = docs.get(r.id);
    const doPar = r.pid === outro() && !DOS_DOIS.has(r.tipo);
    if (l && (l.em === r.em || (l.em > r.em && !doPar))) continue;
    if (r.id === `perfil/${outro()}`) {
      const mostra = !!r.dados?.compartilhar;
      if (mostra && !l?.dados?.compartilhar) buscarTudo = true;
      // O par cuida dos próprios dados no celular dele: a cópia antiga sai daqui
      esquecer(outro(), ['corpo', 'saude', 'diario', ...(mostra ? [] : ['medida', 'checkin', 'feedback'])]);
    }
    docs.set(r.id, { ...r, pend: false });
    persistir('docs', docs.get(r.id));
    mudou = true;
  }
  if (mudou) avisar();
  return buscarTudo;
}
function esquecer(pid, tipos) {
  for (const d of [...docs.values()]) if (d.pid === pid && tipos.includes(d.tipo) && !d.pend) { docs.delete(d.id); persistir('docs', undefined, d.id); }
}
export function confirmar(enviados) {
  for (const e of enviados) {
    const l = docs.get(e.id);
    if (l && l.em === e.em && l.pend) { l.pend = false; persistir('docs', l); }
  }
}
/**
 * Primeira conexão de um celular que já tinha um treino próprio: se a casa já tem bloco na planilha, é ele que vale.
 * Os treinos feitos e os perfis continuam; saem só o bloco, o cardápio e as compras criados aqui.
 */
export function adotarCasa(doServidor) {
  const la = doServidor.find((d) => d.id === 'config/casa')?.dados?.plano;
  const aqui = config().plano;
  if (!la || !aqui || doServidor.some((d) => d.id === `plano/casa/${aqui}`)) return;
  for (const d of [...docs.values()]) if (d.pid === 'casa') { docs.delete(d.id); persistir('docs', undefined, d.id); }
}
/** Este aparelho virou a outra pessoa da dupla: troca p1 e p2 em tudo que foi criado antes de conectar. */
export function trocarLugares() {
  const troca = (s) => s.replace(/(["/])p([12])(["/]|$)/g, (_, a, n, b) => `${a}p${n === '1' ? '2' : '1'}${b}`);
  const novos = [...docs.values()].map((d) => {
    const x = JSON.parse(troca(JSON.stringify(d)));
    return { ...x, em: d.em + 1, pend: !SO_AQUI.has(d.tipo) };
  });
  for (const id of docs.keys()) persistir('docs', undefined, id);
  docs.clear();
  novos.forEach((d) => { docs.set(d.id, d); persistir('docs', d); });
  meta.eu = outro();
  persistir('meta', meta.eu, 'eu');
  avisar();
}
export const exportar = () => JSON.stringify({ app: 'dupla', em: Date.now(), eu: eu(), docs: [...docs.values()].map(({ pend, ...d }) => d) });
export function importar(texto) {
  const x = JSON.parse(texto);
  if (x?.app !== 'dupla' || !Array.isArray(x.docs)) throw new Error('Este arquivo não é uma cópia do Dupla.');
  if (!pessoas().length && PESSOAS.includes(x.eu)) definirPref('eu', x.eu);
  let n = 0;
  for (const d of x.docs) {
    const l = docs.get(d.id);
    // Perfil recém-criado não apaga a indicação do bloco e do cardápio que estão na cópia
    if (d.id === 'config/casa' && l && !l.dados?.plano && d.dados?.plano) { gravar('config', 'casa', null, { ...d.dados, ...l.dados }); n++; continue; }
    if (l && l.em >= d.em) continue;
    docs.set(d.id, { ...d, pend: !SO_AQUI.has(d.tipo) });
    persistir('docs', docs.get(d.id));
    n++;
  }
  avisar();
  aoMudar('importar');
  return n;
}
export async function apagarTudo() {
  banco?.close();
  await new Promise((ok) => { const r = indexedDB.deleteDatabase('dupla'); r.onsuccess = r.onerror = r.onblocked = () => ok(); });
}
