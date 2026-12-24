// Situação da sincronização, em um botão que também sincroniza na hora.

import { html } from '../vendor/preact-htm.js';
import * as E from '../estado.js';
import { situacao, sincronizar } from '../sync.js';
import { BotaoIcone, avise } from '../ui/componentes.js';

export function BotaoSync() {
  if (!E.pref('conexao')) return null;
  const s = situacao.estado;
  const n = { ok: 'nuvem_ok', sincronizando: 'atualizar', sem_internet: 'nuvem_off', erro: 'nuvem_off' }[s] ?? 'nuvem';
  const texto = { ok: 'Tudo sincronizado', sincronizando: 'Sincronizando', sem_internet: 'Sem internet. Tudo fica salvo aqui e sobe depois.', erro: situacao.erro }[s] ?? 'Sincronizar';
  return html`<${BotaoIcone} n=${n} rotulo=${texto} class=${s === 'sincronizando' ? 'girando' : ''} onClick=${async () => { const ok = await sincronizar(); avise(ok ? 'Tudo sincronizado.' : situacao.erro || 'Sem internet. Tudo fica salvo aqui e sobe depois.'); }} />`;
}
