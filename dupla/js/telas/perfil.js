// Aba Perfil: dados de cada um, metas, conexão, IA, aparência, cópia e base científica.

import { html, useEffect, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import * as A from '../acoes.js';
import { temIA } from '../ia.js';
import { Topo, Secao, Botao, Campo, Opcoes, Interruptor, Ficha, Confirmar, Alerta, Icone, avise, useTarefa, paraNumero, ir } from '../ui/componentes.js';
import { EditarPasso } from './cadastro.js';
import { FichaConectar, EscolherCopia } from './instalar.js';
import { FichaRefazer, temParaRefazer } from './refazer.js';
import { chamar, desconectar, situacao, sincronizar } from '../sync.js';
import { OBJETIVOS, EXPERIENCIAS } from '../motor/treino.js';
import { ATIVIDADES } from '../motor/nutricao.js';
import { MUSCULOS, LOCAIS, ARTICULACOES } from '../dados/exercicios.js';
import { ESTILOS, RESTRICOES } from '../dados/cardapios.js';
import { EVIDENCIAS } from '../motor/evidencia.js';
import { idade, num, listar, hojeISO, plural } from '../motor/base.js';
import { aplicarTema } from '../ui/tema.js';

/** Versão guardada no aparelho. Mostra se o app já abre sem internet e ajuda quando algo dá errado. */
function Versao() {
  const [v, setV] = useState(null);
  const [nova, setNova] = useState(null);
  useEffect(() => {
    const sw = navigator.serviceWorker;
    let vivo = true;
    // Durante uma atualização há duas cópias; a primeira é a que está em uso
    const ver = async () => {
      const k = sw?.controller && 'caches' in globalThis ? (await caches.keys()).find((x) => x.startsWith('dupla-')) : null;
      const r = await sw?.getRegistration();
      if (vivo) { setV(k ? k.slice(6) : ''); setNova(k && r?.waiting ? r.waiting : null); }
    };
    ver().catch(() => vivo && setV(''));
    sw?.addEventListener('controllerchange', ver);
    return () => { vivo = false; sw?.removeEventListener('controllerchange', ver); };
  }, []);
  return v != null && html`<p class="quieto menor" style="margin-top:12px">${v ? `Versão ${v}. ${nova ? 'Há uma versão nova pronta.' : 'Pronto para abrir sem internet.'}` : 'O app ainda não foi guardado para abrir sem internet. Feche e abra de novo, com internet.'}</p>
    ${nova && html`<${Botao} tipo="texto" class="encosta" onClick=${() => nova.postMessage('ativar')}>Atualizar o app<//>`}`;
}

export function TelaPerfil({ cadastrarPar }) {
  const eu = E.eu(), par = E.outro();
  const p = E.perfil(eu), c = E.corpo(eu), m = E.metas(eu), t = p.treino, a = p.alimentacao;
  const [ficha, setFicha] = useState(null);
  const ult = E.medidas(eu).filter((x) => x.peso).at(-1);
  const linhas = [
    ['voce', 'Sobre você', `${idade(c.nascimento)} anos, ${c.altura} cm, ${num(ult?.peso ?? c.peso, 1)} kg`],
    ['objetivo', 'Objetivo', `${OBJETIVOS[p.objetivo]}${t.prioridades.length ? `. Capricho em ${listar(t.prioridades.map((x) => MUSCULOS[x].toLowerCase()))}` : ''}`],
    ['rotina', 'Rotina', `${plural(t.dias, 'treino', 'treinos')} de ${t.minutos} min por semana, ${LOCAIS[t.local].nome.toLowerCase()}`],
    ['saude', 'Saúde', `${c.condicoes.length ? plural(c.condicoes.length, 'condição marcada', 'condições marcadas') : 'Nada marcado'}${t.articulacoes.length ? `, poupa ${listar(t.articulacoes.map((x) => ARTICULACOES[x].toLowerCase()))}` : ''}`],
    ['comida', 'Alimentação', `${ESTILOS[a.estilo].nome}, ${a.refeicoes} refeições${a.restricoes.length ? `, ${listar(a.restricoes.map((x) => RESTRICOES[x].nome.toLowerCase()))}` : ''}`],
  ];
  const mudar = (d) => E.gravar('perfil', eu, null, { ...E.perfil(eu), ...d });
  const temPar = E.temPerfil(par), con = E.pref('conexao');

  return html`<main class="tela"><${Topo} titulo=${p.nome} />
    <div class="lista">${linhas.map(([k, n, x]) => html`<button type="button" class="linha" key=${k} onClick=${() => setFicha({ t: 'passo', k })}><span class="linha-corpo"><strong>${n}</strong><span class="quieto menor">${x}</span></span><${Icone} n="editar" t=${18} /></button>`)}</div>

    ${!m.bloqueado && !m.semNumeros && html`<${Secao} titulo="Metas por dia" acao=${html`<${Botao} tipo="texto" onClick=${() => setFicha({ t: 'conta' })}>Como foi feita<//>`}>
      <dl class="numeros"><div><dt>kcal</dt><dd class="figura">${num(m.kcal)}</dd></div><div><dt>g de proteína</dt><dd class="figura">${m.p}</dd></div><div><dt>L de água</dt><dd class="figura">${num(m.agua / 1000, 1)}</dd></div></dl>
      ${m.avisos.map((x) => html`<p class="menor" style="margin-top:12px" key=${x}>${x}</p>`)}<//>`}

    <${Secao} titulo="Seu par">
      ${temPar ? html`<p>${E.nome(par)} já tem perfil${con ? '' : ' neste aparelho'}.</p>` : html`<p class="quieto" style="margin-bottom:12px">${con ? (eu === 'p1' ? 'Falta o perfil do seu par. Mande o link de acesso ou preencha aqui, juntos.' : 'O perfil do seu par aparece aqui quando for preenchido no outro celular.') : 'Preencha o perfil do seu par aqui para já treinarem em dupla. Quando os dois celulares estiverem conectados, cada um segue no seu.'}</p>`}
      <div class="lado" style="margin-top:8px">${!temPar && html`<${Botao} onClick=${cadastrarPar}>Preencher aqui<//>`}${temPar && !con && html`<${Botao} tipo="leve" icone="trocar" onClick=${() => { E.verComo(par); ir('hoje'); avise(`Agora as telas são de ${E.nome(par)}.`); }}>Ver como ${E.nome(par)}<//>`}${con && eu === 'p1' && html`<${Convidar} />`}</div>
      <${Interruptor} rotulo=${`Mostrar meu peso e feedback${temPar ? ` para ${E.nome(par)}` : ' ao meu par'}`} ajuda="No app, treinos e cargas aparecem para os dois; o diário de comida, só para você." valor=${p.compartilhar} aoMudar=${(v) => mudar({ compartilhar: v })} /><//>

    <${Secao} titulo="Conexão">
      ${con ? html`<p><strong>${{ ok: 'Conectado', sincronizando: 'Sincronizando', sem_internet: 'Sem internet', erro: 'Com problema' }[situacao.estado] ?? 'Conectado'}.</strong> <span class="quieto">${situacao.erro || (E.pendentes().length ? `${plural(E.pendentes().length, 'mudança espera', 'mudanças esperam')} para subir.` : 'Tudo guardado na planilha de vocês.')}</span></p>
          <p style="margin-top:8px"><strong>IA ${temIA() ? 'ligada' : 'desligada'}.</strong> <span class="quieto">${temIA() ? 'Revisa o bloco, escolhe pratos e escreve o feedback. Os nomes de vocês não são enviados.' : 'Falta a chave GEMINI_API_KEY no servidor. O app segue montando tudo pelas regras.'}</span></p>
          <p class="quieto menor" style="margin-top:8px">A planilha fica na conta Google de quem instalou. Quem abre a planilha consegue ver os registros dos dois, menos a parte de saúde, que não sai do celular.</p>
          <div class="lado" style="margin-top:12px"><${Botao} tipo="leve" icone="atualizar" onClick=${async () => avise((await sincronizar()) ? 'Tudo sincronizado.' : situacao.erro || 'Sem internet no momento.')}>Sincronizar<//><${Botao} tipo="texto" onClick=${() => setFicha({ t: 'sair' })}>Desconectar<//></div>`
        : html`<p class="quieto" style="margin-bottom:12px">Os dados estão só neste aparelho. Conecte para ver o mesmo treino nos dois celulares, ter cópia na sua conta Google e ligar a IA.</p><${Botao} icone="link" onClick=${() => setFicha({ t: 'conectar' })}>Conectar<//>`}<//>

    <${Secao} titulo="Aparência e avisos">
      <${Opcoes} rotulo="Tema" nome="tema" iguais valor=${E.pref('tema', 'auto')} opcoes=${[['auto', 'Do celular'], ['light', 'Claro'], ['dark', 'Escuro']]} aoMudar=${(v) => { E.definirPref('tema', v); aplicarTema(); }} />
      <${Interruptor} rotulo="Som no fim do descanso" ajuda="No iPhone, segue a chave de silencioso." valor=${E.pref('som', true)} aoMudar=${(v) => E.definirPref('som', v)} />
      <${Interruptor} rotulo="Tela ligada durante o treino" valor=${E.pref('telaLigada', true)} aoMudar=${(v) => E.definirPref('telaLigada', v)} />
      ${con && html`<${EmailResumo} p=${p} mudar=${mudar} />`}<//>

    <${Secao} titulo="Seus dados"><div class="lista">
      <button type="button" class="linha" onClick=${exportar}><span class="linha-corpo"><strong>Guardar uma cópia</strong><span class="quieto menor">Arquivo com tudo que está neste aparelho.</span></span><${Icone} n="baixar" /></button>
      <${EscolherCopia} botao=${(abrir) => html`<button type="button" class="linha" onClick=${abrir}><span class="linha-corpo"><strong>Restaurar uma cópia</strong><span class="quieto menor">Junta o arquivo com o que já está aqui.</span></span><${Icone} n="subir" /></button>`} />
      <button type="button" class="linha" onClick=${() => setFicha({ t: 'apagar' })}><span class="linha-corpo"><strong>Apagar deste aparelho</strong><span class="quieto menor">${con ? 'A planilha continua com tudo.' : 'Não há outra cópia. Guarde uma antes.'}</span></span><${Icone} n="lixo" /></button>
      <button type="button" class="linha" onClick=${() => setFicha({ t: 'base' })}><span class="linha-corpo"><strong>Base científica</strong><span class="quieto menor">De onde vêm as regras de treino e comida.</span></span><${Icone} n="livro" /></button></div><//>
    <p class="quieto menor" style="margin-top:24px">O Dupla orienta treino e alimentação de adultos saudáveis. Não substitui médico, nutricionista nem profissional de educação física.</p>
    <${Versao} />

    ${ficha?.t === 'passo' && html`<${EditarPasso} pid=${eu} passo=${ficha.k} aoFechar=${(ok) => { if (ok === true && temParaRefazer()) { setFicha({ t: 'refazer' }); return; } setFicha(null); if (ok === true) avisarPerfilSalvo(); }} />`}
    ${ficha?.t === 'refazer' && html`<${FichaRefazer} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'conta' && html`<${FichaConta} m=${m} c=${c} p=${p} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'conectar' && html`<${FichaConectar} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'base' && html`<${FichaBase} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'sair' && html`<${Confirmar} titulo="Desconectar este celular?" texto="Os dados continuam aqui e na planilha, mas deixam de se atualizar. Para voltar, use o link de acesso." acao="Desconectar" aoConfirmar=${desconectar} aoFechar=${() => setFicha(null)} />`}
    ${ficha?.t === 'apagar' && html`<${Confirmar} titulo="Apagar deste aparelho?" texto=${con ? 'Perfil, treinos e cardápio saem deste celular. A planilha não muda.' : 'Este é o único lugar com seus dados. Não dá para desfazer.'} acao="Apagar" perigo aoConfirmar=${async () => { await E.apagarTudo(); localStorage.clear(); location.href = location.pathname; }} aoFechar=${() => setFicha(null)} />`}
  </main>`;
}

/** Só a meta mudou: treino e pratos servem, falta acertar as porções. A aba Comida guarda o mesmo aviso. */
function avisarPerfilSalvo() {
  if (!A.metaMudou() || E.metas(E.eu()).semNumeros) { avise('Perfil salvo.'); return; }
  avise(`Perfil salvo. Sua meta agora é ${num(E.metas(E.eu()).kcal)} kcal.`, () => { A.reajustarPorcoes(); setTimeout(() => avise('Porções refeitas.'), 0); }, 'Refazer as porções');
}

function Convidar() {
  const t = useTarefa();
  const [link, setLink] = useState('');
  const mandar = async (l) => { try { await navigator.share({ title: 'Dupla', text: 'Seu acesso ao Dupla. Abra no Safari ou no Chrome e adicione à tela inicial.', url: l }); } catch (e) { if (e.name !== 'AbortError') setLink(l); } };
  return html`<${Botao} icone="compartilhar" ocupado=${t.ocupado} onClick=${async () => { const r = await t.rodar(() => chamar('ola')); if (r?.codigoPar) (navigator.share ? mandar : setLink)(`${location.origin}${location.pathname}#u=${E.pref('conexao').id}&t=${r.codigoPar}`); }}>Enviar o link<//>
    ${t.erro && html`<p class="menor">${t.erro}</p>`}
    ${link && html`<${Ficha} titulo="Link do seu par" aoFechar=${() => setLink('')} pe=${html`<${Botao} tipo="cheio" onClick=${async () => { await navigator.clipboard.writeText(link); avise('Link copiado.'); }}>Copiar<//>`}><p style="overflow-wrap:anywhere">${link}</p><p class="quieto menor" style="margin-top:12px">É uma chave pessoal. Mande só para seu par.</p><//>`}`;
}

function EmailResumo({ p, mudar }) {
  const [v, setV] = useState(p.email ?? '');
  const ok = !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  return html`<div style="margin-top:12px"><${Campo} rotulo="E-mail para o resumo de domingo" tipo="email" valor=${v} aoMudar=${setV} erro=${ok ? '' : 'Confira o endereço.'} ajuda="Vazio, nada é enviado." onBlur=${() => { if (ok && v !== (p.email ?? '')) { mudar({ email: v.trim() }); avise(v ? 'O resumo de domingo vai para esse e-mail.' : 'E-mail retirado.'); } }} autocomplete="email" /></div>`;
}

function exportar() {
  const b = new Blob([E.exportar()], { type: 'application/json' });
  const nome = `dupla-${hojeISO()}.json`;
  const f = new File([b], nome, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] })) { navigator.share({ files: [f] }).catch(() => {}); return; }
  const l = document.createElement('a');
  l.href = URL.createObjectURL(b); l.download = nome; l.click();
  setTimeout(() => URL.revokeObjectURL(l.href), 5000);
}

function FichaConta({ m, c, p, aoFechar }) {
  const aj = p.ajusteKcal ?? 0;
  return html`<${Ficha} titulo="Como a meta foi feita" aoFechar=${aoFechar}><ul class="lista">
    <li class="linha"><span class="linha-corpo">Repouso<span class="quieto menor">Mifflin-St Jeor, com seu peso, altura, idade e sexo</span></span><span class="linha-fim num">${num(m.repouso)} kcal</span></li>
    <li class="linha"><span class="linha-corpo">Rotina e treino<span class="quieto menor">${ATIVIDADES[c.atividade].nome}, ${plural(p.treino.dias, 'treino', 'treinos')} por semana</span></span><span class="linha-fim num">+${num(m.gasto - m.repouso)} kcal</span></li>
    <li class="linha"><span class="linha-corpo">Objetivo${aj ? ' e ajustes aprovados' : ''}<span class="quieto menor">${OBJETIVOS[m.objetivo]}${aj ? `, ${aj > 0 ? '+' : ''}${aj} kcal de ajuste` : ''}</span></span><span class="linha-fim num">${m.kcal - m.gasto >= 0 ? '+' : ''}${num(m.kcal - m.gasto)} kcal</span></li>
    <li class="linha"><span class="linha-corpo"><strong>Meta do dia</strong><span class="quieto menor">${m.p} g de proteína, ${m.c} g de carboidrato, ${m.g} g de gordura</span></span><span class="linha-fim num"><strong>${num(m.kcal)} kcal</strong></span></li></ul>
    <p class="quieto menor" style="margin-top:16px">É uma estimativa e pode errar em 10% ou mais. O que confirma é a balança: com duas semanas de peso, o app propõe a correção e você aprova.</p>
    ${aj !== 0 && html`<${Botao} tipo="texto" onClick=${() => { E.gravar('perfil', E.eu(), null, { ...E.perfil(E.eu()), ajusteKcal: 0 }); E.publicarMetas(E.eu()); avise('Ajustes zerados.'); }}>Zerar os ajustes<//>`}<//>`;
}

function FichaBase({ aoFechar }) {
  return html`<${Ficha} titulo="Base científica" aoFechar=${aoFechar}><p class="quieto">O que o app aplica, de onde vem e quanto a evidência sustenta.</p>
    <ul class="pontos-texto" style="margin-top:12px">${EVIDENCIAS.map((e) => html`<li key=${e.regra}><strong>${e.regra}.</strong> <span class="quieto">${e.forca}.</span>${e.fontes.map((f) => html`<span class="menor" style="display:block;margin-top:4px" key=${f.t}>${f.doi ? html`<a href=${`https://doi.org/${f.doi}`} target="_blank" rel="noopener">${f.t}</a>` : f.t}</span>`)}</li>`)}</ul>
    <p class="quieto menor">A divisão dos treinos, a ordem dos exercícios, os tempos de sessão e os incrementos de carga são escolhas práticas do app, não resultados de estudo.</p><//>`;
}
export { EXPERIENCIAS, paraNumero, Alerta };
