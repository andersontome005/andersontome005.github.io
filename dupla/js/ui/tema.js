// Claro, escuro ou o do celular.

import * as E from '../estado.js';

export function aplicarTema() {
  const t = E.pref('tema', 'auto');
  try { localStorage.setItem('tema', t); } catch { /* sem armazenamento */ }
  const escuro = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.mode = escuro ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = escuro ? '#070b13' : '#f6f9fb';
}
