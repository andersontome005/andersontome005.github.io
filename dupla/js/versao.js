// Versão do app guardada no aparelho: qual está na tela, quando chega outra e como entrar nela.

import { avise } from './ui/componentes.js';

const sw = navigator.serviceWorker;
let chegou = false;
// Durante uma atualização há duas cópias guardadas. A primeira é a que está em uso
const guardada = async () => (sw?.controller && 'caches' in globalThis ? (await caches.keys()).find((k) => k.startsWith('dupla-'))?.slice(6) : '') ?? '';
const naPartida = guardada().catch(() => '');
const registro = () => sw?.getRegistration().catch(() => null);

/** { atual, nova }: atual é vazia enquanto o app não abre sem internet; nova diz se há outra pronta. */
export async function versao() {
  const atual = (await naPartida) || (await guardada());
  return { atual, nova: !!atual && (chegou || !!(await registro())?.waiting) };
}
export function aoTrocarVersao(f) { sw?.addEventListener('controllerchange', f); return () => sw?.removeEventListener('controllerchange', f); }

export async function atualizar() {
  const espera = (await registro())?.waiting;
  if (espera) await new Promise((segue) => { sw.addEventListener('controllerchange', segue, { once: true }); setTimeout(segue, 800); espera.postMessage('ativar'); });
  location.reload();
}

/**
 * Guarda o app no aparelho e cuida das versões novas. Elas assumem assim que terminam de baixar, então a
 * próxima abertura é sempre a nova. ocupado(): não é hora de interromper (treino aberto).
 */
export async function iniciarVersao(ocupado) {
  if (!sw || location.protocol === 'file:') return;
  const tinha = !!sw.controller;
  let emUso = false;
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { emUso = true; }, { once: true, capture: true });
  const oferecer = () => { if (chegou && !ocupado()) avise('Versão nova do app pronta.', atualizar, 'Atualizar'); };
  sw.addEventListener('controllerchange', () => {
    if (!tinha || chegou) return;
    chegou = true;
    // Acabou de abrir e ninguém tocou em nada: entra direto. Em uso, a pessoa escolhe quando
    if (emUso) oferecer(); else location.reload();
  });
  const r = await sw.register('sw.js').catch(() => null);
  if (!r) return;
  const buscar = () => r.update().catch(() => {});
  buscar();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { oferecer(); buscar(); } });
}
