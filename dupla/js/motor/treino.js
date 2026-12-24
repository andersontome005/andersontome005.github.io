// Motor de treino: monta o bloco da dupla, define a semana, sugere cargas e variações.
// Parâmetros e referências estão em motor/evidencia.js.

import { EX, EXERCICIOS, MUSCULOS, contribuicao } from '../dados/exercicios.js';
import { sorteio, limitar, multiplo, soma } from './base.js';

export const OBJETIVOS = {
  hipertrofia: 'Ganhar massa muscular',
  recomposicao: 'Definir: menos gordura, mais músculo',
  emagrecer: 'Perder peso',
  forca: 'Ganhar força',
  saude: 'Saúde e disposição',
};
export const EXPERIENCIAS = {
  1: 'Começando ou voltando (menos de 6 meses)',
  2: 'Treino há 6 meses a 2 anos',
  3: 'Treino há mais de 2 anos',
};

// ───────── Divisões da semana ─────────
// P = principal, A = acessório, F = foco individual (cada um escolhe pela prioridade do perfil)
const CORPO_A = ['Corpo todo A', 'todo', ['agachar P', 'empurrar_h P', 'puxar_h P', 'flexora A', 'ombro_lat A', 'F', 'core A', 'biceps A']];
const CORPO_B = ['Corpo todo B', 'todo', ['dobradica P', 'puxar_v P', 'empurrar_v P', 'extensora A', 'peito_iso A', 'F', 'panturrilha A', 'triceps A']];
const CORPO_C = ['Corpo todo C', 'todo', ['gluteo P', 'empurrar_h P', 'puxar_h P', 'agachar A', 'ombro_post A', 'F', 'core A', 'triceps A']];
const SUP_A = ['Superior A', 'sup', ['empurrar_h P', 'puxar_v P', 'empurrar_v P', 'puxar_h A', 'ombro_lat A', 'F', 'triceps A', 'biceps A']];
const SUP_B = ['Superior B', 'sup', ['puxar_h P', 'empurrar_h P', 'puxar_v A', 'peito_iso A', 'ombro_post A', 'F', 'biceps A', 'triceps A']];
const INF_A = ['Inferior A', 'inf', ['agachar P', 'dobradica P', 'extensora A', 'flexora A', 'F', 'panturrilha A', 'core A', 'gluteo A']];
const INF_B = ['Inferior B', 'inf', ['gluteo P', 'agachar P', 'flexora A', 'extensora A', 'F', 'panturrilha A', 'core A', 'adutor A']];
const EMP_A = ['Empurrar A', 'sup', ['empurrar_h P', 'empurrar_v P', 'peito_iso A', 'ombro_lat A', 'F', 'triceps A', 'core A', 'triceps A']];
const PUX_A = ['Puxar A', 'sup', ['puxar_v P', 'puxar_h P', 'puxar_h A', 'ombro_post A', 'F', 'biceps A', 'biceps A', 'core A']];
const EMP_B = ['Empurrar B', 'sup', ['empurrar_h P', 'empurrar_v P', 'ombro_lat A', 'triceps A', 'F', 'peito_iso A', 'core A', 'triceps A']];
const PUX_B = ['Puxar B', 'sup', ['puxar_h P', 'puxar_v P', 'biceps A', 'ombro_post A', 'F', 'puxar_v A', 'core A', 'biceps A']];

export const DIVISOES = {
  2: [CORPO_A, CORPO_B],
  3: [CORPO_A, CORPO_B, CORPO_C],
  4: [SUP_A, INF_A, SUP_B, INF_B],
  5: [SUP_A, INF_A, EMP_B, PUX_B, INF_B],
  6: [EMP_A, PUX_A, INF_A, EMP_B, PUX_B, INF_B],
};

// Padrões que treinam cada prioridade, na ordem de escolha
const FOCO = {
  gluteos: ['gluteo', 'dobradica'], quadriceps: ['extensora', 'agachar'], posterior: ['flexora', 'dobradica'],
  panturrilhas: ['panturrilha'], peito: ['peito_iso', 'empurrar_h'], costas: ['puxar_h', 'puxar_v'],
  ombros: ['ombro_lat', 'ombro_post'], biceps: ['biceps'], triceps: ['triceps'], abdomen: ['core'],
};
const REGIAO = {
  gluteos: 'inf', quadriceps: 'inf', posterior: 'inf', panturrilhas: 'inf',
  peito: 'sup', costas: 'sup', ombros: 'sup', biceps: 'sup', triceps: 'sup', abdomen: 'ambos',
};
const FOCO_PADRAO = { sup: ['biceps', 'triceps', 'ombro_lat'], inf: ['adutor', 'gluteo'], todo: ['panturrilha', 'biceps', 'gluteo'] };
// Uma vez por sessão basta
const UNICOS = new Set(['panturrilha', 'core', 'adutor']);

// ───────── Séries, repetições e descanso ─────────
const FAIXAS = {
  hipertrofia: { P: [6, 10], A: [10, 15], desc: { P: 120, A: 75 } },
  recomposicao: { P: [8, 12], A: [10, 15], desc: { P: 90, A: 75 } },
  emagrecer: { P: [8, 12], A: [10, 15], desc: { P: 90, A: 60 } },
  forca: { P: [3, 6], A: [8, 12], desc: { P: 180, A: 90 } },
  saude: { P: [8, 12], A: [10, 15], desc: { P: 90, A: 60 } },
};

export function prescrever(exId, papel, perfil, cautela = false) {
  const e = EX[exId];
  const exp = perfil.experiencia ?? 1;
  const f = FAIXAS[perfil.objetivo] ?? FAIXAS.saude;
  if (e.carga === 'cardio') return { ex: exId, series: 1, min: perfil.cardio || 15, max: perfil.cardio || 15, rir: null, desc: 0 };
  let [min, max] = f[papel];
  // Iniciante ou com condição de saúde: nada de repetições muito baixas
  if ((exp === 1 || cautela) && papel === 'P') [min, max] = [8, 12];
  if (e.nivel === 1 && papel === 'P' && perfil.objetivo === 'forca' && exp > 1) [min, max] = [5, 8];
  if (e.carga === 'corpo' && !e.principal) [min, max] = [10, 20];
  if (e.carga === 'elastico') [min, max] = [12, 20];
  if (e.carga === 'tempo') [min, max] = [20, 45];
  if (e.padrao === 'panturrilha' && min < 10) [min, max] = [10, 15];
  if (e.padrao === 'core' && e.carga !== 'tempo') [min, max] = [10, 15];
  let series = papel === 'P' ? 3 : exp === 1 ? 2 : 3;
  if (papel === 'P' && (exp === 3 || perfil.objetivo === 'forca') && exp > 1) series = 4;
  if (perfil.objetivo === 'saude' && papel === 'A') series = 2;
  const rir = cautela ? 4 : exp === 1 ? 3 : 2;
  return { ex: exId, series, min, max, rir, desc: f.desc[papel] };
}

// ───────── Que exercícios cada pessoa pode receber ─────────
export function podeFazer(exId, perfil, nivelMax = perfil.experiencia ?? 1) {
  const e = EX[exId];
  if (!e) return false;
  if ((perfil.naoGosta ?? []).includes(exId)) return false;
  if (e.nivel > nivelMax) return false;
  if (!e.equip.every((q) => (perfil.equip ?? []).includes(q))) return false;
  return !e.poupar.some((a) => (perfil.articulacoes ?? []).includes(a));
}

function candidatos(padrao, pessoas) {
  const minNivel = Math.min(...pessoas.map((p) => p.experiencia ?? 1));
  const dupla = pessoas.length > 1;
  // Em dupla, quem começa pode fazer exercícios de nível 2 ao lado de quem tem mais prática.
  const teto = (p) => Math.max(p.experiencia ?? 1, dupla && Math.max(...pessoas.map((x) => x.experiencia ?? 1)) > minNivel ? 2 : 1);
  const lista = EXERCICIOS.filter((e) => e.padrao === padrao);
  let ok = lista.filter((e) => pessoas.every((p) => podeFazer(e.id, p, teto(p))));
  if (!ok.length) ok = lista.filter((e) => pessoas.every((p) => podeFazer(e.id, p, 3) && e.nivel <= teto(p) + 1));
  return ok;
}

// Se o padrão não tem opção (articulação poupada, falta de equipamento), quem entra no lugar
const RESERVA = {
  agachar: ['extensora', 'gluteo'], dobradica: ['flexora', 'gluteo'], extensora: ['agachar', 'gluteo'],
  flexora: ['dobradica', 'gluteo'], gluteo: ['dobradica', 'agachar'], adutor: ['gluteo', 'panturrilha'],
  empurrar_h: ['peito_iso', 'triceps'], empurrar_v: ['ombro_lat', 'ombro_post'], peito_iso: ['empurrar_h', 'triceps'],
  puxar_v: ['puxar_h', 'biceps'], puxar_h: ['puxar_v', 'ombro_post'], ombro_lat: ['ombro_post', 'empurrar_v'],
  ombro_post: ['puxar_h', 'ombro_lat'], biceps: ['puxar_h'], triceps: ['empurrar_h'], panturrilha: ['core'], core: ['panturrilha'],
};

function pontuar(e, papel, ctx) {
  let s = 0;
  if (papel === 'P') s += e.principal ? 4 : 0;
  else s += e.principal ? -1.5 : 1;
  // Quem tem prática aproveita mais os exercícios livres
  s += ctx.expMedia >= 2.5 ? e.nivel * 0.7 : ctx.expMedia >= 2 ? (e.nivel === 2 ? 1 : 0.5) : e.nivel === 1 ? 1 : 0.3;
  if (e.reserva) s -= 3.5;
  if (e.carga === 'corpo' && ctx.temCarga) s -= 2.5;
  if (e.carga === 'elastico' && ctx.temCarga) s -= 3;
  if (ctx.usadosDia.has(e.id)) s -= 100;
  s -= 3 * (ctx.usadosSemana.get(e.id) ?? 0);
  if (ctx.favoritos.has(e.id)) s += 2;
  const antes = ctx.anterior.get(e.id);
  if (antes) {
    // Troca sistemática: o acessório muda a cada bloco; o principal fica enquanto evolui.
    if (papel === 'P') s += antes === 'parado' ? -4 : 3;
    else s -= 4;
  }
  return s + ctx.rnd() * 1.6;
}

function escolher(padrao, papel, pessoas, ctx) {
  for (const p of [padrao, ...(RESERVA[padrao] ?? [])]) {
    const lista = candidatos(p, pessoas).filter((e) => !ctx.usadosDia.has(e.id));
    if (!lista.length) continue;
    return lista.map((e) => [pontuar(e, papel, ctx), e]).sort((a, b) => b[0] - a[0])[0][1];
  }
  return null;
}

// ───────── Tempo de treino ─────────
const EXECUCAO = 40, TROCA = 15, MONTAR = 60, AQUECER = 6 * 60;

/** Segundos de um item: em dupla, a série de um cobre parte do descanso do outro. */
export function duracaoItem(item, pids) {
  const ativos = pids.filter((p) => item[p]);
  if (!ativos.length) return 0;
  if (EX[item[ativos[0]].ex]?.carga === 'cardio') return Math.max(...ativos.map((p) => item[p].max)) * 60;
  const rodada = Math.max(ativos.length * (EXECUCAO + TROCA), ...ativos.map((p) => EXECUCAO + item[p].desc));
  const uni = ativos.some((p) => EX[item[p].ex]?.uni) ? 1.35 : 1;
  return Math.max(...ativos.map((p) => item[p].series)) * rodada * uni + MONTAR;
}
export const duracaoDia = (dia, pids) => Math.round((AQUECER + soma(dia.itens, (i) => duracaoItem(i, pids))) / 60);

// ───────── Volume semanal ─────────
export function volumeSemanal(plano, pid) {
  const v = Object.fromEntries(Object.keys(MUSCULOS).map((m) => [m, 0]));
  for (const d of plano.dias) {
    for (const it of d.itens) {
      const x = it[pid];
      if (!x) continue;
      for (const [m, k] of Object.entries(contribuicao(x.ex))) v[m] += k * x.series;
    }
  }
  return v;
}
const PEQUENOS = new Set(['biceps', 'triceps', 'panturrilhas', 'abdomen']);
/** Faixa de séries semanais por músculo que o app busca. */
export function faixaVolume(musculo, perfil) {
  const base = { 1: [6, 10], 2: [10, 16], 3: [12, 20] }[perfil.experiencia ?? 1];
  let k = PEQUENOS.has(musculo) ? 0.6 : 1;
  if ((perfil.prioridades ?? []).includes(musculo)) k *= 1.25;
  return base.map((x) => Math.round(x * k));
}

// ───────── Montagem do bloco ─────────
/**
 * pessoas: [{ pid, experiencia, objetivo, dias, minutos, equip, articulacoes, prioridades, naoGosta, favoritos, cardio, cautela }]
 * modo: 'dupla' | 'solo'
 * anterior: Map exId -> 'evoluindo' | 'parado' (do bloco que terminou)
 */
export function gerarPlano({ pessoas, modo = 'dupla', semente = 'inicio', ciclo = 1, anterior = new Map(), semanas = 6 }) {
  const rnd = sorteio(`${semente}:${ciclo}`);
  const dupla = modo === 'dupla' && pessoas.length > 1;
  const grupos = dupla ? [pessoas] : pessoas.map((p) => [p]);
  const dias = [];

  for (const grupo of grupos) {
    const comuns = Math.min(...grupo.map((p) => limitar(p.dias ?? 3, 2, 6)));
    const maisDias = grupo.filter((p) => limitar(p.dias ?? 3, 2, 6) > comuns);
    const usadosSemana = new Map();
    const montar = (gente, [nome, regiao, vagas]) => {
      const dia = montarDia(gente, { nome, regiao, vagas, usadosSemana, anterior, rnd });
      dia.id = String.fromCharCode(65 + dias.length);
      dias.push(dia);
    };
    for (const d of DIVISOES[comuns]) montar(grupo, d);
    // Quem treina mais dias que o par ganha sessões próprias
    for (const p of maisDias) {
      const extras = p.dias - comuns;
      const opcoes = comuns <= 3 ? [SUP_B, INF_B, SUP_A] : [PUX_B, EMP_B, INF_B];
      for (let i = 0; i < extras; i++) montar([p], [`${opcoes[i % 3][0].replace(/ [AB]$/, '')} extra`, ...opcoes[i % 3].slice(1)]);
    }
  }
  const plano = { semanas, ciclo, modo: dupla ? 'dupla' : 'solo', pessoas: pessoas.map((p) => p.pid), semente, dias };
  for (const p of pessoas) equilibrar(plano, p);
  return plano;
}

function montarDia(gente, { nome, regiao, vagas, usadosSemana, anterior, rnd }) {
  const pids = gente.map((p) => p.pid);
  const minutos = Math.min(...gente.map((p) => p.minutos ?? 60));
  const cardio = Math.max(...gente.map((p) => p.cardio ?? 0));
  const ctx = {
    rnd, usadosSemana, anterior, usadosDia: new Set(),
    expMedia: soma(gente, (p) => p.experiencia ?? 1) / gente.length,
    temCarga: gente.every((p) => ['maquinas', 'polia', 'halteres', 'barra'].some((q) => (p.equip ?? []).includes(q))),
    favoritos: new Set(gente.flatMap((p) => p.favoritos ?? [])),
  };
  const usar = (e) => {
    ctx.usadosDia.add(e.id);
    usadosSemana.set(e.id, (usadosSemana.get(e.id) ?? 0) + 1);
  };
  const itens = [];
  const teto = minutos * 60 - AQUECER - cardio * 60;
  const tempo = () => soma(itens, (i) => duracaoItem(i, pids));

  for (const vaga of vagas) {
    const item = { papel: 'A' };
    const jaTem = (pid, pad) => UNICOS.has(pad) && itens.some((i) => i[pid] && EX[i[pid].ex].padrao === pad);
    if (vaga === 'F') {
      item.papel = 'foco';
      for (const p of gente) {
        const e = escolherFoco(p, regiao, ctx);
        if (e) { item[p.pid] = prescrever(e.id, 'A', p, p.cautela); }
      }
      const feitos = pids.filter((q) => item[q]);
      if (!feitos.length) continue;
      item.padrao = EX[item[feitos[0]].ex].padrao;
      feitos.forEach((q) => usar(EX[item[q].ex]));
    } else {
      const [padrao, papel] = vaga.split(' ');
      item.papel = papel;
      item.padrao = padrao;
      const quem = gente.filter((p) => !jaTem(p.pid, padrao));
      if (!quem.length) continue;
      const comum = escolher(padrao, papel, quem, ctx);
      // Só troca o padrão para os dois se o par inteiro não tiver opção nele
      if (comum && (comum.padrao === padrao || quem.length === 1)) {
        usar(comum);
        quem.forEach((p) => { item[p.pid] = prescrever(comum.id, papel, p, p.cautela); });
      } else {
        for (const p of quem) {
          const e = escolher(padrao, papel, [p], ctx);
          if (e) { item[p.pid] = prescrever(e.id, papel, p, p.cautela); }
        }
        pids.filter((q) => item[q]).forEach((q) => usar(EX[item[q].ex]));
      }
    }
    if (!pids.some((q) => item[q])) continue;
    itens.push(item);
    if (tempo() > teto && itens.length > 3) {
      const fora = itens.pop();
      new Set(pids.filter((q) => fora[q]).map((q) => fora[q].ex)).forEach((id) => {
        ctx.usadosDia.delete(id);
        usadosSemana.set(id, usadosSemana.get(id) - 1);
      });
      break;
    }
  }
  if (cardio) {
    const item = { papel: 'cardio', padrao: 'cardio' };
    for (const p of gente.filter((x) => x.cardio)) {
      const e = escolher('cardio', 'A', [p], ctx);
      if (e) item[p.pid] = prescrever(e.id, 'A', p);
    }
    if (pids.some((q) => item[q])) itens.push(item);
  }
  itens.forEach((it, i) => { it.id = String(i + 1); });
  const dia = { nome, regiao, de: pids, itens };
  apertar(dia, minutos);
  return dia;
}

/** Sessão curta: corta descanso e séries antes de cortar exercícios. */
function apertar(dia, minutos) {
  const xs = () => dia.itens.flatMap((i) => dia.de.map((p) => i[p]).filter((x) => x && x.rir != null));
  const passos = [
    () => xs().filter((x) => x.desc > 120).map((x) => { x.desc = 120; }),
    () => xs().filter((x) => x.series > 3).map((x) => { x.series = 3; }),
    () => dia.itens.filter((i) => i.papel !== 'P').flatMap((i) => dia.de.map((p) => i[p]).filter((x) => x?.series > 2)).map((x) => { x.series = 2; }),
    () => xs().filter((x) => x.desc > 90).map((x) => { x.desc = 90; }),
    () => xs().filter((x) => x.series > 2).map((x) => { x.series = 2; }),
    () => xs().filter((x) => x.desc > 60).map((x) => { x.desc = 60; }),
  ];
  for (const f of passos) {
    if (duracaoDia(dia, dia.de) <= minutos + 3) return;
    f();
  }
  while (duracaoDia(dia, dia.de) > minutos + 3 && dia.itens.length > 3) dia.itens.splice(dia.itens.findLastIndex((i) => i.papel !== 'cardio'), 1);
}

function escolherFoco(p, regiao, ctx) {
  const prio = (p.prioridades ?? []).filter((m) => regiao === 'todo' || REGIAO[m] === regiao || REGIAO[m] === 'ambos');
  // Alterna entre as prioridades conforme já foram treinadas na semana
  ctx.focoUso ??= new Map();
  const ordem = [...prio].sort((a, b) => (ctx.focoUso.get(p.pid + a) ?? 0) - (ctx.focoUso.get(p.pid + b) ?? 0));
  const padroes = [...ordem.flatMap((m) => FOCO[m]), ...FOCO_PADRAO[regiao]];
  if (ordem[0]) ctx.focoUso.set(p.pid + ordem[0], (ctx.focoUso.get(p.pid + ordem[0]) ?? 0) + 1);
  for (const pad of padroes) {
    const lista = candidatos(pad, [p]).filter((e) => !ctx.usadosDia.has(e.id));
    if (lista.length) return lista.map((e) => [pontuar(e, 'A', ctx), e]).sort((a, b) => b[0] - a[0])[0][1];
  }
  return null;
}

/** Aproxima o volume semanal da faixa: soma ou tira séries, respeitando o tempo da sessão. */
function equilibrar(plano, p) {
  const cabe = (d) => duracaoDia(d, d.de) + 2 <= (p.minutos ?? 60);
  for (let volta = 0; volta < 12; volta++) {
    const v = volumeSemanal(plano, p.pid);
    const falta = Object.keys(MUSCULOS)
      .map((m) => [m, faixaVolume(m, p)[0] - v[m]])
      .filter(([, d]) => d >= 1)
      .sort((a, b) => ((p.prioridades ?? []).includes(b[0]) - (p.prioridades ?? []).includes(a[0])) || b[1] - a[1]);
    let mudou = false;
    for (const [m] of falta) {
      const alvo = plano.dias.filter((d) => d.de.includes(p.pid) && cabe(d))
        .flatMap((d) => d.itens.filter((i) => i[p.pid] && (EX[i[p.pid].ex].prim.includes(m)) && i[p.pid].series < 4))
        .sort((a, b) => a[p.pid].series - b[p.pid].series)[0];
      if (alvo) { alvo[p.pid].series++; mudou = true; break; }
    }
    if (!mudou) break;
  }
  const v = volumeSemanal(plano, p.pid);
  for (const m of Object.keys(MUSCULOS)) {
    const teto = faixaVolume(m, p)[1] + 2;
    for (const it of plano.dias.flatMap((d) => d.itens).filter((i) => i[p.pid] && i.papel !== 'P' && EX[i[p.pid].ex].prim.includes(m)).reverse()) {
      if (v[m] <= teto) break;
      if (it[p.pid].series > 2) { it[p.pid].series--; v[m]--; }
    }
  }
}

// ───────── Andamento do bloco ─────────
export const diasDe = (plano, pid) => plano.dias.filter((d) => d.de.includes(pid));

export function andamento(plano, pid, sessoes) {
  const minhas = sessoes.filter((s) => s.pid === pid && s.plano === plano.id && s.fim);
  const porSemana = Math.max(1, diasDe(plano, pid).length);
  const total = porSemana * plano.semanas;
  const feitas = minhas.length;
  const semana = limitar(Math.floor(feitas / porSemana) + 1, 1, plano.semanas);
  return { feitas, total, porSemana, semana, semanas: plano.semanas, terminou: feitas >= total, fase: faseDe(semana, plano.semanas) };
}

export function faseDe(semana, semanas) {
  if (semana >= semanas) return { id: 'aliviar', nome: 'Alívio', texto: 'Metade das séries e carga 10% menor, para chegar descansado ao próximo bloco.', rir: +2 };
  if (semana === 1) return { id: 'adaptar', nome: 'Adaptação', texto: 'Aprenda os movimentos e encontre as cargas.', rir: +1 };
  if (semana === semanas - 1) return { id: 'intensificar', nome: 'Pico', texto: 'A semana mais puxada do bloco.', rir: -1 };
  return { id: 'progredir', nome: 'Progressão', texto: 'Suba repetições e depois carga.', rir: 0 };
}

/** O que fazer hoje: a prescrição do bloco ajustada pela fase. */
export function paraHoje(x, fase) {
  if (!x) return null;
  if (x.rir == null) return { ...x };
  const r = { ...x, rir: Math.max(1, x.rir + fase.rir) };
  if (fase.id === 'aliviar') r.series = Math.max(1, Math.ceil(x.series / 2));
  return r;
}

export function proximoDia(plano, pids, sessoes) {
  const dias = plano.dias.filter((d) => (pids.length > 1 ? pids.every((p) => d.de.includes(p)) : d.de.includes(pids[0])));
  if (!dias.length) return null;
  const feitos = (d) => sessoes.filter((s) => s.plano === plano.id && s.fim && s.dia === d.id && pids.includes(s.pid)).length;
  return dias.map((d, i) => [feitos(d), i, d]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
}

// ───────── Cargas ─────────
export const umaRM = (kg, reps, rir = 0) => (kg > 0 && reps > 0 ? kg * (1 + Math.min(reps + (rir ?? 0), 20) / 30) : 0);

export function incremento(exId, kg = 0, notas = {}) {
  const e = EX[exId];
  if (notas?.inc) return notas.inc;
  if (e?.carga === 'halter' || e?.carga === 'halter1') return Math.max(e.inc, kg >= 10 ? 2 : 1);
  return e?.inc ?? 2.5;
}

/** Séries válidas de um exercício em cada sessão, da mais recente para a mais antiga. */
export function historico(exId, pid, sessoes) {
  return sessoes
    .filter((s) => s.pid === pid)
    .map((s) => {
      const it = s.itens?.find((i) => i.ex === exId);
      const series = (it?.series ?? []).filter((x) => x.ok && !x.aq);
      return series.length ? { data: s.inicio, sessao: s.id, series, alvo: it.alvo, nota: it.nota, dor: it.dor, aliviar: s.fase === 'aliviar' } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.data - a.data);
}

const cargaDe = (series) => {
  const kgs = series.map((s) => s.kg ?? 0);
  return Math.max(...kgs);
};

/**
 * Progressão dupla: primeiro completa a faixa de repetições, depois sobe a carga.
 * Devolve { kg, reps, tipo, texto }.
 */
export function sugerirCarga(exId, alvo, hist, fase = { id: 'progredir', rir: 0 }, notas = {}) {
  const e = EX[exId];
  if (!e || e.carga === 'cardio') return { kg: null, reps: alvo.max, tipo: 'cardio', texto: e?.dicas?.[0] ?? '' };
  const un = e.carga === 'tempo' ? 'segundos' : 'repetições';
  const util = hist.filter((h) => !h.aliviar);
  if (!util.length) {
    const temKg = !['corpo', 'elastico', 'tempo'].includes(e.carga);
    return {
      kg: temKg ? null : 0, reps: alvo.min, tipo: 'inicio',
      texto: temKg
        ? `Ache uma carga para ${alvo.min} a ${alvo.max} ${un}, sobrando ${Math.max(2, alvo.rir)}.`
        : `Faça ${alvo.min} a ${alvo.max} ${un} sem chegar ao limite.`,
    };
  }
  const ult = util[0];
  const kg = cargaDe(ult.series);
  const noTopo = ult.series.filter((s) => (s.kg ?? 0) === kg);
  const inc = incremento(exId, kg, notas);
  const sinal = e.inverso ? -1 : 1;
  const semPeso = kg === 0 && ['corpo', 'elastico', 'tempo'].includes(e.carga);

  if (fase.id === 'aliviar') {
    const leve = e.inverso ? kg + inc : Math.max(0, multiplo(kg * 0.9, inc));
    return { kg: leve, reps: alvo.min, tipo: 'aliviar', texto: 'Semana de alívio: 10% a menos e nada perto do limite.' };
  }
  // Mudou a faixa de repetições (bloco novo): estima pela última marca
  const faixaMudou = ult.alvo && (Math.abs(ult.alvo.min - alvo.min) >= 3 || Math.abs(ult.alvo.max - alvo.max) >= 3);
  if (faixaMudou && kg > 0 && !e.inverso) {
    const rm = Math.max(...ult.series.map((s) => umaRM(s.kg, s.reps, s.rir ?? alvo.rir)));
    const meio = Math.round((alvo.min + alvo.max) / 2);
    const novo = Math.max(inc, Math.floor(rm / (1 + (meio + alvo.rir) / 30) / inc) * inc);
    return { kg: novo, reps: meio, tipo: 'manter', texto: `Faixa nova de repetições. Carga estimada pela sua última marca: ajuste na primeira série.` };
  }
  const minReps = Math.min(...noTopo.map((s) => s.reps));
  const todasNoAlto = noTopo.length >= Math.min(alvo.series, ult.series.length) && minReps >= alvo.max;
  const facil = noTopo.every((s) => s.rir == null || s.rir >= Math.max(0, alvo.rir - 1));
  const abaixo = noTopo.filter((s) => s.reps < alvo.min).length;

  if (todasNoAlto && facil) {
    if (semPeso) return { kg: 0, reps: alvo.max + (e.carga === 'tempo' ? 5 : 2), tipo: 'subir', texto: 'Você fechou a faixa. Faça um pouco mais ou escolha uma variação mais difícil.' };
    const novo = Math.max(0, kg + sinal * inc);
    return { kg: novo, reps: alvo.min, tipo: 'subir', texto: e.inverso ? 'Fechou a faixa: diminua a ajuda.' : 'Fechou a faixa: suba a carga.' };
  }
  if (abaixo >= Math.ceil(noTopo.length / 2) && kg > 0) {
    const novo = e.inverso ? kg + inc : Math.max(0, Math.min(kg - inc, multiplo(kg * 0.95, inc)));
    return { kg: novo, reps: alvo.min, tipo: 'baixar', texto: `Ficou abaixo de ${alvo.min} ${un}: alivie um pouco e refaça a faixa.` };
  }
  return { kg, reps: Math.min(alvo.max, minReps + (e.carga === 'tempo' ? 5 : 1)), tipo: 'manter', texto: e.carga === 'tempo' ? 'Mesma carga, alguns segundos a mais.' : 'Mesma carga, uma repetição a mais por série.' };
}

/** Situação de um exercício ao longo do bloco. */
export function tendencia(hist) {
  const pts = hist.filter((h) => !h.aliviar).map((h) => Math.max(...h.series.map((s) => umaRM(s.kg, s.reps, s.rir ?? 2) || s.reps))).reverse();
  if (pts.length < 3) return { situacao: 'cedo', pts };
  const ult3 = pts.slice(-3);
  const melhorAntes = Math.max(...pts.slice(0, -2));
  const evoluiu = Math.max(...pts.slice(-2)) > melhorAntes * 1.005;
  return { situacao: evoluiu ? 'evoluindo' : 'parado', pts, ult3 };
}

// ───────── Variações ─────────
/** Opções para trocar um exercício: primeiro o mesmo movimento, depois o mesmo músculo. */
export function variacoes(exId, perfil, { evitar = [], articulacao = null } = {}) {
  const base = EX[exId];
  if (!base) return [];
  const p = articulacao ? { ...perfil, articulacoes: [...new Set([...(perfil.articulacoes ?? []), articulacao])] } : perfil;
  const fora = new Set([exId, ...evitar]);
  const teto = Math.max(2, p.experiencia ?? 1);
  return EXERCICIOS
    .filter((e) => !fora.has(e.id) && e.padrao !== 'cardio' && podeFazer(e.id, p, teto))
    .map((e) => {
      const mesmoPadrao = e.padrao === base.padrao;
      const comum = e.prim.filter((m) => base.prim.includes(m)).length;
      if (!mesmoPadrao && !comum) return null;
      const outroEquip = !e.equip.some((q) => base.equip.includes(q));
      const s = (mesmoPadrao ? 10 : 0) + comum * 3 + (!!e.principal === !!base.principal ? 2 : 0) + (outroEquip ? 1 : 0) - (e.reserva && !base.reserva ? 3 : 0) - Math.abs(e.nivel - base.nivel);
      return { ex: e.id, mesmoPadrao, s };
    })
    .filter(Boolean)
    .sort((a, b) => b.s - a.s || EX[a.ex].nome.localeCompare(EX[b.ex].nome))
    .slice(0, 12);
}

/** Troca um exercício mantendo séries e recalculando a faixa para o novo movimento. */
export function trocarNoPlano(plano, diaId, itemId, pid, novoEx, perfil, cautela) {
  const p = structuredClone(plano);
  const it = p.dias.find((d) => d.id === diaId)?.itens.find((i) => i.id === itemId);
  if (!it?.[pid]) return plano;
  const series = it[pid].series;
  it[pid] = { ...prescrever(novoEx, it.papel === 'P' ? 'P' : 'A', perfil, cautela), series };
  return p;
}
