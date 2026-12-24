// Peças de tela reaproveitadas em todo o app.

import { html, useEffect, useLayoutEffect, useRef, useState } from '../vendor/preact-htm.js';
import { Icone } from './icones.js';
import { num } from '../motor/base.js';

export { html, Icone };

export const ir = (rota) => { location.hash = `#/${rota}`; };

export function Botao({ tipo = '', inteiro, icone, children, ocupado, class: cl = '', ...p }) {
  return html`<button type="button" class=${`botao ${tipo ? `botao--${tipo}` : ''} ${inteiro ? 'botao--inteiro' : ''} ${ocupado ? 'girando' : ''} ${cl}`} disabled=${p.disabled || ocupado} aria-busy=${ocupado ? 'true' : null} ...${p}>
    ${ocupado ? html`<${Icone} n="atualizar" />` : icone && html`<${Icone} n=${icone} />`}${children}</button>`;
}
export function BotaoIcone({ n, rotulo, t = 22, class: cl = '', ...p }) {
  return html`<button type="button" class=${`icone-botao ${cl}`} aria-label=${rotulo} title=${rotulo} ...${p}><${Icone} n=${n} t=${t} /></button>`;
}

export function Topo({ titulo, children }) {
  return html`<header class="topo"><h1>${titulo}</h1>${children && html`<div class="topo-acoes">${children}</div>`}</header>`;
}
export function Secao({ titulo, acao, children, class: cl = '' }) {
  return html`<section class=${`secao ${cl}`}>${titulo && html`<div class="secao-topo"><h2>${titulo}</h2>${acao}</div>`}${children}</section>`;
}

/** Escolha única (radio) ou múltipla (checkbox) em blocos tocáveis. */
export function Opcoes({ rotulo, ajuda, nome, valor, opcoes, aoMudar, varias, iguais, coluna, maximo, oculto }) {
  const lista = Array.isArray(opcoes) ? opcoes : Object.entries(opcoes);
  const v = varias ? new Set(valor ?? []) : valor;
  const trocar = (k) => {
    if (!varias) return aoMudar(k);
    const s = new Set(v);
    if (s.has(k)) s.delete(k); else { s.add(k); if (maximo && s.size > maximo) s.delete([...s][0]); }
    aoMudar([...s]);
  };
  return html`<fieldset class="campo">
    <legend class=${oculto ? 'so-leitor' : 'rotulo'}>${rotulo}</legend>
    ${ajuda && html`<p class="ajuda">${ajuda}</p>`}
    <div class=${`opcoes ${iguais ? 'opcoes--iguais' : ''} ${coluna ? 'opcoes--coluna' : ''}`}>
      ${lista.map(([k, t]) => html`<label class="opcao" key=${k}><input type=${varias ? 'checkbox' : 'radio'} name=${nome} value=${k} checked=${varias ? v.has(k) : v === k} onChange=${() => trocar(k)} />${t}</label>`)}
    </div></fieldset>`;
}

let nid = 0;
export function useId(p = 'c') { const r = useRef(); r.current ??= `${p}${++nid}`; return r.current; }

export function Campo({ rotulo, ajuda, erro, unidade, valor, aoMudar, tipo = 'text', area, ...p }) {
  const id = useId();
  const numerico = tipo === 'numero';
  const comum = {
    id, class: 'entrada', value: valor ?? '', 'aria-invalid': erro ? 'true' : null, 'aria-describedby': erro || ajuda ? `${id}-a` : null,
    type: numerico ? 'text' : tipo, inputmode: numerico ? 'decimal' : p.inputmode, autocomplete: 'off', ...p,
    onInput: (e) => aoMudar(numerico ? e.target.value.replace(/[^\d.,]/g, '') : e.target.value),
  };
  return html`<div class="campo"><label for=${id}>${rotulo}</label>
    ${area ? html`<textarea ...${comum}></textarea>` : unidade ? html`<div class="com-unidade"><input ...${comum} /><span>${unidade}</span></div>` : html`<input ...${comum} />`}
    ${erro ? html`<p class="erro" id=${`${id}-a`}>${erro}</p>` : ajuda && html`<p class="ajuda" id=${`${id}-a`}>${ajuda}</p>`}</div>`;
}
export const paraNumero = (s) => { const n = parseFloat(String(s ?? '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')); return Number.isFinite(n) ? n : null; };

export function Interruptor({ rotulo, ajuda, valor, aoMudar }) {
  return html`<label class="interruptor"><span><strong>${rotulo}</strong>${ajuda && html`<span class="quieto menor" style="display:block">${ajuda}</span>`}</span>
    <input type="checkbox" role="switch" checked=${!!valor} onChange=${(e) => aoMudar(e.target.checked)} /></label>`;
}

/** Menos, valor editável, mais. Ao tocar no valor, o campo esvazia: o que for digitado substitui, e sair sem digitar mantém. */
export function Passo({ valor, aoMudar, passo = 1, min = 0, max = 999, rotulo, legenda, casas = 0, vazio = '–' }) {
  const [texto, setTexto] = useState(null);
  const arred = (x) => Math.round(Math.min(max, Math.max(min, x)) * 100) / 100;
  const mexe = (s) => {
    const base = valor ?? 0;
    // Primeiro toque leva ao múltiplo mais próximo, para não andar em valores quebrados
    const alvo = s > 0 ? Math.floor(base / passo + 1e-6) * passo + passo : Math.ceil(base / passo - 1e-6) * passo - passo;
    aoMudar(arred(alvo));
  };
  return html`<div class="passo" role="group" aria-label=${rotulo}>
    <button type="button" aria-label=${`Diminuir ${rotulo}`} onClick=${() => mexe(-1)}><${Icone} n="menos" t=${24} /></button>
    <div class="passo-valor"><input type="text" inputmode="decimal" autocomplete="off" aria-label=${rotulo} placeholder=${valor == null ? vazio : num(valor, casas)}
      value=${texto ?? (valor == null ? '' : num(valor, casas))}
      onFocus=${() => setTexto('')}
      onInput=${(e) => { const t = e.target.value.replace(/[^\d.,]/g, ''); setTexto(t); const n = paraNumero(t); if (n != null) aoMudar(arred(n)); }}
      onBlur=${() => setTexto(null)} onKeyDown=${(e) => e.key === 'Enter' && e.target.blur()} /></div>
    <button type="button" aria-label=${`Aumentar ${rotulo}`} onClick=${() => mexe(1)}><${Icone} n="mais" t=${24} /></button>
    <span class="passo-legenda">${legenda}</span></div>`;
}

export function Abas({ valor, opcoes, aoMudar, rotulo }) {
  return html`<div class="abas" role="tablist" aria-label=${rotulo}>${opcoes.map(([k, t]) => html`<button type="button" role="tab" key=${k} aria-selected=${valor === k ? 'true' : 'false'} onClick=${() => aoMudar(k)}>${t}</button>`)}</div>`;
}

/** Painel que sobe do pé da tela. */
export function Ficha({ titulo, aberta = true, aoFechar, pe, children }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const d = ref.current;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
    return () => { if (d.open) d.close(); };
  }, [aberta]);
  if (!aberta) return null;
  return html`<dialog ref=${ref} class="ficha" aria-label=${titulo} onCancel=${(e) => { e.preventDefault(); aoFechar(); }} onClick=${(e) => { if (e.target === ref.current) aoFechar(); }}>
    <div class="ficha-topo"><h2>${titulo}</h2><${BotaoIcone} n="fechar" rotulo="Fechar" onClick=${aoFechar} /></div>
    <div class="ficha-corpo">${children}</div>${pe && html`<div class="ficha-pe">${pe}</div>`}</dialog>`;
}

export function Confirmar({ titulo, texto, acao, aoConfirmar, aoFechar, perigo }) {
  return html`<${Ficha} titulo=${titulo} aoFechar=${aoFechar} pe=${html`<${Botao} tipo="leve" onClick=${aoFechar}>Cancelar<//><${Botao} class=${perigo ? 'botao--perigo' : ''} onClick=${() => { aoFechar(); aoConfirmar(); }}>${acao}<//>`}><p>${texto}</p><//>`;
}

export function Alerta({ erro, children, icone = 'alerta' }) {
  return html`<div class=${`alerta ${erro ? 'alerta--erro' : ''}`} role=${erro ? 'alert' : null}><${Icone} n=${icone} /><div>${children}</div></div>`;
}
export function Vazio({ titulo, children, acao }) {
  return html`<div class="vazio"><h3>${titulo}</h3>${children && html`<p class="quieto">${children}</p>`}${acao}</div>`;
}
export function Meta({ rotulo, valor, alvo, unidade = '' }) {
  const p = alvo ? Math.min(1, (valor || 0) / alvo) : 0;
  return html`<div class="meta"><span>${rotulo}</span><div class="meta-barra" role="img" aria-label=${`${num(valor)} de ${num(alvo)} ${unidade}`}><div style=${{ transform: `scaleX(${p})` }}></div></div><span>${num(valor)} de ${num(alvo)}${unidade ? ` ${unidade}` : ''}</span></div>`;
}

// ───────── Aviso com desfazer ─────────
// Aviso pedido antes de as telas existirem espera aqui, em vez de se perder
let guardado = null;
let mostrar = (a) => { guardado = a; };
export const avise = (texto, desfazer, acao = 'Desfazer') => mostrar({ texto, desfazer, acao, n: Math.random() });
export function Avisos() {
  const [a, set] = useState(null);
  useEffect(() => { mostrar = set; if (guardado) { set(guardado); guardado = null; } }, []);
  useEffect(() => { if (!a) return undefined; const t = setTimeout(() => set(null), a.desfazer ? 8000 : 4000); return () => clearTimeout(t); }, [a]);
  if (!a) return null;
  return html`<div class="aviso" role="status" key=${a.n}><span>${a.texto}</span>${a.desfazer && html`<button type="button" onClick=${() => { a.desfazer(); set(null); }}>${a.acao}</button>`}</div>`;
}

/** Executa algo demorado mostrando ocupado e erro no lugar. */
export function useTarefa() {
  const [s, set] = useState({ ocupado: false, erro: '' });
  const vivo = useRef(true);
  useEffect(() => () => { vivo.current = false; }, []);
  const rodar = async (f) => {
    set({ ocupado: true, erro: '' });
    try { const r = await f(); if (vivo.current) set({ ocupado: false, erro: '' }); return r; } catch (e) { console.error(e); if (vivo.current) set({ ocupado: false, erro: e.message || 'Algo deu errado.' }); return undefined; }
  };
  return { ...s, rodar, limpar: () => set({ ocupado: false, erro: '' }) };
}
