// Aba Treino: o bloco atual, os dias, ajustes e o histórico de sessões.

import { html, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import * as A from '../acoes.js';
import { temIA } from '../ia.js';
import { Topo, Secao, Botao, BotaoIcone, Campo, Opcoes, Ficha, Alerta, Vazio, Confirmar, Icone, avise, useTarefa, ir } from '../ui/componentes.js';
import { FichaExercicio, FichaTroca, FichaSomar, textoAlvo, textoSerie } from './exercicio.js';
import { duracaoDia } from '../motor/treino.js';
import { nomeEx } from '../dados/exercicios.js';
import { seriesValidas, tonelagem, balancoDoBloco } from '../motor/analise.js';
import { num, hojeISO, dataCurta, plural } from '../motor/base.js';
import { iniciarSessao } from './aovivo.js';
import { AvisoTreino } from './refazer.js';

export function TabelaDia({ dia, pids, aoTocar }) {
  const cols = pids.filter((p) => dia.de.includes(p));
  return html`<table class="plano"><thead><tr><th scope="col">Exercício</th>${cols.map((p) => html`<th scope="col" key=${p}>${E.nome(p)}</th>`)}</tr></thead>
    <tbody>${dia.itens.flatMap((it) => {
      const quem = cols.filter((p) => it[p]);
      const grupos = quem.length > 1 && it[quem[0]].ex !== it[quem[1]].ex ? quem.map((p) => [p]) : [quem];
      return grupos.filter((g) => g.length).map((g) => html`<tr key=${it.id + g.join()} onClick=${aoTocar && (() => aoTocar(it, g))}>
        <td>${nomeEx(it[g[0]].ex)}${aoTocar && html`<button type="button" aria-label=${nomeEx(it[g[0]].ex)}></button>`}</td>
        ${cols.map((p) => html`<td key=${p}>${g.includes(p) ? textoAlvo(it[p]) : ''}</td>`)}</tr>`);
    })}</tbody></table>`;
}

function Fases({ a }) {
  return html`<div class="pilha pilha--junto"><div class="fases" role="img" aria-label=${`Semana ${a.semana} de ${a.semanas}`}>${Array.from({ length: a.semanas }, (_, i) => html`<div key=${i} data-passou=${i + 1 < a.semana || a.terminou ? '' : null} data-agora=${i + 1 === a.semana && !a.terminou ? '' : null}></div>`)}</div>
    <p><strong>${a.terminou ? 'Bloco completo.' : `Semana ${a.semana} de ${a.semanas}, ${a.fase.nome.toLowerCase()}.`}</strong> <span class="quieto">${a.terminou ? 'Hora de gerar o próximo.' : a.fase.texto}</span></p></div>`;
}

/** Quando o bloco termina: quanto cada um fez e quanto subiu nos principais. */
function Balanco({ plano }) {
  const sess = E.sessoes();
  return plano.pessoas.map((p) => {
    const b = balancoDoBloco(plano, p, sess);
    return b.linhas.length > 0 && html`<${Secao} key=${p} titulo=${`O bloco de ${E.nome(p)}`}>
      <p class="quieto">${plural(b.treinos, 'treino', 'treinos')}${b.treinos < b.previstos ? ` de ${b.previstos}` : ''} e ${plural(b.series, 'série', 'séries')}. A melhor série de cada principal, no primeiro e no último treino:</p>
      <table class="plano"><thead><tr><th scope="col">Exercício</th><th scope="col">Primeiro</th><th scope="col">Último</th></tr></thead>
        <tbody>${b.linhas.map((l) => html`<tr key=${l.ex}><td>${nomeEx(l.ex)}</td><td>${textoSerie(l.ex, l.de)}</td><td><strong>${textoSerie(l.ex, l.para)}</strong></td></tr>`)}</tbody></table><//>`;
  });
}

export function TelaTreino() {
  const plano = E.planoAtual();
  const eu = E.eu();
  const [ficha, setFicha] = useState(null);
  const t = useTarefa();
  const montar = async (o) => { const aviso = await t.rodar(() => A.montarBloco(o)); if (aviso !== undefined) { setFicha(null); if (aviso) avise(aviso); } };

  const treinam = plano?.pessoas.filter(A.podeTreino) ?? [];
  if (!treinam.length) {
    const ok = A.podeTreino(eu);
    return html`<main class="tela"><${Topo} titulo="Treino" />
      ${ok ? html`<${Vazio} titulo="Nenhum bloco ainda" acao=${html`<${Botao} tipo="cheio" ocupado=${t.ocupado} onClick=${() => montar({})}>Montar o bloco<//>`}>O app usa o perfil de vocês para escolher divisão, exercícios, séries e descanso.<//>`
        : html`<${Vazio} titulo=${E.saude(eu).treino === 'nao' ? 'Sem plano por aqui' : 'Falta a liberação'} acao=${html`<${Botao} onClick=${() => ir('perfil')}>Abrir meu perfil<//>`}>${E.saude(eu).textosTreino[0] ?? 'Complete seu perfil para montar o treino.'}<//>`}
      ${t.erro && html`<${Alerta} erro>${t.erro}<//>`}</main>`;
  }
  const quem = treinam.includes(eu) ? eu : treinam[0];
  const a = A.resumoBloco(quem);
  const prox = A.proximoTreino(plano.modo === 'dupla' ? treinam : [quem]);
  const dias = plano.dias.filter((d) => d.de.some((p) => treinam.includes(p)));
  const tempo = (p) => E.perfil(p).treino?.minutos ?? 60;
  const curto = treinam.reduce((x, y) => (tempo(y) < tempo(x) ? y : x));
  const temposDiferentes = plano.modo === 'dupla' && treinam.some((p) => tempo(p) !== tempo(curto)) && !A.treinoDefasado();
  const falta = A.pessoasDoTreino().filter((p) => !plano.pessoas.includes(p));

  return html`<main class="tela">
    <${Topo} titulo=${plano.nome ?? `Bloco ${plano.ciclo}`}><${BotaoIcone} n="ajustar" rotulo="Ajustar o bloco" onClick=${() => setFicha({ t: 'ajustar' })} /><//>
    <div class="pilha">
      <${Fases} a=${a} />
      ${plano.nota && html`<p class="quieto menor">${plano.nota}</p>`}
      ${temposDiferentes && html`<p class="quieto menor">Nos treinos em dupla vale o menor tempo: ${tempo(curto)} min, ${curto === eu ? 'do seu perfil' : `do perfil de ${E.nome(curto)}`}.</p>`}
      ${!A.podeTreino(eu) && E.saude(eu).textosTreino[0] && html`<${Alerta}>${E.saude(eu).textosTreino[0]}<//>`}
      <${AvisoTreino} />
      ${falta.length > 0 && html`<${Alerta} icone="dois">${E.nome(falta[0])} já tem perfil, mas não está neste bloco. <button type="button" class="botao botao--texto" onClick=${() => montar({})}>Refazer para os dois</button><//>`}
      ${a.terminou && html`<${Botao} tipo="cheio" inteiro ocupado=${t.ocupado} onClick=${() => montar({ novo: true })}>Gerar o próximo bloco<//>`}
      ${t.erro && !ficha && html`<${Alerta} erro>${t.erro}<//>`}
    </div>
    ${a.terminou && html`<${Balanco} plano=${plano} />`}
    <${Secao} titulo="Os treinos">
      <div class="lista">${dias.map((d) => html`<details key=${d.id} open=${prox?.id === d.id}>
        <summary class="linha"><span class="linha-corpo"><strong>${d.nome}</strong><span class="quieto menor">${[d.de.filter((p) => treinam.includes(p)).length < treinam.length ? `Só ${E.nome(d.de.find((p) => treinam.includes(p)))}` : null, `cerca de ${duracaoDia(d, d.de)} min`, prox?.id === d.id ? 'é o próximo' : null].filter(Boolean).join(', ')}</span></span><span class="seta"><${Icone} n="baixo" /></span></summary>
        <${TabelaDia} dia=${d} pids=${treinam} aoTocar=${(it, pids) => setFicha({ t: 'item', dia: d, it, pids })} />
        <div class="lado" style="padding:12px 0 20px"><${Botao} icone="tocar" onClick=${() => { const de = d.de.filter((p) => treinam.includes(p)); iniciarSessao(d, de.length > 1 && E.emDupla() ? de : [de.includes(eu) ? eu : de[0]]); }}>Começar este<//><${Botao} tipo="texto" onClick=${() => setFicha({ t: 'somar', dia: d })}>Incluir exercício<//></div>
      </details>`)}</div>
    <//>
    <${Historico} />
    ${ficha?.t === 'item' && html`<${FichaItem} ...${ficha} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'somar' && html`<${FichaSomar} titulo=${`Incluir em ${ficha.dia.nome}`} aoEscolher=${(ex) => { A.acrescentarItem({ diaId: ficha.dia.id, ex, pids: ficha.dia.de }); avise(`${nomeEx(ex)} incluído.`); }} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'ajustar' && html`<${FichaAjustar} plano=${plano} t=${t} montar=${montar} aoFechar=${() => { t.limpar(); setFicha(null); }} />`}
  </main>`;
}

function FichaItem({ dia, it, pids, aoFechar }) {
  const [trocar, setTrocar] = useState(false);
  const vivo = E.planoAtual().dias.find((d) => d.id === dia.id)?.itens.find((i) => i.id === it.id);
  if (!vivo?.[pids[0]]) return null;
  const ex = vivo[pids[0]].ex;
  if (trocar) {
    return html`<${FichaTroca} itens=${Object.fromEntries(pids.map((p) => [p, vivo[p].ex]))} aoFechar=${() => setTrocar(false)}
      aoEscolher=${({ novo, pids: quem }) => { const antes = E.planoAtual(); A.trocarExercicio({ diaId: dia.id, itemId: it.id, pids: quem, novo }); avise(`${nomeEx(novo)} no lugar de ${nomeEx(ex).toLowerCase()}.`, () => E.salvarPlano(antes)); aoFechar(); }} />`;
  }
  return html`<${FichaExercicio} ex=${ex} pids=${pids} aoFechar=${aoFechar} extra=${html`
    <div class="pilha pilha--junto">
      ${pids.map((p) => html`<div class="lado lado--entre" key=${p}><span><strong>${E.nome(p)}</strong> <span class="num">${textoAlvo(vivo[p])}</span></span>
        ${vivo[p].rir != null && html`<span class="lado"><${BotaoIcone} n="menos" rotulo=${`Menos uma série para ${E.nome(p)}`} onClick=${() => A.mexerSeries({ diaId: dia.id, itemId: it.id, pid: p, delta: -1 })} /><${BotaoIcone} n="mais" rotulo=${`Mais uma série para ${E.nome(p)}`} onClick=${() => A.mexerSeries({ diaId: dia.id, itemId: it.id, pid: p, delta: 1 })} /></span>`}</div>`)}
      <div class="lado"><${Botao} icone="trocar" onClick=${() => setTrocar(true)}>Trocar<//>
        <${Botao} tipo="texto" onClick=${() => { const antes = E.planoAtual(); A.tirarItem({ diaId: dia.id, itemId: it.id, pids }); aoFechar(); avise('Exercício retirado do plano.', () => E.salvarPlano(antes)); }}>Tirar do plano<//></div>
    </div>`} />`;
}

function FichaAjustar({ plano, t, montar, aoFechar }) {
  const [pedido, setPedido] = useState('');
  const [semanas, setSemanas] = useState(false);
  if (semanas) return html`<${Confirmar} titulo="Começar outro bloco?" texto="O bloco atual para aqui. O histórico de cargas continua guardado e os acessórios mudam." acao="Começar outro" aoConfirmar=${() => montar({ novo: true })} aoFechar=${aoFechar} />`;
  return html`<${Ficha} titulo="Ajustar o bloco" aoFechar=${aoFechar}><div class="pilha">
    ${temIA() ? html`<${Campo} rotulo="O que vocês querem mudar?" area valor=${pedido} aoMudar=${setPedido} ajuda="A IA troca exercícios e séries dentro do que o perfil permite." placeholder="A academia está sem hack e quero mais glúteo na sexta" maxlength="600" />
      <${Botao} tipo="cheio" ocupado=${t.ocupado} disabled=${pedido.trim().length < 4} onClick=${() => montar({ sobre: plano, pedido })}>Pedir à IA<//>`
      : html`<p class="quieto">Com a IA ligada, dá para pedir mudanças escrevendo. Sem ela, toque em um exercício para trocar, mudar séries ou tirar.</p>`}
    ${t.erro && html`<${Alerta} erro>${t.erro}<//>`}
    <${Opcoes} rotulo="Trocar o treino a cada" ajuda="Ao fim das semanas, os acessórios mudam e os principais que ainda evoluem ficam." nome="semanas" iguais valor=${String(plano.semanas)} opcoes=${[['4', '4 sem.'], ['6', '6 sem.'], ['8', '8 sem.'], ['10', '10 sem.']]} aoMudar=${(n) => { A.mudarSemanas(+n); avise(`O treino muda a cada ${n} semanas.`); }} />
    <div class="lista"><button type="button" class="linha" onClick=${() => montar({})} disabled=${t.ocupado}><span class="linha-corpo"><strong>Montar outra versão deste bloco</strong><span class="quieto menor">Mesmas semanas, seleção nova de exercícios.</span></span><${Icone} n="dado" /></button>
    <button type="button" class="linha" onClick=${() => setSemanas(true)}><span class="linha-corpo"><strong>Encerrar e começar outro bloco</strong><span class="quieto menor">Faz a troca que viria no fim das semanas.</span></span><${Icone} n="pular" /></button></div>
  </div><//>`;
}

function Historico() {
  const [ver, setVer] = useState(null);
  const [n, setN] = useState(6);
  const s = E.sessoes().filter((x) => x.fim);
  if (!s.length) return null;
  return html`<${Secao} titulo="Treinos feitos"><div class="lista">${s.slice(0, n).map((x) => html`<button type="button" class="linha" key=${x.id} onClick=${() => setVer(x)}>
      <span class="linha-corpo"><strong>${x.nome}</strong><span class="quieto menor">${E.nome(x.pid)}, ${plural(x.itens.reduce((t, i) => t + seriesValidas(i).length, 0), 'série', 'séries')}</span></span><span class="linha-fim quieto menor">${dataCurta(hojeISO(new Date(x.inicio)))}</span></button>`)}</div>
    ${s.length > n && html`<${Botao} tipo="texto" onClick=${() => setN(n + 12)}>Ver mais<//>`}
    ${ver && html`<${FichaSessao} s=${ver} aoFechar=${() => setVer(null)} />`}<//>`;
}

export function FichaSessao({ s, aoFechar }) {
  const [apagar, setApagar] = useState(false);
  if (apagar) return html`<${Confirmar} titulo="Apagar este treino?" texto="As séries somem do histórico e dos gráficos dos dois celulares." acao="Apagar" perigo aoConfirmar=${() => { E.apagar('sessao', s.pid, s.id); aoFechar(); avise('Treino apagado.', () => E.gravar('sessao', s.pid, s.id, s)); }} aoFechar=${() => setApagar(false)} />`;
  const t = tonelagem(s);
  return html`<${Ficha} titulo=${s.nome} aoFechar=${aoFechar}><div class="pilha">
    <p class="quieto">${E.nome(s.pid)}, ${new Date(s.inicio).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}. ${Math.round((s.fim - s.inicio) / 60000)} min${t ? `, ${num(t)} kg movidos` : ''}${s.esforco ? `, esforço ${s.esforco} de 10` : ''}.</p>
    ${s.nota && html`<p>${s.nota}</p>`}
    <ul class="lista">${s.itens.filter((i) => i.series.some((x) => x.ok)).map((i, k) => html`<li class="linha" key=${k}><span class="linha-corpo"><strong>${nomeEx(i.ex)}</strong><span class="num">${i.series.filter((x) => x.ok).map((x) => `${textoSerie(i.ex, x)}${x.aq ? ' (aquec.)' : ''}`).join('   ')}</span>${i.nota && html`<span class="quieto menor">${i.nota}</span>`}${i.dor ? html`<span class="menor">Dor marcada: ${['', 'leve', 'média', 'forte'][i.dor]}</span>` : ''}</span></li>`)}</ul>
    <${Botao} tipo="texto" class="botao--perigo" onClick=${() => setApagar(true)}>Apagar este treino<//></div><//>`;
}
