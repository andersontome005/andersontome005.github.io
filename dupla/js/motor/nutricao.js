// Motor de alimentação: metas, cardápio da semana, trocas equivalentes e lista de compras.

import { AL, ALIMENTOS } from '../dados/alimentos.js';
import { MODELOS, DIVISOES, REFEICOES, RESTRICOES, ESTILOS } from '../dados/cardapios.js';
import { sorteio, embaralhar, limitar, multiplo, num, idade } from './base.js';
import { avaliarSaude } from './saude.js';

export const ATIVIDADES = {
  sentado: { nome: 'Quase sempre sentado', f: 1.35 },
  misto: { nome: 'Parte do dia em pé ou andando', f: 1.45 },
  em_pe: { nome: 'Em pé ou andando o dia todo', f: 1.6 },
};

// Energia sobre o gasto, proteína em g/kg e gordura (fração da energia)
const POR_OBJETIVO = {
  hipertrofia: { e: 1.1, p: 1.7, g: 0.27 },
  forca: { e: 1.05, p: 1.7, g: 0.28 },
  recomposicao: { e: 0.92, p: 1.9, g: 0.28 },
  emagrecer: { e: 0.82, p: 2.0, g: 0.28 },
  saude: { e: 1.0, p: 1.4, g: 0.29 },
};
export const PISO = { F: 1300, M: 1600 };

/** Gasto de repouso, Mifflin-St Jeor (1990). */
export const tmb = ({ sexo, peso, altura, anos }) => 10 * peso + 6.25 * altura - 5 * anos + (sexo === 'M' ? 5 : -161);
export const imc = (peso, alturaCm) => peso / (alturaCm / 100) ** 2;

/**
 * corpo: { sexo, nascimento, altura, peso, atividade, condicoes }
 * perfil: { objetivo, dias, minutos, cardio, ajusteKcal }
 */
export function calcularMetas(corpo, perfil, hoje) {
  const { sexo, altura, peso, atividade = 'sentado', condicoes = [] } = corpo;
  const saude = avaliarSaude(condicoes, true);
  if (saude.comida === 'nao') return { bloqueado: true, semNumeros: saude.semNumeros, avisos: saude.textosComida };
  const anos = idade(corpo.nascimento, hoje);
  const repouso = tmb({ sexo, peso, altura, anos });
  // Musculação ≈ 5 MET; desconta 1 MET que já está no repouso.
  const treino = (4 * peso * ((perfil.minutos ?? 60) / 60) * (perfil.dias ?? 3)) / 7;
  const gasto = repouso * ATIVIDADES[atividade].f + treino;
  const i = imc(peso, altura);
  const avisos = [];
  let objetivo = perfil.objetivo ?? 'saude';
  if (['emagrecer', 'recomposicao'].includes(objetivo) && i < 20) {
    objetivo = 'saude';
    avisos.push(`Seu IMC é ${num(i, 1)}. Abaixo de 20 o app não reduz calorias: a meta ficou em manter o peso e ganhar força.`);
  }
  if (saude.comida === 'sem_deficit' && ['emagrecer', 'recomposicao'].includes(objetivo)) {
    objetivo = 'saude';
    avisos.push('Pela condição marcada no perfil, o app não reduz calorias.');
  }
  const o = POR_OBJETIVO[objetivo];
  const ajuste = limitar(perfil.ajusteKcal ?? 0, -400, 500);
  let kcal = Math.max(gasto * o.e, gasto - 600) + ajuste;
  const piso = Math.max(PISO[sexo] ?? 1300, repouso);
  if (kcal < piso) {
    kcal = piso;
    if (o.e < 1 || ajuste < 0) avisos.push('A meta está no menor valor que o app aceita. Se precisar de menos, converse com nutricionista.');
  }
  // Com IMC acima de 30, a proteína usa peso ajustado para não passar da conta.
  const p25 = 25 * (altura / 100) ** 2;
  const ref = i > 30 ? p25 + 0.25 * (peso - p25) : peso;
  // Sem carne, 1,7 g/kg já cobre o que a evidência mostra e cabe na energia do dia
  const semCarne = (perfil.alimentacao?.estilo ?? 'tudo') !== 'tudo';
  const p = Math.round((semCarne ? Math.min(o.p, 1.7) : o.p) * ref);
  const g = Math.round(limitar((kcal * o.g) / 9, 0.7 * ref, 1.2 * ref));
  kcal = multiplo(kcal, 10);
  const c = Math.max(0, Math.round((kcal - 4 * p - 9 * g) / 4));
  return {
    kcal, p, c, g, fibra: Math.round((14 * kcal) / 1000), agua: multiplo(35 * peso, 100),
    repouso: Math.round(repouso), gasto: Math.round(gasto), imc: i, objetivo,
    semNumeros: !!perfil.alimentacao?.semNumeros, avisos: [...avisos, ...saude.textosComida],
  };
}

// ───────── O que cada pessoa come ─────────
export function permitido(alId, a = {}) {
  const f = AL[alId];
  if (!f) return false;
  if ((a.naoCome ?? []).includes(alId)) return false;
  const fora = new Set([...(ESTILOS[a.estilo ?? 'tudo']?.tags ?? []), ...(a.restricoes ?? []).flatMap((r) => RESTRICOES[r]?.tags ?? [])]);
  return !f.tags.some((t) => fora.has(t));
}

// Substitutos por grupo quando a opção do modelo não serve para a pessoa
const RESERVA = {
  proteina: ['frango', 'peixe', 'patinho', 'ovo', 'soja_texturizada', 'tofu'],
  recheio: ['frango_desfiado', 'atum_recheio', 'ovo', 'ricota', 'tofu'],
  ovo: ['ovo', 'frango_desfiado', 'ricota', 'tofu', 'atum_recheio', 'pasta_amendoim'],
  queijo: ['queijo_minas', 'ricota', 'ovo', 'tofu', 'frango_desfiado'],
  pao: ['pao_integral', 'pao_frances', 'tapioca', 'cuscuz_cafe', 'batata_doce_lanche'],
  cereal: ['aveia', 'aveia_sg', 'cuscuz_cafe'],
  leite: ['leite', 'leite_desnatado', 'leite_zero', 'leite_soja'],
  iogurte: ['iogurte', 'iogurte_desnatado', 'iogurte_zero', 'leite_soja', 'leite_zero'],
  carbo: ['arroz', 'arroz_integral', 'batata', 'batata_doce', 'mandioca', 'cuscuz'],
  leguminosa: ['feijao', 'feijao_preto', 'lentilha', 'feijao_fradinho', 'ervilha'],
  oleaginosa: ['castanha_caju', 'castanha_para', 'amendoim', 'gergelim', 'abacate'],
};

function opcoesVaga(vaga, a) {
  const diretas = vaga.op.filter((id) => permitido(id, a));
  if (diretas.length || vaga.opcional) return { lista: diretas, direta: true };
  const grupo = AL[vaga.op[0]].grupo;
  return { lista: (RESERVA[grupo] ?? []).filter((id) => permitido(id, a)), direta: false };
}

/** 0 = não serve; 1 = serve com trocas; 2 = serve como está. */
function adequacao(m, a) {
  let r = 2;
  for (const v of m.itens) {
    if (v.suplemento) continue;
    const o = opcoesVaga(v, a);
    if (!o.lista.length && !v.opcional) return 0;
    if (!o.direta && !v.opcional) r = 1;
  }
  return r;
}

// ───────── Cardápio ─────────
/**
 * pessoas: [{ pid, metas: {kcal,p,c,g}, alimentacao: { refeicoes, estilo, restricoes, naoCome, suplemento, marmita } }]
 * escolhas (opcional, vem da IA): { "0": { almoco: 'a_frango', ... }, ... }
 */
export function gerarCardapio({ pessoas, semente = 'inicio', escolhas = {} }) {
  const rnd = sorteio(`cardapio:${semente}`);
  const marmita = pessoas.some((p) => p.alimentacao.marmita);
  const chaves = Object.keys(REFEICOES).filter((r) => pessoas.some((p) => DIVISOES[p.alimentacao.refeicoes ?? 5][r]));
  const catalogo = Object.fromEntries(chaves.map((r) => [r, modelosPara(r, pessoas, rnd)]));
  // Poucas frutas e legumes por semana deixam a compra viável
  const giro = new Map();
  const rodar = (vaga, a, dia) => {
    const { lista } = opcoesVaga(vaga, a);
    if (!lista.length) return null;
    if (!vaga.rodar) return lista[0];
    const k = vaga.op.join();
    if (!giro.has(k)) giro.set(k, { ordem: embaralhar(vaga.op, rnd), n: 0 });
    const g = giro.get(k);
    const curtas = g.ordem.filter((id) => lista.includes(id)).slice(0, 5);
    return curtas[(dia + g.n++) % curtas.length];
  };

  const dias = [];
  const usoSemana = new Map();
  for (let d = 0; d < 7; d++) {
    const refeicoes = {};
    const doDia = new Set();
    for (const r of chaves) {
      const quem = pessoas.filter((p) => DIVISOES[p.alimentacao.refeicoes ?? 5][r]);
      const m = escolherModelo(r, d, { catalogo, dias, doDia, usoSemana, marmita, pedido: escolhas[d]?.[r], quem });
      if (!m) continue;
      doDia.add(m.id);
      usoSemana.set(m.id, (usoSemana.get(m.id) ?? 0) + 1);
      const itens = [];
      for (const vaga of m.itens) {
        const item = {};
        // A primeira pessoa define o alimento; as outras acompanham se puderem comer
        let comum = null;
        for (const p of quem) {
          if (vaga.suplemento && !p.alimentacao.suplemento) continue;
          const pode = opcoesVaga(vaga, p.alimentacao).lista;
          let al = comum && pode.includes(comum) ? comum : rodar(vaga, p.alimentacao, d);
          const jaTem = new Set(itens.map((i) => i[p.pid]?.al));
          if (jaTem.has(al)) al = pode.find((x) => !jaTem.has(x));
          if (!al) continue;
          comum ??= al;
          item[p.pid] = { al, g: porcaoInicial(al, vaga), ...(vaga.opcional ? { opc: true } : {}), ...(vaga.fixo ? { fixo: true } : {}) };
        }
        if (Object.keys(item).length) itens.push(item);
      }
      refeicoes[r] = { modelo: m.id, nome: m.nome, itens };
    }
    const dia = { refeicoes };
    for (const p of pessoas) ajustarDia(dia, p);
    limparVazios(dia);
    dias.push(dia);
  }
  return { semente, pessoas: pessoas.map((p) => p.pid), dias };
}

function modelosPara(r, pessoas, rnd) {
  const quem = pessoas.filter((p) => DIVISOES[p.alimentacao.refeicoes ?? 5][r]);
  const veg = quem.some((p) => (p.alimentacao.estilo ?? 'tudo') !== 'tudo');
  const soVeg = quem.every((p) => (p.alimentacao.estilo ?? 'tudo') !== 'tudo');
  let l = MODELOS.filter((m) => m.em.includes(r)).map((m) => ({ m, notas: quem.map((p) => adequacao(m, p.alimentacao)) })).filter((x) => !x.notas.includes(0));
  const perfeitos = l.filter((x) => x.notas.every((n) => n === 2) && (veg || !x.m.vegetal));
  if (soVeg && perfeitos.length >= 3) l = perfeitos;
  else if (!veg) l = perfeitos.length >= 3 ? perfeitos : [...perfeitos, ...l.filter((x) => !perfeitos.includes(x) && !x.m.vegetal), ...l.filter((x) => !perfeitos.includes(x) && x.m.vegetal)].slice(0, Math.max(6, perfeitos.length));
  return embaralhar(l.map((x) => x.m), rnd);
}

const RAROS = new Set(['a_salmao', 'a_sardinha']);
function escolherModelo(r, d, { catalogo, dias, doDia, usoSemana, marmita, pedido }) {
  const lista = catalogo[r];
  if (!lista?.length) return null;
  if (pedido) {
    const m = lista.find((x) => x.id === pedido);
    if (m && !doDia.has(m.id)) return m;
  }
  const principal = r === 'almoco' || r === 'jantar';
  if (marmita && principal && d > 0 && d % 3 !== 0 && d < 6) {
    const igual = lista.find((x) => x.id === dias[d - 1]?.refeicoes[r]?.modelo);
    if (igual && !doDia.has(igual.id)) return igual;
  }
  const ontem = new Set(Object.values(dias[d - 1]?.refeicoes ?? {}).map((x) => x.modelo));
  const nota = (m) => (doDia.has(m.id) ? 100 : 0) + (ontem.has(m.id) ? 6 : 0) + 4 * (usoSemana.get(m.id) ?? 0)
    + (RAROS.has(m.id) && (usoSemana.get(m.id) ?? 0) ? 20 : 0) + (r === 'jantar' && !m.leve ? 1.5 : 0) + (r === 'almoco' && m.leve ? 50 : 0);
  return lista.map((m, i) => [nota(m) + i * 0.01, m]).sort((a, b) => a[0] - b[0])[0][1];
}

function porcaoInicial(al, vaga) {
  const f = AL[al];
  const base = AL[vaga.op[0]];
  // Se entrou um substituto, parte de uma porção com energia parecida
  const g = vaga.op.includes(al) && f.grupo === base.grupo ? vaga.g : (vaga.g * base.kcal) / Math.max(f.kcal, 20);
  return limitar(multiplo(g, f.passo), f.min, f.max);
}

// Grupos em que a pessoa sente menos a mudança de porção
const AJUSTA_FACIL = new Set(['carbo', 'pao', 'cereal', 'leguminosa', 'fruta', 'gordura']);

/** Ajusta as gramas do dia para chegar perto das metas (descida por coordenadas). */
export function ajustarDia(dia, p) {
  const T = p.metas;
  const div = DIVISOES[p.alimentacao.refeicoes ?? 5];
  const poucas = (p.alimentacao.refeicoes ?? 5) <= 3;
  const escala = limitar(T.kcal / (poucas ? 1700 : 2000), 0.65, 2);
  // Quem come em poucas refeições, ou muita energia, precisa de porções maiores do que a pessoa média
  const maxDe = (f) => f.max * (f.grupo === 'proteina' ? 1 : poucas ? 1.6 : T.kcal > 2700 ? 1.3 : 1);
  const xs = [];
  for (const [r, ref] of Object.entries(dia.refeicoes)) {
    for (const it of ref.itens) {
      const x = it[p.pid];
      if (!x || x.manual) { if (x) xs.push({ x, r, f: AL[x.al], preso: true, d: x.g }); continue; }
      const f = AL[x.al];
      const d = limitar(x.g * (x.fixo ? 1 : escala), f.min, maxDe(f));
      if (!x.fixo) x.g = limitar(multiplo(d, f.passo), f.min, maxDe(f));
      xs.push({ x, r, f, preso: !!x.fixo, d });
    }
  }
  if (!xs.length) return;
  const t = { k: 0, p: 0, g: 0 };
  const porRef = Object.fromEntries(Object.keys(div).map((r) => [r, 0]));
  for (const { x, r, f } of xs) {
    t.k += (f.kcal * x.g) / 100; t.p += (f.p * x.g) / 100; t.g += (f.g * x.g) / 100;
    porRef[r] = (porRef[r] ?? 0) + (f.kcal * x.g) / 100;
  }
  const quad = (v) => v * v;
  const global = (k, pr, g) => 900 * quad((k - T.kcal) / T.kcal)
    + (pr < T.p ? 500 * quad((pr - T.p) / T.p) : pr > 1.4 * T.p ? 200 * quad((pr - 1.4 * T.p) / T.p) : 0)
    + 45 * quad((g - T.g) / T.g);
  const local = (r, k) => (div[r] ? 9 * quad((k - div[r] * T.kcal) / (div[r] * T.kcal)) : 0);
  const desvio = (y, g) => (g === 0 ? 0.35 : (AJUSTA_FACIL.has(y.f.grupo) ? 0.8 : 1.8) * quad((g - y.d) / Math.max(y.d, y.f.passo)));

  for (let volta = 0; volta < 80; volta++) {
    let melhorou = false;
    for (const y of xs) {
      if (y.preso) continue;
      const { x, r, f } = y;
      const testes = [x.g - f.passo, x.g + f.passo, x.g - 2 * f.passo, x.g + 2 * f.passo];
      if (x.opc) testes.push(0, f.min);
      const atual = global(t.k, t.p, t.g) + local(r, porRef[r]) + desvio(y, x.g);
      let best = null;
      for (const g of testes) {
        if (g === x.g || (g !== 0 && (g < f.min - 1e-9 || g > maxDe(f) + 1e-9)) || (g === 0 && !x.opc)) continue;
        const dk = (f.kcal * (g - x.g)) / 100, dp = (f.p * (g - x.g)) / 100, dg = (f.g * (g - x.g)) / 100;
        const c = global(t.k + dk, t.p + dp, t.g + dg) + local(r, porRef[r] + dk) + desvio(y, g);
        if (c < atual - 1e-6 && (!best || c < best.c)) best = { c, g, dk, dp, dg };
      }
      if (best) {
        x.g = best.g; t.k += best.dk; t.p += best.dp; t.g += best.dg; porRef[r] += best.dk;
        melhorou = true;
      }
    }
    if (!melhorou) break;
  }
  xs.forEach(({ x }) => { x.g = Math.round(x.g * 10) / 10; });
}

function limparVazios(dia) {
  for (const ref of Object.values(dia.refeicoes)) {
    for (const it of ref.itens) for (const pid of Object.keys(it)) { if (!it[pid].g) delete it[pid]; else { delete it[pid].opc; } }
    ref.itens = ref.itens.filter((it) => Object.keys(it).length);
  }
}

// ───────── Contas ─────────
export const zero = () => ({ kcal: 0, p: 0, c: 0, g: 0, f: 0 });
export function macros(al, g) {
  const f = AL[al];
  if (!f) return zero();
  const k = g / 100;
  return { kcal: f.kcal * k, p: f.p * k, c: f.c * k, g: f.g * k, f: f.f * k };
}
export const somar = (lista) => lista.reduce((t, x) => ({ kcal: t.kcal + (x.kcal || 0), p: t.p + (x.p || 0), c: t.c + (x.c || 0), g: t.g + (x.g || 0), f: t.f + (x.f || 0) }), zero());
export const totalRefeicao = (ref, pid) => somar((ref?.itens ?? []).filter((i) => i[pid]).map((i) => macros(i[pid].al, i[pid].g)));
export const totalDia = (dia, pid) => somar(Object.values(dia.refeicoes).map((r) => totalRefeicao(r, pid)));

// ───────── Medidas caseiras ─────────
const FRACOES = [[0, ''], [0.25, '¼'], [0.5, '½'], [0.75, '¾']];
const LIQUIDOS = new Set(['leite', 'iogurte']);
export function gramas(alId, g) {
  const f = AL[alId];
  return `${num(g, g < 10 ? 1 : 0)} ${f?.grupo === 'leite' ? 'ml' : 'g'}`;
}
export function medida(alId, g) {
  const f = AL[alId];
  if (!f) return '';
  const [um, varios, unid] = f.medida;
  let n = g / unid;
  const colher = um.startsWith('colher') || um.startsWith('unidade média') && unid < 20;
  if (colher) n = n < 1.75 ? Math.round(n * 2) / 2 : Math.round(n);
  else n = Math.round(n * 4) / 4;
  if (n < 0.25) return '';
  const int = Math.floor(n);
  const fr = FRACOES.find(([v]) => Math.abs(v - (n - int)) < 0.01)?.[1] ?? '';
  const texto = `${int || ''}${fr}`;
  return `${texto} ${n > 1 ? varios : um}`;
}

// ───────── Trocas equivalentes ─────────
const TROCA = {
  carbo: ['carbo', 'leguminosa'], pao: ['pao', 'cereal'], cereal: ['cereal', 'pao'], leguminosa: ['leguminosa', 'carbo'],
  proteina: ['proteina', 'ovo'], ovo: ['ovo', 'recheio', 'queijo', 'proteina'], recheio: ['recheio', 'ovo', 'queijo', 'proteina'],
  queijo: ['queijo', 'ovo', 'recheio'], leite: ['leite', 'iogurte'], iogurte: ['iogurte', 'leite'], suplemento: ['suplemento', 'iogurte', 'ovo'],
  fruta: ['fruta'], gordura: ['gordura', 'oleaginosa'], oleaginosa: ['oleaginosa', 'gordura'], legume: ['legume'], salada: ['salada', 'legume'],
};
const CHAVE = { proteina: 'p', ovo: 'p', recheio: 'p', queijo: 'p', suplemento: 'p', gordura: 'g', oleaginosa: 'g', carbo: 'c', pao: 'c', cereal: 'c', leguminosa: 'c', fruta: 'c' };

/** Alimentos que ocupam o mesmo lugar, com a quantidade que mantém a conta. */
export function equivalentes(alId, g, alimentacao = {}) {
  const f = AL[alId];
  const m0 = macros(alId, g);
  const k = CHAVE[f.grupo] ?? 'kcal';
  return ALIMENTOS
    .filter((a) => a.id !== alId && TROCA[f.grupo].includes(a.grupo) && permitido(a.id, alimentacao) && a.nome !== f.nome)
    .map((a) => {
      const alvo = m0[k] || m0.kcal;
      const dens = (k === 'kcal' || !m0[k] ? a.kcal : a[k]) / 100;
      if (dens <= 0) return null;
      // Meio-termo entre o nutriente principal e a energia, para não trocar 100 g de frango por 700 g de tofu
      const porEnergia = m0.kcal / Math.max(a.kcal / 100, 0.05);
      const bruto = a.grupo === f.grupo ? alvo / dens : (alvo / dens + porEnergia) / 2;
      const gr = limitar(multiplo(bruto, a.passo), a.min, a.max);
      const m = macros(a.id, gr);
      return { al: a.id, g: gr, dk: m.kcal - m0.kcal, dp: m.p - m0.p, mesmo: a.grupo === f.grupo };
    })
    .filter(Boolean)
    .sort((x, y) => y.mesmo - x.mesmo || Math.abs(x.dk) - Math.abs(y.dk));
}

/** Troca o alimento em uma refeição ou em todas as refeições da semana em que ele aparece. */
export function trocarAlimento(cardapio, { dia, refeicao, item, pids, novo, alimentacoes, semana = false }) {
  const c = structuredClone(cardapio);
  const alvo = c.dias[dia].refeicoes[refeicao].itens[item];
  const velho = alvo[pids[0]].al;
  const troca = (it) => {
    for (const pid of pids) {
      const x = it[pid];
      if (!x || x.al !== velho || !permitido(novo, alimentacoes[pid])) continue;
      const eq = equivalentes(velho, x.g, alimentacoes[pid]).find((e) => e.al === novo);
      it[pid] = { al: novo, g: eq?.g ?? AL[novo].medida[2], manual: true };
    }
  };
  if (semana) for (const d of c.dias) for (const r of Object.values(d.refeicoes)) r.itens.forEach(troca);
  else troca(alvo);
  return c;
}

/** Outra sugestão de prato para uma refeição, com as porções do dia recalculadas. */
export function outraRefeicao(cardapio, { dia, refeicao, pessoas, semente, modelo }) {
  const c = structuredClone(cardapio);
  const rnd = sorteio(`outra:${semente}`);
  const quem = pessoas.filter((p) => DIVISOES[p.alimentacao.refeicoes ?? 5][refeicao]);
  const lista = modelosPara(refeicao, quem, rnd);
  const atual = c.dias[dia].refeicoes[refeicao]?.modelo;
  const doDia = new Set(Object.values(c.dias[dia].refeicoes).map((r) => r.modelo));
  const m = lista.find((x) => x.id === modelo) ?? lista.find((x) => x.id !== atual && !doDia.has(x.id)) ?? lista.find((x) => x.id !== atual);
  if (!m) return cardapio;
  const usados = {};
  const itens = m.itens.map((vaga) => {
    const it = {};
    let comum = null;
    for (const p of quem) {
      if (vaga.suplemento && !p.alimentacao.suplemento) continue;
      const l = opcoesVaga(vaga, p.alimentacao).lista.filter((x) => !usados[p.pid]?.has(x));
      const al = comum && l.includes(comum) ? comum : vaga.rodar ? l[Math.floor(rnd() * Math.min(4, l.length))] : l[0];
      if (!al) continue;
      comum ??= al;
      (usados[p.pid] ??= new Set()).add(al);
      it[p.pid] = { al, g: porcaoInicial(al, vaga), ...(vaga.opcional ? { opc: true } : {}), ...(vaga.fixo ? { fixo: true } : {}) };
    }
    return it;
  }).filter((it) => Object.keys(it).length);
  c.dias[dia].refeicoes[refeicao] = { modelo: m.id, nome: m.nome, itens };
  // Só as porções da refeição nova se ajustam; o resto do dia fica como estava
  for (const p of quem) {
    const presos = Object.entries(c.dias[dia].refeicoes).filter(([r]) => r !== refeicao).flatMap(([, r]) => r.itens.map((i) => i[p.pid]).filter((x) => x && !x.manual));
    presos.forEach((x) => { x.manual = true; });
    ajustarDia(c.dias[dia], p);
    presos.forEach((x) => { delete x.manual; });
  }
  limparVazios(c.dias[dia]);
  return c;
}

export const modelosDe = (refeicao, pessoas) => modelosPara(refeicao, pessoas, sorteio('lista')).sort((a, b) => a.nome.localeCompare(b.nome));

// ───────── Lista de compras ─────────
export function listaCompras(cardapio, pids, dias = [0, 1, 2, 3, 4, 5, 6]) {
  const m = new Map();
  const por = (c, g) => {
    if (!c) return;
    const k = c.nome;
    const x = m.get(k) ?? { nome: k, secao: c.secao, un: c.un, gun: c.gun, g: 0, partes: 0 };
    x.g += g * (c.f ?? 1);
    m.set(k, x);
  };
  for (const d of dias) {
    for (const r of Object.values(cardapio.dias[d]?.refeicoes ?? {})) {
      for (const it of r.itens) {
        for (const pid of pids) {
          const x = it[pid];
          if (!x) continue;
          const f = AL[x.al];
          if (f.partes) f.partes.forEach((c) => por(c, x.g));
          else por(f.compra, x.g);
        }
      }
    }
  }
  return [...m.values()].map((x) => ({ ...x, texto: quantidade(x) })).sort((a, b) => a.nome.localeCompare(b.nome));
}
function quantidade({ g, un, gun }) {
  if (un === 'un') return `${Math.ceil(g / gun)} un.`;
  if (un === 'L') return `${num(Math.ceil((g / 1000) * 2) / 2, 1)} L`;
  if (un === 'ml') return `${Math.ceil(g / 10) * 10} ml`;
  if (g > 950) return `${num(Math.ceil(g / 100) / 10, 1)} kg`;
  const passo = g < 100 ? 10 : 50;
  return `${Math.ceil(g / passo) * passo} g`;
}
