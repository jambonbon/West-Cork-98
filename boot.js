'use strict';
// Loads the game one file at a time so the title screen can show progress.
(() => {
  const files = ['three.min', 'soft', 'bantry', 'square', 'daylight', 'garage', 'detail', 'coast', 'estate', 'organico', 'outer', 'town9', 'midnight', 'world', 'cars', 'fx', 'props', 'people', 'sound', 'physics', 'game', 'map', 'social', 'after', 'orders', 'island', 'progress'],
    weight = { 'three.min': 8, bantry: 3, garage: 3, world: 60, cars: 6, game: 4 },
    total = files.reduce((n, f) => n + (weight[f] || 1), 0),
    bar = document.getElementById('loadBar'),
    text = document.getElementById('loadText');
  let done = 0;
  const show = (n) => (bar.style.transform = 'scaleX(' + n / total + ')');
  function next() {
    const f = files.shift();
    if (!f) {
      document.body.classList.remove('loading');
      document.querySelector('.menu').inert = false;
      window.gameReady = true;
      return;
    }
    const s = document.createElement('script');
    // Scenery takes the longest, so the bar moves partway before it starts.
    if (f === 'world') {
      text.textContent = 'Building the town';
      show(done + 25);
    }
    const fail = () => (text.textContent = 'Could not load the game. Please reload the page.');
    s.onload = () => {
      done += weight[f] || 1;
      show(done);
      setTimeout(next, 20);
    };
    s.onerror = fail;
    s.src = f + '.js';
    setTimeout(() => document.body.append(s), f === 'world' ? 60 : 0);
  }
  addEventListener('error', () => {
    if (!window.gameReady) {
      files.length = 0;
      text.textContent = 'The game could not start. Please reload the page.';
      bar.style.opacity = 0;
    }
  });
  next();
})();
