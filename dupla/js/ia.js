// Pedidos à IA: o que vai, em que formato volta e a conferência antes de usar.
// Nomes nunca são enviados: cada um vira "Pessoa 1" ou "Pessoa 2".

import { chamar } from './sync.js';
import { pref } from './estado.js';
import { EX, MUSCULOS, PADROES, nomeEx } from './dados/exercicios.js';
import { AL } from './dados/alimentos.js';
import { MODELOS, MOD, REFEICOES, DIVISOES, RESTRICOES, ESTILOS } from './dados/cardapios.js';
import { OBJETIVOS, EXPERIENCIAS, variacoes, podeFazer, prescrever, historico, tendencia } from './motor/treino.js';
import { modelosDe, permitido } from './motor/nutricao.js';
import { limitar, num, listar } from './motor/base.js';

export const temIA = () => !!pref('conexao') && !!pref('ia');

const SISTEMA = `Você é o treinador e nutricionista de apoio do Dupla, app particular de um casal que treina junto em academia no Brasil.
Escreva em português do Brasil, direto e gentil, em frases curtas. Trate a pessoa por você. Sem emojis, sem travessão, sem jargão sem explicação.
Regras que nunca mudam:
- Use somente os dados recebidos. Não invente números, cargas, resultados ou diagnósticos.
- Use somente os identificadores de exercícios e pratos que aparecem nas listas.
- Dor, tontura, falta de ar, gravidez, doença ou remédio: oriente procurar profissional de saúde. Não diagnostique nem trate.
- Não indique remédios, hormônios, anabolizantes, peptídeos, jejum prolongado, laxantes, diuréticos nem dietas abaixo da meta informada.
- Nada de culpa por comida ou por faltar ao treino. Não comente aparência.`;

const rotulo = (pid) => (pid === 'p1' ? 'Pessoa 1' : 'Pessoa 2');
const str = (description) => ({ type: 'string', description });
const lista = (items, maxItems) => ({ type: 'array', items, maxItems });
const obj = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required, additionalProperties: false });
const limpo = (s, n = 400) => String(s ?? '').replace(/\s*[—–]\s*/g, ', ').replace(/\s+/g, ' ').trim().slice(0, n);

async function pedir(mensagem, esquema, nivel) {
  const r = await chamar('ia', { sistema: SISTEMA, mensagem, esquema, nivel }, { limite: 120000 });
  return esquema ? r.json : r.texto;
}

// ───────── Treino ─────────
const FAIXAS = { '3-6': [3, 6], '5-8': [5, 8], '6-10': [6, 10], '8-12': [8, 12], '10-15': [10, 15], '12-20': [12, 20] };

function descreverPessoa(p) {
  return [`${rotulo(p.pid)}: objetivo "${OBJETIVOS[p.objetivo]}"; experiência "${EXPERIENCIAS[p.experiencia]}"; ${p.dias} dias por semana, ${p.minutos} min por treino`,
    p.prioridades?.length ? `prioridades: ${listar(p.prioridades.map((m) => MUSCULOS[m]))}` : 'sem músculo prioritário',
    p.articulacoes?.length ? `poupar: ${listar(p.articulacoes)}` : null,
    p.obsTreino ? `observação da pessoa: "${limpo(p.obsTreino, 200)}"` : null,
    p.cautela ? 'treina com cautela por orientação de saúde: manter longe da falha' : null].filter(Boolean).join('; ');
}

function opcoesDoItem(it, pessoas) {
  const quem = pessoas.filter((p) => it[p.pid]);
  if (!quem.length) return [];
  const ids = new Set(quem.flatMap((p) => [it[p.pid].ex, ...variacoes(it[p.pid].ex, p).filter((v) => v.mesmoPadrao).slice(0, 6).map((v) => v.ex)]));
  return [...ids].filter((id) => quem.some((p) => podeFazer(id, p, Math.max(2, p.experiencia ?? 1))));
}

/** A IA revisa o bloco montado pelas regras: troca exercícios, ajusta séries e explica. */
export async function revisarPlano({ plano, pessoas, sessoes, pedido, ciclo }) {
  const opcoes = {};
  const dias = plano.dias.map((d) => {
    const linhas = d.itens.filter((i) => i.papel !== 'cardio').map((i) => {
      opcoes[`${d.id}${i.id}`] = opcoesDoItem(i, pessoas);
      const quem = pessoas.filter((p) => i[p.pid]).map((p) => `${p.pid}: ${i[p.pid].ex} ${i[p.pid].series}x${i[p.pid].min}-${i[p.pid].max}`).join(' | ');
      return `  item ${i.id} (${PADROES[i.padrao]}, ${i.papel === 'P' ? 'principal' : i.papel === 'foco' ? 'foco individual' : 'acessório'}) ${quem}. Opções: ${opcoes[`${d.id}${i.id}`].join(', ')}`;
    });
    return `Dia ${d.id}, ${d.nome}, para ${d.de.join(' e ')}:\n${linhas.join('\n')}`;
  }).join('\n');
  const evol = pessoas.map((p) => {
    const l = [...new Set(sessoes.filter((s) => s.pid === p.pid && s.fim).slice(0, 24).flatMap((s) => s.itens.map((i) => i.ex)))].map((ex) => {
      const t = tendencia(historico(ex, p.pid, sessoes));
      return t.situacao === 'cedo' ? null : `${ex}: ${t.situacao}`;
    }).filter(Boolean).slice(0, 25);
    return l.length ? `${rotulo(p.pid)} no bloco anterior: ${l.join('; ')}` : null;
  }).filter(Boolean).join('\n');

  const mensagem = `Revise o bloco ${ciclo} de treino, com ${plano.semanas} semanas, já montado por regras.
${pessoas.map(descreverPessoa).join('\n')}
${plano.modo === 'dupla' ? 'Os dois treinam juntos e revezam as séries: mantenham o mesmo exercício nos itens principais e acessórios; só o foco individual pode ser diferente.' : 'Cada pessoa treina sozinha.'}
${evol}

${dias}

${pedido ? `Pedido deles: "${limpo(pedido, 600)}". Atenda o que for seguro e possível com as opções listadas; se algo não der, explique no resumo.` : 'Faça só as mudanças que melhoram o plano para esses objetivos. Se já estiver bom, mude pouco.'}
Responda com um nome curto para o bloco, um resumo de até 3 frases explicando as escolhas e as mudanças por item. Em cada mudança, "ex" precisa estar nas opções daquele item. Séries de 2 a 5.`;

  const r = await pedir(mensagem, obj({
    nome: str('Nome do bloco, até 4 palavras'), resumo: str('Até 3 frases'),
    mudancas: lista(obj({ dia: str('Letra do dia'), item: str('Número do item'), pessoa: { type: 'string', enum: ['p1', 'p2', 'ambos'] }, ex: str('Identificador do exercício'), series: { type: 'integer', minimum: 2, maximum: 5 }, faixa: { type: 'string', enum: Object.keys(FAIXAS) } }), 40),
  }), 'alto');
  return aplicarRevisao(plano, pessoas, r, opcoes);
}

export function aplicarRevisao(plano, pessoas, r, opcoes) {
  const novo = structuredClone(plano);
  let feitas = 0;
  for (const m of r?.mudancas ?? []) {
    const dia = novo.dias.find((d) => d.id === m.dia);
    const it = dia?.itens.find((i) => i.id === String(m.item));
    const perm = opcoes[`${m.dia}${m.item}`];
    if (!it || !perm?.includes(m.ex)) continue;
    for (const p of pessoas) {
      if (!it[p.pid] || (m.pessoa !== 'ambos' && m.pessoa !== p.pid)) continue;
      const repetido = dia.itens.some((o) => o !== it && o[p.pid]?.ex === m.ex);
      if (repetido || !podeFazer(m.ex, p, Math.max(2, p.experiencia ?? 1))) continue;
      const base = prescrever(m.ex, it.papel === 'P' ? 'P' : 'A', p, p.cautela);
      const x = { ...base, series: limitar(Math.round(m.series) || base.series, 2, 5) };
      const f = FAIXAS[m.faixa];
      const comRepeticoes = !['tempo', 'cardio', 'elastico'].includes(EX[m.ex].carga);
      if (f && comRepeticoes && !(p.cautela && f[0] < 8) && !((p.experiencia ?? 1) === 1 && f[0] < 6)) [x.min, x.max] = f;
      if (JSON.stringify(x) !== JSON.stringify(it[p.pid])) { it[p.pid] = x; feitas++; }
    }
  }
  return { plano: { ...novo, nome: limpo(r?.nome, 40) || novo.nome, nota: limpo(r?.resumo, 500), origem: 'ia' }, feitas };
}

// ───────── Cardápio ─────────
export async function escolherCardapio({ pessoas, pedido }) {
  const refs = Object.keys(REFEICOES).filter((r) => pessoas.some((p) => DIVISOES[p.alimentacao.refeicoes ?? 5][r]));
  const catalogo = Object.fromEntries(refs.map((r) => [r, modelosDe(r, pessoas.filter((p) => DIVISOES[p.alimentacao.refeicoes ?? 5][r])).map((m) => m.id)]));
  const quem = pessoas.map((p) => {
    const a = p.alimentacao;
    return `${rotulo(p.pid)}: objetivo "${OBJETIVOS[p.metas.objetivo] ?? 'saúde'}"; ${ESTILOS[a.estilo ?? 'tudo'].nome.toLowerCase()}${a.restricoes?.length ? `; ${a.restricoes.map((x) => RESTRICOES[x].nome.toLowerCase()).join(', ')}` : ''}${a.naoCome?.length ? `; não come ${a.naoCome.map((x) => AL[x]?.nome).join(', ')}` : ''}${a.obs ? `; observação: "${limpo(a.obs, 200)}"` : ''}`;
  }).join('\n');
  const r = await pedir(`Escolha os pratos de 7 dias (0 = segunda, 6 = domingo) para o casal cozinhar junto. As porções de cada um o app calcula depois.
${quem}
${pedido ? `Pedido deles: "${limpo(pedido, 600)}"` : 'Sem pedido especial: varie proteínas, inclua peixe uma ou duas vezes e evite repetir o mesmo prato em dias seguidos.'}
Pratos disponíveis por refeição:
${refs.map((x) => `${x}: ${catalogo[x].map((id) => `${id} (${MOD[id].nome})`).join('; ')}`).join('\n')}
Responda com uma escolha para cada refeição de cada dia, usando só os identificadores acima, e um resumo de até 2 frases.`,
  obj({ resumo: str('Até 2 frases'), dias: { type: 'array', minItems: 7, maxItems: 7, items: obj(Object.fromEntries(refs.map((x) => [x, { type: 'string', enum: catalogo[x] }]))) } }));
  const escolhas = {};
  (r?.dias ?? []).slice(0, 7).forEach((d, i) => { escolhas[i] = Object.fromEntries(refs.filter((x) => catalogo[x].includes(d?.[x])).map((x) => [x, d[x]])); });
  return { escolhas, nota: limpo(r?.resumo, 300) };
}

// ───────── Feedback da semana ─────────
export function pedidoFeedback(resumo, { perfil, metas, plano }) {
  const semNumeros = !!(metas?.semNumeros || metas?.bloqueado);
  const p = { pid: resumo.pid, ...perfil.treino, objetivo: perfil.objetivo };
  const exs = plano ? [...new Set(plano.dias.flatMap((d) => d.itens.map((i) => i[resumo.pid]?.ex).filter(Boolean)))] : [];
  const trocas = exs.map((ex) => `${ex} -> ${variacoes(ex, p).slice(0, 4).map((v) => v.ex).join(', ')}`);
  const t = resumo.treinos, c = resumo.comida, k = resumo.checkin;
  const linhas = [
    `Objetivo: ${OBJETIVOS[resumo.objetivo]}. Experiência: ${EXPERIENCIAS[p.experiencia]}.`,
    `Treinos: ${t.feitos} de ${t.previstos}; ${t.minutos} minutos; ${t.series} séries.`,
    resumo.bloco ? `Bloco: semana ${resumo.bloco.semana} de ${resumo.bloco.semanas}, fase ${resumo.bloco.fase.nome}${resumo.bloco.terminou ? ', terminou' : ''}.` : 'Sem bloco ativo.',
    resumo.esforco ? `Esforço médio relatado: ${num(resumo.esforco, 1)} de 10.` : null,
    `Séries por músculo (feito, faixa buscada): ${Object.keys(MUSCULOS).map((m) => `${m} ${num(resumo.volume[m], 1)} (${resumo.alvo[m].join('-')})`).join('; ')}.`,
    resumo.recordes.length ? `Marcas novas: ${resumo.recordes.map((x) => nomeEx(x.ex)).join(', ')}.` : 'Sem marcas novas.',
    resumo.parados.length ? `Exercícios parados há 3 sessões: ${resumo.parados.join(', ')}.` : null,
    Object.keys(resumo.dores).length ? `Dor relatada (1 leve a 3 forte): ${Object.entries(resumo.dores).map(([e, d]) => `${e} ${d}`).join(', ')}.` : null,
    k ? `Check-in (1 a 5): sono ${k.sono}, energia ${k.energia}, dor muscular ${k.dorMuscular}, estresse ${k.estresse ?? '-'}.${k.texto ? ` Comentário: "${limpo(k.texto, 300)}"` : ''}` : 'Sem check-in.',
    semNumeros ? 'Não fale de calorias, peso, medidas nem quantidades de comida.' : null,
    !semNumeros && resumo.peso?.porSemana != null ? `Peso: ${num(resumo.peso.porSemana, 2)} kg por semana (${num(resumo.peso.pct, 2)}% do peso).` : null,
    !semNumeros && c.dias ? `Alimentação: ${c.dias} dias registrados; ${num(c.adesao * 100)}% das refeições do plano; média de ${num(c.kcal)} kcal e ${num(c.p)} g de proteína para metas de ${num(c.metaKcal)} e ${num(c.metaP)}.` : null,
  ].filter(Boolean);
  const mensagem = `Faça o feedback da semana desta pessoa.\n${linhas.join('\n')}\nTrocas possíveis (exercício atual -> opções):\n${trocas.join('\n')}
Escreva uma abertura de uma frase, até 3 pontos do que foi bem, até 3 pontos para ajustar e uma orientação para a próxima semana. Cada ponto cita um dado acima.
Sugira de 0 a 3 ajustes, só quando os dados pedirem. Tipos: ${semNumeros ? '' : '"kcal" (delta entre -150 e 150), '}"series" (musculo e delta de -1 a 1), "troca" (de e para, da lista), "alivio" (semana leve). Campos que não se aplicam ficam vazios ou 0.`;
  const esquema = obj({
    abertura: str('Uma frase'), bom: lista({ type: 'string' }, 3), olho: lista({ type: 'string' }, 3), proxima: str('Uma ou duas frases'),
    ajustes: lista(obj({ tipo: { type: 'string', enum: semNumeros ? ['series', 'troca', 'alivio'] : ['kcal', 'series', 'troca', 'alivio'] }, delta: { type: 'integer' }, musculo: { type: 'string', enum: ['', ...Object.keys(MUSCULOS)] }, de: { type: 'string' }, para: { type: 'string' }, titulo: str('Até 8 palavras'), motivo: str('Uma frase') }), 3),
  });
  return { sistema: SISTEMA, mensagem, esquema };
}
export async function gerarFeedback(resumo, ctx) {
  const q = pedidoFeedback(resumo, ctx);
  return chamar('ia', { ...q }, { limite: 120000 }).then((r) => r.json);
}
/** Confere a resposta: só passa ajuste que o app sabe aplicar e dentro dos limites. */
export function conferirFeedback(f, { perfil, metas, plano, pid }) {
  if (!f) return null;
  const p = { ...perfil.treino, objetivo: perfil.objetivo };
  const atuais = new Set((plano?.dias ?? []).flatMap((d) => d.itens.map((i) => i[pid]?.ex).filter(Boolean)));
  const ajustes = (f.ajustes ?? []).map((a) => {
    const t = { tipo: a.tipo, titulo: limpo(a.titulo, 80), motivo: limpo(a.motivo, 220) };
    if (a.tipo === 'kcal' && !metas?.semNumeros && !metas?.bloqueado) { const d = limitar(Math.round(a.delta / 10) * 10, -150, 150); return Math.abs(d) >= 50 ? { ...t, delta: d } : null; }
    if (a.tipo === 'series' && MUSCULOS[a.musculo] && a.delta) return { ...t, musculo: a.musculo, delta: Math.sign(a.delta) };
    if (a.tipo === 'troca' && atuais.has(a.de) && !atuais.has(a.para) && variacoes(a.de, p).some((v) => v.ex === a.para)) return { ...t, de: a.de, para: a.para };
    if (a.tipo === 'alivio') return t;
    return null;
  }).filter((x) => x?.titulo).slice(0, 3);
  return { abertura: limpo(f.abertura, 240), bom: (f.bom ?? []).slice(0, 3).map((x) => limpo(x, 240)), olho: (f.olho ?? []).slice(0, 3).map((x) => limpo(x, 240)), proxima: limpo(f.proxima, 320), ajustes };
}

// ───────── Perguntas e comida por texto ─────────
export async function perguntar(pergunta, contexto) {
  const t = await pedir(`Contexto da pessoa:\n${contexto}\n\nPergunta: "${limpo(pergunta, 800)}"\nResponda em até 120 palavras, em texto corrido, sem listas nem símbolos de formatação.`, null);
  return String(t ?? '').replace(/[*#_`]/g, '').replace(/\s*[—–]\s*/g, ', ').trim().slice(0, 1600);
}
export async function estimarComida(texto) {
  const r = await pedir(`Estime a composição do que a pessoa comeu, usando porções brasileiras comuns quando a quantidade não estiver dita: "${limpo(texto, 400)}"`,
    obj({ itens: lista(obj({ nome: str('Alimento e quantidade'), g: { type: 'number' }, kcal: { type: 'number', minimum: 0, maximum: 3000 }, proteina: { type: 'number', minimum: 0, maximum: 300 }, carboidrato: { type: 'number', minimum: 0, maximum: 500 }, gordura: { type: 'number', minimum: 0, maximum: 300 } }), 10) }));
  return (r?.itens ?? []).filter((i) => i.nome && i.kcal >= 0).map((i) => ({ nome: limpo(i.nome, 80), kcal: Math.round(i.kcal), p: Math.round(i.proteina), c: Math.round(i.carboidrato), g: Math.round(i.gordura), estimado: true }));
}

export { MODELOS, permitido };
