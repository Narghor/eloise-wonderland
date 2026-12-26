window.__sounds = []; window.__wake = [];
(() => {
  const game = {}; let realPlaySound = null;
  Object.defineProperty(game, 'playSound', { configurable: true, set(f) { realPlaySound = f; }, get() { return name => { window.__sounds.push(name); return realPlaySound(name); }; } });
  window.Game = game;
  if (navigator.wakeLock) {
    const real = navigator.wakeLock.request.bind(navigator.wakeLock);
    navigator.wakeLock.request = type => { window.__wake.push(type); return real(type); };
  }
})();
