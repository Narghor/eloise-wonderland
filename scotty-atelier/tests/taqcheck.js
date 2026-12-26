(() => {
  const out = [];
  document.querySelectorAll('#scene .taquin-tile').forEach((tile, index) => {
    const box = tile.querySelector(':scope > rect').getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width * 0.6, box.top + box.height * 0.6);
    out.push(index + ':' + (tile.contains(hit) ? 'ok' : 'BLOQUE ' + (hit ? hit.tagName : 'rien')));
  });
  return out.join(' ');
})()
