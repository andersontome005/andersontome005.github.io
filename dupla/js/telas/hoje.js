// Aba Hoje: próximo treino, semana da dupla, comida do dia e o que espera resposta.

import { html, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import * as A from '../acoes.js';
import { Secao, Botao, Alerta, Icone, avise, useTarefa, ir } from '../ui/componentes.js';
import { TabelaDia } from './treino.js';
import { iniciarSessao, entrarNoTreino } from './aovivo.js';
import { aoVivo, treinoDoPar, parJunto } from '../vivo.js';
import { feitas } from '../motor/vivo.js';
import { BotaoSync } from './nuvem.js';
import { marcarRefeicao } from './comida.js';
import { FichaCheckin } from './evolucao.js';
import { duracaoDia, diasDe } from '../motor/treino.js';
import { consumoDia } from '../motor/analise.js';
import { totalRefeicao } from '../motor/nutricao.js';
import { REFEICOES } from '../dados/cardapios.js';
import { num, hojeISO, diaSemana, segundaDe, somaDias, dataLonga, DIAS_LONGOS, DIAS_CURTOS, plural } from '../motor/base.js';
import { AvisoInstalar } from './instalar.js';
import { AvisoTreino, AvisoCardapio } from './refazer.js';

function Semana() {
  const seg = segundaDe(hojeISO()), hoje = diaSemana(hojeISO());
  const l = A.pessoasDoTreino(), plano = E.planoAtual();
  return html`<div class="semana"><span></span>${DIAS_CURTOS.map((d, i) => html`<span class="cab" key=${d} data-hoje=${i === hoje ? '' : null}>${d}</span>`)}<span></span>
    ${l.map((p) => {
      const dias = new Set(E.sessoes(p).filter((s) => s.fim).map((s) => hojeISO(new Date(s.inicio))).filter((d) => d >= seg));
      const alvo = plano?.pessoas.includes(p) ? diasDe(plano, p).length : E.perfil(p).treino?.dias ?? 0;
      return html`<span class="quem">${E.nome(p)}</span>${DIAS_LONGOS.map((d, i) => { const f = dias.has(somaDias(seg, i)); return html`<span class="dia" key=${p + d} role="img" aria-label=${`${d}: ${f ? 'treinou' : 'sem treino'}`} data-feito=${f ? '' : null} data-hoje=${i === hoje ? '' : null}>${f && html`<${Icone} n="ok" t=${16} />`}</span>`; })}<span class="conta num menor quieto">${dias.size} de ${alvo}</span>`;
    })}</div>`;
}

const horario = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** O par começou no celular dele: dá para acompanhar e registrar daqui também. */
function TreinoDoPar({ v }) {
  const n = v.itens.reduce((t, it) => t + v.pids.reduce((q, p) => q + feitas(it[p]), 0), 0);
  return html`<${Secao} titulo="Treino em andamento"><p style="margin-bottom:12px">${E.nome(E.outro())} começou ${v.nome} às ${horario(v.inicio)}${n ? `, com ${plural(n, 'série registrada', 'séries registradas')} até agora` : ''}.</p>
    <${Botao} tipo="cheio" inteiro class="botao--alto" onClick=${entrarNoTreino}>Entrar no treino<//>
    <p class="quieto menor" style="margin-top:8px;text-align:center">O que um celular registra aparece no outro em alguns segundos.</p><//>`;
}

export function TelaHoje() {
  const eu = E.eu(), hoje = hojeISO();
  const [ficha, setFicha] = useState(null);
  const t = useTarefa();
  const plano = E.planoAtual(), vivo = aoVivo(), doPar = vivo ? null : treinoDoPar();
  // Uma condição de saúde marcada depois da montagem tira a pessoa do treino na hora
  const treinam = plano?.pessoas.filter(A.podeTreino) ?? [];
  const naDupla = E.emDupla() && plano?.modo === 'dupla' && treinam.length > 1;
  const estou = treinam.includes(eu);
  const prox = naDupla || estou ? A.proximoTreino(naDupla ? treinam : [eu]) : null;
  const meuProx = estou ? A.proximoTreino([eu]) : null;
  const b = estou ? A.resumoBloco(eu) : null;
  const treinou = E.sessoes(eu).some((s) => s.fim && hojeISO(new Date(s.inicio)) === hoje);
  const c = E.cardapioAtual(), metas = E.metas(eu), sn = !!metas?.semNumeros;
  const dia = c?.pessoas.includes(eu) && !metas?.bloqueado ? c.dias[diaSemana(hoje)] : null;
  const diario = E.diario(eu, hoje), comido = consumoDia(diario, c, eu, hoje);
  const pendente = A.precisaCheckin(eu);
  const fb = A.ultimoFeedback(eu);
  const abertos = fb ? A.lerFeedback(eu, fb).ajustes.filter((a) => a.tipo !== 'aviso' && !(fb.decisoes ?? {})[a.chave]).length : 0;
  const podeT = A.podeTreino(eu), podeC = !metas?.bloqueado, s = E.saude(eu);
  const oQue = podeT && podeC ? 'treino e cardápio' : podeT ? 'treino' : 'cardápio';
  const montar = async () => { const a = await t.rodar(A.montarTudo); if (a !== undefined) avise(a || { treino: 'Treino montado.', 'cardápio': 'Cardápio montado.' }[oQue] || 'Treino e cardápio montados.'); };
  // Quem chegou depois ainda não aparece no bloco que o par montou
  const falta = plano && !estou && podeT;

  return html`<main class="tela">
    <header class="topo"><div><h1>Hoje</h1><p class="quieto">${dataLonga(hoje)}</p></div><div class="topo-acoes"><${BotaoSync} /></div></header>
    <${AvisoInstalar} />
    ${E.pref('erroDisco') && html`<${Alerta} erro>Este navegador não está guardando os dados. Saia da aba anônima ou libere espaço no aparelho.<//>`}

    <${AvisoTreino} />

    ${vivo ? html`<${Secao} titulo="Treino em andamento"><p style="margin-bottom:12px">${vivo.nome}, começou às ${horario(vivo.inicio)}.${parJunto() ? ` ${E.nome(E.outro())} está neste treino pelo próprio celular.` : ''}</p><${Botao} tipo="cheio" inteiro class="botao--alto" onClick=${() => ir('ao-vivo')}>Voltar ao treino<//><//>`
    : doPar ? html`<${TreinoDoPar} v=${doPar} />`
    : !plano && !c && !podeT && !podeC ? html`<${Secao} titulo="Com seu profissional">${s.textos.map((x) => html`<p class="quieto" style="margin-bottom:12px" key=${x}>${x}</p>`)}<//>`
    : !plano && !c ? html`<${Secao} titulo="Tudo pronto para montar"><p class="quieto" style="margin-bottom:16px">O perfil está completo. O app monta agora ${{ treino: 'o primeiro bloco de treino', 'cardápio': 'o cardápio da semana' }[oQue] ?? 'o primeiro bloco de treino e o cardápio da semana'}.${!podeT && s.textosTreino[0] ? ` ${s.textosTreino[0]}` : ''}</p><${Botao} tipo="cheio" inteiro class="botao--alto" ocupado=${t.ocupado} onClick=${montar}>Montar ${oQue}<//>${t.erro && html`<${Alerta} erro>${t.erro}<//>`}<//>`
    : falta ? html`<${Secao} titulo="Falta você no treino"><p class="quieto" style="margin-bottom:16px">${E.nome(plano.pessoas[0])} já tem um bloco montado. O app refaz o treino e o cardápio para vocês dois, com os mesmos exercícios e a carga de cada um. O histórico continua.</p><${Botao} tipo="cheio" inteiro class="botao--alto" ocupado=${t.ocupado} onClick=${montar}>Montar para os dois<//>${t.erro && html`<${Alerta} erro>${t.erro}<//>`}<//>`
    : prox && !b?.terminou ? html`<${Secao} titulo=${prox.nome} acao=${html`<span class="quieto menor">cerca de ${duracaoDia(prox, prox.de)} min</span>`}>
        <p class="quieto">${treinou ? 'Você já treinou hoje. Este é o próximo' : 'Próximo treino'}${b ? `, semana ${b.semana} de ${b.semanas}, ${b.fase.nome.toLowerCase()}` : ''}.</p>
        <div class="pilha pilha--junto" style="margin-block:12px 8px"><${Botao} tipo="cheio" inteiro class="botao--alto" onClick=${() => iniciarSessao(prox, naDupla ? treinam : [eu])}>${naDupla ? 'Começar em dupla' : 'Começar'}<//>
        ${naDupla && estou && meuProx && html`<p class="quieto menor" style="text-align:center">${E.pref('conexao') ? 'Registrem em um celular só ou cada um no seu.' : 'Um celular registra as séries dos dois.'}</p><${Botao} tipo="texto" onClick=${() => iniciarSessao(meuProx, [eu])}>Registrar só o meu<//>`}</div>
        <${TabelaDia} dia=${prox} pids=${treinam} /><//>`
    : html`<${Secao} titulo=${b?.terminou ? 'Bloco completo' : 'Treino'}><p class="quieto" style="margin-bottom:12px">${b?.terminou ? 'Vocês fecharam todas as semanas. O próximo bloco troca os acessórios e guarda o que ainda evolui.' : E.saude(eu).textosTreino[0] ?? 'Seu treino ainda não foi montado.'}</p><${Botao} onClick=${() => ir('treino')}>Abrir Treino<//><//>`}

    ${A.pessoasDoTreino().length > 0 && html`<${Secao} titulo="A semana"><${Semana} /><//>`}

    ${dia && html`<${Secao} titulo="Comida" acao=${!sn && html`<span class="num quieto">${num(comido.kcal)} de ${num(metas.kcal)} kcal</span>`}>
      <${AvisoCardapio} />
      <div class="lista">${Object.entries(dia.refeicoes).sort((a, z) => REFEICOES[a[0]].ordem - REFEICOES[z[0]].ordem).filter(([, ref]) => ref.itens.some((i) => i[eu])).map(([r, ref]) => { const feito = !!diario.refeicoes[r]?.feito; return html`<button type="button" class="linha" role="checkbox" key=${r} aria-checked=${feito ? 'true' : 'false'} onClick=${() => marcarRefeicao(eu, hoje, r, ref, !feito)}>
        <span class="caixa">${feito && html`<${Icone} n="ok" t=${16} />`}</span><span class="linha-corpo"><span class="riscar">${ref.nome}</span><span class="quieto menor">${REFEICOES[r].nome}</span></span>${!sn && html`<span class="linha-fim quieto menor">${num(totalRefeicao(ref, eu).kcal)} kcal</span>`}</button>`; })}</div>
      <${Botao} tipo="texto" onClick=${() => ir('comida')}>Ver porções e trocas<//><//>`}

    ${(pendente || abertos > 0) && html`<${Secao} titulo="Esperando você"><div class="lista">
      ${pendente && html`<button type="button" class="linha" onClick=${() => setFicha('checkin')}><span class="linha-corpo"><strong>Fechar a semana</strong><span class="quieto menor">Check-in de um minuto e o feedback sai na hora.</span></span><${Icone} n="dir" /></button>`}
      ${abertos > 0 && html`<button type="button" class="linha" onClick=${() => ir('evolucao')}><span class="linha-corpo"><strong>${plural(abertos, 'ajuste para aprovar', 'ajustes para aprovar')}</strong><span class="quieto menor">Sugestões do último feedback.</span></span><${Icone} n="dir" /></button>`}</div><//>`}
    ${ficha === 'checkin' && html`<${FichaCheckin} segunda=${A.semanaParaAvaliar()} aoFechar=${() => setFicha(null)} />`}
  </main>`;
}
