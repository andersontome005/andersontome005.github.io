// Ações do app: juntam os dados guardados com os motores de treino, comida, análise e IA.

import * as E from './estado.js';
import { gerarPlano, proximoDia, andamento, prescrever, trocarNoPlano, diasDe } from './motor/treino.js';
import { gerarCardapio, ajustarDia, permitido } from './motor/nutricao.js';
import { resumoSemana, sugestoes, textoRegras, evolucaoDoBloco } from './motor/analise.js';
import { revisarPlano, escolherCardapio, pedidoFeedback, gerarFeedback, conferirFeedback, temIA } from './ia.js';
import { EX, MUSCULOS, nomeEx } from './dados/exercicios.js';
import { AL } from './dados/alimentos.js';
import { hojeISO, segundaDe, somaDias, novoId, limitar, diasEntre } from './motor/base.js';

// ───────── Quem entra no plano ─────────
export const podeTreino = (pid) => { const p = E.perfil(pid); return !!p?.pronto && (p.treinoOk ?? 'ok') === 'ok'; };
export const pessoasDoTreino = () => E.PESSOAS.filter(podeTreino);

// ───────── Bloco de treino ─────────
/** manter: o perfil mudou no meio do bloco, então os exercícios que já estão nele têm preferência. */
export function criarBloco({ novo = false, manter = false } = {}) {
  const pids = pessoasDoTreino();
  if (!pids.length) return null;
  const antes = E.planoAtual();
  const sess = E.sessoes();
  const ciclo = novo && antes ? antes.ciclo + 1 : antes?.ciclo ?? 1;
  const anterior = novo && antes ? evolucaoDoBloco(antes, pids, sess) : new Map();
  const semente = E.config().semente ?? novoId('s');
  const noBloco = (pid) => (manter && antes ? antes.dias.flatMap((d) => d.itens.map((i) => i[pid]?.ex)).filter(Boolean) : []);
  const pessoas = pids.map((pid) => { const p = E.pessoaTreino(pid); return { ...p, favoritos: [...p.favoritos, ...noBloco(pid)] }; });
  const base = gerarPlano({ pessoas, modo: E.config().modo ?? 'dupla', semente: novo ? semente : `${semente}${antes ? Date.now() : ''}`, ciclo, anterior, semanas: E.config().semanas ?? 6 });
  return { ...base, nome: `Bloco ${ciclo}`, origem: 'regras', nota: notaDasRegras(base, novo, manter && !!antes), feitoPara: retratosTreino(pids) };
}
function notaDasRegras(p, novo, manteve) {
  const dupla = p.modo === 'dupla' ? 'Os principais e acessórios são iguais para os dois; o foco é de cada um.' : '';
  return `${novo ? 'Acessórios novos e principais mantidos onde ainda há evolução.' : manteve ? 'Refeito com o perfil novo. O que já estava no bloco ficou onde coube.' : 'Montado pelo perfil de vocês.'} ${dupla}`.trim();
}
/** Monta o bloco e, se houver IA, pede a revisão. Sem IA ou com falha, fica o das regras. */
export async function montarBloco({ novo = false, manter = false, pedido = '', sobre = null } = {}) {
  const base = sobre ?? criarBloco({ novo, manter });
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
  E.salvarCardapio({ ...c, nota, origem, metas: Object.fromEntries(pessoas.map((p) => [p.pid, p.metas.kcal])), feitoPara: retratosComida(pessoas) });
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

/** A meta de hoje se afastou da que o cardápio usou. */
export function metaMudou(pid = E.eu()) {
  const antes = E.cardapioAtual()?.metas?.[pid], m = E.metas(pid);
  return !!antes && !!m && !m.bloqueado && Math.abs(antes - m.kcal) > 60;
}

// ───────── Perfil que mudou depois da montagem ─────────
// Treino e cardápio guardam um retrato do perfil usado. Quando ele deixa de bater, as telas avisam até a pessoa decidir.
const junta = (l) => [...(l ?? [])].sort().join();
function retratoTreino(pid) {
  const p = E.pessoaTreino(pid);
  return { dias: limitar(p.dias ?? 3, 2, 6), minutos: p.minutos ?? 60, cardio: p.cardio ?? 0, aparelhos: junta(p.equip), experiencia: p.experiencia ?? 1, objetivo: p.objetivo ?? '', prioridades: junta(p.prioridades), articulacoes: junta(p.articulacoes), cautela: !!p.cautela, obs: (p.obsTreino ?? '').trim() };
}
const retratosTreino = (pids) => ({ modo: E.config().modo ?? 'dupla', ...Object.fromEntries(pids.map((p) => [p, retratoTreino(p)])) });
const retratoComida = (a) => ({ refeicoes: a.refeicoes ?? 5, estilo: a.estilo ?? 'tudo', restricoes: junta(a.restricoes), naoCome: junta(a.naoCome), suplemento: !!a.suplemento, juntos: a.juntos !== false, marmita: !!a.marmita, obs: (a.obs ?? '').trim() });
const retratosComida = (pessoas) => Object.fromEntries(pessoas.map((p) => [p.pid, retratoComida(p.alimentacao)]));
// A observação livre só muda alguma coisa quando a IA lê
const diferencas = (antes, agora) => Object.keys(agora).filter((k) => agora[k] !== antes[k] && (k !== 'obs' || temIA()));

/** O que mudou no perfil de quem está no bloco. Nulo enquanto o bloco acompanha. */
export function treinoDefasado() {
  const plano = E.planoAtual();
  if (!plano || !pessoasDoTreino().length) return null;
  const quem = [];
  for (const pid of plano.pessoas) {
    // Uma resposta nova em Saúde pode tirar a pessoa do treino
    if (!podeTreino(pid)) { quem.push({ pid, saiu: true, campos: [] }); continue; }
    const agora = retratoTreino(pid), antes = plano.feitoPara?.[pid], tem = diasDe(plano, pid).length;
    // Bloco montado antes de existir o retrato: dele só dá para conferir os dias
    const campos = antes ? diferencas(antes, agora) : tem !== agora.dias ? ['dias'] : [];
    if (campos.length) quem.push({ pid, campos, tem, pede: agora.dias });
  }
  const modo = E.config().modo ?? 'dupla';
  const outroModo = plano.pessoas.length > 1 && modo !== (plano.feitoPara?.modo ?? plano.modo) ? modo : null;
  return quem.length || outroModo ? { quem, modo: outroModo } : null;
}
/** O mesmo para o cardápio. fora: alimentos do cardápio que o perfil atual não aceita. */
export function cardapioDefasado() {
  const c = E.cardapioAtual();
  if (!c) return null;
  const quem = [];
  for (const { pid, alimentacao: a } of pessoasDaMesa().filter((p) => c.pessoas.includes(p.pid))) {
    const refs = c.dias.map((d) => Object.values(d.refeicoes).filter((r) => r.itens.some((i) => i[pid])));
    const fora = [...new Set(refs.flat().flatMap((r) => r.itens.map((i) => i[pid]?.al)))].filter((al) => al && !permitido(al, a)).map((al) => AL[al]?.nome ?? al);
    const agora = retratoComida(a), antes = c.feitoPara?.[pid], tem = Math.max(...refs.map((r) => r.length));
    const campos = antes ? diferencas(antes, agora) : tem !== agora.refeicoes ? ['refeicoes'] : [];
    if (fora.length || campos.length) quem.push({ pid, campos, fora, tem, pede: agora.refeicoes });
  }
  return quem.length ? { quem } : null;
}
/** A pessoa preferiu ficar com o que já estava montado. */
export const manterBloco = () => { const p = E.planoAtual(); E.salvarPlano({ ...p, feitoPara: retratosTreino(p.pessoas) }); };
export const manterCardapio = () => { const c = E.cardapioAtual(); E.salvarCardapio({ ...c, feitoPara: retratosComida(pessoasDaMesa().filter((p) => c.pessoas.includes(p.pid))) }); };
/** Refaz o que ficou para trás. Sem cardápio novo, só as porções acompanham a meta. */
export async function atualizarPeloPerfil({ treino, comida }) {
  const avisos = [];
  if (treino) avisos.push(await montarBloco({ manter: true }));
  if (comida) avisos.push(await montarCardapio({}));
  else if (metaMudou()) reajustarPorcoes();
  return avisos.find(Boolean) ?? '';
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
    return 'Perfil atualizado. Na aba Treino, toque em Refazer o treino para usar a divisão menor.';
  }
  return '';
}
