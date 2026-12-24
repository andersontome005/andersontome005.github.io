// Aviso de fim de descanso (som e vibração) e tela ligada durante o treino.

import { pref } from '../estado.js';

let ctx = null;
/** Precisa ser chamado dentro de um toque: o iPhone só libera som assim. */
export function liberarSom() {
  if (pref('som', true) === false) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
    // Baixa a música por um instante em vez de interromper. No iPhone, segue a chave de silencioso.
    if (navigator.audioSession) navigator.audioSession.type = 'transient';
  } catch { /* sem áudio, segue só com a tela */ }
}
export function apitar() {
  navigator.vibrate?.([180, 90, 180]);
  if (pref('som', true) === false || !ctx) return;
  const t = ctx.currentTime;
  [0, 0.22].forEach((d) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.4, t + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.18);
    o.connect(g).connect(ctx.destination);
    o.start(t + d); o.stop(t + d + 0.2);
  });
}

let trava = null;
async function pedir() {
  try { trava = await navigator.wakeLock?.request('screen'); } catch { trava = null; }
}
const voltar = () => { if (document.visibilityState === 'visible') pedir(); };
export function manterTela(ligar) {
  document.removeEventListener('visibilitychange', voltar);
  if (ligar && pref('telaLigada', true)) { pedir(); document.addEventListener('visibilitychange', voltar); } else { trava?.release?.().catch(() => {}); trava = null; }
}
