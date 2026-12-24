// Perfil que mudou depois da montagem: diz o que ficou para trás e refaz treino e cardápio.

import { html, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import * as A from '../acoes.js';
import { temIA } from '../ia.js';
import { Botao, Ficha, Alerta, avise, useTarefa } from '../ui/componentes.js';
import { listar, num, plural } from '../motor/base.js';
import { aoVivo, treinoDoPar } from '../vivo.js';

const TREINO = { minutos: 'o tempo por treino', cardio: 'o cardio', aparelhos: 'os aparelhos', experiencia: 'a experiência', objetivo: 'o objetivo', prioridades: 'onde caprichar', articulacoes: 'as articulações a poupar', cautela: 'a parte de saúde', obs: 'a observação sobre o treino' };
const COMIDA = { estilo: 'o estilo', restricoes: 'as restrições', naoCome: 'o que não come', suplemento: 'a proteína em pó', juntos: 'cozinhar juntos', marmita: 'o preparo para três dias', obs: 'a observação sobre comida' };

// Com treino em andamento, o bloco só pode mudar depois que ele terminar
const treinoParado = () => (aoVivo() || treinoDoPar() ? null : A.treinoDefasado());
export const temParaRefazer = () => !!(treinoParado() || A.cardapioDefasado());

/** Do par só aparece que o perfil mudou, nunca o quê. */
function frase(x, { nomes, unidade, chave, onde }) {
  const meu = x.pid === E.eu(), dono = meu ? 'Seu perfil' : `O perfil de ${E.nome(x.pid)}`;
  const resto = x.campos.filter((k) => k !== chave).map((k) => nomes[k]);
  const f = [];
  if (x.campos.includes(chave)) f.push(`${dono} pede ${plural(x.pede, ...unidade)}, e ${onde} tem ${x.tem}.`);
  if (resto.length) f.push(meu ? `Você ${f.length ? 'também ' : ''}mudou ${listar(resto)}, e ${onde} ainda não acompanha.` : f.length ? '' : `${dono} mudou, e ${onde} ainda não acompanha.`);
  return f.filter(Boolean).join(' ');
}
function textoTreino(d) {
  const f = d.quem.map((x) => {
    if (!x.saiu) return frase(x, { nomes: TREINO, unidade: ['treino por semana', 'treinos por semana'], chave: 'dias', onde: 'o bloco atual' });
    return x.pid === E.eu() ? 'Pela parte de saúde, seu treino sai do bloco.' : `O perfil de ${E.nome(x.pid)} mudou, e o bloco atual ainda não acompanha.`;
  });
  if (d.modo) f.push(`Vocês passaram a treinar ${d.modo === 'solo' ? 'cada um no seu' : 'juntos'}, e o bloco atual ainda não acompanha.`);
  return f.join(' ');
}
function textoComida(d) {
  return d.quem.map((x) => {
    const quem = x.pid === E.eu() ? 'você' : E.nome(x.pid);
    const fora = x.fora.length ? `O cardápio ainda tem ${listar([...x.fora.slice(0, 3).map((n) => n.toLowerCase()), ...(x.fora.length > 3 ? ['outros alimentos'] : [])])}, que ${quem} tirou do perfil.` : '';
    return fora || frase(x, { nomes: COMIDA, unidade: ['refeição por dia', 'refeições por dia'], chave: 'refeicoes', onde: 'o cardápio atual' });
  }).join(' ');
}
/** O que mais acontece ao refazer o treino. */
function efeitos() {
  const f = [];
  if (A.resumoBloco()?.feitas) f.push('o bloco recomeça na semana 1, com o histórico de cargas guardado');
  if (A.metaMudou()) { const m = E.metas(E.eu()); f.push(m.semNumeros ? 'as porções do cardápio são acertadas' : `as porções do cardápio passam de ${num(E.cardapioAtual().metas[E.eu()])} para ${num(m.kcal)} kcal`); }
  return f.length ? ` Ao refazer, ${f.join(', e ')}.` : '';
}

function Aviso({ texto, acao, pronto, refazer, manter }) {
  const t = useTarefa();
  const vai = async () => { const a = await t.rodar(refazer); if (a !== undefined) avise(a || pronto); };
  return html`<div class="aviso-perfil"><${Alerta} icone="trocar"><p>${texto}</p>
    <div class="lado"><${Botao} ocupado=${t.ocupado} onClick=${vai}>${acao}<//>${manter && html`<${Botao} tipo="texto" disabled=${t.ocupado} onClick=${manter}>Manter o atual<//>`}</div>
    ${t.erro && html`<p class="erro">${t.erro}</p>`}<//></div>`;
}
export function AvisoTreino() {
  const d = treinoParado();
  return d && html`<${Aviso} texto=${textoTreino(d) + efeitos()} acao="Refazer o treino" pronto="Treino refeito com o perfil novo." refazer=${() => A.atualizarPeloPerfil({ treino: true })} manter=${d.quem.some((x) => x.saiu) ? null : A.manterBloco} />`;
}
export function AvisoCardapio() {
  const d = A.cardapioDefasado();
  // Alimento que a pessoa tirou pode ser alergia: esse aviso só sai quando o cardápio muda
  return d && html`<${Aviso} texto=${textoComida(d)} acao="Refazer o cardápio" pronto="Cardápio refeito com o perfil novo." refazer=${() => A.atualizarPeloPerfil({ comida: true })} manter=${d.quem.some((x) => x.fora.length) ? null : A.manterCardapio} />`;
}

/** Logo depois de salvar o perfil. "Agora não" deixa os avisos nas abas. */
export function FichaRefazer({ aoFechar }) {
  const [d] = useState(() => ({ treino: treinoParado(), comida: A.cardapioDefasado() }));
  const t = useTarefa();
  const oQue = d.treino && d.comida ? 'treino e cardápio' : d.treino ? 'o treino' : 'o cardápio';
  const vai = async () => {
    const a = await t.rodar(() => A.atualizarPeloPerfil({ treino: !!d.treino, comida: !!d.comida }));
    if (a !== undefined) { aoFechar(); avise(a || `${d.treino && d.comida ? 'Treino e cardápio refeitos' : d.treino ? 'Treino refeito' : 'Cardápio refeito'} com o perfil novo.`); }
  };
  return html`<${Ficha} titulo=${`Refazer ${oQue}?`} aoFechar=${aoFechar} pe=${html`<${Botao} tipo="leve" onClick=${aoFechar}>Agora não<//><${Botao} tipo="cheio" ocupado=${t.ocupado} onClick=${vai}>Refazer<//>`}><div class="pilha">
    <p>Perfil salvo. ${d.treino && textoTreino(d.treino) + (d.comida ? '' : efeitos())}</p>
    ${d.comida && html`<p>${textoComida(d.comida)}</p>`}
    ${temIA() && html`<p class="quieto menor">A IA revisa a montagem, o que pode levar até um minuto.</p>`}
    ${t.erro && html`<${Alerta} erro>${t.erro}<//>`}</div><//>`;
}
