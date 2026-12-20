export function initPWA({ onStatusChange, onUpdateAvailable } = {}) {
  let swReady = false;
  let waitingWorker = null;
  let refreshing = false;

  const emitStatus = () => {
    if (!onStatusChange) return;
    if (!navigator.onLine) {
      onStatusChange({
        state: 'offline',
        label: swReady ? '離線模式（已快取）' : '離線模式',
        swReady,
      });
      return;
    }
    if (swReady) {
      onStatusChange({ state: 'ready', label: '離線就緒', swReady: true });
      return;
    }
    onStatusChange({ state: 'checking', label: '僅預覽模式', swReady: false });
  };

  window.addEventListener('online', emitStatus);
  window.addEventListener('offline', emitStatus);

  const canRegisterSW =
    'serviceWorker' in navigator &&
    (window.isSecureContext ||
      location.hostname === 'localhost' ||
      location.hostname === '127.0.0.1');

  if (!canRegisterSW) {
    emitStatus();
    return { applyUpdate: () => {} };
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then((registration) => {
      if (registration.active) {
        swReady = true;
      }
      emitStatus();

      if (registration.waiting && navigator.serviceWorker.controller) {
        waitingWorker = registration.waiting;
        onUpdateAvailable?.(registration.waiting);
      }

      registration.addEventListener('updatefound', () => {
        const nextWorker = registration.installing;
        if (!nextWorker) return;
        nextWorker.addEventListener('statechange', () => {
          if (nextWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              waitingWorker = nextWorker;
              onUpdateAvailable?.(nextWorker);
            } else {
              swReady = true;
              emitStatus();
            }
          }
        });
      });

      return navigator.serviceWorker.ready;
    })
    .then(() => {
      swReady = true;
      emitStatus();
    })
    .catch(() => {
      swReady = false;
      emitStatus();
    });

  return {
    applyUpdate() {
      if (waitingWorker) {
        waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      }
    },
  };
}
