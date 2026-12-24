// Gerado por construir/gerar_sw.mjs. Guarda o app no aparelho para funcionar sem internet.
const VERSAO = 'ba31321c82';
const CACHE = 'dupla-' + VERSAO;
const ARQUIVOS = [
 "./",
 "css/app.css",
 "css/tokens.css",
 "fontes/albert-sans.woff2",
 "fontes/saira-condensed-600.woff2",
 "fontes/saira-condensed-800.woff2",
 "icones/apple-touch-icon.png",
 "icones/icone-192.png",
 "icones/icone-512.png",
 "icones/icone-mascara-512.png",
 "icones/icone.svg",
 "index.html",
 "js/acoes.js",
 "js/dados/alimentos.js",
 "js/dados/cardapios.js",
 "js/dados/exercicios.js",
 "js/estado.js",
 "js/ia.js",
 "js/main.js",
 "js/motor/analise.js",
 "js/motor/base.js",
 "js/motor/evidencia.js",
 "js/motor/nutricao.js",
 "js/motor/saude.js",
 "js/motor/treino.js",
 "js/motor/vivo.js",
 "js/sync.js",
 "js/telas/aovivo.js",
 "js/telas/cadastro.js",
 "js/telas/comida.js",
 "js/telas/evolucao.js",
 "js/telas/exercicio.js",
 "js/telas/hoje.js",
 "js/telas/instalar.js",
 "js/telas/nuvem.js",
 "js/telas/perfil.js",
 "js/telas/refazer.js",
 "js/telas/treino.js",
 "js/tema.js",
 "js/ui/componentes.js",
 "js/ui/graficos.js",
 "js/ui/icones.js",
 "js/ui/som.js",
 "js/ui/tema.js",
 "js/vendor/preact-htm.js",
 "js/versao.js",
 "js/vivo.js",
 "manifest-ios.webmanifest",
 "manifest.webmanifest"
];

self.addEventListener('install', (e) => {
  // Baixou tudo, assume: a próxima abertura já é a nova. Quem está com o app aberto decide em versao.js
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('dupla-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => { if (e.data === 'ativar') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // Dados e IA vão direto para a rede; só os arquivos do app saem do aparelho.
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  const chave = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(chave, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
