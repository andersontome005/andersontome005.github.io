// Gráficos em SVG, escritos para os dados do app.

import { html } from '../vendor/preact-htm.js';
import { num, dataCurta } from '../motor/base.js';

/** Até quatro valores redondos dentro da faixa, para as linhas de apoio. */
function redondos(a, b) {
  const bruto = (b - a) / 3, dez = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((k) => k * dez).find((p) => p >= bruto);
  const l = [];
  for (let v = Math.ceil(a / passo) * passo; v <= b + 1e-9; v += passo) l.push(Math.round(v * 100) / 100);
  return l;
}

/** Linha no tempo. pontos: [{ x: Number, y: Number, rotulo }] */
export function Linha({ pontos, unidade = '', casas = 1, altura = 150, descricao, faixa }) {
  if (pontos.length < 2) return null;
  const L = 360, A = altura, esq = 8, dir = 46, topo = 22, pe = 22;
  const xs = pontos.map((p) => p.x), ys = pontos.map((p) => p.y).concat(faixa ?? []);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  const folga = Math.max((y1 - y0) * 0.15, y1 * 0.01, 0.5);
  y0 -= folga; y1 += folga;
  const X = (v) => esq + ((v - x0) / (x1 - x0 || 1)) * (L - esq - dir);
  const Y = (v) => A - pe - ((v - y0) / (y1 - y0)) * (A - topo - pe);
  const d = pontos.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('');
  const a = pontos[0], z = pontos.at(-1);
  const grade = redondos(y0, y1);
  const perto = (g) => Math.abs(Y(g) - (Y(z.y) - 16)) < 13;
  return html`<svg class="grafico" viewBox=${`0 0 ${L} ${A}`} role="img" aria-label=${descricao}>
    ${grade.map((g) => html`<g key=${g}><line x1=${esq} x2=${L - dir} y1=${Y(g)} y2=${Y(g)} stroke="var(--color-rule)" />${!perto(g) && html`<text x=${L - dir + 6} y=${Y(g) + 4}>${num(g, 2)}</text>`}</g>`)}
    <path d=${d} fill="none" stroke="var(--color-ink)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
    ${pontos.length <= 24 && pontos.slice(0, -1).map((p) => html`<circle key=${p.x} cx=${X(p.x)} cy=${Y(p.y)} r="2.5" fill="var(--color-ink)" />`)}
    <circle cx=${X(z.x)} cy=${Y(z.y)} r="6" fill="var(--color-accent)" stroke="var(--color-ink)" stroke-width="2" />
    <text class="valor" x=${X(z.x)} y=${Y(z.y) - 12} text-anchor="end">${num(z.y, casas)} ${unidade}</text>
    <text x=${esq} y=${A - 4}>${a.rotulo}</text><text x=${L - dir} y=${A - 4} text-anchor="end">${z.rotulo}</text>
  </svg>`;
}
export const pontosPeso = (medidas) => medidas.filter((m) => m.peso).map((m) => ({ x: new Date(`${m.data}T12:00`).getTime(), y: m.peso, rotulo: dataCurta(m.data) }));

/** Séries feitas contra a faixa buscada, por músculo. */
export function Volume({ linhas }) {
  const max = Math.max(1, ...linhas.map((l) => Math.max(l.feito, l.faixa[1]))) * 1.05;
  return html`<div class="volume">${linhas.map((l) => html`
    <span>${l.nome}</span>
    <div class="volume-barra" role="img" aria-label=${`${l.nome}: ${num(l.feito, 1)} séries, faixa de ${l.faixa[0]} a ${l.faixa[1]}`}>
      <div class="faixa" style=${{ left: `${(100 * l.faixa[0]) / max}%`, right: `${100 - (100 * l.faixa[1]) / max}%` }}></div>
      <div class="feito" style=${{ transform: `scaleX(${l.feito / max})` }}></div></div>
    <span style="text-align:end">${num(l.feito, 1)} <span class="quieto menor">de ${l.faixa[0]}</span></span>`)}</div>`;
}
