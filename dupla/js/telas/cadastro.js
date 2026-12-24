// Perfil inicial em cinco passos. Os mesmos passos servem para editar depois.

import { html, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import { Botao, Campo, Opcoes, Interruptor, Alerta, Secao, paraNumero, Ficha } from '../ui/componentes.js';
import { OBJETIVOS, EXPERIENCIAS } from '../motor/treino.js';
import { ATIVIDADES } from '../motor/nutricao.js';
import { CONDICOES, avaliarSaude } from '../motor/saude.js';
import { MUSCULOS, LOCAIS, EQUIPAMENTOS, ARTICULACOES } from '../dados/exercicios.js';
import { RESTRICOES, ESTILOS } from '../dados/cardapios.js';
import { idade, hojeISO, novoId } from '../motor/base.js';

const SEXO = { F: 'Feminino', M: 'Masculino' };

export function lerFormulario(pid) {
  const p = E.perfil(pid) ?? {}, c = E.corpo(pid) ?? {};
  const t = p.treino ?? {}, a = p.alimentacao ?? {};
  const ult = E.medidas(pid).filter((m) => m.peso).at(-1);
  return {
    nome: p.nome ?? '', sexo: c.sexo ?? '', nascimento: c.nascimento ?? '', altura: c.altura ? String(c.altura) : '', peso: String(ult?.peso ?? c.peso ?? '').replace('.', ','),
    objetivo: p.objetivo ?? '', prioridades: t.prioridades ?? [],
    experiencia: t.experiencia ? String(t.experiencia) : '', local: t.local ?? 'completa', equip: t.equip ?? LOCAIS.completa.equip,
    dias: t.dias ? String(t.dias) : '4', minutos: t.minutos ? String(t.minutos) : '60', cardio: String(t.cardio ?? 0), atividade: c.atividade ?? '', modo: E.config().modo ?? 'dupla',
    condicoes: c.condicoes ?? [], nenhuma: !!p.pronto && !!c.sexo && !c.semSaude && !c.condicoes.length, liberado: !!c.liberado, articulacoes: t.articulacoes ?? [], obsTreino: t.obsTreino ?? '',
    refeicoes: String(a.refeicoes ?? 5), estilo: a.estilo ?? 'tudo', restricoes: a.restricoes ?? [], naoCome: a.naoCome ?? [], suplemento: !!a.suplemento, semNumeros: !!a.semNumeros, juntos: a.juntos !== false, marmita: !!a.marmita, obs: a.obs ?? '',
  };
}

const CHECAR = {
  voce: (f) => {
    const e = {};
    if (!f.nome.trim()) e.nome = 'Escreva como quer ser chamado.';
    if (!f.sexo) e.sexo = 'Escolha uma opção.';
    const a = f.nascimento ? idade(f.nascimento) : null;
    if (a == null || Number.isNaN(a) || a > 100) e.nascimento = 'Informe a data de nascimento.';
    else if (a < 18) e.nascimento = 'O app monta planos só para adultos.';
    const h = paraNumero(f.altura), p = paraNumero(f.peso);
    const cm = h && h < 3 ? h * 100 : h;
    if (!cm || cm < 120 || cm > 230) e.altura = 'Altura em centímetros, como 172.';
    if (!p || p < 35 || p > 300) e.peso = 'Peso em quilos, como 74,5.';
    return e;
  },
  objetivo: (f) => (f.objetivo ? {} : { objetivo: 'Escolha o objetivo principal.' }),
  rotina: (f) => ({ ...(f.experiencia ? {} : { experiencia: 'Escolha uma opção.' }), ...(f.atividade ? {} : { atividade: 'Escolha uma opção.' }) }),
  saude: (f) => (f.condicoes.length || f.nenhuma ? {} : { condicoes: 'Marque uma condição ou "Nenhuma delas".' }),
  comida: () => ({}),
};

function Voce({ f, m, e }) {
  return html`
    <${Campo} rotulo="Como quer ser chamado" valor=${f.nome} aoMudar=${m('nome')} erro=${e.nome} maxlength="20" autocomplete="given-name" />
    <${Opcoes} rotulo="Sexo biológico" ajuda="Entra só na fórmula do gasto de energia." nome="sexo" valor=${f.sexo} opcoes=${SEXO} aoMudar=${m('sexo')} iguais />
    ${e.sexo && html`<p class="erro">${e.sexo}</p>`}
    <${Campo} rotulo="Data de nascimento" tipo="date" valor=${f.nascimento} aoMudar=${m('nascimento')} erro=${e.nascimento} max=${hojeISO()} />
    <div class="dupla-campos">
      <${Campo} rotulo="Altura" tipo="numero" unidade="cm" valor=${f.altura} aoMudar=${m('altura')} erro=${e.altura} />
      <${Campo} rotulo="Peso" tipo="numero" unidade="kg" valor=${f.peso} aoMudar=${m('peso')} erro=${e.peso} />
    </div>`;
}
function Objetivo({ f, m, e }) {
  return html`
    <${Opcoes} rotulo="Objetivo principal" nome="objetivo" valor=${f.objetivo} opcoes=${OBJETIVOS} aoMudar=${m('objetivo')} coluna />
    ${e.objetivo && html`<p class="erro">${e.objetivo}</p>`}
    <${Opcoes} rotulo="Onde quer caprichar mais" ajuda="Até três. Esses músculos ganham mais séries." nome="prioridades" valor=${f.prioridades} opcoes=${MUSCULOS} aoMudar=${m('prioridades')} varias maximo=${3} />`;
}
function Rotina({ f, m, e, ajustar }) {
  return html`
    <${Opcoes} rotulo="Experiência com musculação" nome="exp" valor=${f.experiencia} opcoes=${EXPERIENCIAS} aoMudar=${m('experiencia')} coluna />
    ${e.experiencia && html`<p class="erro">${e.experiencia}</p>`}
    <${Opcoes} rotulo="Onde treina" nome="local" valor=${f.local} opcoes=${Object.entries(LOCAIS).map(([k, l]) => [k, l.nome])} aoMudar=${(k) => ajustar({ local: k, equip: LOCAIS[k].equip })} />
    <${Opcoes} rotulo="O que tem lá" ajuda="Desmarque o que faltar." nome="equip" valor=${f.equip} opcoes=${EQUIPAMENTOS} aoMudar=${m('equip')} varias />
    <${Opcoes} rotulo="Treinos por semana" nome="dias" valor=${f.dias} opcoes=${['2', '3', '4', '5', '6'].map((x) => [x, x])} aoMudar=${m('dias')} iguais />
    <${Opcoes} rotulo="Minutos por treino" nome="min" valor=${f.minutos} opcoes=${['30', '45', '60', '75', '90'].map((x) => [x, x])} aoMudar=${m('minutos')} iguais />
    <${Opcoes} rotulo="Cardio no fim do treino" nome="cardio" valor=${f.cardio} opcoes=${[['0', 'Não'], ['10', '10 min'], ['15', '15 min'], ['20', '20 min']]} aoMudar=${m('cardio')} iguais />
    <${Opcoes} rotulo="Fora da academia, seu dia é" nome="atividade" valor=${f.atividade} opcoes=${Object.entries(ATIVIDADES).map(([k, a]) => [k, a.nome])} aoMudar=${m('atividade')} coluna />
    ${e.atividade && html`<p class="erro">${e.atividade}</p>`}
    <${Interruptor} rotulo="Treinamos juntos" ajuda="O bloco usa os mesmos exercícios e vocês revezam as séries." valor=${f.modo === 'dupla'} aoMudar=${(v) => m('modo')(v ? 'dupla' : 'solo')} />`;
}
function Saude({ f, m, e, ajustar }) {
  const s = avaliarSaude(f.condicoes, f.liberado);
  const pede = avaliarSaude(f.condicoes, false).treino === 'liberacao';
  return html`
    <${Opcoes} rotulo="Alguma dessas condições?" ajuda="A resposta fica só neste celular. A planilha e a IA recebem apenas o efeito dela, como treinar com cautela." nome="cond" varias coluna
      valor=${f.nenhuma ? ['nenhuma'] : f.condicoes} opcoes=${[...Object.entries(CONDICOES), ['nenhuma', 'Nenhuma delas']]}
      aoMudar=${(l) => { const n = l.includes('nenhuma') && !f.nenhuma; ajustar(n ? { nenhuma: true, condicoes: [], liberado: false } : { nenhuma: false, condicoes: l.filter((x) => x !== 'nenhuma') }); }} />
    ${e.condicoes && html`<p class="erro">${e.condicoes}</p>`}
    ${s.textos.map((t) => html`<${Alerta} key=${t}>${t}<//>`)}
    ${pede && html`<${Interruptor} rotulo="Tenho liberação médica para treinar" valor=${f.liberado} aoMudar=${m('liberado')} />`}
    <${Opcoes} rotulo="Articulações para poupar" ajuda="O plano evita exercícios que costumam incomodar essas regiões." nome="art" varias valor=${f.articulacoes} opcoes=${ARTICULACOES} aoMudar=${m('articulacoes')} />
    <${Campo} rotulo="Algo mais sobre o treino" ajuda="Lesão antiga, exercício que não gosta, equipamento que vive ocupado. A IA lê este campo." area valor=${f.obsTreino} aoMudar=${m('obsTreino')} maxlength="300" />`;
}
// Cada opção tira todas as preparações daquele alimento
const NAO_COME = {
  Frango: ['frango', 'sobrecoxa', 'frango_desfiado'], 'Carne vermelha': ['patinho', 'coxao_mole', 'carne_moida'], Atum: ['atum', 'atum_recheio'], Sardinha: ['sardinha'], Salmão: ['salmao'],
  Feijão: ['feijao', 'feijao_preto', 'feijao_fradinho'], Lentilha: ['lentilha'], Queijos: ['queijo_minas', 'mussarela', 'ricota', 'requeijao'], Iogurte: ['iogurte', 'iogurte_desnatado', 'iogurte_zero'],
  Leite: ['leite', 'leite_desnatado', 'leite_zero', 'leite_soja'], Aveia: ['aveia', 'aveia_sg'], Tapioca: ['tapioca'], Cuscuz: ['cuscuz', 'cuscuz_cafe'], 'Batata-doce': ['batata_doce', 'batata_doce_lanche'], Mandioca: ['mandioca'],
  'Tofu e soja': ['tofu', 'soja_texturizada'], 'Pasta de amendoim': ['pasta_amendoim'], Brócolis: ['brocolis'], Couve: ['couve'], 'Couve-flor': ['couve_flor'], Abóbora: ['abobora'], Abobrinha: ['abobrinha'], Berinjela: ['berinjela'],
  Beterraba: ['beterraba'], Chuchu: ['chuchu'], Vagem: ['vagem'], Mamão: ['mamao'], Abacate: ['abacate'],
};
function Comida({ f, m }) {
  const fora = Object.keys(NAO_COME).filter((k) => NAO_COME[k].every((id) => f.naoCome.includes(id)));
  const cuidado = avaliarSaude(f.condicoes, true);
  return html`
    ${cuidado.comida === 'nao' && html`<${Alerta}>Pela condição marcada em Saúde, o app não monta seu cardápio.<//>`}
    <${Opcoes} rotulo="Refeições por dia" nome="ref" valor=${f.refeicoes} opcoes=${['3', '4', '5', '6'].map((x) => [x, x])} aoMudar=${m('refeicoes')} iguais />
    <${Opcoes} rotulo="Estilo" nome="estilo" valor=${f.estilo} opcoes=${Object.entries(ESTILOS).map(([k, x]) => [k, x.nome])} aoMudar=${m('estilo')} />
    <${Opcoes} rotulo="Restrições" nome="rest" varias valor=${f.restricoes} opcoes=${Object.entries(RESTRICOES).map(([k, x]) => [k, x.nome])} aoMudar=${m('restricoes')} />
    <${Opcoes} rotulo="O que você não come" nome="nao" varias valor=${fora} opcoes=${Object.keys(NAO_COME).map((k) => [k, k])} aoMudar=${(l) => m('naoCome')(l.flatMap((k) => NAO_COME[k]))} />
    <${Interruptor} rotulo="Uso proteína em pó" ajuda="Entra em mingau, iogurte e vitamina." valor=${f.suplemento} aoMudar=${m('suplemento')} />
    <${Interruptor} rotulo="Cozinhamos juntos" ajuda="Mesmo prato para os dois, cada um com sua porção." valor=${f.juntos} aoMudar=${m('juntos')} />
    <${Interruptor} rotulo="Prefiro preparar para três dias" ajuda="Repete almoço e jantar para cozinhar menos vezes." valor=${f.marmita} aoMudar=${m('marmita')} />
    <${Interruptor} rotulo="Esconder calorias e peso" ajuda="O cardápio mostra só as porções." valor=${f.semNumeros} aoMudar=${m('semNumeros')} />
    <${Campo} rotulo="Algo mais sobre comida" ajuda="Horários, orçamento, o que mais gosta. A IA lê este campo." area valor=${f.obs} aoMudar=${m('obs')} maxlength="300" />`;
}

export const PASSOS = [
  ['voce', 'Sobre você', Voce], ['objetivo', 'Objetivo', Objetivo], ['rotina', 'Rotina', Rotina], ['saude', 'Saúde', Saude], ['comida', 'Alimentação', Comida],
];

export function salvarFormulario(pid, f) {
  const h = paraNumero(f.altura);
  const altura = Math.round(h < 3 ? h * 100 : h), peso = Math.round(paraNumero(f.peso) * 10) / 10;
  const antes = E.perfil(pid) ?? {};
  const ult = E.medidas(pid).filter((x) => x.peso).at(-1);
  E.gravar('corpo', pid, null, { sexo: f.sexo, nascimento: f.nascimento, altura, peso, atividade: f.atividade });
  E.gravar('saude', pid, null, { condicoes: f.condicoes, liberado: f.liberado });
  if (!ult || ult.peso !== peso) E.gravar('medida', pid, hojeISO(), { ...(E.ler('medida', pid, hojeISO()) ?? {}), data: hojeISO(), peso });
  E.gravar('perfil', pid, null, {
    ...antes, pronto: true, nome: f.nome.trim(), objetivo: f.objetivo,
    treino: { experiencia: +f.experiencia, local: f.local, equip: f.equip, dias: +f.dias, minutos: +f.minutos, cardio: +f.cardio, prioridades: f.prioridades, articulacoes: f.articulacoes, obsTreino: f.obsTreino.trim() },
    alimentacao: { refeicoes: +f.refeicoes, estilo: f.estilo, restricoes: f.restricoes, naoCome: f.naoCome, suplemento: f.suplemento, semNumeros: !!f.semNumeros, juntos: f.juntos, marmita: f.marmita, obs: f.obs.trim() },
  });
  if (E.config().modo !== f.modo || !E.config().semente) E.gravar('config', 'casa', null, { ...E.config(), modo: f.modo, semente: E.config().semente ?? novoId('s') });
  E.publicarMetas(pid);
}

function useFormulario(pid) {
  const [f, setF] = useState(() => lerFormulario(pid));
  const [erros, setErros] = useState({});
  const ajustar = (x) => setF((a) => ({ ...a, ...x }));
  const m = (k) => (v) => { ajustar({ [k]: v }); setErros((e) => (e[k] ? { ...e, [k]: undefined } : e)); };
  const conferir = (k) => {
    const e = CHECAR[k](f);
    setErros(e);
    if (Object.keys(e).length) setTimeout(() => document.querySelector('[aria-invalid="true"], .erro')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 0);
    return !Object.keys(e).length;
  };
  return { f, m, ajustar, erros, conferir };
}

/** so: chaves dos passos a mostrar. Celular novo, por exemplo, só precisa da parte de saúde. */
export function Cadastro({ pid, so, aoTerminar, aoCancelar, naoSouEu }) {
  const F = useFormulario(pid);
  const [i, setI] = useState(0);
  const passos = so ? PASSOS.filter((p) => so.includes(p[0])) : PASSOS;
  const [chave, titulo, Passo] = passos[i];
  const par = pid !== E.eu();
  const avancar = () => {
    if (!F.conferir(chave)) return;
    if (i < passos.length - 1) { setI(i + 1); scrollTo(0, 0); return; }
    salvarFormulario(pid, F.f);
    scrollTo(0, 0);
    aoTerminar();
  };
  return html`<main class="tela tela--cheia">
    ${passos.length > 1 && html`<div class="progresso" role="img" aria-label=${`Passo ${i + 1} de ${passos.length}`}>${passos.map((_, k) => html`<div key=${k} data-feito=${k <= i ? '' : null}></div>`)}</div>`}
    <h1>${titulo}</h1>
    ${so && html`<p class="quieto" style="margin-top:8px">Olá, ${F.f.nome}. Seu perfil já veio da planilha. Falta só esta parte, que não sai do celular.</p>
      <${Botao} tipo="texto" class="encosta" onClick=${naoSouEu}>Não sou ${F.f.nome}<//>`}
    ${par && i === 0 && html`<p class="quieto" style="margin-top:8px">Perfil do seu par, preenchido neste aparelho.</p>`}
    <form class="pilha" style="margin-top:24px;gap:24px" onSubmit=${(e) => { e.preventDefault(); avancar(); }} novalidate>
      <${Passo} f=${F.f} m=${F.m} e=${F.erros} ajustar=${F.ajustar} />
      <div class="lado lado--entre">
        ${i > 0 ? html`<${Botao} tipo="leve" onClick=${() => { setI(i - 1); scrollTo(0, 0); }}>Voltar<//>` : aoCancelar ? html`<${Botao} tipo="leve" onClick=${aoCancelar}>Cancelar<//>` : html`<span></span>`}
        <button class="botao botao--cheio" type="submit">${i < passos.length - 1 ? 'Continuar' : 'Concluir'}</button>
      </div>
    </form></main>`;
}

/** Edita um passo só, dentro de uma ficha. */
export function EditarPasso({ pid, passo, aoFechar }) {
  const F = useFormulario(pid);
  const [chave, titulo, Passo] = PASSOS.find((p) => p[0] === passo);
  return html`<${Ficha} titulo=${titulo} aoFechar=${aoFechar} pe=${html`<${Botao} tipo="cheio" onClick=${() => { if (F.conferir(chave)) { salvarFormulario(pid, F.f); aoFechar(true); } }}>Salvar<//>`}>
    <div class="pilha" style="gap:24px"><${Passo} f=${F.f} m=${F.m} e=${F.erros} ajustar=${F.ajustar} /></div><//>`;
}
export { Secao };
