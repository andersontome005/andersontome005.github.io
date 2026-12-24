// Partida do app: dados, tema, rota e casca.

import { html, render, useEffect, useState } from './vendor/preact-htm.js';
import * as E from './estado.js';
import { prepararResumo } from './acoes.js';
import { Icone, Avisos, avise, ir } from './ui/componentes.js';
import { aplicarTema } from './ui/tema.js';
import { iniciarSync, agendar, conectar, lerCodigo, conexao } from './sync.js';
import { TelaHoje } from './telas/hoje.js';
import { TelaTreino } from './telas/treino.js';
import { TelaAoVivo, aoVivo } from './telas/aovivo.js';
import { TelaComida } from './telas/comida.js';
import { TelaEvolucao } from './telas/evolucao.js';
import { TelaPerfil } from './telas/perfil.js';
import { Cadastro } from './telas/cadastro.js';
import { BoasVindas, Conectando, TelaInstalarIOS, ehIOS, instalado } from './telas/instalar.js';

const NAV = [['hoje', 'Hoje', 'casa'], ['treino', 'Treino', 'treino'], ['comida', 'Comida', 'comida'], ['evolucao', 'Evolução', 'evolucao'], ['perfil', 'Perfil', 'perfil']];
function Nav({ rota }) {
  return html`<nav class="nav" aria-label="Principal"><ul>${NAV.map(([k, n, i]) => html`<li key=${k}><a href=${`#/${k}`} aria-current=${rota === k ? 'page' : null}><span class="nav-marca"><${Icone} n=${i} /></span>${n}</a></li>`)}</ul></nav>`;
}

/** Link aberto no celular errado: limpa este aparelho e volta ao começo. */
async function sair() {
  await E.apagarTudo();
  try { localStorage.clear(); } catch { /* sem armazenamento */ }
  location.replace(location.pathname);
}

const lerRota = () => { const [r, sub] = (location.hash.match(/^#\/([\w-]+)(?:\/([\w-]+))?/) ?? []).slice(1); return { r: r || 'hoje', sub }; };

function App() {
  E.useDados();
  const [rota, setRota] = useState(lerRota());
  const [codigo, setCodigo] = useState(() => (!conexao() && !E.pref('desligado') && lerCodigo(location.hash) ? location.hash : null));
  const [erro, setErro] = useState('');
  const [navegador, setNavegador] = useState(false);
  const [cadastro, setCadastro] = useState(null);

  useEffect(() => {
    const f = () => { setRota(lerRota()); scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  const esperaIOS = codigo && ehIOS && !instalado() && !navegador;
  const entrar = async () => {
    setErro('');
    try { await conectar(codigo); setCodigo(null); ir('hoje'); } catch (e) { setErro(e.message); }
  };
  useEffect(() => { if (codigo && !esperaIOS) entrar(); }, [codigo, esperaIOS]);

  if (esperaIOS) return html`<${TelaInstalarIOS} seguir=${() => setNavegador(true)} />`;
  if (codigo) return html`<${Conectando} erro=${erro} tentar=${entrar} seguir=${() => { setCodigo(null); ir('hoje'); }} />`;

  const eu = E.eu();
  if (cadastro) return html`<${Cadastro} key=${cadastro} pid=${cadastro} aoCancelar=${() => setCadastro(null)} aoTerminar=${() => { setCadastro(null); ir('hoje'); }} />`;
  if (!E.temPerfil(eu)) return html`<${BoasVindas} aoComecar=${() => setCadastro(eu)} />`;
  // Celular novo: a saúde não vem da planilha, então pergunta só o que falta
  const corpo = E.corpo(eu);
  if (!corpo || corpo.semSaude) return html`<${Cadastro} key=${`falta${eu}`} pid=${eu} so=${corpo ? ['saude'] : undefined} aoTerminar=${() => ir('hoje')} naoSouEu=${sair} />`;

  if (rota.r === 'ao-vivo') return html`<${TelaAoVivo} />`;
  const Tela = { hoje: TelaHoje, treino: TelaTreino, comida: TelaComida, evolucao: TelaEvolucao, perfil: TelaPerfil }[rota.r] ?? TelaHoje;
  return html`<${Tela} aba=${rota.r === 'comida' ? rota.sub : undefined} cadastrarPar=${() => setCadastro(E.outro())} /><${Nav} rota=${rota.r} />`;
}

/** App recém-aberto com versão nova já baixada: ela entra antes de as telas aparecerem. */
async function entrarNaVersaoNova() {
  const sw = navigator.serviceWorker;
  if (!sw?.controller) return;
  const r = await sw.getRegistration().catch(() => null);
  if (!r?.waiting) return;
  await new Promise((segue) => {
    sw.addEventListener('controllerchange', () => location.reload(), { once: true });
    r.waiting.postMessage('ativar');
    setTimeout(segue, 3000); // se a troca não acontecer, abre na versão atual
  });
}
async function registrarSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const tinha = !!navigator.serviceWorker.controller;
  const r = await navigator.serviceWorker.register('sw.js').catch(() => null);
  if (!r) return;
  // Com o app em uso, a troca espera a pessoa. No meio do treino, nem pergunta.
  const oferecer = () => { if (tinha && r.waiting && !aoVivo()) avise('Versão nova do app pronta.', () => r.waiting?.postMessage('ativar'), 'Atualizar'); };
  oferecer();
  r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') oferecer(); }); });
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha && !recarregou) { recarregou = true; location.reload(); } });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { oferecer(); r.update().catch(() => {}); } });
}

(async () => {
  await entrarNaVersaoNova();
  await E.carregar();
  aplicarTema();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', aplicarTema);
  E.definirAoMudar(() => agendar());
  if (E.temPerfil(E.eu())) E.publicarMetas(E.eu());
  render(html`<${App} /><${Avisos} />`, document.getElementById('app'));
  iniciarSync();
  registrarSW();
  setTimeout(() => prepararResumo(), 3000);
  if (aoVivo() && !location.hash.startsWith('#/')) ir('ao-vivo');
})();
