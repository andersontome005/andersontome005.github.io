// Ficha do exercício (como fazer, histórico, anotações) e ficha de troca.

import { html, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import { Campo, Opcoes, Ficha, Abas, Icone } from '../ui/componentes.js';
import { Linha } from '../ui/graficos.js';
import { EX, EXERCICIOS, MUSCULOS, CARGAS, PADROES, linkVideo } from '../dados/exercicios.js';
import { historico, umaRM, variacoes, podeFazer } from '../motor/treino.js';
import { num, dataCurta, hojeISO, listar } from '../motor/base.js';

const semKg = (e) => ['elastico', 'tempo', 'corpo'].includes(e?.carga);
/** "60 × 10", "45 s", "12 rep." */
export function textoSerie(ex, s) {
  const e = EX[ex];
  if (!s) return '';
  if (e?.carga === 'cardio') return `${num(s.reps)} min`;
  const r = e?.carga === 'tempo' ? `${num(s.reps)} s` : num(s.reps);
  if (semKg(e) && !s.kg) return e.carga === 'tempo' ? r : `${r} rep.`;
  if (e?.carga === 'elastico') return `nível ${num(s.kg)} × ${r}`;
  return `${num(s.kg, 2)} × ${r}`;
}
export const textoAlvo = (x) => {
  const e = EX[x.ex];
  if (e?.carga === 'cardio') return `${x.max} min`;
  return `${x.series} × ${x.min}–${x.max}${e?.carga === 'tempo' ? ' s' : ''}`;
};
export const musculosDe = (ex) => {
  const e = EX[ex];
  if (e?.padrao === 'cardio') return 'Cardio';
  return e?.foco ?? listar([...(e?.prim ?? []), ...(e?.sec ?? [])].map((m, i) => (i ? MUSCULOS[m].toLowerCase() : MUSCULOS[m])));
};
export function ultimaVez(pid, ex) {
  const h = historico(ex, pid, E.sessoes(pid))[0];
  return h ? h.series.map((s) => textoSerie(ex, s)).filter((x, i, l) => l.indexOf(x) === i).slice(0, 3).join(', ') : '';
}

export function FichaExercicio({ ex, pids, aoFechar, extra }) {
  const lista = pids.filter((p) => E.temPerfil(p));
  const [pid, setPid] = useState(lista.includes(E.eu()) ? E.eu() : lista[0]);
  const e = EX[ex];
  const n = E.nota(pid, ex);
  const [texto, setTexto] = useState(null);
  const h = historico(ex, pid, E.sessoes(pid));
  const pts = h.slice(0, 20).reverse().map((x) => ({ x: x.data, y: Math.max(...x.series.map((s) => (semKg(e) ? s.reps : umaRM(s.kg, s.reps, 0)))), rotulo: dataCurta(hojeISO(new Date(x.data))) }));
  const guardar = (d) => E.gravar('nota', pid, ex, { ...E.nota(pid, ex), ex, ...d });
  return html`<${Ficha} titulo=${e?.nome ?? 'Exercício'} aoFechar=${() => { if (texto !== null) guardar({ texto: texto.trim() }); aoFechar(); }}>
    <div class="pilha">
      <p class="quieto">${musculosDe(ex)}</p>
      <ul class="pontos-texto">${(e?.dicas ?? []).map((d) => html`<li key=${d}>${d}</li>`)}</ul>
      <a class="botao botao--leve" href=${linkVideo(ex)} target="_blank" rel="noopener"><${Icone} n="video" />Ver execução no YouTube</a>
      ${extra}
      ${lista.length > 1 && html`<${Abas} rotulo="De quem" valor=${pid} opcoes=${lista.map((p) => [p, E.nome(p)])} aoMudar=${(p) => { if (texto !== null) guardar({ texto: texto.trim() }); setTexto(null); setPid(p); }} />`}
      ${h.length ? html`<div>
        ${pts.length >= 3 && !e.inverso && html`<${Linha} pontos=${pts} unidade=${semKg(e) ? (e.carga === 'tempo' ? 's' : 'rep.') : 'kg'} casas=${semKg(e) ? 0 : 1} descricao=${`Evolução de ${e.nome}`} /><p class="quieto menor">${semKg(e) ? 'Melhor série de cada treino.' : 'Carga máxima estimada para uma repetição, pela melhor série de cada treino.'}</p>`}
        <ul class="lista">${h.slice(0, 6).map((x) => html`<li class="linha" key=${x.sessao}><span class="linha-corpo num">${x.series.map((s) => textoSerie(ex, s)).join('   ')}${x.nota && html`<span class="quieto menor">${x.nota}</span>`}</span><span class="linha-fim quieto menor">${dataCurta(hojeISO(new Date(x.data)))}</span></li>`)}</ul></div>`
      : html`<p class="quieto">Sem registro ainda. O histórico de cargas aparece aqui depois do primeiro treino.</p>`}
      <${Campo} rotulo="Anotação fixa" ajuda="Aparece sempre que este exercício vier. Ex.: banco no furo 4, pegada aberta." area valor=${texto ?? n.texto ?? ''} aoMudar=${setTexto} maxlength="300" />
      ${CARGAS[e?.carga]?.usaKg && !semKg(e) && html`<${Opcoes} rotulo="Menor aumento de carga que dá para fazer" nome="inc" iguais valor=${String(n.inc ?? e.inc)} opcoes=${[...new Set(['1', '2', '2.5', '5', '10', String(e.inc)])].sort((a, b) => a - b).map((x) => [x, `${num(+x, 2)} kg`])} aoMudar=${(v) => guardar({ inc: +v })} />`}
      <${Opcoes} rotulo="Nos próximos blocos" nome="gosto" iguais valor=${String(n.gosto ?? 0)} opcoes=${[['1', 'Quero mais'], ['0', 'Tanto faz'], ['-1', 'Evitar']]} aoMudar=${(v) => guardar({ gosto: +v })} />
    </div><//>`;
}

/**
 * Troca de exercício. itens: { pid: exAtual }. aoEscolher({ novo, pids, fixo })
 */
export function FichaTroca({ itens, aoEscolher, aoFechar, permiteHoje, articulacao }) {
  const pids = Object.keys(itens);
  const iguais = pids.length > 1 && itens[pids[0]] === itens[pids[1]];
  const [quem, setQuem] = useState(iguais ? 'ambos' : pids.includes(E.eu()) ? E.eu() : pids[0]);
  const [fixo, setFixo] = useState(!permiteHoje);
  const [busca, setBusca] = useState('');
  const alvo = quem === 'ambos' ? pids : [quem];
  const atual = itens[alvo[0]];
  const perfis = alvo.map((p) => E.pessoaTreino(p));
  const serve = (id) => perfis.every((p) => podeFazer(id, p, 3));
  const q = busca.trim().toLowerCase();
  const opcoes = q
    ? EXERCICIOS.filter((x) => x.id !== atual && x.nome.toLowerCase().includes(q)).map((x) => ({ ex: x.id, mesmoPadrao: x.padrao === EX[atual]?.padrao })).slice(0, 20)
    : variacoes(atual, perfis[0], { articulacao }).filter((v) => serve(v.ex));
  return html`<${Ficha} titulo="Trocar exercício" aoFechar=${aoFechar}>
    <div class="pilha">
      <p>No lugar de <strong>${EX[atual]?.nome}</strong>${articulacao ? ', sem forçar a mesma região' : ''}.</p>
      ${pids.length > 1 && html`<${Opcoes} rotulo="Para quem" nome="quem" iguais valor=${quem} opcoes=${[...(iguais ? [['ambos', 'Os dois']] : []), ...pids.map((p) => [p, E.nome(p)])]} aoMudar=${setQuem} />`}
      ${permiteHoje && html`<${Opcoes} rotulo="Por quanto tempo" nome="fixo" iguais valor=${fixo ? 'bloco' : 'hoje'} opcoes=${[['hoje', 'Só hoje'], ['bloco', 'Até o fim do bloco']]} aoMudar=${(v) => setFixo(v === 'bloco')} />`}
      <${Campo} rotulo="Procurar outro" valor=${busca} aoMudar=${setBusca} placeholder="supino, remada, glúteo" />
      <ul class="lista">${opcoes.map(({ ex, mesmoPadrao }) => html`<li key=${ex}><button type="button" class="linha" onClick=${() => aoEscolher({ novo: ex, pids: alvo, fixo })}>
        <span class="linha-corpo"><strong>${EX[ex].nome}</strong><span class="quieto menor">${ultimaVez(alvo[0], ex) ? `Última vez: ${ultimaVez(alvo[0], ex)}` : mesmoPadrao ? 'Mesmo movimento' : `${PADROES[EX[ex].padrao]}, ${musculosDe(ex).toLowerCase()}`}</span></span><${Icone} n="dir" /></button></li>`)}</ul>
      ${!opcoes.length && html`<p class="quieto">${q ? 'Nada com esse nome na biblioteca.' : 'Nenhuma variação cabe no seu perfil e equipamento. Procure pelo nome acima.'}</p>`}
    </div><//>`;
}
/** Busca na biblioteca. aoEscolher(ex) decide onde o exercício entra. */
export function FichaSomar({ titulo, aoEscolher, aoFechar }) {
  const [q, setQ] = useState('');
  const b = q.trim().toLowerCase();
  const l = b.length > 1 ? EXERCICIOS.filter((e) => `${e.nome} ${musculosDe(e.id)}`.toLowerCase().includes(b)).slice(0, 25) : [];
  return html`<${Ficha} titulo=${titulo} aoFechar=${aoFechar}><div class="pilha">
    <${Campo} rotulo="Nome ou músculo" valor=${q} aoMudar=${setQ} placeholder="panturrilha" />
    <ul class="lista">${l.map((e) => html`<li key=${e.id}><button type="button" class="linha" onClick=${() => { aoEscolher(e.id); aoFechar(); }}><span class="linha-corpo"><strong>${e.nome}</strong><span class="quieto menor">${musculosDe(e.id)}</span></span><${Icone} n="mais" /></button></li>`)}</ul>
    ${b.length > 1 && !l.length && html`<p class="quieto">Nada encontrado com "${q}".</p>`}</div><//>`;
}

