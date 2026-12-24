// Ações do app: juntam os dados guardados com os motores de treino, comida, análise e IA.

import * as E from './estado.js';
import { gerarPlano, proximoDia, andamento, prescrever, trocarNoPlano } from './motor/treino.js';
import { gerarCardapio, ajustarDia } from './motor/nutricao.js';
import { resumoSemana, sugestoes, textoRegras, evolucaoDoBloco } from './motor/analise.js';
import { revisarPlano, escolherCardapio, pedidoFeedback, gerarFeedback, conferirFeedback, temIA } from './ia.js';
import { EX, MUSCULOS, nomeEx } from './dados/exercicios.js';
import { hojeISO, segundaDe, somaDias, novoId, limitar, diasEntre } from './motor/base.js';

// ───────── Quem entra no plano ─────────
export const podeTreino = (pid) => { const p = E.perfil(pid); return !!p?.pronto && (p.treinoOk ?? 'ok') === 'ok'; };
export const pessoasDoTreino = () => E.PESSOAS.filter(podeTreino);

// ───────── Bloco de treino ─────────
export function criarBloco({ novo = false } = {}) {
  const pids = pessoasDoTreino();
  if (!pids.length) return null;
  const antes = E.planoAtual();
  const sess = E.sessoes();
  const ciclo = novo && antes ? antes.ciclo + 1 : antes?.ciclo ?? 1;
  const anterior = novo && antes ? evolucaoDoBloco(antes, pids, sess) : new Map();
  const semente = E.config().semente ?? novoId('s');
  const base = gerarPlano({ pessoas: pids.map(E.pessoaTreino), modo: E.config().modo ?? 'dupla', semente: novo ? semente : `${semente}${antes ? Date.now() : ''}`, ciclo, anterior, semanas: E.config().semanas ?? 6 });
  return { ...base, nome: `Bloco ${ciclo}`, origem: 'regras', nota: notaDasRegras(base, novo) };
}
function notaDasRegras(p, novo) {
  const dupla = p.modo === 'dupla' ? 'Os principais e acessórios são iguais para os dois; o foco é de cada um.' : '';
  return `${novo ? 'Acessórios novos e principais mantidos onde ainda há evolução.' : 'Montado pelo perfil de vocês.'} ${dupla}`.trim();
}
/** Monta o bloco e, se houver IA, pede a revisão. Sem IA ou com falha, fica o das regras. */
export async function montarBloco({ novo = false, pedido = '', sobre = null } = {}) {
  const base = sobre ?? criarBloco({ novo });
  if (!base) throw new Error('Complete o perfil antes de montar o treino.');
  let plano = base, aviso = '';
  if (temIA()) {
    try {
      const pessoas = base.pessoas.map(E.pessoaTreino);
      const r = await revisarPlano({ plano: base, pessoas, sessoes: E.sessoes(), pedido, ciclo: base.ciclo });
      plano = r.plano;
      if (pedido && !r.feitas) aviso = 'A IA leu o pedido e achou melhor não mudar os exercícios.';
    } catch (e) {
      if (pedido) throw e;
      aviso = `${e.message} O bloco foi montado pelas regras do app.`;
    }
  }
  E.salvarPlano({ ...plano, id: sobre?.id ?? undefined, criado: sobre?.criado }, { semente: E.config().semente ?? novoId('s'), alivioAte: null });
  return aviso;
}

/** De quanto em quanto tempo o treino muda. Vale já para o bloco atual. */
export function mudarSemanas(n) {
  const plano = E.planoAtual();
  if (plano) E.salvarPlano({ ...plano, semanas: n }, { semanas: n }); else E.gravar('config', 'casa', null, { ...E.config(), semanas: n });
}

export function resumoBloco(pid = E.eu()) {
  const plano = E.planoAtual();
  if (!plano || !plano.pessoas.includes(pid)) return null;
  const a = andamento(plano, pid, E.sessoes(pid));
  const alivio = E.config().alivioAte;
  if (alivio && alivio >= hojeISO() && a.fase.id !== 'aliviar') a.fase = { id: 'aliviar', nome: 'Alívio', rir: 2, texto: 'Semana leve pedida por vocês: metade das séries e carga 10% menor.' };
  return a;
}
export function proximoTreino(pids) {
  const plano = E.planoAtual();
  return plano ? proximoDia(plano, pids, E.sessoes()) : null;
}

export function trocarExercicio({ diaId, itemId, pids, novo }) {
  let plano = E.planoAtual();
  for (const pid of pids) plano = trocarNoPlano(plano, diaId, itemId, pid, novo, E.pessoaTreino(pid), E.perfil(pid)?.cautela);
  E.salvarPlano(plano);
}
export function mexerSeries({ diaId, itemId, pid, delta }) {
  const plano = structuredClone(E.planoAtual());
  const x = plano.dias.find((d) => d.id === diaId)?.itens.find((i) => i.id === itemId)?.[pid];
  if (!x) return;
  x.series = limitar(x.series + delta, 1, 6);
  E.salvarPlano(plano);
}
export function tirarItem({ diaId, itemId, pids }) {
  const plano = structuredClone(E.planoAtual());
  const dia = plano.dias.find((d) => d.id === diaId);
  const it = dia.itens.find((i) => i.id === itemId);
  pids.forEach((p) => delete it[p]);
  if (!plano.pessoas.some((p) => it[p])) dia.itens = dia.itens.filter((i) => i !== it);
  E.salvarPlano(plano);
}
export function acrescentarItem({ diaId, ex, pids }) {
  const plano = structuredClone(E.planoAtual());
  const dia = plano.dias.find((d) => d.id === diaId);
  const id = String(Math.max(0, ...dia.itens.map((i) => +i.id || 0)) + 1);
  const it = { id, papel: 'A', padrao: EX[ex].padrao };
  pids.filter((p) => dia.de.includes(p)).forEach((p) => { it[p] = prescrever(ex, 'A', E.pessoaTreino(p), E.perfil(p)?.cautela); });
  dia.itens.push(it);
  E.salvarPlano(plano);
}

// ───────── Cardápio ─────────
export const pessoasDaMesa = () => {
  const l = E.pessoas().map(E.pessoaComida).filter(Boolean);
  const m = E.pessoaComida(E.eu());
  if (!m) return [];
  return E.perfil(E.eu())?.alimentacao?.juntos === false ? [m] : [m, ...l.filter((p) => p.pid !== m.pid)];
};
export async function montarCardapio({ pedido = '' } = {}) {
  const pessoas = pessoasDaMesa();
  if (!pessoas.length) throw new Error('Complete o perfil antes de montar o cardápio.');
  let escolhas = {}, nota = '', aviso = '', origem = 'regras';
  if (temIA()) {
    try { ({ escolhas, nota } = await escolherCardapio({ pessoas, pedido })); origem = 'ia'; } catch (e) {
      if (pedido) throw e;
      aviso = `${e.message} O cardápio foi montado pelas regras do app.`;
    }
  }
  const c = gerarCardapio({ pessoas, semente: Date.now(), escolhas });
  E.salvarCardapio({ ...c, nota, origem, metas: Object.fromEntries(pessoas.map((p) => [p.pid, p.metas.kcal])) });
  E.gravar('compras', 'casa', null, { feitos: {} });
  return aviso;
}
/** Meta mudou: refaz só as porções, mantendo os pratos e as trocas manuais. */
export function reajustarPorcoes() {
  const c = structuredClone(E.cardapioAtual());
  if (!c) return;
  const pessoas = pessoasDaMesa().filter((p) => c.pessoas.includes(p.pid));
  for (const d of c.dias) for (const p of pessoas) ajustarDia(d, p);
  E.salvarCardapio({ ...c, metas: Object.fromEntries(pessoas.map((p) => [p.pid, p.metas.kcal])) });
}

/** Primeira montagem, ou refeita quando alguém ainda não está no treino ou no cardápio. */
export async function montarTudo() {
  const avisos = [];
  if (podeTreino(E.eu())) avisos.push(await montarBloco({}));
  if (pessoasDaMesa().length) avisos.push(await montarCardapio({}));
  return avisos.find(Boolean) ?? '';
}

// ───────── Semana e feedback ─────────
export function dadosDaPessoa(pid) {
  return { pid, perfil: { ...E.perfil(pid), ...E.pessoaTreino(pid) }, metas: E.metas(pid), plano: E.planoAtual()?.pessoas.includes(pid) ? E.planoAtual() : null, sessoes: E.sessoes(pid), medidas: E.medidas(pid), diarios: E.diarios(pid), cardapio: E.cardapioAtual() };
}
const checkinDe = (pid, segunda) => E.ler('checkin', pid, segunda);
/** A semana mais recente que já dá para avaliar: a atual a partir de domingo, senão a anterior. */
export function semanaParaAvaliar() {
  const seg = segundaDe(hojeISO());
  return diasEntre(seg, hojeISO()) >= 6 ? seg : somaDias(seg, -7);
}
export function resumir(pid, segunda = segundaDe(hojeISO())) {
  const d = dadosDaPessoa(pid);
  return resumoSemana({ ...d, checkin: checkinDe(pid, segunda) }, segunda);
}
export function precisaCheckin(pid = E.eu()) {
  const s = semanaParaAvaliar();
  return !checkinDe(pid, s) && E.sessoes(pid).some((x) => x.fim && hojeISO(new Date(x.inicio)) >= s && hojeISO(new Date(x.inicio)) <= somaDias(s, 6));
}
export async function fazerFeedback(pid = E.eu(), segunda = semanaParaAvaliar()) {
  const d = dadosDaPessoa(pid);
  const r = resumoSemana({ ...d, checkin: checkinDe(pid, segunda) }, segunda);
  const ctx = { perfil: { ...E.perfil(pid), treino: E.pessoaTreino(pid) }, metas: d.metas, plano: d.plano };
  const f = { segunda, origem: 'regras', criado: Date.now(), texto: textoRegras(r, d.metas), sugestoes: sugestoes(r, { perfil: E.pessoaTreino(pid), metas: d.metas, plano: d.plano }), decisoes: {} };
  let aviso = '';
  if (temIA()) {
    try { f.ia = await gerarFeedback(r, ctx); f.origem = 'ia'; } catch (e) { aviso = `${e.message} O feedback saiu pelas regras do app.`; }
  }
  E.gravar('feedback', pid, segunda, f);
  return aviso;
}
/** Texto e ajustes prontos para mostrar, já conferidos. */
export function lerFeedback(pid, f) {
  if (!f) return null;
  const ia = f.ia ? conferirFeedback(f.ia, { perfil: { ...E.perfil(pid), treino: E.pessoaTreino(pid) }, metas: E.metas(pid), plano: E.planoAtual(), pid }) : null;
  const t = ia ?? { abertura: '', ...f.texto };
  // Dor, bloco terminado e adesão são decididos por regra mesmo quando a IA escreve o texto
  const fixos = (f.sugestoes ?? []).filter((s) => ['bloco', 'dias'].includes(s.tipo) || (s.tipo === 'troca' && /dor/.test(s.motivo)));
  const chave = (a) => [a.tipo, a.de, a.musculo].filter(Boolean).join(':');
  const l = ia ? [...fixos, ...ia.ajustes.filter((a) => !fixos.some((x) => chave(x) === chave(a)))] : f.sugestoes ?? [];
  return { ...t, ajustes: l.map((a) => ({ ...a, chave: chave(a) + (a.delta ?? '') })) };
}
export const ultimoFeedback = (pid) => E.listarDocs('feedback', pid).map((d) => d.dados).sort((a, b) => b.segunda.localeCompare(a.segunda))[0] ?? null;

/** Deixa a semana pronta para o servidor fechar no domingo, mesmo com o app fechado. */
export function prepararResumo(pid = E.eu()) {
  if (!E.pref('conexao') || !E.perfil(pid)?.pronto || E.corpo(pid)?.semSaude !== false) return;
  const segunda = segundaDe(hojeISO());
  const d = dadosDaPessoa(pid);
  const r = resumoSemana({ ...d, checkin: checkinDe(pid, segunda) }, segunda);
  if (!r.treinos.feitos && !r.comida.dias) return;
  const ctx = { perfil: { ...E.perfil(pid), treino: E.pessoaTreino(pid) }, metas: d.metas, plano: d.plano };
  const novo = { segunda, regras: textoRegras(r, d.metas), sugestoes: sugestoes(r, { perfil: E.pessoaTreino(pid), metas: d.metas, plano: d.plano }), pedido: pedidoFeedback(r, ctx) };
  if (JSON.stringify(E.ler('resumo', pid)) !== JSON.stringify(novo)) E.gravar('resumo', pid, null, novo);
}

// ───────── Aplicar um ajuste aprovado ─────────
export function aplicarAjuste(pid, a) {
  if (a.tipo === 'kcal') {
    E.mudar('perfil', pid, null, (p) => ({ ...p, treino: { ...p.treino }, ajusteKcal: limitar((p.ajusteKcal ?? 0) + a.delta, -400, 500) }));
    E.publicarMetas(pid);
    reajustarPorcoes();
    return `Meta agora em ${E.metas(pid).kcal} kcal. As porções foram refeitas.`;
  }
  if (a.tipo === 'troca') {
    const plano = structuredClone(E.planoAtual());
    let n = 0;
    for (const d of plano.dias) for (const it of d.itens) {
      if (it[pid]?.ex !== a.de || d.itens.some((o) => o[pid]?.ex === a.para)) continue;
      it[pid] = { ...prescrever(a.para, it.papel === 'P' ? 'P' : 'A', E.pessoaTreino(pid), E.perfil(pid)?.cautela), series: it[pid].series };
      n++;
    }
    if (n) E.salvarPlano(plano);
    return n ? `${nomeEx(a.para)} entrou no lugar.` : 'Esse exercício já saiu do plano.';
  }
  if (a.tipo === 'series') {
    const plano = structuredClone(E.planoAtual());
    let feitos = 0;
    for (const d of plano.dias) {
      const it = d.itens.find((i) => i[pid] && EX[i[pid].ex]?.prim.includes(a.musculo) && i[pid].series + a.delta >= 2 && i[pid].series + a.delta <= 5);
      if (it) { it[pid].series += a.delta; feitos++; }
    }
    if (feitos) E.salvarPlano(plano);
    return `${MUSCULOS[a.musculo]}: ${a.delta > 0 ? 'mais' : 'menos'} uma série em ${feitos} ${feitos === 1 ? 'treino' : 'treinos'}.`;
  }
  if (a.tipo === 'alivio') {
    E.gravar('config', 'casa', null, { ...E.config(), alivioAte: somaDias(hojeISO(), 7) });
    return 'Semana de alívio ligada por 7 dias.';
  }
  if (a.tipo === 'dias') {
    E.mudar('perfil', pid, null, (p) => ({ ...p, treino: { ...p.treino, dias: a.para } }));
    E.publicarMetas(pid);
    return 'Perfil atualizado. Gere o bloco de novo na aba Treino para usar a divisão menor.';
  }
  return '';
}
