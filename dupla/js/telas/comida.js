// Aba Comida: cardápio da semana, porções de cada um, trocas, diário e lista de compras.

import { html, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import * as A from '../acoes.js';
import { temIA, estimarComida } from '../ia.js';
import { Topo, Secao, Botao, BotaoIcone, Campo, Opcoes, Passo, Ficha, Abas, Alerta, Vazio, Meta, Icone, avise, useTarefa, ir } from '../ui/componentes.js';
import { AL, ALIMENTOS, SECOES } from '../dados/alimentos.js';
import { REFEICOES, MOD } from '../dados/cardapios.js';
import { totalRefeicao, totalDia, equivalentes, medida, gramas, trocarAlimento, outraRefeicao, modelosDe, listaCompras, macros } from '../motor/nutricao.js';
import { consumoDia } from '../motor/analise.js';
import { num, hojeISO, diaSemana, segundaDe, somaDias, DIAS_CURTOS, DIAS_LONGOS, diasEntre, limitar } from '../motor/base.js';
import { AvisoCardapio } from './refazer.js';

const ordem = (dia) => Object.entries(dia.refeicoes).sort((a, b) => REFEICOES[a[0]].ordem - REFEICOES[b[0]].ordem);
export const quantia = (x, semNumeros) => {
  const m = medida(x.al, x.g), g = gramas(x.al, x.g);
  return semNumeros ? [m || g, ''] : m ? [m, g] : [g, ''];
};

export function marcarRefeicao(pid, data, r, ref, feito) {
  E.mudar('diario', pid, data, (d) => {
    const n = { data, refeicoes: {}, extras: [], agua: 0, ...d };
    if (feito) n.refeicoes[r] = { feito: true, em: Date.now(), itens: ref.itens.filter((i) => i[pid]).map((i) => ({ al: i[pid].al, g: i[pid].g })) };
    else delete n.refeicoes[r];
    return n;
  });
}

export function TelaComida({ aba = 'cardapio' }) {
  const eu = E.eu(), hoje = hojeISO();
  const [dia, setDia] = useState(diaSemana(hoje));
  const [ficha, setFicha] = useState(null);
  const [dois, setDois] = useState(false);
  const t = useTarefa();
  const metas = E.metas(eu), sn = !!metas?.semNumeros;
  const c = E.cardapioAtual();
  const temMeu = c?.pessoas.includes(eu);
  const montar = async (o) => { const a = await t.rodar(() => A.montarCardapio(o)); if (a !== undefined) { setFicha(null); avise(a || 'Cardápio novo pronto.'); } };

  if (metas?.bloqueado) {
    return html`<main class="tela"><${Topo} titulo="Comida" /><${Alerta}>${metas.avisos[0]}<//>${!sn && html`<${DiarioLivre} pid=${eu} data=${hoje} semNumeros=${false} titulo="O que comi" />`}</main>`;
  }
  if (!temMeu) {
    return html`<main class="tela"><${Topo} titulo="Comida" /><${Vazio} titulo="Nenhum cardápio ainda" acao=${html`<${Botao} tipo="cheio" ocupado=${t.ocupado} onClick=${() => montar({})}>Montar o cardápio<//>`}>Sete dias com porções para cada um, a partir do perfil${c ? '. Seu par já tem um; o novo inclui os dois' : ''}.<//>${t.erro && html`<${Alerta} erro>${t.erro}<//>`}</main>`;
  }
  const data = somaDias(segundaDe(hoje), dia);
  const d = c.dias[dia];
  const diario = E.diario(eu, data);
  const passou = data <= hoje;
  const comido = consumoDia(diario, c, eu, data);
  const plano = totalDia(d, eu);
  const outros = c.pessoas.filter((p) => p !== eu && E.temPerfil(p));
  const pids = dois && outros.length ? [eu, ...outros] : [eu];
  const idadeC = diasEntre(c.criado ?? hoje, hoje);
  const mudouMeta = !sn && A.metaMudou() && !A.cardapioDefasado();

  return html`<main class="tela">
    <${Topo} titulo="Comida"><${BotaoIcone} n="ajustar" rotulo="Mudar o cardápio" onClick=${() => setFicha({ t: 'mudar' })} /><//>
    <${Abas} rotulo="Comida" valor=${aba} opcoes=${[['cardapio', 'Cardápio'], ['compras', 'Compras']]} aoMudar=${(a) => ir(a === 'compras' ? 'comida/compras' : 'comida')} />
    ${aba === 'compras' ? html`<${Compras} c=${c} />` : html`
      <div class="dias" role="group" aria-label="Dia da semana" style="margin-top:16px">${DIAS_CURTOS.map((n, i) => html`<button type="button" key=${n} aria-pressed=${i === dia ? 'true' : 'false'} data-hoje=${i === diaSemana(hoje) ? '' : null} onClick=${() => setDia(i)}>${n}</button>`)}</div>
      ${idadeC >= 14 && html`<div style="margin-top:16px"><${Alerta} icone="calendario">Este cardápio já rodou ${Math.floor(idadeC / 7)} semanas. <button type="button" class="botao botao--texto" disabled=${t.ocupado} onClick=${() => montar({})}>Montar outra semana</button><//></div>`}
      <${AvisoCardapio} />
      ${mudouMeta && html`<div style="margin-top:16px"><${Alerta} icone="peso">Sua meta mudou de ${num(c.metas[eu])} para ${num(metas.kcal)} kcal. <button type="button" class="botao botao--texto" onClick=${() => { A.reajustarPorcoes(); avise('Porções refeitas.'); }}>Refazer as porções</button><//></div>`}
      ${!sn && html`<div class="metas" style="margin-top:20px">
        <p class="menor quieto">${passou ? (data === hoje ? 'Comido hoje, contra a meta do dia' : `Comido em ${DIAS_LONGOS[dia].toLowerCase()}, contra a meta`) : 'Planejado para o dia, contra a meta'}</p>
        ${[['Calorias', 'kcal', 'kcal'], ['Proteína', 'p', 'g'], ['Carboidrato', 'c', 'g'], ['Gordura', 'g', 'g']].map(([n, k, u]) => html`<${Meta} key=${k} rotulo=${n} valor=${(passou ? comido : plano)[k]} alvo=${metas[k]} unidade=${u} />`)}</div>`}
      ${outros.length > 0 && html`<div style="margin-top:20px"><${Opcoes} rotulo="Porções" oculto nome="ver" iguais valor=${dois ? 'dois' : 'eu'} opcoes=${[['eu', 'Minhas porções'], ['dois', 'Dos dois']]} aoMudar=${(v) => setDois(v === 'dois')} /></div>`}

      ${ordem(d).filter(([, ref]) => pids.some((p) => ref.itens.some((i) => i[p]))).map(([r, ref]) => {
        const minha = ref.itens.some((i) => i[eu]);
        const feito = !!diario.refeicoes[r]?.feito;
        return html`<section class="refeicao" key=${r}>
          <div class="secao-topo"><h2>${REFEICOES[r].nome}</h2>${passou && minha && html`<button type="button" class="marcar" aria-pressed=${feito ? 'true' : 'false'} onClick=${() => marcarRefeicao(eu, data, r, ref, !feito)}><${Icone} n=${feito ? 'ok' : 'mais'} t=${18} />${feito ? 'Feita' : 'Marcar'}</button>`}</div>
          <p>${ref.nome}${!sn && minha && html` <span class="quieto num">${num(totalRefeicao(ref, eu).kcal)} kcal</span>`}</p>
          <div style="margin-top:8px">
            ${pids.length > 1 && html`<div class="alimento alimento--dois menor quieto" style="min-height:0"><span></span>${pids.map((p) => html`<span class="alimento-q" key=${p}>${E.nome(p)}</span>`)}</div>`}
            ${ref.itens.map((it, k) => ({ it, k })).filter(({ it }) => pids.some((p) => it[p])).map(({ it, k }) => {
              const als = [...new Set(pids.map((p) => it[p]?.al).filter(Boolean))];
              return html`<button type="button" key=${k} class=${`alimento ${pids.length > 1 ? 'alimento--dois' : ''}`} onClick=${() => setFicha({ t: 'alimento', r, k, dia })}>
                <span>${als.map((a) => AL[a].nome).join(' ou ')}</span>
                ${pids.map((p) => { let q = it[p] ? quantia(it[p], sn) : ['', '']; if (pids.length > 1 && q[1]) q = [q[1], q[0]]; return html`<span class="alimento-q" key=${p}>${q[0]}${q[1] && html`<span>${q[1]}</span>`}</span>`; })}</button>`;
            })}</div>
          <${Botao} tipo="texto" onClick=${() => setFicha({ t: 'prato', r, dia })}>Outro prato<//>
        </section>`;
      })}
      ${passou && html`<${DiarioLivre} pid=${eu} data=${data} semNumeros=${sn} />`}
      ${c.nota && html`<p class="quieto menor" style="margin-top:24px">${c.nota}</p>`}
      ${!sn && html`<p class="quieto menor" style="margin-top:24px">Valores da tabela TACO e porções em medidas caseiras aproximadas. Metas são estimativas: o peso das próximas semanas mostra se precisam de ajuste.</p>`}`}

    ${ficha?.t === 'alimento' && html`<${FichaAlimento} c=${c} ...${ficha} sn=${sn} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'prato' && html`<${FichaPrato} c=${c} ...${ficha} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'mudar' && html`<${FichaMudar} t=${t} montar=${montar} aoFechar=${() => { t.limpar(); setFicha(null); }} />`}
  </main>`;
}

const mesa = (c) => A.pessoasDaMesa().filter((p) => c.pessoas.includes(p.pid));

function FichaAlimento({ c, dia, r, k, sn, aoFechar }) {
  const eu = E.eu();
  const it = E.cardapioAtual().dias[dia].refeicoes[r].itens[k];
  const com = mesa(c).filter((p) => it?.[p.pid]);
  const iguais = com.length > 1 && com.every((p) => it[p.pid].al === it[com[0].pid].al);
  const [quem, setQuem] = useState(iguais ? 'ambos' : com.find((p) => p.pid === eu)?.pid ?? com[0]?.pid);
  const [semana, setSemana] = useState(false);
  const alvo = quem === 'ambos' ? com : com.filter((p) => p.pid === quem);
  if (!alvo.length) return null;
  const x = it[alvo[0].pid];
  const f = AL[x.al];
  const ops = equivalentes(x.al, x.g, alvo[0].alimentacao).filter((e) => alvo.every((p) => equivalentes(x.al, it[p.pid].g, p.alimentacao).some((z) => z.al === e.al)));
  const trocar = (novo) => {
    const antes = E.cardapioAtual();
    E.salvarCardapio(trocarAlimento(antes, { dia, refeicao: r, item: k, pids: alvo.map((p) => p.pid), novo, alimentacoes: Object.fromEntries(com.map((p) => [p.pid, p.alimentacao])), semana }));
    avise(`${AL[novo].nome} no lugar${semana ? ' na semana toda' : ''}.`, () => E.salvarCardapio(antes));
    aoFechar();
  };
  const mudarG = (pid, g) => { const n = structuredClone(E.cardapioAtual()); const z = n.dias[dia].refeicoes[r].itens[k][pid]; z.g = limitar(g ?? z.g, 0, 1000); z.manual = true; E.salvarCardapio(n); };
  const meus = alvo.find((p) => p.pid === eu);
  return html`<${Ficha} titulo=${f.nome} aoFechar=${aoFechar}><div class="pilha">
    ${!sn && meus && html`<p class="quieto">Sua porção: ${medida(x.al, it[eu].g)} (${gramas(x.al, it[eu].g)}), ${num(macros(x.al, it[eu].g).kcal)} kcal e ${num(macros(x.al, it[eu].g).p)} g de proteína.</p>`}
    ${meus && html`<${Passo} rotulo="quantidade" legenda=${medida(it[eu].al, it[eu].g) || gramas(it[eu].al, it[eu].g)} valor=${it[eu].g} passo=${AL[it[eu].al].passo} max=${1000} casas=${1} aoMudar=${(g) => mudarG(eu, g)} />`}
    <h3 style="margin-top:8px">Trocar por</h3>
    ${com.length > 1 && html`<${Opcoes} rotulo="Para quem" nome="tq" iguais valor=${quem} opcoes=${[...(iguais ? [['ambos', 'Os dois']] : []), ...com.map((p) => [p.pid, E.nome(p.pid)])]} aoMudar=${setQuem} />`}
    <${Opcoes} rotulo="Onde" nome="ts" iguais valor=${semana ? 's' : 'd'} opcoes=${[['d', 'Só nesta refeição'], ['s', 'Na semana toda']]} aoMudar=${(v) => setSemana(v === 's')} />
    <ul class="lista">${ops.map((e) => html`<li key=${e.al}><button type="button" class="linha" onClick=${() => trocar(e.al)}><span class="linha-corpo"><strong>${AL[e.al].nome}</strong><span class="quieto menor">${medida(e.al, e.g) || gramas(e.al, e.g)}${sn ? '' : `, ${gramas(e.al, e.g)}`}</span></span>${!sn && html`<span class="linha-fim quieto menor">${e.dk >= 0 ? '+' : ''}${num(e.dk)} kcal</span>`}</button></li>`)}</ul>
    <p class="quieto menor">${f.fonte}. As quantidades já saem convertidas para manter a conta do dia.</p>
  </div><//>`;
}

function FichaPrato({ c, dia, r, aoFechar }) {
  const pessoas = mesa(c);
  const atual = c.dias[dia].refeicoes[r]?.modelo;
  const usar = (modelo) => {
    const antes = E.cardapioAtual();
    E.salvarCardapio(outraRefeicao(antes, { dia, refeicao: r, pessoas, semente: Date.now(), modelo }));
    avise('Prato trocado e porções refeitas.', () => E.salvarCardapio(antes));
    aoFechar();
  };
  const l = modelosDe(r, pessoas).filter((m) => m.id !== atual);
  return html`<${Ficha} titulo=${REFEICOES[r].nome} aoFechar=${aoFechar}><div class="pilha">
    <p class="quieto">Agora: ${MOD[atual]?.nome}, em ${DIAS_LONGOS[dia].toLowerCase()}.</p>
    <${Botao} icone="dado" onClick=${() => usar()}>Escolher por mim<//>
    <ul class="lista">${l.map((m) => html`<li key=${m.id}><button type="button" class="linha" onClick=${() => usar(m.id)}><span class="linha-corpo"><strong>${m.nome}</strong></span><${Icone} n="dir" /></button></li>`)}</ul></div><//>`;
}

function FichaMudar({ t, montar, aoFechar }) {
  const [p, setP] = useState('');
  return html`<${Ficha} titulo="Mudar o cardápio" aoFechar=${aoFechar}><div class="pilha">
    ${temIA() ? html`<${Campo} rotulo="O que vocês querem comer?" area valor=${p} aoMudar=${setP} placeholder="Jantares rápidos e peixe duas vezes na semana" ajuda="A IA escolhe os pratos; o app calcula as porções." maxlength="600" />
      <${Botao} tipo="cheio" ocupado=${t.ocupado} disabled=${p.trim().length < 4} onClick=${() => montar({ pedido: p })}>Pedir à IA<//>` : html`<p class="quieto">Para gostos, restrições e número de refeições, edite Alimentação no seu perfil.</p>`}
    ${t.erro && html`<${Alerta} erro>${t.erro}<//>`}
    <${Botao} icone="dado" ocupado=${t.ocupado && !p} onClick=${() => montar({})}>Montar outra semana<//>
    <p class="quieto menor">Substitui os sete dias para vocês dois. O que já foi marcado como feito continua no diário.</p></div><//>`;
}

function DiarioLivre({ pid, data, semNumeros, titulo = 'Fora do cardápio' }) {
  const [ficha, setFicha] = useState(false);
  const d = E.diario(pid, data);
  const m = E.metas(pid);
  const agua = (ml) => E.mudar('diario', pid, data, (x) => ({ data, refeicoes: {}, extras: [], ...x, agua: Math.max(0, (x.agua ?? 0) + ml) }));
  const tirar = (i) => { const antes = d.extras; E.mudar('diario', pid, data, (x) => ({ ...x, extras: x.extras.filter((_, k) => k !== i) })); avise('Item retirado.', () => E.mudar('diario', pid, data, (x) => ({ ...x, extras: antes }))); };
  return html`<section class="refeicao"><div class="secao-topo"><h2>${titulo}</h2></div>
    ${d.extras?.length > 0 && html`<ul class="lista">${d.extras.map((e, i) => html`<li class="linha" key=${i}><span class="linha-corpo">${e.nome ?? AL[e.al]?.nome}<span class="quieto menor">${e.al ? gramas(e.al, e.g) : ''}${e.estimado ? 'estimativa da IA' : ''}${semNumeros ? '' : `${e.al || e.estimado ? ', ' : ''}${num(e.al ? macros(e.al, e.g).kcal : e.kcal)} kcal`}</span></span><${BotaoIcone} n="fechar" rotulo="Retirar" onClick=${() => tirar(i)} /></li>`)}</ul>`}
    <${Botao} icone="mais" onClick=${() => setFicha(true)}>${titulo === 'O que comi' ? 'Registrar comida' : 'Comi outra coisa'}<//>
    <div class="lado lado--entre" style="margin-top:16px"><span class="num"><strong>Água</strong> ${num((d.agua ?? 0) / 1000, 2)} L${m && !semNumeros && !m.bloqueado ? ` de ${num(m.agua / 1000, 1)}` : ''}</span><span class="lado"><${BotaoIcone} n="menos" rotulo="Tirar um copo" onClick=${() => agua(-250)} /><${Botao} tipo="leve" icone="agua" onClick=${() => agua(250)}>250 ml<//></span></div>
    ${ficha && html`<${FichaExtra} pid=${pid} data=${data} sn=${semNumeros} aoFechar=${() => setFicha(false)} />`}</section>`;
}

function FichaExtra({ pid, data, sn, aoFechar }) {
  const [modo, setModo] = useState('buscar');
  const [q, setQ] = useState('');
  const [al, setAl] = useState(null);
  const [g, setG] = useState(100);
  const [texto, setTexto] = useState('');
  const [itens, setItens] = useState(null);
  const t = useTarefa();
  const incluir = (l) => { E.mudar('diario', pid, data, (x) => ({ data, refeicoes: {}, agua: 0, ...x, extras: [...(x.extras ?? []), ...l] })); avise('Incluído no diário.'); aoFechar(); };
  const b = q.trim().toLowerCase();
  const l = b.length > 1 ? ALIMENTOS.filter((a, i, z) => a.nome.toLowerCase().includes(b) && z.findIndex((c) => c.nome === a.nome) === i).slice(0, 15) : [];
  return html`<${Ficha} titulo="Comi outra coisa" aoFechar=${aoFechar}><div class="pilha">
    ${temIA() && html`<${Abas} rotulo="Como registrar" valor=${modo} opcoes=${[['buscar', 'Buscar'], ['escrever', 'Escrever']]} aoMudar=${setModo} />`}
    ${modo === 'buscar' && (al ? html`<p><strong>${al.nome}</strong></p><${Passo} rotulo="quantidade" legenda=${medida(al.id, g) || 'gramas'} valor=${g} passo=${al.passo} casas=${1} max=${2000} aoMudar=${(x) => setG(x ?? 0)} />
        ${!sn && html`<p class="quieto num">${num(macros(al.id, g).kcal)} kcal, ${num(macros(al.id, g).p)} g de proteína</p>`}
        <div class="lado"><${Botao} tipo="leve" onClick=${() => setAl(null)}>Voltar<//><${Botao} tipo="cheio" disabled=${!g} onClick=${() => incluir([{ al: al.id, g }])}>Incluir<//></div>`
      : html`<${Campo} rotulo="Alimento" valor=${q} aoMudar=${setQ} placeholder="banana" /><ul class="lista">${l.map((a) => html`<li key=${a.id}><button type="button" class="linha" onClick=${() => { setAl(a); setG(a.medida[2]); }}><span class="linha-corpo">${a.nome}</span><${Icone} n="dir" /></button></li>`)}</ul>
        ${b.length > 1 && !l.length && html`<p class="quieto">Não está na lista. ${temIA() ? 'Use a aba Escrever para a IA estimar.' : ''}</p>`}`)}
    ${modo === 'escrever' && html`<${Campo} rotulo="O que você comeu" area valor=${texto} aoMudar=${setTexto} placeholder="duas fatias de pizza de mussarela e um copo de suco" maxlength="400" />
      ${itens ? html`<ul class="lista">${itens.map((i, k) => html`<li class="linha" key=${k}><span class="linha-corpo">${i.nome}${!sn && html`<span class="quieto menor">${num(i.kcal)} kcal, ${num(i.p)} g de proteína</span>`}</span></li>`)}</ul><p class="quieto menor">Estimativa da IA. Serve para acompanhar a semana, não para contar cada grama.</p><${Botao} tipo="cheio" disabled=${!itens.length} onClick=${() => incluir(itens)}>Incluir<//>`
        : html`<${Botao} tipo="cheio" ocupado=${t.ocupado} disabled=${texto.trim().length < 3} onClick=${async () => { const r = await t.rodar(() => estimarComida(texto)); if (r) setItens(r); }}>Estimar<//>`}
      ${t.erro && html`<${Alerta} erro>${t.erro}<//>`}`}
  </div><//>`;
}

function Compras({ c }) {
  const hoje = diaSemana(hojeISO());
  const [resto, setResto] = useState(false);
  const pids = c.pessoas.filter((p) => E.temPerfil(p));
  const dias = resto ? Array.from({ length: 7 - hoje }, (_, i) => hoje + i) : undefined;
  const l = listaCompras(c, pids, dias);
  const feitos = E.ler('compras', 'casa')?.feitos ?? {};
  const marcar = (n) => E.gravar('compras', 'casa', null, { feitos: { ...feitos, [n]: !feitos[n] } });
  const texto = Object.entries(SECOES).map(([s, nome]) => { const x = l.filter((i) => i.secao === s && !feitos[i.nome]); return x.length ? `${nome}\n${x.map((i) => `- ${i.nome}: ${i.texto}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n');
  const mandar = async () => {
    try { if (navigator.share) await navigator.share({ title: 'Lista de compras', text: texto }); else { await navigator.clipboard.writeText(texto); avise('Lista copiada.'); } } catch (e) { if (e.name !== 'AbortError') avise('Não deu para compartilhar neste aparelho.'); }
  };
  return html`<div style="margin-top:16px" class="pilha">
    <${Opcoes} rotulo="Período" oculto nome="per" iguais valor=${resto ? 'r' : 's'} opcoes=${[['s', 'Semana inteira'], ['r', 'De hoje a domingo']]} aoMudar=${(v) => setResto(v === 'r')} />
    <div class="lado lado--entre"><span class="quieto">${l.filter((i) => feitos[i.nome]).length} de ${l.length} no carrinho</span><span class="lado"><${Botao} tipo="leve" icone="compartilhar" onClick=${mandar}>Enviar<//></span></div></div>
    ${Object.entries(SECOES).map(([s, nome]) => { const x = l.filter((i) => i.secao === s); return x.length > 0 && html`<${Secao} key=${s} titulo=${nome}><div class="lista">${x.map((i) => html`<button type="button" class="linha" role="checkbox" key=${i.nome} aria-checked=${feitos[i.nome] ? 'true' : 'false'} onClick=${() => marcar(i.nome)}><span class="caixa">${feitos[i.nome] && html`<${Icone} n="ok" t=${16} />`}</span><span class="linha-corpo riscar">${i.nome}</span><span class="linha-fim num">${i.texto}</span></button>`)}</div><//>`; })}
    <p class="quieto menor" style="margin-top:24px">Quantidades para ${pids.length > 1 ? 'os dois' : 'você'}, já convertidas para o peso cru e com as cascas.</p>
    ${Object.values(feitos).some(Boolean) && html`<${Botao} tipo="texto" onClick=${() => { E.gravar('compras', 'casa', null, { feitos: {} }); avise('Lista desmarcada.', () => E.gravar('compras', 'casa', null, { feitos })); }}>Desmarcar tudo<//>`}`;
}
