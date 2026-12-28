'use strict';
// Whiddy Island is a page of its own. It opens over the game, so coming back needs no second load.
$('island93').onclick = () => {
  const f = document.createElement('iframe');
  f.id = 'isle';
  f.title = 'Whiddy Island';
  f.src = 'whiddy.html' + location.search;
  document.body.append(f);
  f.onload = () => f.focus();
};
addEventListener('message', (e) => {
  const f = $('isle');
  if (!f || e.source !== f.contentWindow || e.data !== 'leave-whiddy') return;
  f.remove();
  $('island93').focus();
});
