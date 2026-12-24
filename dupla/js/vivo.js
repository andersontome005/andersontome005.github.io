// Treino em andamento deste celular: guarda, publica para o par e confere o que chega dele.
// A regra de juntar as duas cópias está em motor/vivo.js.

import * as E from './estado.js';
import * as V from './motor/vivo.js';

const chave = (pid) => `vivo-${pid}`;
/** Última cópia que a pessoa publicou do celular dela. */
const publicado = (pid) => E.ler('config', 'casa', chave(pid));
const daqui = () => E.pref('aoVivo', null);
const doPar = (id = daqui()?.id) => { const d = id ? publicado(E.outro()) : null; return d?.id === id ? d : null; };

let junta = {}, tela = {};
let recebida = null; // última cópia do par já guardada neste celular
function bruto() {
  const a = daqui();
  if (!a) return null;
  const b = doPar(a.id);
  if (junta.a !== a || junta.b !== b) junta = { a, b, v: V.juntar(a, b) };
  return junta.v;
}
/** O treino como as telas mostram, já com o que veio do par. Nulo quando não há treino neste celular. */
export function aoVivo() {
  const v = bruto(), eu = E.eu();
  if (!v) return null;
  if (tela.v !== v || tela.eu !== eu) tela = { v, eu, r: V.ver(v, eu) };
  return tela.r;
}

function publicar(v, extra = {}) {
  if (E.pref('conexao')) E.gravar('config', 'casa', chave(E.eu()), { ...V.publico(v, E.eu()), ...extra });
}
function guardar(v, publica = true) {
  E.definirPref('aoVivo', v);
  if (publica) publicar(v);
}
/** f recebe a cópia junta e devolve a nova (V.registrar, V.trocar...). */
export function mudar(f) { const v = bruto(); if (v) guardar(f(v)); }
/** De quem é a vez nesta tela. Não vai para o outro celular. */
export function escolherVez(pid) { const v = bruto(); if (v) guardar({ ...v, vez: pid }, false); }

export function comecar(dados) { guardar(V.criar({ ...dados, por: E.eu() })); }

/** O par está neste mesmo treino pelo celular dele. */
export const parJunto = () => { const d = doPar(); return !!d && !d.saiu && !d.fim?.[E.outro()]; };
/** Treino que o par começou no celular dele, com esta pessoa junto, e que ainda não está aberto aqui. */
export function treinoDoPar() {
  const eu = E.eu(), d = publicado(E.outro()), meu = publicado(eu);
  if (!d?.id || !E.pref('conexao') || d.id === daqui()?.id || !d.pids.includes(eu) || d.fim?.[eu]) return null;
  if (meu?.id === d.id && meu.fim?.[eu]) return null;
  return Date.now() - V.atividade(d) < V.PARADO ? V.ver(d, eu) : null;
}
export function entrar() {
  const { por, saiu, ...d } = publicado(E.outro());
  const v = V.juntar({ ...d, item: d.onde.item, vez: null }, publicado(E.eu()));
  guardar({ ...v, seguiu: d.onde.em, entrou: Date.now(), viuPar: true });
}
/** Fecha só nesta tela. O treino continua no celular do par, e dá para voltar pela aba Hoje. */
export function sair() {
  publicar(bruto(), { saiu: Date.now() });
  E.definirPref('aoVivo', undefined);
}

/** Salva o treino de quem está em pids. Devolve os registros criados. */
export function encerrar({ pids, esforco = {}, nota = '', descartar = false, t = Date.now() }) {
  const v = bruto(), eu = E.eu();
  const feitos = descartar ? [] : pids.filter((p) => V.fezSeries(v, p));
  // Quem esquece de encerrar não fica com um treino de horas
  const fim = Math.min(t, (V.ultimaSerie(v) || t) + 10 * 60000);
  const novas = feitos.map((p) => {
    const s = V.sessaoDe(v, p, { esforco: esforco[p] ?? null, nota, fim, par: v.pids.filter((q) => V.fezSeries(v, q)).length > 1 });
    return E.gravar('sessao', p, s.id, s);
  });
  const n = V.encerrar(v, { pids, por: eu, modo: descartar ? 'descartado' : 'salvo', t });
  if (novas.length) E.definirPref('vivoAntes', { ...n, vistas: V.idsDasSeries(n) });
  if (pids.includes(eu) || n.pids.every((p) => n.fim[p])) { publicar(n); E.definirPref('aoVivo', undefined); } else guardar(n);
  return novas;
}

/** Série que chegou do outro celular depois de o treino ser salvo: entra no registro. */
function conciliar() {
  const a = E.pref('vivoAntes', null);
  if (!a) return;
  const salvo = Object.values(a.fim).reduce((m, f) => Math.max(m, f.em), 0);
  if (Date.now() - salvo > 48 * 3600e3) { E.definirPref('vivoAntes', undefined); return; }
  const v = V.juntar(a, doPar(a.id));
  const novas = new Set(V.idsDasSeries(v).filter((id) => !a.vistas.includes(id)));
  if (!novas.size) return;
  const salvos = v.pids.filter((p) => v.fim[p]?.modo === 'salvo' && V.fezSeries(v, p)).map((p) => [p, E.ler('sessao', p, `${v.id}-${p}`)]);
  if (salvos.some(([, s]) => !s)) return; // o registro ainda não chegou
  for (const [p, s] of salvos) {
    const tem = new Set(s.itens.flatMap((i) => i.series.map((x) => x.id)));
    const cheia = V.sessaoDe(v, p, { esforco: s.esforco, nota: s.nota, fim: s.fim, par: s.par });
    if (cheia.itens.some((i) => i.series.some((x) => novas.has(x.id) && !tem.has(x.id)))) E.gravar('sessao', p, s.id, cheia);
  }
  E.definirPref('vivoAntes', { ...v, vistas: V.idsDasSeries(v) });
}

/**
 * Depois de cada busca no servidor: o que o par fez muda alguma coisa aqui?
 * Devolve uma frase para mostrar, quando há o que contar.
 */
export function conferir(naTela = false) {
  const eu = E.eu(), par = E.outro(), agora = Date.now();
  let aviso = '';
  const a = daqui(), d = publicado(par);
  // Os dois começaram o mesmo treino, cada um no seu: vale o que começou antes, com as séries dos dois
  if (a && d?.id && d.id !== a.id && d.plano === a.plano && d.dia === a.dia && d.pids.includes(eu) && a.pids.includes(par) && !Object.keys(d.fim ?? {}).length
    && agora - V.atividade(d) < V.PARADO && (d.inicio < a.inicio || (d.inicio === a.inicio && d.id < a.id))) {
    const { por, saiu, ...base } = d;
    guardar({ ...V.juntar(base, { ...a, id: d.id }), item: a.item, vez: a.vez, onde: a.onde, mexeu: a.mexeu, entrou: agora, viuPar: true });
    aviso = `${E.nome(par)} já tinha começado este treino. Agora os dois celulares estão no mesmo.`;
  }
  const v = bruto();
  if (v) {
    const fim = v.fim[eu] ?? (v.pids.every((p) => v.fim[p]) ? v.fim[v.pids[0]] : null);
    if (fim && fim.por !== eu) {
      if (fim.modo === 'descartado') {
        // O que esta pessoa registrou aqui não se perde
        if (v.mexeu && V.fezSeries(v, eu)) encerrar({ pids: [eu] }); else E.definirPref('aoVivo', undefined);
        aviso = `${E.nome(par)} descartou o treino.${v.mexeu && V.fezSeries(v, eu) ? ' Suas séries ficaram salvas.' : ''}`;
      } else {
        E.definirPref('vivoAntes', { ...v, vistas: [] });
        E.definirPref('aoVivo', undefined);
        if (naTela) E.definirPref('fimDoPar', v.id); else aviso = `${E.nome(par)} encerrou o treino. As séries de vocês estão salvas.`;
      }
    } else if (agora - V.atividade(v) > V.PARADO) {
      const novas = encerrar({ pids: v.pids.filter((p) => !v.fim[p]) });
      if (novas.length) aviso = `${novas[0].nome} tinha ficado em aberto e foi salvo.`;
    } else {
      const segue = d?.id === v.id ? V.seguir(v, d, eu) : null;
      const chegou = !v.viuPar && parJunto();
      // Guarda aqui o que veio do par: se ele apagar o app, as séries continuam
      const novidade = d?.id === v.id && d !== recebida;
      if (segue || chegou || novidade) guardar({ ...(segue ?? v), viuPar: v.viuPar || chegou }, false);
      if (novidade) recebida = d;
      if (chegou) aviso = `${E.nome(par)} entrou no treino pelo próprio celular.`;
    }
  }
  conciliar();
  return aviso;
}
/** Registros do treino que o par encerrou, para o resumo aparecer também aqui. */
export const encerradoPeloPar = () => { const id = E.pref('fimDoPar', null); return id ? E.PESSOAS.map((p) => E.ler('sessao', p, `${id}-${p}`)).filter(Boolean) : []; };
export const fecharResumo = () => E.definirPref('fimDoPar', undefined);

/** Treino aberto em uma versão anterior do app. */
export function atualizarVivo() { const v = daqui(); if (v && !v.id) guardar(V.atualizar(v, E.eu())); }
