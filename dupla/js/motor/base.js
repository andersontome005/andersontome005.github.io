// Utilidades comuns: datas, sorteio com semente, números em português.

export const DIA_MS = 86400000;

export const limitar = (x, a, b) => Math.min(b, Math.max(a, x));
export const soma = (l, f = (x) => x) => l.reduce((t, x) => t + (f(x) || 0), 0);
export const media = (l) => (l.length ? soma(l) / l.length : null);
export const multiplo = (x, passo) => Math.round(x / passo) * passo;

/** Data local no formato AAAA-MM-DD. */
export function hojeISO(d = new Date()) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
export const deISO = (s) => {
  const [a, m, d] = s.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
};
export const somaDias = (iso, n) => {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return hojeISO(d);
};
export const diasEntre = (a, b) => Math.round((deISO(b) - deISO(a)) / DIA_MS);
/** 0 = segunda … 6 = domingo */
export const diaSemana = (iso) => (deISO(iso).getDay() + 6) % 7;
export const segundaDe = (iso) => somaDias(iso, -diaSemana(iso));

export const DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const DIAS_LONGOS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];

const NF = {};
export function num(x, casas = 0) {
  if (x == null || Number.isNaN(x)) return '–';
  const k = String(casas);
  NF[k] ??= new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });
  return NF[k].format(x);
}
export const dataCurta = (iso) => deISO(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
export const dataLonga = (iso) => deISO(iso).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

export function idade(nascimento, hoje = hojeISO()) {
  const n = deISO(nascimento), h = deISO(hoje);
  let a = h.getFullYear() - n.getFullYear();
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--;
  return a;
}

/** Sorteio repetível: a mesma semente dá sempre a mesma sequência. */
export function sorteio(semente) {
  let h = 1779033703 ^ String(semente).length;
  for (const ch of String(semente)) {
    h = Math.imul(h ^ ch.charCodeAt(0), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function embaralhar(lista, rnd) {
  const l = [...lista];
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}
export const novoId = (p) => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const listar = (l) => (l.length <= 1 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
export const plural = (n, um, varios) => `${num(n, 1)} ${n === 1 ? um : varios}`;
