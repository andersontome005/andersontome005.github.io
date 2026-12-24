// Roda antes da primeira pintura: evita o clarão de tema e escolhe o manifesto do iPhone.
(function () {
  var t; try { t = localStorage.getItem('tema'); } catch (e) { t = null; }
  var escuro = t === 'dark' || ((!t || t === 'auto') && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.mode = escuro ? 'dark' : 'light';
  // Sem start_url, o iPhone guarda o endereço aberto, com o código de acesso do link pessoal.
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    document.querySelector('link[rel="manifest"]').href = 'manifest-ios.webmanifest';
  }
})();
