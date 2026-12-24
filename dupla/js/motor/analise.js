// Análise: resumo da semana, tendência de peso, sinais de ajuste e textos de feedback por regra.

import { EX, MUSCULOS, contribuicao, nomeEx } from '../dados/exercicios.js';
import { historico, tendencia, umaRM, faixaVolume, diasDe, andamento, variacoes } from './treino.js';
import { soma, media, num, hojeISO, segundaDe, somaDias, diasEntre, limitar, listar, plural } from './base.js';
import { totalRefeicao, totalDia, somar, macros, zero } from './nutricao.js';

const iso = (ms) => hojeISO(new Date(ms));

// ───────── Sessões ─────────
export const seriesValidas = (it) => (it.series ?? []).filter((s) => s.ok && !s.aq);
export const tonelagem = (s) => soma(s.itens, (i) => (['barra', 'halter', 'halter1', 'maquina', 'polia'].includes(EX[i.ex]?.carga)
  ? soma(seriesValidas(i), (x) => (x.kg ?? 0) * (x.reps ?? 0) * (EX[i.ex].carga === 'halter' ? 2 : 1)) : 0));

export function volumeFeito(sessoes) {
  const v = Object.fromEntries(Object.keys(MUSCULOS).map((m) => [m, 0]));
  for (const s of sessoes) for (const it of s.itens) {
    const n = seriesValidas(it).length;
    for (const [m, k] of Object.entries(contribuicao(it.ex))) v[m] += k * n;
  }
  return v;
}

const registradas = (s) => soma(s.itens ?? [], (i) => (i.series ?? []).filter((x) => x.ok).length);
/** Se os dois celulares registraram o mesmo treino, vale o registro com mais séries. Devolve da mais recente para a mais antiga. */
export function semRepetidas(sessoes) {
  const r = [], onde = new Map();
  for (const s of [...sessoes].sort((a, b) => a.inicio - b.inicio)) {
    const k = `${s.pid}/${s.plano}/${s.dia}`, i = onde.get(k);
    if (i != null && s.inicio < (r[i].fim ?? 0)) { if (registradas(s) > registradas(r[i])) r[i] = s; continue; }
    onde.set(k, r.length);
    r.push(s);
  }
  return r.sort((a, b) => b.inicio - a.inicio);
}

/** Recordes de uma sessão em relação a tudo que veio antes dela. */
export function recordes(sessao, sessoes) {
  const antes = sessoes.filter((s) => s.pid === sessao.pid && s.fim && s.inicio < sessao.inicio);
  const r = [];
  for (const it of sessao.itens) {
    const e = EX[it.ex];
    if (!e || e.inverso || ['cardio', 'tempo', 'elastico'].includes(e.carga)) continue;
    const agora = Math.max(0, ...seriesValidas(it).map((s) => umaRM(s.kg, s.reps, 0)));
    const h = historico(it.ex, sessao.pid, antes);
    if (!agora || !h.length) continue;
    const melhor = Math.max(...h.flatMap((x) => x.series.map((s) => umaRM(s.kg, s.reps, 0))));
    if (agora > melhor * 1.001) r.push({ ex: it.ex, de: melhor, para: agora });
  }
  return r;
}

// ───────── Peso ─────────
/** Reta dos últimos 28 dias. Precisa de 4 pesagens em pelo menos 10 dias. */
export function tendenciaPeso(medidas, hoje = hojeISO()) {
  const l = medidas.filter((m) => m.peso && diasEntre(m.data, hoje) <= 28 && diasEntre(m.data, hoje) >= 0).sort((a, b) => a.data.localeCompare(b.data));
  if (!l.length) return null;
  const x = l.map((m) => diasEntre(l[0].data, m.data)), y = l.map((m) => m.peso);
  const atual = media(y.slice(-3));
  if (l.length < 4 || x.at(-1) < 10) return { atual, porSemana: null, pct: null, n: l.length };
  const mx = media(x), my = media(y);
  const b = soma(x.map((v, i) => (v - mx) * (y[i] - my))) / soma(x.map((v) => (v - mx) ** 2));
  return { atual, porSemana: b * 7, pct: (b * 7 * 100) / my, n: l.length };
}
/** Ritmo semanal de peso que combina com o objetivo, em % do peso. */
export const RITMO = { emagrecer: [-1.0, -0.4], recomposicao: [-0.6, 0.1], hipertrofia: [0.15, 0.5], forca: [-0.1, 0.5], saude: [-0.3, 0.3] };

// ───────── Alimentação ─────────
export function consumoDia(diario, cardapio, pid, data) {
  const d = diario?.[data] ?? diario;
  if (!d) return { ...zero(), refeicoes: 0 };
  const dia = cardapio?.dias?.[(new Date(`${data}T12:00`).getDay() + 6) % 7];
  const partes = [];
  let n = 0;
  for (const [r, x] of Object.entries(d.refeicoes ?? {})) {
    if (!x?.feito) continue;
    n++;
    partes.push(x.itens ? somar(x.itens.map((i) => macros(i.al, i.g))) : totalRefeicao(dia?.refeicoes?.[r], pid));
  }
  for (const e of d.extras ?? []) partes.push(e.al ? macros(e.al, e.g) : { kcal: e.kcal, p: e.p, c: e.c, g: e.g, f: 0 });
  return { ...somar(partes), refeicoes: n };
}

// ───────── Resumo da semana ─────────
/**
 * Tudo que o feedback usa, já calculado. `dados` traz os documentos da pessoa:
 * { pid, perfil, metas, plano, sessoes, medidas, diarios (por data), cardapio, checkin }
 */
export function resumoSemana(dados, segunda = segundaDe(hojeISO())) {
  const { pid, perfil, metas, plano, sessoes, medidas = [], diarios = {}, cardapio, checkin } = dados;
  const fim = somaDias(segunda, 6);
  const dentro = (ms) => { const d = iso(ms); return d >= segunda && d <= fim; };
  const minhas = sessoes.filter((s) => s.pid === pid && s.fim);
  const semana = minhas.filter((s) => dentro(s.inicio)).sort((a, b) => a.inicio - b.inicio);
  const previstas = plano ? diasDe(plano, pid).length : perfil.dias ?? 0;
  const vol = volumeFeito(semana);
  const alvo = Object.fromEntries(Object.keys(MUSCULOS).map((m) => [m, faixaVolume(m, perfil)]));
  const recs = semana.flatMap((s) => recordes(s, minhas));
  const melhores = Object.values(Object.fromEntries(recs.sort((a, b) => a.para - b.para).map((r) => [r.ex, r])));
  const esforcos = semana.map((s) => s.esforco).filter(Boolean);
  const dores = {};
  for (const s of semana) for (const it of s.itens) if (it.dor >= 1) dores[it.ex] = Math.max(dores[it.ex] ?? 0, it.dor);

  // Exercícios do bloco parados há três sessões ou mais
  const parados = plano ? [...new Set(diasDe(plano, pid).flatMap((d) => d.itens.map((i) => i[pid]?.ex).filter(Boolean)))]
    .filter((ex) => tendencia(historico(ex, pid, minhas.filter((s) => iso(s.inicio) <= fim && iso(s.inicio) >= somaDias(segunda, -35)))).situacao === 'parado') : [];

  const datas = Array.from({ length: 7 }, (_, i) => somaDias(segunda, i));
  const comRegistro = datas.filter((d) => Object.values(diarios[d]?.refeicoes ?? {}).some((r) => r.feito) || diarios[d]?.extras?.length);
  const consumo = comRegistro.map((d) => consumoDia(diarios[d], cardapio, pid, d));
  const refeicoesDia = perfil.alimentacao?.refeicoes ?? 5;

  return {
    pid, segunda, fim,
    treinos: { feitos: semana.length, previstos: previstas, minutos: Math.round(soma(semana, (s) => (s.fim - s.inicio) / 60000)), series: soma(semana, (s) => soma(s.itens, (i) => seriesValidas(i).length)), tonelagem: Math.round(soma(semana, tonelagem)) },
    volume: vol, alvo, recordes: melhores, parados, dores,
    esforco: media(esforcos),
    peso: tendenciaPeso(medidas, fim < hojeISO() ? fim : hojeISO()),
    comida: { dias: comRegistro.length, adesao: comRegistro.length ? soma(consumo, (c) => c.refeicoes) / (comRegistro.length * refeicoesDia) : null, kcal: media(consumo.map((c) => c.kcal)), p: media(consumo.map((c) => c.p)), metaKcal: metas?.kcal ?? null, metaP: metas?.p ?? null },
    checkin: checkin ?? null,
    bloco: plano ? andamento(plano, pid, minhas) : null,
    objetivo: perfil.objetivo,
  };
}

// ───────── Ajustes de protocolo ─────────
/**
 * Lista de mudanças que a pessoa aprova uma a uma:
 * kcal {delta} · series {musculo, delta} · troca {de, para} · alivio · bloco · dias {para}
 */
export function sugestoes(r, { perfil, metas, plano }) {
  const l = [];
  const semNumeros = metas?.semNumeros || metas?.bloqueado;
  const c = r.checkin;

  if (r.bloco?.terminou) {
    l.push({ tipo: 'bloco', titulo: 'Começar um bloco novo', motivo: `Vocês fecharam as ${r.bloco.semanas} semanas. O próximo troca os acessórios e mantém os principais que ainda evoluem.` });
  }

  // Peso contra o objetivo
  const ritmo = RITMO[metas?.objetivo ?? r.objetivo];
  if (!semNumeros && r.peso?.pct != null && ritmo) {
    const [min, max] = ritmo;
    const seguiu = r.comida.adesao == null || r.comida.adesao >= 0.7;
    const kg = `${r.peso.porSemana > 0 ? '+' : ''}${num(r.peso.porSemana, 2)} kg por semana`;
    if (r.peso.pct > max && seguiu) l.push({ tipo: 'kcal', delta: -120, titulo: 'Baixar 120 kcal por dia', motivo: `Seu peso anda ${kg}, acima do ritmo do seu objetivo.` });
    else if (r.peso.pct > max && !seguiu) l.push({ tipo: 'aviso', titulo: 'Manter a meta de calorias', motivo: `O peso anda ${kg}, mas só ${num(r.comida.adesao * 100)}% das refeições seguiram o plano. Antes de mexer na meta, tente uma semana mais regular.` });
    else if (r.peso.pct < min) l.push({ tipo: 'kcal', delta: 120, titulo: 'Subir 120 kcal por dia', motivo: `Seu peso anda ${kg}, abaixo do ritmo do seu objetivo.` });
  }
  if (!semNumeros && r.comida.p != null && r.comida.metaP && r.comida.dias >= 3 && r.comida.p < 0.8 * r.comida.metaP) {
    l.push({ tipo: 'aviso', titulo: 'Reforçar a proteína', motivo: `Média de ${num(r.comida.p)} g por dia para uma meta de ${num(r.comida.metaP)} g. Um ovo tem 7 g; 100 g de frango, 32 g.` });
  }

  // Dor manda trocar
  for (const [ex, dor] of Object.entries(r.dores)) {
    if (dor < 2) continue;
    const art = EX[ex]?.poupar?.[0];
    const op = variacoes(ex, perfil, { articulacao: art })[0];
    if (op) l.push({ tipo: 'troca', de: ex, para: op.ex, titulo: `Trocar ${nomeEx(ex).toLowerCase()}`, motivo: `Você marcou dor nesse exercício. ${nomeEx(op.ex)} trabalha a mesma região. Se a dor continuar, procure avaliação.` });
  }

  // Cansaço
  const cansado = (r.esforco ?? 0) >= 9 || (c && (c.sono <= 2 || c.energia <= 2) && c.dorMuscular >= 4);
  if (cansado && r.bloco && r.bloco.fase.id !== 'aliviar') {
    l.push({ tipo: 'alivio', titulo: 'Fazer uma semana de alívio agora', motivo: 'Esforço alto com sono, energia ou recuperação ruins. Metade das séries por uma semana costuma resolver.' });
  } else {
    // Platô com recuperação boa
    for (const ex of r.parados.slice(0, 2)) {
      if (l.some((x) => x.de === ex)) continue;
      const op = variacoes(ex, perfil)[0];
      if (op) l.push({ tipo: 'troca', de: ex, para: op.ex, titulo: `Variar ${nomeEx(ex).toLowerCase()}`, motivo: `Três treinos sem subir carga ou repetições. ${nomeEx(op.ex)} mantém o estímulo com outro ângulo.` });
    }
    const prio = (perfil.prioridades ?? []).find((m) => r.volume[m] >= r.alvo[m][0] * 0.8 && r.volume[m] < r.alvo[m][1]);
    if (prio && r.treinos.feitos >= r.treinos.previstos && r.treinos.previstos > 0 && (r.esforco ?? 7) <= 7.5 && !r.parados.length) {
      l.push({ tipo: 'series', musculo: prio, delta: 1, titulo: `Mais uma série por treino de ${MUSCULOS[prio].toLowerCase()}`, motivo: 'É sua prioridade, você completou a semana e o esforço ficou confortável.' });
    }
  }
  if (r.treinos.previstos >= 3 && r.treinos.feitos <= r.treinos.previstos / 2 && diasEntre(r.segunda, hojeISO()) >= 6) {
    l.push({ tipo: 'dias', para: Math.max(2, r.treinos.previstos - 1), titulo: `Planejar ${Math.max(2, r.treinos.previstos - 1)} treinos por semana`, motivo: `Saíram ${r.treinos.feitos} de ${r.treinos.previstos}. Um plano menor e completo rende mais que um maior pela metade.` });
  }
  return l;
}

// ───────── Texto por regra (vale quando não há IA) ─────────
export function textoRegras(r, metas) {
  const t = r.treinos;
  const bom = [], olho = [];
  if (t.feitos >= t.previstos && t.previstos) bom.push(`Semana completa: ${plural(t.feitos, 'treino', 'treinos')}, ${plural(t.series, 'série', 'séries')} e ${num(t.minutos)} minutos.`);
  else if (t.feitos) bom.push(`${plural(t.feitos, 'treino feito', 'treinos feitos')} de ${t.previstos}, com ${plural(t.series, 'série', 'séries')}.`);
  if (r.recordes.length) bom.push(`Marca nova em ${listar(r.recordes.slice(0, 3).map((x) => nomeEx(x.ex).toLowerCase()))}.`);
  if (r.comida.adesao != null && r.comida.adesao >= 0.8) bom.push(`Você seguiu ${num(r.comida.adesao * 100)}% das refeições nos dias registrados.`);

  if (!t.feitos) olho.push('Nenhum treino registrado. Se a semana apertou, comece pela sessão mais curta.');
  const falta = Object.keys(r.volume).filter((m) => t.feitos >= t.previstos && t.previstos && r.volume[m] < r.alvo[m][0] * 0.6 && r.alvo[m][0] >= 6);
  if (falta.length) olho.push(`Pouco volume em ${listar(falta.slice(0, 3).map((m) => MUSCULOS[m].toLowerCase()))}.`);
  if (r.parados.length) olho.push(`Sem evolução nas últimas sessões: ${listar(r.parados.slice(0, 2).map((x) => nomeEx(x).toLowerCase()))}.`);
  if (r.checkin?.sono <= 2) olho.push('O sono foi curto. Ele pesa mais na recuperação do que qualquer ajuste de treino.');
  if (!metas?.semNumeros && r.peso?.porSemana != null) {
    const p = r.peso.porSemana;
    const [min, max] = RITMO[metas?.objetivo ?? r.objetivo] ?? RITMO.saude;
    const noRitmo = r.peso.pct >= min && r.peso.pct <= max;
    const anda = Math.abs(p) < 0.1 ? 'Peso estável' : `Peso ${p > 0 ? 'subindo' : 'caindo'} ${num(Math.abs(p), 2)} kg por semana`;
    (noRitmo ? bom : olho).push(`${anda}, ${noRitmo ? 'no ritmo do seu objetivo' : 'fora do ritmo do seu objetivo'}.`);
  }
  if (r.comida.dias && r.comida.dias < 3) olho.push('Poucos dias de comida registrados: com três ou mais, dá para ajustar a meta com segurança.');
  const fase = r.bloco?.fase;
  const proxima = r.bloco?.terminou ? 'O bloco acabou. Gere o próximo antes do próximo treino.'
    : fase ? `Você está na semana ${r.bloco.semana} de ${r.bloco.semanas}, fase de ${fase.nome.toLowerCase()}. ${fase.texto}` : 'Monte o primeiro bloco para começar.';
  return { bom, olho, proxima };
}

/** Fechamento do bloco: o que foi feito e a melhor série do primeiro e do último treino de cada exercício principal. */
export function balancoDoBloco(plano, pid, sessoes) {
  const s = sessoes.filter((x) => x.pid === pid && x.plano === plano.id && x.fim);
  const forca = (x) => umaRM(x.kg, x.reps, 0) || x.reps;
  const melhor = (h) => h.series.reduce((a, b) => (forca(b) > forca(a) ? b : a));
  const exs = [...new Set(diasDe(plano, pid).flatMap((d) => d.itens.filter((i) => i.papel === 'P').map((i) => i[pid]?.ex).filter(Boolean)))];
  const linhas = exs.filter((ex) => !EX[ex]?.inverso).map((ex) => {
    const h = historico(ex, pid, s).filter((x) => !x.aliviar);
    return h.length > 1 ? { ex, de: melhor(h.at(-1)), para: melhor(h[0]) } : null;
  }).filter(Boolean).sort((a, b) => forca(b.para) / forca(b.de) - forca(a.para) / forca(a.de));
  return { treinos: s.length, previstos: andamento(plano, pid, s).total, series: soma(s, (x) => soma(x.itens, (i) => seriesValidas(i).length)), linhas };
}

/** Mapa de evolução usado para montar o bloco seguinte. */
export function evolucaoDoBloco(plano, pids, sessoes) {
  const m = new Map();
  for (const pid of pids) for (const d of plano.dias) for (const it of d.itens) {
    const ex = it[pid]?.ex;
    if (!ex) continue;
    const s = tendencia(historico(ex, pid, sessoes.filter((x) => x.plano === plano.id))).situacao;
    if (s === 'parado' || !m.has(ex)) m.set(ex, s === 'parado' ? 'parado' : 'evoluindo');
  }
  return m;
}

export { totalDia, limitar };
