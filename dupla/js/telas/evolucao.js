// Aba Evolução: feedback da semana, ajustes para aprovar, peso, cargas e volume.

import { html, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import * as A from '../acoes.js';
import { temIA, perguntar } from '../ia.js';
import { Topo, Secao, Botao, Campo, Opcoes, Ficha, Abas, Alerta, Vazio, Icone, avise, useTarefa, paraNumero } from '../ui/componentes.js';
import { Linha, Volume, pontosPeso } from '../ui/graficos.js';
import { EX, MUSCULOS, nomeEx } from '../dados/exercicios.js';
import { historico, umaRM, OBJETIVOS, diasDe } from '../motor/treino.js';
import { tendenciaPeso } from '../motor/analise.js';
import { num, hojeISO, segundaDe, somaDias, dataCurta, listar } from '../motor/base.js';

export function FichaCheckin({ segunda, aoFechar }) {
  const eu = E.eu();
  const sn = !!E.metas(eu)?.semNumeros;
  const antes = E.ler('checkin', eu, segunda);
  const [f, setF] = useState({ sono: '', energia: '', dorMuscular: '', estresse: '', peso: '', cintura: '', texto: '', ...Object.fromEntries(Object.entries(antes ?? {}).map(([k, v]) => [k, v == null ? '' : String(v)])) });
  const [erro, setErro] = useState('');
  const t = useTarefa();
  const m = (k) => (v) => setF({ ...f, [k]: v });
  const nota = [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']];
  const salvar = async () => {
    if (!f.sono || !f.energia || !f.dorMuscular) { setErro('Responda sono, energia e dor muscular.'); return; }
    const peso = paraNumero(f.peso), cintura = paraNumero(f.cintura);
    if (f.peso && (!peso || peso < 35 || peso > 300)) { setErro('Confira o peso, em quilos.'); return; }
    E.gravar('checkin', eu, segunda, { segunda, sono: +f.sono, energia: +f.energia, dorMuscular: +f.dorMuscular, estresse: +f.estresse || null, texto: f.texto.trim() });
    if (peso || cintura) { E.mudar('medida', eu, hojeISO(), (x) => ({ ...x, data: hojeISO(), ...(peso ? { peso } : {}), ...(cintura ? { cintura } : {}) })); E.publicarMetas(eu); }
    const aviso = await t.rodar(() => A.fazerFeedback(eu, segunda));
    if (aviso !== undefined) { A.prepararResumo(eu); avise(aviso || 'Feedback da semana pronto.'); aoFechar(); }
  };
  return html`<${Ficha} titulo="Como foi a semana?" aoFechar=${aoFechar} pe=${html`<${Botao} tipo="cheio" ocupado=${t.ocupado} onClick=${salvar}>Salvar e ver o feedback<//>`}><div class="pilha" style="gap:20px">
    <p class="quieto">De ${dataCurta(segunda)} a ${dataCurta(somaDias(segunda, 6))}. Leva um minuto.</p>
    <${Opcoes} rotulo="Sono" ajuda="1 dormi muito mal, 5 dormi muito bem." nome="sono" iguais valor=${f.sono} opcoes=${nota} aoMudar=${m('sono')} />
    <${Opcoes} rotulo="Energia" ajuda="1 quase nenhuma, 5 de sobra." nome="energia" iguais valor=${f.energia} opcoes=${nota} aoMudar=${m('energia')} />
    <${Opcoes} rotulo="Dor muscular" ajuda="1 quase nada, 5 atrapalhou os treinos." nome="dorm" iguais valor=${f.dorMuscular} opcoes=${nota} aoMudar=${m('dorMuscular')} />
    <${Opcoes} rotulo="Estresse" ajuda="1 tranquilo, 5 pesado." nome="estr" iguais valor=${f.estresse} opcoes=${nota} aoMudar=${m('estresse')} />
    ${!sn && html`<div class="dupla-campos"><${Campo} rotulo="Peso" tipo="numero" unidade="kg" valor=${f.peso} aoMudar=${m('peso')} ajuda="De manhã, em jejum." /><${Campo} rotulo="Cintura" tipo="numero" unidade="cm" valor=${f.cintura} aoMudar=${m('cintura')} ajuda="Opcional." /></div>`}
    <${Campo} rotulo="Quer contar algo?" area valor=${f.texto} aoMudar=${m('texto')} maxlength="400" placeholder="Viajei na quinta e treinei com sono" />
    ${(erro || t.erro) && html`<${Alerta} erro>${erro || t.erro}<//>`}</div><//>`;
}

function Feedback({ pid }) {
  const [ficha, setFicha] = useState(null);
  const t = useTarefa();
  const meu = pid === E.eu();
  const f = A.ultimoFeedback(pid);
  const lido = A.lerFeedback(pid, f);
  const pede = meu && A.precisaCheckin();
  const decidir = (a, ok) => {
    const texto = ok ? A.aplicarAjuste(pid, a) : 'Mantido como está.';
    E.gravar('feedback', pid, f.segunda, { ...E.ler('feedback', pid, f.segunda), decisoes: { ...(f.decisoes ?? {}), [a.chave]: ok ? 'sim' : 'nao' } });
    avise(texto);
  };
  const bloco = async () => { const a = await t.rodar(() => A.montarBloco({ novo: true })); if (a !== undefined) { E.gravar('feedback', pid, f.segunda, { ...f, decisoes: { ...(f.decisoes ?? {}), bloco: 'sim' } }); avise(a || 'Bloco novo pronto na aba Treino.'); } };
  const abertos = (lido?.ajustes ?? []).filter((a) => !(f.decisoes ?? {})[a.chave]);
  return html`<${Secao} titulo="Feedback">
    ${pede && html`<div class="poco pilha" style="margin-bottom:16px"><p><strong>Feche a semana.</strong> Quatro perguntas rápidas e o app comenta o que mudou.</p><div><${Botao} tipo="cheio" onClick=${() => setFicha('checkin')}>Fazer o check-in<//></div></div>`}
    ${lido ? html`<div class="pilha">
      <p class="quieto menor">Semana de ${dataCurta(f.segunda)} a ${dataCurta(somaDias(f.segunda, 6))}. ${f.origem === 'ia' ? 'Escrito pela IA com os dados do app.' : 'Pelas regras do app.'}</p>
      ${lido.abertura && html`<p style="font-size:var(--text-lg);line-height:1.35">${lido.abertura}</p>`}
      ${lido.bom.length > 0 && html`<div><h3>Foi bem</h3><ul class="pontos-texto">${lido.bom.map((x) => html`<li key=${x}>${x}</li>`)}</ul></div>`}
      ${lido.olho.length > 0 && html`<div><h3>Para ajustar</h3><ul class="pontos-texto">${lido.olho.map((x) => html`<li key=${x}>${x}</li>`)}</ul></div>`}
      ${lido.proxima && html`<div><h3>Próxima semana</h3><p style="margin-top:8px">${lido.proxima}</p></div>`}
      ${meu && abertos.length > 0 && html`<div><h3>Ajustes para aprovar</h3>${abertos.map((a) => html`<div class="ajuste" key=${a.chave}><strong>${a.titulo}</strong><p class="quieto menor">${a.motivo}</p>
        ${a.tipo === 'aviso' ? '' : a.tipo === 'bloco' ? html`<div class="lado"><${Botao} ocupado=${t.ocupado} onClick=${bloco}>Gerar o bloco<//></div>` : html`<div class="lado"><${Botao} onClick=${() => decidir(a, true)}>Aplicar<//><${Botao} tipo="texto" onClick=${() => decidir(a, false)}>Deixar como está<//></div>`}</div>`)}</div>`}
      ${t.erro && html`<${Alerta} erro>${t.erro}<//>`}
    </div>` : !pede && html`<p class="quieto">O primeiro feedback sai depois de uma semana com treino registrado.</p>`}
    ${meu && html`<div class="lado" style="margin-top:16px">
      ${!pede && E.sessoes(pid).some((s) => s.fim) && html`<${Botao} tipo="leve" onClick=${() => setFicha('agora')}>${f?.segunda === segundaDe(hojeISO()) ? 'Atualizar o feedback' : 'Feedback desta semana'}<//>`}
      ${temIA() && html`<${Botao} tipo="leve" icone="conversa" onClick=${() => setFicha('perguntar')}>Perguntar ao treinador<//>`}</div>`}
    ${ficha === 'checkin' && html`<${FichaCheckin} segunda=${A.semanaParaAvaliar()} aoFechar=${() => setFicha(null)} />`}
    ${ficha === 'agora' && html`<${FichaCheckin} segunda=${segundaDe(hojeISO())} aoFechar=${() => setFicha(null)} />`}
    ${ficha === 'perguntar' && html`<${FichaPerguntar} aoFechar=${() => setFicha(null)} />`}<//>`;
}

function contexto(pid) {
  const p = E.perfil(pid), t = E.pessoaTreino(pid), m = E.metas(pid), b = A.resumoBloco(pid), plano = E.planoAtual();
  return [`Objetivo: ${OBJETIVOS[p.objetivo]}. ${t.dias} treinos por semana de ${t.minutos} min.`,
    t.articulacoes?.length ? `Poupa: ${listar(t.articulacoes)}.` : null, t.cautela ? 'Treina com cautela por condição de saúde.' : null,
    b ? `Semana ${b.semana} de ${b.semanas} do bloco, fase ${b.fase.nome}.` : null,
    plano ? `Exercícios do bloco: ${[...new Set(diasDe(plano, pid).flatMap((d) => d.itens.map((i) => i[pid]?.ex).filter(Boolean)))].map(nomeEx).join(', ')}.` : null,
    m && !m.bloqueado && !m.semNumeros ? `Metas: ${m.kcal} kcal e ${m.p} g de proteína.` : 'Não falar de calorias, peso ou medidas.'].filter(Boolean).join('\n');
}
function FichaPerguntar({ aoFechar }) {
  const [q, setQ] = useState('');
  const [r, setR] = useState(null);
  const t = useTarefa();
  return html`<${Ficha} titulo="Perguntar ao treinador" aoFechar=${aoFechar}><div class="pilha">
    <${Campo} rotulo="Sua dúvida" area valor=${q} aoMudar=${setQ} maxlength="600" placeholder="Posso treinar com dor muscular de ontem?" />
    <${Botao} tipo="cheio" ocupado=${t.ocupado} disabled=${q.trim().length < 5} onClick=${async () => { setR(null); const x = await t.rodar(() => perguntar(q, contexto(E.eu()))); if (x) setR(x); }}>Perguntar<//>
    ${r && html`<div class="poco" role="status">${r.split(/\n+/).map((x, i) => html`<p key=${i} style="margin-bottom:8px">${x}</p>`)}</div><p class="quieto menor">Resposta de IA com base no seu perfil. Pode errar e não substitui avaliação de saúde.</p>`}
    ${t.erro && html`<${Alerta} erro>${t.erro}<//>`}</div><//>`;
}

function Peso({ pid }) {
  const [abre, setAbre] = useState(false);
  const [v, setV] = useState('');
  const [erro, setErro] = useState('');
  const med = E.medidas(pid), pts = pontosPeso(med).slice(-60);
  const cint = med.filter((x) => x.cintura), c0 = cint[0], c1 = cint.at(-1), dif = c1 ? c1.cintura - c0.cintura : 0;
  const t = tendenciaPeso(med);
  const meu = pid === E.eu();
  const salvar = () => {
    const p = paraNumero(v);
    if (!p || p < 35 || p > 300) { setErro('Peso em quilos, como 74,5.'); return; }
    const antes = E.ler('medida', pid, hojeISO());
    E.gravar('medida', pid, hojeISO(), { ...antes, data: hojeISO(), peso: Math.round(p * 10) / 10 });
    E.publicarMetas(pid);
    avise('Peso registrado.', () => { if (antes) E.gravar('medida', pid, hojeISO(), antes); else E.apagar('medida', pid, hojeISO()); });
    setAbre(false); setV('');
  };
  return html`<${Secao} titulo="Peso" acao=${meu && html`<${Botao} tipo="texto" onClick=${() => setAbre(true)}>Registrar<//>`}>
    ${pts.length > 1 ? html`<${Linha} pontos=${pts} unidade="kg" descricao=${`Peso de ${pts[0].rotulo} a ${pts.at(-1).rotulo}`} />` : html`<p class="quieto">${pts.length ? `Última medida: ${num(pts[0].y, 1)} kg em ${pts[0].rotulo}. ` : ''}Com quatro pesagens em dez dias, o app mostra o ritmo${E.metas(pid)?.bloqueado ? '' : ' e sugere ajustes na comida'}.</p>`}
    ${t?.porSemana != null && html`<p>${Math.abs(t.porSemana) < 0.05 ? 'Estável nas últimas semanas.' : `${t.porSemana > 0 ? 'Subindo' : 'Caindo'} ${num(Math.abs(t.porSemana), 2)} kg por semana nas últimas quatro.`}</p>`}
    ${c1 && html`<p style="margin-top:8px"><strong>Cintura:</strong> ${num(c1.cintura, 1)} cm${cint.length > 1 ? `, ${Math.abs(dif) < 0.5 ? 'igual a' : `${num(Math.abs(dif), 1)} cm ${dif < 0 ? 'a menos' : 'a mais'} que em`} ${dataCurta(c0.data)}` : ''}.</p>`}
    ${abre && html`<${Ficha} titulo="Registrar peso" aoFechar=${() => setAbre(false)} pe=${html`<${Botao} tipo="cheio" onClick=${salvar}>Salvar<//>`}><${Campo} rotulo="Peso de hoje" tipo="numero" unidade="kg" valor=${v} aoMudar=${(x) => { setV(x); setErro(''); }} erro=${erro} ajuda="Meça de manhã, em jejum, sempre na mesma balança." /><//>`}<//>`;
}

function Cargas({ pid }) {
  const s = E.sessoes(pid).filter((x) => x.fim);
  const cont = new Map();
  for (const x of s) for (const i of x.itens) { const e = EX[i.ex]; if (e && !['cardio', 'elastico', 'tempo'].includes(e.carga) && !e.inverso && i.series.some((z) => z.ok && !z.aq && z.kg > 0)) cont.set(i.ex, (cont.get(i.ex) ?? 0) + 1); }
  const lista = [...cont.entries()].sort((a, b) => (EX[b[0]].principal ? 1 : 0) - (EX[a[0]].principal ? 1 : 0) || b[1] - a[1]).map(([ex]) => ex);
  const [esc, setEsc] = useState(null);
  const ex = lista.includes(esc) ? esc : lista[0];
  if (!ex) return html`<${Secao} titulo="Cargas"><p class="quieto">Os gráficos de carga aparecem depois dos primeiros treinos.</p><//>`;
  const h = historico(ex, pid, s).slice(0, 30).reverse();
  const pts = h.map((x) => ({ x: x.data, y: Math.max(...x.series.map((z) => umaRM(z.kg, z.reps, 0))), rotulo: dataCurta(hojeISO(new Date(x.data))) }));
  const topo = h.at(-1);
  return html`<${Secao} titulo="Cargas">
    <div class="campo"><label for="ex-g" class="so-leitor">Exercício</label><select id="ex-g" class="entrada" value=${ex} onChange=${(e) => setEsc(e.target.value)}>${lista.map((x) => html`<option key=${x} value=${x}>${nomeEx(x)}</option>`)}</select></div>
    <div style="margin-top:16px">${pts.length > 1 ? html`<${Linha} pontos=${pts} unidade="kg" descricao=${`Carga máxima estimada em ${nomeEx(ex)}`} /><p class="quieto menor">Carga máxima estimada para uma repetição. Último treino: ${Math.max(...topo.series.map((z) => z.kg))} kg.</p>` : html`<p class="quieto">Um treino registrado até agora, com ${num(Math.max(...topo.series.map((z) => z.kg)), 1)} kg. O gráfico começa no segundo.</p>`}</div><//>`;
}

export function TelaEvolucao({ quem }) {
  const eu = E.eu();
  const [pid, setPid] = useState(quem ?? eu);
  const l = E.pessoas();
  if (!l.length) return html`<main class="tela"><${Topo} titulo="Evolução" /><${Vazio} titulo="Complete o perfil" /></main>`;
  const meu = pid === eu, aberto = meu || !!E.perfil(pid)?.compartilhar;
  const m = E.metas(pid);
  const r = A.resumir(pid);
  const linhas = Object.keys(MUSCULOS).map((k) => ({ nome: MUSCULOS[k], feito: r.volume[k], faixa: r.alvo[k] }));
  return html`<main class="tela"><${Topo} titulo="Evolução" />
    ${l.length > 1 && html`<${Abas} rotulo="De quem" valor=${pid} opcoes=${l.map((p) => [p, E.nome(p)])} aoMudar=${setPid} />`}
    ${aberto && html`<${Feedback} pid=${pid} key=${`f${pid}`} />`}
    ${aberto && !m?.semNumeros && html`<${Peso} pid=${pid} key=${`p${pid}`} />`}
    <${Cargas} pid=${pid} key=${`c${pid}`} />
    ${A.podeTreino(pid) && html`<${Secao} titulo="Séries da semana"><p class="quieto menor" style="margin-bottom:12px">A faixa marcada é o volume que o bloco busca para cada músculo.</p><${Volume} linhas=${linhas} /><//>`}
    ${!aberto && html`<p class="quieto menor" style="margin-top:24px">Peso e feedback de ${E.nome(pid)} são privados. ${E.nome(pid)} pode liberar no próprio perfil.</p>`}
  </main>`;
}
export { Icone };
