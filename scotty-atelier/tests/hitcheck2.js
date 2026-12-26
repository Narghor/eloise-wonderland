(() => {
  const blocked = [];
  let offscreen = 0;
  const items = [...document.querySelectorAll('#scene .tap, #scene .draggable')];
  items.forEach((element, index) => {
    const box = element.getBoundingClientRect();
    if (box.width === 0 || getComputedStyle(element).display === 'none') return;
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) { offscreen += 1; return; }
    const hit = document.elementFromPoint(x, y);
    if (!hit || !element.contains(hit)) {
      blocked.push(index + ':' + (element.getAttribute('class') || '') + ' <- ' + (hit ? (hit.getAttribute('class') || hit.tagName) + ' ' + (hit.outerHTML || '').slice(0, 50) : 'rien'));
    }
  });
  return items.length + ' objets, hors écran ' + offscreen + ', bloqués: ' + (blocked.length ? blocked.join(' || ') : 'aucun');
})()
