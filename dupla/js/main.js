// Partida do app: dados, tema, rota e casca.

import { html, render, useEffect, useState } from './vendor/preact-htm.js';
import * as E from './estado.js';
import { prepararResumo } from './acoes.js';
import { Icone, Avisos, avise, ir } from './ui/componentes.js';
import { aplicarTema } from './ui/tema.js';
import { iniciarSync, agendar, conectar, lerCodigo, conexao, definirRitmo, definirAoReceber } from './sync.js';
import { aoVivo, atualizarVivo, conferir, parJunto } from './vivo.js';
import { iniciarVersao } from './versao.js';
import { TelaHoje } from './telas/hoje.js';
import { TelaTreino } from './telas/treino.js';
import { TelaAoVivo } from './telas/aovivo.js';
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

(async () => {
  await E.carregar();
  aplicarTema();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', aplicarTema);
  atualizarVivo();
  // No treino, cada série vai logo para o outro celular
  E.definirAoMudar((tipo) => agendar(tipo === 'config' && aoVivo() ? 500 : 4000));
  definirAoReceber(() => { const t = conferir(lerRota().r === 'ao-vivo'); if (t) avise(t); });
  definirRitmo(() => {
    const v = aoVivo();
    if (v) return v.pids.length < 2 ? 5 * 60000 : parJunto() ? 4000 : 10000;
    // Quem está nestas abas vê logo quando o par começa a treinar
    return E.emDupla() && ['hoje', 'treino'].includes(lerRota().r) ? 8000 : 5 * 60000;
  });
  if (E.temPerfil(E.eu())) E.publicarMetas(E.eu());
  render(html`<${App} /><${Avisos} />`, document.getElementById('app'));
  iniciarSync();
  iniciarVersao(() => !!aoVivo());
  setTimeout(() => prepararResumo(), 3000);
  if (aoVivo() && !location.hash.startsWith('#/')) ir('ao-vivo');
})();
