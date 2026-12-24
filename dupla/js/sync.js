// Conversa com o servidor da dupla (Apps Script na conta Google do dono).

import { pref, definirPref, pendentes, receber, confirmar, trocarLugares, voltarAoDono, adotarCasa, eu, avisar } from './estado.js';

let emCurso = null;
let espera = null;
let falhas = 0;
export const situacao = { estado: 'local', quando: 0, erro: '' };

const mudarSituacao = (estado, erro = '') => { situacao.estado = estado; situacao.erro = erro; if (estado === 'ok') situacao.quando = Date.now(); avisar(); };

/** Lê o código de conexão de um link, de "id.codigo" ou da URL do Apps Script com o código ao lado. */
export function lerCodigo(texto) {
  const t = decodeURIComponent(String(texto).trim());
  const id = t.match(/AKfy[\w-]{20,}/)?.[0];
  const codigo = t.match(/(?:[?&#]t=|\bt=|[.\s])([a-z0-9]{24,})\b/i)?.[1];
  return id && codigo && codigo !== id ? { id, codigo } : null;
}
export const conexao = () => pref('conexao', null);
const urlDe = (c) => c.url ?? `https://script.google.com/macros/s/${c.id}/exec`;

export async function chamar(acao, dados = {}, { c = conexao(), limite = 60000 } = {}) {
  if (!c) throw Object.assign(new Error('Sem conexão com o servidor da dupla.'), { tipo: 'local' });
  const corta = new AbortController();
  const t = setTimeout(() => corta.abort(), limite);
  let r;
  try {
    // text/plain evita a checagem prévia de CORS, que o Apps Script não responde
    r = await fetch(urlDe(c), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ acao, codigo: c.codigo, ...dados }), signal: corta.signal, redirect: 'follow' });
  } catch (e) {
    throw Object.assign(new Error(e.name === 'AbortError' ? 'O servidor demorou para responder.' : 'Sem internet no momento.'), { tipo: 'rede' });
  } finally { clearTimeout(t); }
  let j;
  try { j = JSON.parse(await r.text()); } catch { throw Object.assign(new Error('O endereço respondeu, mas não é o servidor do Dupla. Confira se a implantação está como "Qualquer pessoa".'), { tipo: 'servidor' }); }
  if (!j.ok) throw Object.assign(new Error(j.erro || 'O servidor recusou o pedido.'), { tipo: j.tipo || 'servidor' });
  return j;
}

export async function conectar(texto) {
  const c = lerCodigo(texto);
  if (!c) throw new Error('Código não reconhecido. Copie o link inteiro da aba Acesso da planilha.');
  const r = await chamar('ola', {}, { c, limite: 30000 });
  const tudo = await chamar('sync', { desde: 0, docs: [] }, { c });
  voltarAoDono();
  if (r.pid !== eu()) trocarLugares();
  if (!pref('desligado')) adotarCasa(tudo.docs);
  receber(tudo.docs);
  definirPref('desde', tudo.agora);
  definirPref('conexao', c);
  definirPref('desligado', undefined);
  definirPref('ia', !!r.ia);
  await sincronizar();
  return r;
}
export function desconectar() {
  definirPref('conexao', undefined);
  // No iPhone o ícone guarda o link: sem esta marca, ele se conectaria de novo ao abrir
  definirPref('desligado', true);
  definirPref('desde', 0);
  mudarSituacao('local');
}

export function sincronizar() {
  if (!conexao()) { situacao.estado = 'local'; return Promise.resolve(false); }
  if (emCurso) return emCurso;
  if (!navigator.onLine) { mudarSituacao('sem_internet'); return Promise.resolve(false); }
  emCurso = (async () => {
    mudarSituacao('sincronizando');
    try {
      let resto = true;
      while (resto) {
        const lote = pendentes().slice(0, 80).map(({ pend, ...d }) => d);
        const r = await chamar('sync', { desde: pref('desde', 0), docs: lote });
        const buscarTudo = receber(r.docs ?? []);
        confirmar(lote);
        definirPref('desde', buscarTudo ? 0 : r.agora);
        if (r.ia !== undefined && r.ia !== pref('ia')) definirPref('ia', r.ia);
        resto = buscarTudo || (lote.length === 80 && pendentes().length > 0);
      }
      falhas = 0;
      mudarSituacao('ok');
      return true;
    } catch (e) {
      falhas++;
      mudarSituacao(e.tipo === 'rede' ? 'sem_internet' : 'erro', e.message);
      return false;
    } finally { emCurso = null; }
  })();
  return emCurso;
}

/** Junta mudanças próximas em um envio só. */
export function agendar(ms = 4000) {
  if (!conexao()) return;
  clearTimeout(espera);
  espera = setTimeout(async () => { if (!(await sincronizar()) && falhas < 6) agendar(Math.min(300000, 8000 * 2 ** falhas)); }, ms);
}
export function iniciarSync() {
  addEventListener('online', () => agendar(500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') agendar(300); else if (pendentes().length) sincronizar(); });
  setInterval(() => { if (document.visibilityState === 'visible') agendar(0); }, 5 * 60000);
  agendar(200);
}
