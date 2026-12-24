// Instalação na tela inicial e primeira conexão.

import { html, useRef, useState } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import { Botao, Campo, Ficha, Alerta, Icone, avise, useTarefa } from '../ui/componentes.js';
import { conectar } from '../sync.js';
import { plural } from '../motor/base.js';

const ua = navigator.userAgent;
export const ehIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const instalado = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let convite = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; E.avisar(); });
addEventListener('appinstalled', () => { convite = null; E.definirPref('instalado', true); });

const PassosIOS = () => html`<ol class="pontos-texto passos">
  <li>No Safari, toque em <strong>Compartilhar</strong> <${Icone} n="compartilhar" t=${18} rotulo="Compartilhar" />. Se não aparecer, está dentro do menu de três pontos.</li>
  <li>Role e escolha <strong>Adicionar à Tela de Início</strong> <${Icone} n="mais_app" t=${18} rotulo="Adicionar" />.</li>
  <li>Toque em <strong>Adicionar</strong> e abra o app pelo ícone novo.</li></ol>`;

export function AvisoInstalar() {
  const [aberto, setAberto] = useState(false);
  if (instalado() || E.pref('semInstalar') || E.pref('instalado')) return null;
  const instalar = async () => {
    if (!convite) { setAberto(true); return; }
    convite.prompt();
    await convite.userChoice;
    convite = null;
    E.avisar();
  };
  return html`<div class="poco lado lado--entre" style="margin-bottom:16px"><span style="flex:1;min-width:11rem"><strong>Instale na tela inicial.</strong> Abre como app e funciona sem internet.</span>
    <span class="lado"><${Botao} onClick=${instalar}>Instalar<//><${Botao} tipo="texto" onClick=${() => E.definirPref('semInstalar', true)}>Agora não<//></span>
    ${aberto && html`<${Ficha} titulo="Instalar" aoFechar=${() => setAberto(false)}>${ehIOS ? html`<${PassosIOS} />` : html`<p>Abra o menu do navegador, no canto da tela, e toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.</p>`}<//>`}</div>`;
}

/** No iPhone, o app da tela inicial não enxerga os dados do Safari: o link só conecta depois de instalado. */
export function TelaInstalarIOS({ seguir }) {
  return html`<main class="tela tela--cheia"><h1>Falta um passo</h1>
    <p style="margin:12px 0 24px">Seu link de acesso está certo. Adicione o Dupla à tela inicial e abra pelo ícone: ele já entra conectado.</p>
    <${PassosIOS} />
    <div style="margin-top:32px"><${Botao} tipo="texto" class="encosta" onClick=${seguir}>Usar no navegador mesmo assim<//></div></main>`;
}

export function FichaConectar({ aoFechar, aoConectar }) {
  const [c, setC] = useState('');
  const t = useTarefa();
  const vai = async () => { const r = await t.rodar(() => conectar(c)); if (r) { avise('Conectado. Os dois celulares passam a ver o mesmo treino.'); aoFechar(); aoConectar?.(r); } };
  return html`<${Ficha} titulo="Conectar" aoFechar=${aoFechar} pe=${html`<${Botao} tipo="cheio" ocupado=${t.ocupado} disabled=${c.trim().length < 30} onClick=${vai}>Conectar<//>`}><div class="pilha">
    <${Campo} rotulo="Link de acesso" area valor=${c} aoMudar=${setC} ajuda="É o link com seu nome na aba Acesso da planilha. Cole inteiro." spellcheck="false" autocapitalize="off" />
    ${t.erro && html`<${Alerta} erro>${t.erro}<//>`}</div><//>`;
}

/** Lê o arquivo guardado em Perfil, Guardar uma cópia. botao(abrir) desenha o gatilho. */
export function EscolherCopia({ botao }) {
  const ref = useRef();
  const ler = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { const n = E.importar(await f.text()); avise(n ? `${plural(n, 'registro restaurado', 'registros restaurados')}.` : 'Essa cópia não tinha nada mais novo.'); } catch (x) { avise(x instanceof SyntaxError ? 'Este arquivo não é uma cópia do Dupla.' : x.message); }
  };
  return html`${botao(() => ref.current.click())}<input ref=${ref} type="file" accept="application/json,.json" hidden onChange=${ler} />`;
}

export function BoasVindas({ aoComecar }) {
  const [f, setF] = useState(false);
  return html`<main class="tela tela--cheia boas-vindas"><div><h1 class="marca">Dupla</h1>
    <p style="font-size:var(--text-lg);line-height:1.4;margin-top:16px">Treino e comida para vocês dois, com as cargas lado a lado.</p></div>
    <div class="pilha pilha--junto"><${Botao} tipo="cheio" inteiro class="botao--alto" onClick=${aoComecar}>Criar meu perfil<//>
    <${Botao} tipo="texto" onClick=${() => setF(true)}>Tenho um link de acesso<//>
    <${EscolherCopia} botao=${(abrir) => html`<${Botao} tipo="texto" onClick=${abrir}>Restaurar uma cópia<//>`} /></div>
    ${f && html`<${FichaConectar} aoFechar=${() => setF(false)} />`}</main>`;
}
export function Conectando({ erro, tentar, seguir }) {
  return html`<main class="tela tela--cheia boas-vindas"><div><h1>${erro ? 'Não conectou' : 'Conectando'}</h1><p class="quieto" style="margin-top:12px">${erro || 'Buscando os dados de vocês. Leva alguns segundos.'}</p></div>
    ${erro && html`<div class="pilha pilha--junto"><${Botao} tipo="cheio" inteiro onClick=${tentar}>Tentar de novo<//><${Botao} tipo="texto" onClick=${seguir}>Continuar só neste aparelho<//></div>`}</main>`;
}
