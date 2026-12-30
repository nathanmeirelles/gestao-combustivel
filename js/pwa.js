(() => {
  'use strict';

  // ---------- Instalação ----------
  const installBtn = document.getElementById('installBtn');
  let installPrompt = null;

  window.addEventListener('beforeinstallprompt', (evt) => {
    evt.preventDefault();
    installPrompt = evt;
    installBtn.hidden = false;
  });

  installBtn.addEventListener('click', () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt = null;
    installBtn.hidden = true;
  });

  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    installBtn.hidden = true;
  });

  // ---------- Uso sem internet e atualização ----------
  if (!('serviceWorker' in navigator)) return;

  const updateBar = document.getElementById('updateBar');
  const updateBtn = document.getElementById('updateBtn');
  let updateRequested = false;

  function offerUpdate(registration) {
    updateBar.hidden = false;
    updateBtn.onclick = () => {
      updateRequested = true;
      updateBtn.disabled = true;
      // Se outra aba já ativou a versão nova, basta recarregar.
      if (registration.waiting) registration.waiting.postMessage('SKIP_WAITING');
      else location.reload();
    };
  }

  // Só recarrega onde a pessoa pediu, para não perder um formulário pela metade em outra aba.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updateRequested) location.reload();
  });

  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((registration) => {
    if (registration.waiting && navigator.serviceWorker.controller) offerUpdate(registration);

    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker.addEventListener('statechange', () => {
        // Sem controller é a primeira visita, não uma atualização.
        if (worker.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(registration);
      });
    });

    // O app instalado pode ficar dias aberto em segundo plano.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registration.update().catch(() => {});
    });
  }).catch((err) => {
    console.error('Não foi possível ativar o uso sem internet:', err);
  });
})();
