'use strict';

/* Aventure 1, chapitre 7 : la tour de l'alchimiste.
   Même format de salle que chapitre1.js. Maître Grimoald, vieux crapaud myope,
   prépare les tisanes qui font dormir le Baron. Pépite et Lumignon accompagnent Scotty.
   Nouveauté du chapitre : le mélange des couleurs (rouge + jaune = orange, etc.).
   Autres nouveautés : la potion rétrécissante, les bulles numérotées, les symboles alchimiques,
   la marmite qui ne bout que si on ne la regarde pas, la fiole à secouer, les constellations
   d'un seul trait, l'alambic, la recette secrète et le bonneteau du boss. */

(function () {
  const svgGroup = Game.svgGroup;

  function tap(element, handler) {
    element.classList.add('tap');
    element.addEventListener('click', handler);
    return element;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  // Relance une animation CSS déjà jouée.
  function replayClass(element, className) {
    element.classList.remove(className);
    void element.getBoundingClientRect();
    element.classList.add(className);
  }

  // Compte à rebours « 3, 2, 1, Go ! » au milieu de la scène, puis onGo().
  function countdown(api, x, y, onGo) {
    const label = svgGroup('<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="64" font-family="Georgia" fill="#f2c14e" stroke="#2a1a3a" stroke-width="3" paint-order="stroke">3</text>', api.scene, 'c7-countdown');
    const text = label.querySelector('text');
    const steps = ['2', '1', 'Go !'];
    steps.forEach((step, index) => {
      api.later(() => {
        text.textContent = step;
        replayClass(label, 'c7-pop');
      }, 700 * (index + 1));
    });
    api.later(() => {
      label.remove();
      onGo();
    }, 700 * steps.length + 500);
  }

  /* ---------- Décor partagé : la tour ronde ---------- */

  const TOWER_DEFS =
    '<defs>' +
    '<linearGradient id="c7-round" x1="0" y1="0" x2="1" y2="0">' +
    '<stop offset="0" stop-color="#07040c" stop-opacity="0.85"/><stop offset="0.36" stop-color="#07040c" stop-opacity="0.15"/>' +
    '<stop offset="0.5" stop-color="#07040c" stop-opacity="0"/><stop offset="0.64" stop-color="#07040c" stop-opacity="0.15"/>' +
    '<stop offset="1" stop-color="#07040c" stop-opacity="0.85"/></linearGradient>' +
    '<linearGradient id="c7-ceiling" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0610"/><stop offset="1" stop-color="#0a0610" stop-opacity="0"/></linearGradient>' +
    '<linearGradient id="c7-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1030"/><stop offset="1" stop-color="#3b3a78"/></linearGradient>' +
    '<radialGradient id="c7-green-glow"><stop offset="0" stop-color="#8dff6a" stop-opacity="0.55"/><stop offset="0.5" stop-color="#4fd04a" stop-opacity="0.16"/><stop offset="1" stop-color="#4fd04a" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="c7-candle-glow"><stop offset="0" stop-color="#ffc864" stop-opacity="0.45"/><stop offset="1" stop-color="#ffc864" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="c7-violet-glow"><stop offset="0" stop-color="#c88cff" stop-opacity="0.35"/><stop offset="1" stop-color="#c88cff" stop-opacity="0"/></radialGradient>' +
    '<pattern id="c7-planks" width="60" height="18" patternUnits="userSpaceOnUse">' +
    '<rect width="60" height="18" fill="#4a2e1c"/><rect width="60" height="1.5" fill="#6b4428"/>' +
    '<path d="M0 17.5 H60 M38 0 V18" stroke="#2a190f" stroke-width="1"/>' +
    '<path d="M6 6 q10 2 22 0 M42 11 q8 2 14 0" stroke="#5a3822" stroke-width="0.8" fill="none"/></pattern>' +
    '</defs>';

  const FLASK_LIQUIDS = ['#d2453a', '#e98a2b', '#f2c84b', '#4fae5a', '#3a86c8', '#9454c4', '#e8609c', '#2fb3a0'];

  // Une fiole décorative posée sur une planche (origine : sous la fiole).
  function flaskMarkup(x, y, kind, color, isFizzing) {
    const glass = 'fill="#d8eef4" fill-opacity="0.16" stroke="#cfe6ee" stroke-opacity="0.55" stroke-width="1"';
    let markup = '';
    if (kind === 0) {
      // fiole ronde
      markup += '<circle cx="' + x + '" cy="' + (y - 8) + '" r="8" ' + glass + '/>' +
        '<path d="M' + (x - 7.4) + ' ' + (y - 6) + ' a8 8 0 0 0 14.8 0 Z" fill="' + color + '" opacity="0.85"/>' +
        '<rect x="' + (x - 2.2) + '" y="' + (y - 21) + '" width="4.4" height="6" ' + glass + '/>' +
        '<rect x="' + (x - 2.6) + '" y="' + (y - 23.5) + '" width="5.2" height="3" fill="#8a5a34"/>';
    } else if (kind === 1) {
      // grande bouteille
      markup += '<rect x="' + (x - 5) + '" y="' + (y - 22) + '" width="10" height="22" rx="3" ' + glass + '/>' +
        '<rect x="' + (x - 4.4) + '" y="' + (y - 13) + '" width="8.8" height="12.5" rx="2" fill="' + color + '" opacity="0.85"/>' +
        '<rect x="' + (x - 1.8) + '" y="' + (y - 28) + '" width="3.6" height="6" ' + glass + '/>' +
        '<rect x="' + (x - 2.2) + '" y="' + (y - 30) + '" width="4.4" height="3" fill="#8a5a34"/>' +
        '<rect x="' + (x - 3.6) + '" y="' + (y - 18) + '" width="7.2" height="4" fill="#efe2c4" opacity="0.7"/>';
    } else if (kind === 2) {
      // flacon conique
      markup += '<path d="M' + (x - 2.5) + ' ' + (y - 20) + ' v6 l-6 13 h17 l-6 -13 v-6 Z" ' + glass + '/>' +
        '<path d="M' + (x - 6.4) + ' ' + (y - 6) + ' l-1.6 5 h16 l-1.6 -5 Z" fill="' + color + '" opacity="0.85"/>' +
        '<rect x="' + (x - 3) + '" y="' + (y - 22.5) + '" width="6" height="3" fill="#8a5a34"/>';
    } else {
      // petite fiole fine
      markup += '<rect x="' + (x - 2.6) + '" y="' + (y - 16) + '" width="5.2" height="16" rx="2.6" ' + glass + '/>' +
        '<rect x="' + (x - 2) + '" y="' + (y - 9) + '" width="4" height="8.5" rx="2" fill="' + color + '" opacity="0.85"/>' +
        '<rect x="' + (x - 2.8) + '" y="' + (y - 18) + '" width="5.6" height="2.4" fill="#8a5a34"/>';
    }
    // reflet sur le verre
    markup += '<path d="M' + (x - 3) + ' ' + (y - 15) + ' v6" stroke="#fff" stroke-width="1" opacity="0.35" stroke-linecap="round"/>';
    if (isFizzing) {
      markup += '<circle class="c7-fizz" cx="' + (x - 1) + '" cy="' + (y - 6) + '" r="1" fill="#fff" opacity="0.7"/>' +
        '<circle class="c7-fizz late" cx="' + (x + 1.5) + '" cy="' + (y - 5) + '" r="0.8" fill="#fff" opacity="0.7"/>';
    }
    return markup;
  }

  // Une planche garnie de fioles, de livres et de petits objets d'alchimiste.
  function shelfMarkup(random, fromX, toX, y) {
    let markup = '<rect x="' + (fromX - 6) + '" y="' + y + '" width="' + (toX - fromX + 12) + '" height="6" fill="#5a3a22"/>' +
      '<rect x="' + (fromX - 6) + '" y="' + y + '" width="' + (toX - fromX + 12) + '" height="1.5" fill="#8a5c34"/>' +
      '<rect x="' + (fromX - 6) + '" y="' + (y + 6) + '" width="' + (toX - fromX + 12) + '" height="4" fill="#0a0610" opacity="0.45"/>';
    let x = fromX + 6;
    while (x < toX - 6) {
      const roll = random();
      if (roll < 0.12) {
        // une pile de grimoires
        markup += '<rect x="' + (x - 7) + '" y="' + (y - 5) + '" width="16" height="5" fill="#6b2a4a"/>' +
          '<rect x="' + (x - 6) + '" y="' + (y - 9) + '" width="14" height="4" fill="#2f4a6b"/>' +
          '<rect x="' + (x - 7) + '" y="' + (y - 5) + '" width="16" height="1" fill="#d9b45a" opacity="0.5"/>';
        x += 20;
        continue;
      }
      if (roll < 0.18) {
        // un petit crâne de souris en porcelaine (pour faire peur aux visiteurs)
        markup += '<circle cx="' + x + '" cy="' + (y - 5) + '" r="4.5" fill="#e8e0cc"/>' +
          '<circle cx="' + (x - 1.6) + '" cy="' + (y - 5.5) + '" r="1.1" fill="#3a2a2a"/><circle cx="' + (x + 1.6) + '" cy="' + (y - 5.5) + '" r="1.1" fill="#3a2a2a"/>' +
          '<circle cx="' + (x - 3.5) + '" cy="' + (y - 9) + '" r="2" fill="#e8e0cc"/><circle cx="' + (x + 3.5) + '" cy="' + (y - 9) + '" r="2" fill="#e8e0cc"/>';
        x += 14;
        continue;
      }
      const kind = Math.floor(random() * 4);
      const color = FLASK_LIQUIDS[Math.floor(random() * FLASK_LIQUIDS.length)];
      markup += flaskMarkup(x, y, kind, color, random() < 0.25);
      x += kind === 2 ? 20 : 14 + Math.floor(random() * 4);
    }
    return markup;
  }

  // Petite bougie posée (origine : sous la bougie).
  function candleMarkup(x, y, height) {
    return '<circle class="glow-pulse" cx="' + x + '" cy="' + (y - height - 4) + '" r="22" fill="url(#c7-candle-glow)"/>' +
      '<path d="M' + (x - 4) + ' ' + y + ' h8 v' + (-height) + ' q-1 -1 -2 0 q-2 3 -4 0 Z" fill="#efe6cf"/>' +
      '<path d="M' + (x + 2) + ' ' + (y - height + 2) + ' v5" stroke="#d9cfb2" stroke-width="1.5" stroke-linecap="round"/>' +
      '<g class="flicker"><ellipse cx="' + x + '" cy="' + (y - height - 4) + '" rx="2.2" ry="4.4" fill="#f2c14e"/><ellipse cx="' + x + '" cy="' + (y - height - 3) + '" rx="1" ry="2" fill="#fff6d0"/></g>';
  }

  // Le crocodile empaillé suspendu au plafond, avec son œil de verre.
  function crocodileMarkup(x, y) {
    return '<g class="sway">' +
      '<path d="M' + (x + 14) + ' -600 V' + (y - 8) + ' M' + (x + 70) + ' -600 V' + (y - 8) + '" stroke="#2a1d12" stroke-width="1.2"/>' +
      '<path d="M' + x + ' ' + y + ' q20 -12 60 -8 q20 2 30 8 q-10 8 -30 8 q-40 4 -60 -8 Z" fill="#4e6a3a" stroke="#2c3d20" stroke-width="1"/>' +
      '<path d="M' + (x + 90) + ' ' + y + ' q14 0 24 6 q-12 2 -24 0 Z" fill="#4e6a3a" stroke="#2c3d20" stroke-width="1"/>' +
      '<path d="M' + x + ' ' + y + ' l-26 2 q-4 4 0 6 l26 0 Z" fill="#5a7a44" stroke="#2c3d20" stroke-width="1"/>' +
      '<path d="M' + (x - 24) + ' ' + (y + 3) + ' l3 2 l2 -2 l3 2 l2 -2 l3 2 l2 -2 l3 2 l2 -2" stroke="#f1ead2" stroke-width="1" fill="none"/>' +
      '<path d="M' + (x + 12) + ' ' + (y - 6) + ' l4 -4 l4 4 M' + (x + 26) + ' ' + (y - 8) + ' l4 -4 l4 4 M' + (x + 42) + ' ' + (y - 9) + ' l4 -4 l4 4 M' + (x + 58) + ' ' + (y - 8) + ' l4 -4 l4 4" stroke="#2c3d20" stroke-width="1.2" fill="none"/>' +
      '<path d="M' + (x + 24) + ' ' + (y + 7) + ' l-3 6 M' + (x + 30) + ' ' + (y + 8) + ' l2 6 M' + (x + 64) + ' ' + (y + 6) + ' l-3 6 M' + (x + 70) + ' ' + (y + 6) + ' l2 6" stroke="#4e6a3a" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="' + (x + 2) + '" cy="' + (y - 3) + '" r="3.2" fill="#f2e8c0"/><circle cx="' + (x + 1.4) + '" cy="' + (y - 3.4) + '" r="1.5" fill="#2a2a2a"/>' +
      '</g>';
  }

  // Un bouquet d'herbes séchées qui pend du plafond.
  function herbsMarkup(x, y, color) {
    return '<g class="sway"><path d="M' + x + ' -600 V' + y + '" stroke="#2a1d12" stroke-width="1"/>' +
      '<path d="M' + x + ' ' + y + ' l-8 24 M' + x + ' ' + y + ' l-3 27 M' + x + ' ' + y + ' l3 27 M' + x + ' ' + y + ' l8 24" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="' + (x - 8) + '" cy="' + (y + 24) + '" r="2" fill="' + color + '"/><circle cx="' + (x + 8) + '" cy="' + (y + 24) + '" r="2" fill="' + color + '"/>' +
      '<rect x="' + (x - 3) + '" y="' + (y - 2) + '" width="6" height="4" fill="#b8342f"/></g>';
  }

  // La lucarne ronde : nuit, lune, toits du château et, au loin, la tour de l'horloge.
  function oculusMarkup(cx, cy, r) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r + 6) + '" fill="#3a2a3a" stroke="#1e1420" stroke-width="2"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="url(#c7-night)"/>' +
      '<circle cx="' + (cx + r * 0.45) + '" cy="' + (cy - r * 0.42) + '" r="' + (r * 0.22) + '" fill="#f5eed2"/>' +
      '<circle cx="' + (cx + r * 0.52) + '" cy="' + (cy - r * 0.48) + '" r="' + (r * 0.2) + '" fill="url(#c7-night)"/>' +
      '<circle class="twinkle" cx="' + (cx - r * 0.5) + '" cy="' + (cy - r * 0.45) + '" r="0.9" fill="#fff"/>' +
      '<circle class="twinkle slow" cx="' + (cx - r * 0.15) + '" cy="' + (cy - r * 0.62) + '" r="0.8" fill="#fff"/>' +
      // toits et tour de l'horloge, en silhouette
      '<path d="M' + (cx - r) + ' ' + (cy + r * 0.5) + ' L' + (cx - r * 0.7) + ' ' + (cy + r * 0.12) + ' L' + (cx - r * 0.42) + ' ' + (cy + r * 0.5) +
      ' L' + (cx - r * 0.3) + ' ' + (cy + r * 0.3) + ' L' + (cx - r * 0.12) + ' ' + (cy + r * 0.3) + ' L' + (cx - r * 0.12) + ' ' + (cy - r * 0.25) +
      ' L' + cx + ' ' + (cy - r * 0.6) + ' L' + (cx + r * 0.12) + ' ' + (cy - r * 0.25) + ' L' + (cx + r * 0.12) + ' ' + (cy + r * 0.3) +
      ' L' + (cx + r * 0.5) + ' ' + (cy + r * 0.3) + ' L' + (cx + r * 0.75) + ' ' + (cy + r * 0.05) + ' L' + (cx + r) + ' ' + (cy + r * 0.4) + ' V' + (cy + r) + ' H' + (cx - r) + ' Z" fill="#161227"/>' +
      '<circle cx="' + cx + '" cy="' + (cy - r * 0.08) + '" r="' + (r * 0.1) + '" fill="#f2d88a"/>' +
      '<path d="M' + cx + ' ' + (cy - r * 0.08) + ' v' + (-r * 0.07) + ' M' + cx + ' ' + (cy - r * 0.08) + ' h' + (r * 0.05) + '" stroke="#5a4520" stroke-width="0.8"/>' +
      '<rect x="' + (cx - r * 0.62) + '" y="' + (cy + r * 0.32) + '" width="2.5" height="3" fill="#f2c14e"/>' +
      '<rect x="' + (cx + r * 0.6) + '" y="' + (cy + r * 0.45) + '" width="2.5" height="3" fill="#f2c14e"/>' +
      '<path d="M' + (cx - r) + ' ' + cy + ' H' + (cx + r) + ' M' + cx + ' ' + (cy - r) + ' V' + (cy + r) + '" stroke="#3a2a3a" stroke-width="3"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#5a4252" stroke-width="2"/>';
  }

  // La carte du ciel de Grimoald, épinglée au mur.
  function starChartMarkup(x, y) {
    return '<g transform="rotate(-4 ' + (x + 34) + ' ' + (y + 36) + ')">' +
      '<rect x="' + x + '" y="' + y + '" width="68" height="72" fill="#d9c79a"/>' +
      '<rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="60" height="64" fill="none" stroke="#8a6a3a" stroke-width="1"/>' +
      '<circle cx="' + (x + 34) + '" cy="' + (y + 36) + '" r="24" fill="#2c3260" opacity="0.85"/>' +
      '<path d="M' + (x + 20) + ' ' + (y + 28) + ' L' + (x + 30) + ' ' + (y + 22) + ' L' + (x + 42) + ' ' + (y + 30) + ' L' + (x + 46) + ' ' + (y + 44) + ' L' + (x + 32) + ' ' + (y + 48) + '" stroke="#f2e6b0" stroke-width="0.8" fill="none"/>' +
      '<circle cx="' + (x + 20) + '" cy="' + (y + 28) + '" r="1.5" fill="#fff"/><circle cx="' + (x + 30) + '" cy="' + (y + 22) + '" r="1.5" fill="#fff"/>' +
      '<circle cx="' + (x + 42) + '" cy="' + (y + 30) + '" r="1.5" fill="#fff"/><circle cx="' + (x + 46) + '" cy="' + (y + 44) + '" r="1.5" fill="#fff"/><circle cx="' + (x + 32) + '" cy="' + (y + 48) + '" r="1.5" fill="#fff"/>' +
      '<path d="M' + (x + 10) + ' ' + (y + 64) + ' h48" stroke="#8a6a3a" stroke-width="1" stroke-dasharray="3 2"/>' +
      '<circle cx="' + (x + 34) + '" cy="' + (y + 3) + '" r="2.4" fill="#b8342f"/>' +
      '</g>';
  }

  // Un chaudron sur son feu, vert et bouillonnant (origine : sous les pieds du chaudron).
  function cauldronMarkup(x, y, liquid) {
    const color = liquid || '#6fd64a';
    return '<circle class="glow-pulse" cx="' + x + '" cy="' + (y - 40) + '" r="70" fill="url(#c7-green-glow)"/>' +
      '<g class="flicker"><path d="M' + (x - 22) + ' ' + y + ' q8 -22 14 -6 q4 -18 10 -2 q6 -16 12 2 q6 -12 8 6 Z" fill="#ff8f2a"/>' +
      '<path d="M' + (x - 12) + ' ' + y + ' q5 -12 8 -2 q4 -10 7 0 q4 -8 6 2 Z" fill="#ffe27a"/></g>' +
      '<path d="M' + (x - 26) + ' ' + y + ' l6 -10 M' + (x + 26) + ' ' + y + ' l-6 -10" stroke="#1a1a22" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M' + (x - 34) + ' ' + (y - 40) + ' q-4 30 34 32 q38 -2 34 -32 Z" fill="#23222c"/>' +
      '<path d="M' + (x - 28) + ' ' + (y - 34) + ' q2 20 22 24" stroke="#4a4858" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="' + x + '" cy="' + (y - 40) + '" rx="36" ry="7" fill="#33323e"/>' +
      '<ellipse class="c7-liquid" cx="' + x + '" cy="' + (y - 40) + '" rx="31" ry="5" fill="' + color + '"/>' +
      '<circle class="c7-bubble" cx="' + (x - 10) + '" cy="' + (y - 41) + '" r="3" fill="' + color + '" stroke="#ffffff" stroke-opacity="0.4"/>' +
      '<circle class="c7-bubble late" cx="' + (x + 9) + '" cy="' + (y - 41) + '" r="2.4" fill="' + color + '" stroke="#ffffff" stroke-opacity="0.4"/>' +
      '<circle class="c7-bubble later" cx="' + (x + 1) + '" cy="' + (y - 40) + '" r="2" fill="' + color + '" stroke="#ffffff" stroke-opacity="0.4"/>';
  }

  // Une volute de fumée violette.
  function smokeMarkup(x, y) {
    return '<path class="smoke" d="M' + x + ' ' + y + ' q-6 -8 0 -16 q6 -8 0 -16" stroke="#b58ad8" stroke-width="3" fill="none" opacity="0.45" stroke-linecap="round"/>';
  }

  // Fond de la tour : mur de pierre arrondi, plafond à poutres (crocodile, herbes, lucarne, carte du ciel),
  // étagères de fioles sur les côtés (visibles sur un grand écran) et plancher.
  // options : floorY, shelves (liste de { from, to, y }), isWindowShown, isCrocodileShown, isChartShown.
  function drawTower(svg, options) {
    const settings = options || {};
    const floorY = settings.floorY || 300;
    const random = Game.createRandom(77 + floorY);
    let markup = TOWER_DEFS +
      '<rect x="-300" y="-600" width="900" height="' + (600 + floorY) + '" fill="url(#stones)"/>' +
      '<rect x="-300" y="-600" width="900" height="' + (600 + floorY) + '" fill="#2a1638" opacity="0.5"/>' +
      '<rect x="-300" y="-600" width="900" height="' + (600 + floorY) + '" fill="url(#c7-round)"/>' +
      '<rect x="-300" y="-600" width="900" height="470" fill="#0a0610"/>' +
      '<rect x="-300" y="-131" width="900" height="80" fill="url(#c7-ceiling)"/>';
    // poutres du plafond
    markup += '<rect x="-300" y="-122" width="900" height="13" fill="#3b2616"/><rect x="-300" y="-110" width="900" height="2" fill="#1a0f08"/>';
    for (let x = -280; x < 600; x += 90) {
      markup += '<path d="M' + x + ' -109 l14 16 h-6 l-12 -14 Z" fill="#3b2616"/>';
    }
    if (settings.isChartShown !== false) markup += starChartMarkup(4, -100);
    if (settings.isWindowShown !== false) markup += oculusMarkup(150, -58, 30);
    markup += herbsMarkup(88, -100, '#7a9a4a') + herbsMarkup(104, -104, '#9a7ab0');
    if (settings.isCrocodileShown !== false) markup += crocodileMarkup(214, -84);
    // étagères des côtés
    for (const y of [-34, 46, 126, 206]) {
      markup += shelfMarkup(random, -280, -14, y);
      markup += shelfMarkup(random, 314, 580, y);
    }
    for (const shelf of settings.shelves || []) {
      markup += shelfMarkup(random, shelf.from, shelf.to, shelf.y);
    }
    // plancher et plinthe
    markup += '<rect x="-300" y="' + floorY + '" width="900" height="400" fill="url(#c7-planks)"/>' +
      '<rect x="-300" y="' + floorY + '" width="900" height="400" fill="#0a0610" opacity="0.2"/>' +
      '<rect x="-300" y="' + (floorY - 5) + '" width="900" height="6" fill="#2e1d11"/>' +
      '<rect x="-300" y="' + (floorY + 1) + '" width="900" height="10" fill="#000" opacity="0.25"/>';
    markup += smokeMarkup(40, -10) + smokeMarkup(262, -6);
    return svgGroup(markup, svg);
  }

  /* ---------- Personnages ---------- */

  // Maître Grimoald, vieux crapaud alchimiste, myope comme une taupe. Origine : sous ses pieds.
  const GRIMOALD_MARKUP =
    '<ellipse cx="0" cy="1" rx="26" ry="3.5" fill="#000" opacity="0.3"/>' +
    '<path d="M-24 0 Q-24 -30 -14 -40 H14 Q24 -30 24 0 Z" fill="#5b3a8a" stroke="#33204f" stroke-width="1"/>' +
    '<path d="M-6 -40 L-8 0 M6 -40 L8 0" stroke="#7a56aa" stroke-width="1.2" opacity="0.6"/>' +
    '<path d="M-16 -24 l1.5 3 l3 0.5 l-2.2 2 l0.6 3 l-2.9 -1.5 l-2.9 1.5 l0.6 -3 l-2.2 -2 l3 -0.5 Z" fill="#f2c14e"/>' +
    '<path d="M14 -12 l1.2 2.4 l2.5 0.4 l-1.8 1.6 l0.5 2.4 l-2.4 -1.2 l-2.4 1.2 l0.5 -2.4 l-1.8 -1.6 l2.5 -0.4 Z" fill="#f2c14e"/>' +
    '<circle cx="4" cy="-30" r="1.6" fill="#f2c14e"/><circle cx="-10" cy="-8" r="1.3" fill="#f2c14e"/>' +
    '<ellipse cx="-12" cy="0" rx="8" ry="3" fill="#7da34a"/><ellipse cx="12" cy="0" rx="8" ry="3" fill="#7da34a"/>' +
    '<path d="M-18 -30 q-10 6 -8 16" stroke="#5b3a8a" stroke-width="7" fill="none" stroke-linecap="round"/>' +
    '<path d="M18 -30 q10 6 8 16" stroke="#5b3a8a" stroke-width="7" fill="none" stroke-linecap="round"/>' +
    '<circle cx="-26" cy="-13" r="4" fill="#7da34a"/><circle cx="26" cy="-13" r="4" fill="#7da34a"/>' +
    // tête de crapaud
    '<ellipse cx="0" cy="-50" rx="25" ry="16" fill="#7da34a" stroke="#4a6a2a" stroke-width="1"/>' +
    '<ellipse cx="0" cy="-43" rx="17" ry="7" fill="#c8d98a"/>' +
    '<circle cx="-12" cy="-52" r="1.6" fill="#5e8238"/><circle cx="14" cy="-55" r="1.3" fill="#5e8238"/><circle cx="8" cy="-46" r="1.1" fill="#5e8238"/>' +
    '<path d="M-17 -46 Q0 -38 17 -46" stroke="#3a4a1e" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="-11" cy="-63" rx="8" ry="7" fill="#7da34a" stroke="#4a6a2a" stroke-width="1"/>' +
    '<ellipse cx="11" cy="-63" rx="8" ry="7" fill="#7da34a" stroke="#4a6a2a" stroke-width="1"/>' +
    '<circle cx="-11" cy="-63" r="4.6" fill="#f2c84b"/><circle cx="11" cy="-63" r="4.6" fill="#f2c84b"/>' +
    '<rect x="-13.5" y="-64.5" width="5" height="2.6" rx="1.3" fill="#1a1a1a"/><rect x="8.5" y="-64.5" width="5" height="2.6" rx="1.3" fill="#1a1a1a"/>' +
    // grosses lunettes rondes de myope
    '<circle cx="-11" cy="-63" r="7.6" fill="#bfe4ff" fill-opacity="0.25" stroke="#3a2a1a" stroke-width="2.2"/>' +
    '<circle cx="11" cy="-63" r="7.6" fill="#bfe4ff" fill-opacity="0.25" stroke="#3a2a1a" stroke-width="2.2"/>' +
    '<path d="M-3.4 -64 q3.4 -3 6.8 0" stroke="#3a2a1a" stroke-width="2" fill="none"/>' +
    '<path d="M-15 -67 l3 -2 M7 -67 l3 -2" stroke="#fff" stroke-width="1.2" opacity="0.7" stroke-linecap="round"/>' +
    // chapeau pointu, tout de travers
    '<g transform="rotate(14 0 -72)"><path d="M-14 -70 Q-2 -74 14 -70 L4 -100 Q2 -104 -1 -99 Z" fill="#4a2f74" stroke="#2c1a48" stroke-width="1"/>' +
    '<ellipse cx="0" cy="-70" rx="17" ry="3.5" fill="#4a2f74" stroke="#2c1a48" stroke-width="1"/>' +
    '<path d="M-1 -86 a4 4 0 1 0 4 -5 a3 3 0 1 1 -4 5 Z" fill="#f2c14e"/></g>';

  function drawFigure(parent, markup, x, y, scale, className) {
    const figure = svgGroup('<g class="c7-body">' + markup + '</g>', parent, className || 'figure');
    figure.dataset.scale = scale;
    Game.moveCat(figure, x, y, 0);
    return figure;
  }

  // Grimoald en têtard, avec ses lunettes, au fond de son bocal. Origine : sous le bocal.
  const TADPOLE_JAR_MARKUP =
    '<ellipse cx="0" cy="1" rx="20" ry="3" fill="#000" opacity="0.3"/>' +
    '<path d="M-18 0 V-34 Q-18 -40 -12 -40 H12 Q18 -40 18 -34 V0 Z" fill="#bfe4ff" fill-opacity="0.2" stroke="#cfe6ee" stroke-opacity="0.7" stroke-width="1.2"/>' +
    '<path d="M-17 -24 H17 V-1 H-17 Z" fill="#4fae8a" opacity="0.45"/>' +
    '<rect x="-14" y="-46" width="28" height="7" rx="2" fill="#8a5a34"/>' +
    '<g class="c7-swim"><path d="M4 -12 q8 -4 12 2 q-6 0 -12 4 Z" fill="#33402a"/>' +
    '<ellipse cx="-2" cy="-12" rx="7" ry="5.5" fill="#3e5030"/>' +
    '<circle cx="-5" cy="-14" r="2.6" fill="none" stroke="#1a1a1a" stroke-width="1"/><circle cx="0.5" cy="-14" r="2.6" fill="none" stroke="#1a1a1a" stroke-width="1"/>' +
    '<circle cx="-5" cy="-14" r="0.9" fill="#fff"/><circle cx="0.5" cy="-14" r="0.9" fill="#fff"/></g>' +
    '<circle class="c7-fizz" cx="-6" cy="-20" r="1.4" fill="#fff" opacity="0.7"/><circle class="c7-fizz late" cx="-2" cy="-22" r="1" fill="#fff" opacity="0.7"/>' +
    '<rect x="-10" y="-30" width="20" height="9" fill="#efe2c4"/>' +
    '<text x="0" y="-23.5" text-anchor="middle" font-size="5.2" font-family="Georgia" fill="#5a2a1a">Ne pas boire</text>';

  // Lumignon la luciole (même dessin qu'aux chapitres 4 et 5). Origine : sous son ventre.
  const LUMIGNON_MARKUP =
    '<defs><radialGradient id="c7-lumignon-glow"><stop offset="0" stop-color="#fff7a0" stop-opacity="0.85"/><stop offset="1" stop-color="#fff7a0" stop-opacity="0"/></radialGradient></defs>' +
    '<g class="c7-hover">' +
    '<circle class="glow-pulse" cx="0" cy="-8" r="15" fill="url(#c7-lumignon-glow)"/>' +
    '<ellipse class="c7-wing" cx="-4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(-28 -4.5 -12)"/>' +
    '<ellipse class="c7-wing" cx="4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(28 4.5 -12)"/>' +
    '<ellipse class="c7-lumignon-body" cx="0" cy="-6.5" rx="3.2" ry="4.6" fill="#f4e04d"/>' +
    '<path d="M-2.6 -5 H2.6 M-2.4 -3 H2.4" stroke="#c9b23a" stroke-width="0.6"/>' +
    '<circle cx="0" cy="-12.4" r="2.5" fill="#5a4a2a"/>' +
    '<path d="M-1 -14.4 Q-3 -18 -5 -18.6 M1 -14.4 Q3 -18 5 -18.6" stroke="#5a4a2a" stroke-width="0.7" fill="none"/>' +
    '<circle cx="-0.9" cy="-12.8" r="0.55" fill="#fff"/><circle cx="0.9" cy="-12.8" r="0.55" fill="#fff"/>' +
    '</g>';

  function drawLumignon(parent, x, y, scale) {
    const lumignon = svgGroup(LUMIGNON_MARKUP, parent, 'lumignon c7-lumignon');
    lumignon.dataset.scale = scale;
    Game.moveCat(lumignon, x, y, 0);
    return lumignon;
  }

  /* ---------- Le mélange des couleurs (nouveauté du chapitre) ---------- */

  // Une couleur = un ensemble de fioles de base : rouge (1), jaune (2), bleu (4).
  // Verser une couleur déjà présente ne change rien ; les trois ensemble donnent du brun.
  const RED = 1;
  const YELLOW = 2;
  const BLUE = 4;
  const MIX_COLORS = {
    0: { fill: '#d8eef4', name: 'eau claire' },
    1: { fill: '#d2453a', name: 'rouge' },
    2: { fill: '#f2c84b', name: 'jaune' },
    3: { fill: '#e98a2b', name: 'orange' },
    4: { fill: '#3a7fd0', name: 'bleu' },
    5: { fill: '#9454c4', name: 'violet' },
    6: { fill: '#4fae5a', name: 'vert' },
    7: { fill: '#7a4e2e', name: 'brun' },
  };
  const BASE_COLORS = [
    { mask: RED, label: 'Rouge' },
    { mask: YELLOW, label: 'Jaune' },
    { mask: BLUE, label: 'Bleu' },
  ];

  function mixName(mask) {
    return MIX_COLORS[mask].name;
  }

  // Décrit une couleur par ses fioles de base, pour les indices.
  function mixRecipe(mask) {
    const parts = [];
    for (const base of BASE_COLORS) {
      if (mask & base.mask) parts.push(base.label.toLowerCase());
    }
    return parts.join(' + ');
  }

  /* ------------------------------------------------------------------
     Salle 1 : la potion rétrécissante (astuce, moyen)
     ------------------------------------------------------------------ */

  Game.addItems('chateau', {
    'fiole-bleue': {
      name: 'Fiole bleue',
      icon: '<svg viewBox="0 0 40 40"><circle cx="20" cy="25" r="11" fill="#3a7fd0" stroke="#cfe6ee" stroke-width="1.5"/><rect x="16" y="6" width="8" height="10" fill="#cfe6ee" opacity="0.6"/><rect x="15" y="3" width="10" height="5" fill="#8a5a34"/><rect x="13" y="21" width="14" height="8" fill="#efe2c4"/><circle cx="20" cy="25.5" r="2.4" fill="#8a7a6a"/><circle cx="18" cy="23" r="1.2" fill="#8a7a6a"/><circle cx="22" cy="23" r="1.2" fill="#8a7a6a"/></svg>',
    },
    'fiole-verte': {
      name: 'Fiole verte',
      icon: '<svg viewBox="0 0 40 40"><rect x="13" y="12" width="14" height="25" rx="4" fill="#4fae5a" stroke="#cfe6ee" stroke-width="1.5"/><rect x="17" y="5" width="6" height="8" fill="#cfe6ee" opacity="0.6"/><rect x="16" y="2" width="8" height="4" fill="#8a5a34"/><rect x="14" y="20" width="12" height="9" fill="#efe2c4"/><path d="M20 22 l4 5 h-8 Z" fill="#5a4a3a"/></svg>',
    },
    'fiole-rose': {
      name: 'Fiole rose',
      icon: '<svg viewBox="0 0 40 40"><path d="M17 6 v8 l-9 20 h24 l-9 -20 v-8 Z" fill="#e8609c" stroke="#cfe6ee" stroke-width="1.5"/><rect x="16" y="3" width="8" height="4" fill="#8a5a34"/><circle cx="17" cy="27" r="2" fill="#fff" opacity="0.8"/><circle cx="23" cy="24" r="1.5" fill="#fff" opacity="0.8"/><circle cx="21" cy="30" r="1.2" fill="#fff" opacity="0.8"/></svg>',
    },
  });

  const POTIONS = {
    'fiole-bleue': {
      found: 'Une fiole bleue. Sur l’étiquette, on a dessiné une toute petite souris.',
    },
    'fiole-verte': {
      found: 'Une fiole verte. Sur l’étiquette : une montagne. Ou un chapeau très pointu.',
    },
    'fiole-rose': {
      found: 'Une fiole rose qui pétille. Sur l’étiquette : trois bulles.',
    },
  };

  // Durée des effets des potions. Quand l'effet passe, la fiole bue se remplit et revient sur l'étagère.
  const SHRINK_MS = 6000;
  const GROW_MS = 5000;
  const HICCUP_MS = 2000;
  const CAT_HOME_X = 140;
  const CAT_HOME_Y = 346;

  const shrinkRoom = {
    id: 'c7-retrecir',
    goal: 'Fais entrer Scotty dans le laboratoire, la porte reste fermée. Prends les fioles et donne-les à Scotty : chacune a son effet.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Regarde où file Pépite : derrière la caisse, il y a un trou de souris. La caisse est trop lourde pour un chat de taille normale.',
      'Fais boire à Scotty la fiole verte (la montagne) et touche la caisse tant qu’il est géant. Puis la fiole bleue (la souris), et touche le trou avant qu’elle cesse d’agir.',
    ],
    victory: 'Pas plus haut qu’une bobine de fil, Scotty se faufile dans le trou derrière Pépite. De l’autre côté, la potion cesse d’agir : pop ! Le voilà dans le laboratoire, à sa taille, un peu de poussière sur le chapeau.',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300, shelves: [{ from: 70, to: 172, y: 104 }] });
      // la porte du laboratoire, bardée de fer, avec son gros cadenas
      const door = svgGroup(
        '<path d="M206 300 V178 Q246 140 286 178 V300 Z" fill="#1a1020"/>' +
        '<path d="M212 300 V182 Q246 150 280 182 V300 Z" fill="#6b4226" stroke="#3a2414" stroke-width="1.5"/>' +
        '<path d="M229 166 V300 M246 160 V300 M263 166 V300" stroke="#4a2e1a" stroke-width="1.5"/>' +
        '<rect x="212" y="200" width="68" height="7" fill="#3a3e4e"/><rect x="212" y="262" width="68" height="7" fill="#3a3e4e"/>' +
        '<circle cx="220" cy="203.5" r="1.6" fill="#8a90a8"/><circle cx="272" cy="203.5" r="1.6" fill="#8a90a8"/><circle cx="220" cy="265.5" r="1.6" fill="#8a90a8"/><circle cx="272" cy="265.5" r="1.6" fill="#8a90a8"/>' +
        '<path d="M241 228 v-7 a5 5 0 0 1 10 0 v7" stroke="#c9a24a" stroke-width="2.4" fill="none"/>' +
        '<rect x="237" y="227" width="18" height="15" rx="3" fill="#c9a24a" stroke="#7a5a1a"/><circle cx="246" cy="233" r="2" fill="#3a2a10"/>' +
        '<rect x="226" y="182" width="40" height="12" fill="#efe2c4" transform="rotate(-3 246 188)"/>' +
        '<text x="246" y="191" text-anchor="middle" font-size="7" font-family="Georgia" fill="#5a2a1a" transform="rotate(-3 246 188)">Pas de visite</text>', svg);
      // le trou de souris dans la plinthe, caché derrière la grosse caisse de bocaux
      const hole = svgGroup(
        '<path d="M20 301 V292 Q34 276 48 292 V301 Z" fill="#06040a" stroke="#3a2a3a" stroke-width="2"/>' +
        '<path d="M24 300 V293 Q34 282 44 293" stroke="#1a1220" stroke-width="2" fill="none"/>' +
        '<rect x="10" y="272" width="48" height="38" fill="transparent"/>', svg);
      const mouse = Game.drawMouse(svg, 76, 346, 1);
      const crate = svgGroup(
        '<rect x="4" y="244" width="64" height="60" rx="2" fill="#8a5a34" stroke="#4a2e1a" stroke-width="2"/>' +
        '<path d="M4 264 H68 M4 284 H68" stroke="#5a3a22" stroke-width="1.6"/>' +
        '<path d="M8 248 L64 300 M64 248 L8 300" stroke="#6b4428" stroke-width="3"/>' +
        '<rect x="14" y="230" width="12" height="15" rx="2" fill="#d8eef4" fill-opacity="0.3" stroke="#cfe6ee" stroke-opacity="0.6"/>' +
        '<rect x="32" y="226" width="14" height="19" rx="2" fill="#d8eef4" fill-opacity="0.3" stroke="#cfe6ee" stroke-opacity="0.6"/>' +
        '<rect x="50" y="232" width="10" height="13" rx="2" fill="#d8eef4" fill-opacity="0.3" stroke="#cfe6ee" stroke-opacity="0.6"/>' +
        '<rect x="20" y="268" width="32" height="12" fill="#efe2c4" opacity="0.85"/>' +
        '<text x="36" y="277" text-anchor="middle" font-size="7" font-family="Georgia" fill="#5a2a1a">Lourd !</text>', svg, 'c7-crate');
      // l'étagère des trois potions
      svgGroup('<rect x="66" y="176" width="112" height="7" fill="#5a3a22"/><rect x="66" y="176" width="112" height="1.5" fill="#8a5c34"/>' +
        '<path d="M74 183 l8 12 M170 183 l-8 12" stroke="#3a2414" stroke-width="3"/>' + candleMarkup(170, 176, 12), svg);
      const flasks = {
        'fiole-bleue': svgGroup(
          '<circle cx="90" cy="160" r="14" fill="#3a7fd0" stroke="#cfe6ee" stroke-width="1.2"/>' +
          '<rect x="86" y="136" width="8" height="12" fill="#cfe6ee" opacity="0.5"/><rect x="85" y="132" width="10" height="5" fill="#8a5a34"/>' +
          '<rect x="82" y="155" width="16" height="10" fill="#efe2c4"/><circle cx="90" cy="161" r="2.4" fill="#8a7a6a"/><circle cx="88" cy="158.4" r="1.2" fill="#8a7a6a"/><circle cx="92" cy="158.4" r="1.2" fill="#8a7a6a"/>' +
          '<path d="M80 154 a12 12 0 0 1 6 -6" stroke="#fff" stroke-width="1.6" opacity="0.5" fill="none" stroke-linecap="round"/>', svg),
        'fiole-verte': svgGroup(
          '<rect x="112" y="138" width="18" height="38" rx="5" fill="#4fae5a" stroke="#cfe6ee" stroke-width="1.2"/>' +
          '<rect x="117" y="126" width="8" height="13" fill="#cfe6ee" opacity="0.5"/><rect x="116" y="122" width="10" height="5" fill="#8a5a34"/>' +
          '<rect x="113" y="150" width="16" height="12" fill="#efe2c4"/><path d="M121 152 l5 8 h-10 Z" fill="#5a4a3a"/>' +
          '<path d="M115 142 v8" stroke="#fff" stroke-width="1.6" opacity="0.5" stroke-linecap="round"/>', svg),
        'fiole-rose': svgGroup(
          '<path d="M147 134 v12 l-11 30 h30 l-11 -30 v-12 Z" fill="#e8609c" stroke="#cfe6ee" stroke-width="1.2"/>' +
          '<rect x="145" y="130" width="12" height="5" fill="#8a5a34"/>' +
          '<circle cx="147" cy="166" r="2.4" fill="#fff" opacity="0.8"/><circle cx="154" cy="162" r="1.8" fill="#fff" opacity="0.8"/><circle cx="152" cy="170" r="1.4" fill="#fff" opacity="0.8"/>' +
          '<circle class="c7-fizz" cx="150" cy="160" r="1.2" fill="#fff"/><circle class="c7-fizz late" cx="153" cy="166" r="1" fill="#fff"/>', svg),
      };
      const cat = Game.drawCat(svg, CAT_HOME_X, CAT_HOME_Y, 0.95);
      const lumignon = drawLumignon(svg, 186, 260, 1.1);
      lumignon.classList.add('c7-idle');

      // Taille de Scotty : 'normal', 'small' (fiole bleue), 'big' (fiole verte) ou 'hiccup' (fiole rose).
      let size = 'normal';
      let isCrateMoved = false;
      let effectTimer = null;

      // Au début, Pépite file derrière la caisse et en ressort : il y a quelque chose là-derrière.
      function mouseVisitsHole() {
        Game.moveCat(mouse, 34, 300, 500);
        api.later(() => {
          mouse.style.opacity = '0';
        }, 500);
        api.later(() => {
          mouse.style.opacity = '1';
          Game.moveCat(mouse, 76, 346, 500);
        }, 1500);
      }
      api.later(mouseVisitsHole, 1200);

      for (const itemId of Object.keys(flasks)) {
        tap(flasks[itemId], () => {
          if (api.bag.has(itemId)) return;
          api.bag.add(itemId);
          flasks[itemId].style.display = 'none';
          api.toast(POTIONS[itemId].found, 3200);
        });
      }

      // L'effet passe : Scotty reprend sa taille, la fiole bue revient pleine sur l'étagère.
      function endEffect(itemId) {
        size = 'normal';
        effectTimer = null;
        cat.dataset.scale = 0.95;
        Game.moveCat(cat, CAT_HOME_X, CAT_HOME_Y, 500);
        flasks[itemId].style.display = '';
        replayClass(flasks[itemId], 'c7-pop');
      }

      function drink(itemId) {
        api.bag.remove(itemId);
        if (itemId === 'fiole-bleue') {
          size = 'small';
          cat.dataset.scale = 0.32;
          Game.moveCat(cat, 120, CAT_HOME_Y, 700);
          Game.playTone(880, 160);
          api.later(() => Game.playTone(1320, 160), 160);
          api.later(() => Game.emote(svg, 120, 318, '✨'), 500);
          effectTimer = api.later(() => endEffect(itemId), SHRINK_MS);
          return;
        }
        if (itemId === 'fiole-verte') {
          size = 'big';
          cat.dataset.scale = 1.6;
          Game.moveCat(cat, CAT_HOME_X, CAT_HOME_Y, 600);
          Game.playTone(220, 220);
          api.later(() => Game.emote(svg, CAT_HOME_X, 170, '💪'), 600);
          effectTimer = api.later(() => endEffect(itemId), GROW_MS);
          return;
        }
        size = 'hiccup';
        for (let index = 0; index < 5; index += 1) {
          api.later(() => {
            const bubble = svgGroup('<circle cx="' + (128 + index * 6) + '" cy="300" r="' + (3 + index % 3) + '" fill="#f7a8cc" stroke="#fff" stroke-opacity="0.6"/>', svg, 'c7-hiccup');
            api.later(() => bubble.remove(), 1600);
            Game.playTone(600 + index * 60, 80);
          }, index * 380);
        }
        effectTimer = api.later(() => endEffect(itemId), HICCUP_MS);
      }

      tap(cat, () => {
        if (api.isSolved()) return;
        const selected = api.bag.selected();
        if (selected && POTIONS[selected] && size === 'normal') {
          drink(selected);
          return;
        }
        Game.wiggle(cat, true);
        if (size === 'small') Game.emote(svg, 120, 318, '⚔️');
        else Game.emote(svg, CAT_HOME_X, 270, '❓');
      });

      // Géant, Scotty pousse la caisse hors du chemin. Sinon elle ne bouge pas, et Pépite passe derrière.
      tap(crate, () => {
        if (api.isSolved() || isCrateMoved) return;
        if (size !== 'big') {
          Game.wiggle(crate);
          mouseVisitsHole();
          return;
        }
        isCrateMoved = true;
        Game.moveCat(cat, 112, CAT_HOME_Y, 400);
        api.later(() => {
          crate.classList.add('pushed');
          Game.playTone(140, 300);
          api.shakeScene();
        }, 400);
      });

      // Trop grand : Pépite fait l'aller-retour par le trou, Scotty reste devant et frétille.
      tap(hole, () => {
        if (api.isSolved() || !isCrateMoved) return;
        if (size !== 'small') {
          mouseVisitsHole();
          api.later(() => {
            Game.wiggle(cat);
            Game.emote(svg, CAT_HOME_X, 270, '😿');
          }, 450);
          return;
        }
        clearTimeout(effectTimer);
        Game.moveCat(cat, 34, 302, 900);
        Game.moveCat(mouse, 34, 300, 500);
        api.later(() => {
          cat.style.opacity = '0';
          mouse.style.opacity = '0';
        }, 950);
        api.later(() => api.solve(), 1400);
      });

      tap(door, () => {
        Game.wiggle(door);
        Game.emote(svg, 246, 226, '🔒');
      });

      return {
        showHint(level) {
          if (level !== 2) return;
          if (!isCrateMoved) {
            if (size === 'big') crate.classList.add('hinted');
            else if (api.bag.has('fiole-verte')) cat.classList.add('hinted');
            else flasks['fiole-verte'].classList.add('hinted');
            return;
          }
          if (size === 'small') hole.classList.add('hinted');
          else if (api.bag.has('fiole-bleue')) cat.classList.add('hinted');
          else flasks['fiole-bleue'].classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : le présentoir à fioles (logique, difficile). Nouvelle notion : le mélange des couleurs
     ------------------------------------------------------------------ */

  // Verser une couleur dans une rangée (ou une colonne) la verse dans toutes ses fioles.
  // Chaque fiole mélange ce qu'elle reçoit. Une couleur qui n'est pas dans la commande gâche les fioles : le présentoir se vide.
  // Solutions vérifiées par ordinateur (script jetable, 2026-12-29) : une seule par présentoir, 10 puis 14 versements.
  const RACKS = [
    { rows: [RED | BLUE, BLUE, RED, YELLOW], cols: [YELLOW, RED, BLUE, RED | YELLOW] },
    { rows: [BLUE, RED | BLUE, RED | YELLOW, RED, YELLOW], cols: [RED | YELLOW, YELLOW, RED | BLUE, RED, BLUE] },
  ];
  const SPOIL_MS = 1500;

  const mixingRoom = {
    id: 'c7-melange',
    goal: 'Remplis chaque fiole de la couleur de la commande. Une couleur versée dans un entonnoir va dans toute sa rangée ou sa colonne.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Une fiole reçoit les couleurs de sa rangée et de sa colonne. Une rangée ne peut recevoir que les couleurs présentes dans toutes ses fioles.',
      'Une fiole jaune n’a reçu que du jaune : ni sa rangée ni sa colonne ne reçoivent de rouge ou de bleu. Pars de ces fioles d’une seule couleur.',
    ],
    victory: 'Deux présentoirs parfaits, rangés sur le comptoir comme des vitraux. Pépite goûte une goutte de brun et ronfle aussitôt trois secondes. « C’est bien la tisane du Baron », bâille-t-elle.',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300, isCrocodileShown: true });
      svgGroup(cauldronMarkup(292, 300) + candleMarkup(20, 300, 16), svg);
      const rackLayer = svgGroup('', svg);
      Game.drawCat(svg, 40, 350, 0.8);
      Game.drawMouse(svg, 74, 352, 1);
      drawLumignon(svg, 284, 44, 1).classList.add('c7-idle');

      const stats = Game.el('div', 'stats');
      const order = Game.el('div', 'c7-order');
      const legend = Game.el('div', 'c7-legend');
      // La table des mélanges, toujours sous les yeux : deux pastilles de base donnent la pastille du mélange.
      const MIX_LEGEND = [[RED, YELLOW], [YELLOW, BLUE], [RED, BLUE], [RED, YELLOW, BLUE]];
      for (const parts of MIX_LEGEND) {
        const item = Game.el('span', 'c7-legend-item');
        let mask = 0;
        parts.forEach((part, index) => {
          if (index > 0) item.appendChild(Game.el('span', 'c7-legend-sign', '+'));
          const dot = Game.el('span', 'c7-legend-dot');
          dot.style.background = MIX_COLORS[part].fill;
          item.appendChild(dot);
          mask |= part;
        });
        item.appendChild(Game.el('span', 'c7-legend-sign', '='));
        const result = Game.el('span', 'c7-legend-dot');
        result.style.background = MIX_COLORS[mask].fill;
        item.appendChild(result);
        legend.appendChild(item);
      }
      const colorRow = Game.el('div', 'row');
      const colorButtons = BASE_COLORS.map(base => {
        const button = Game.el('button', 'c7-color-button', base.label);
        button.style.setProperty('--color', MIX_COLORS[base.mask].fill);
        button.addEventListener('click', () => selectColor(base.mask));
        colorRow.appendChild(button);
        return button;
      });
      const note = Game.el('div', 'panel-note', 'Choisis une couleur, puis touche un entonnoir. Une couleur en trop dans une fiole vide tout le présentoir.');
      api.panel.append(stats, order, legend, colorRow, note);

      let rackIndex = 0;
      let rack = RACKS[0];
      let size = 4;
      let rowMasks = [];
      let colMasks = [];
      let pourCount = 0;
      let selectedColor = RED;
      let vials = [];
      let funnels = [];
      let isHintShown = false;
      let isSwitching = false;

      function targetMask(row, col) {
        return rack.rows[row] | rack.cols[col];
      }

      function selectColor(mask) {
        selectedColor = mask;
        colorButtons.forEach((button, index) => button.classList.toggle('selected', BASE_COLORS[index].mask === mask));
      }

      function renderOrder() {
        order.replaceChildren();
        order.style.setProperty('--size', size);
        order.appendChild(Game.el('div', 'c7-order-title', 'Commande (' + (rackIndex + 1) + ' sur ' + RACKS.length + ')'));
        const grid = Game.el('div', 'c7-order-grid');
        for (let row = 0; row < size; row += 1) {
          for (let col = 0; col < size; col += 1) {
            const dot = Game.el('span', 'c7-order-dot');
            dot.style.background = MIX_COLORS[targetMask(row, col)].fill;
            dot.title = mixName(targetMask(row, col));
            grid.appendChild(dot);
          }
        }
        order.appendChild(grid);
      }

      // Le présentoir : fioles en grille, entonnoirs à gauche des rangées et au-dessus des colonnes.
      function buildRack() {
        rackLayer.replaceChildren();
        const spacing = size === 4 ? 44 : 38;
        const left = 150 - (30 + spacing * size) / 2 + 30;
        const top = 90;
        svgGroup(
          '<rect x="' + (left - 4) + '" y="' + (top - 4) + '" width="' + (spacing * size + 8) + '" height="' + (spacing * size + 8) + '" rx="6" fill="#4a2e1c" stroke="#2a190f" stroke-width="2"/>' +
          '<rect x="' + (left - 4) + '" y="' + (top - 4) + '" width="' + (spacing * size + 8) + '" height="3" fill="#7a5030"/>' +
          '<rect x="' + left + '" y="' + (top + spacing * size + 4) + '" width="' + (spacing * size) + '" height="5" fill="#0a0610" opacity="0.4"/>', rackLayer);
        vials = [];
        for (let row = 0; row < size; row += 1) {
          const line = [];
          for (let col = 0; col < size; col += 1) {
            const x = left + col * spacing + spacing / 2;
            const y = top + row * spacing + spacing / 2 + 2;
            const vial = svgGroup(
              '<rect x="' + (x - 8) + '" y="' + (y - 15) + '" width="16" height="28" rx="7" fill="#d8eef4" fill-opacity="0.15" stroke="#cfe6ee" stroke-opacity="0.7" stroke-width="1.2"/>' +
              '<rect class="c7-vial-liquid" x="' + (x - 6.5) + '" y="' + (y - 6) + '" width="13" height="17.5" rx="5.5" fill="#d8eef4" opacity="0.25"/>' +
              '<rect x="' + (x - 4) + '" y="' + (y - 18) + '" width="8" height="4" fill="#8a5a34"/>' +
              '<path d="M' + (x - 4) + ' ' + (y - 10) + ' v9" stroke="#fff" stroke-width="1.2" opacity="0.4" stroke-linecap="round"/>', rackLayer, 'c7-vial');
            line.push(vial);
          }
          vials.push(line);
        }
        funnels = [];
        for (let row = 0; row < size; row += 1) {
          const y = top + row * spacing + spacing / 2 + 2;
          const x = left - 20;
          const funnel = svgGroup(
            '<circle cx="' + x + '" cy="' + y + '" r="14" fill="#2c2f47" stroke="#f2c14e" stroke-width="1.5"/>' +
            '<path d="M' + (x - 6) + ' ' + (y - 6) + ' L' + (x + 7) + ' ' + y + ' L' + (x - 6) + ' ' + (y + 6) + ' Z" fill="#f2c14e"/>', rackLayer, 'c7-funnel');
          tap(funnel, () => pour('row', row));
          funnels.push({ element: funnel, kind: 'row', index: row });
        }
        for (let col = 0; col < size; col += 1) {
          const x = left + col * spacing + spacing / 2;
          const y = top - 20;
          const funnel = svgGroup(
            '<circle cx="' + x + '" cy="' + y + '" r="14" fill="#2c2f47" stroke="#f2c14e" stroke-width="1.5"/>' +
            '<path d="M' + (x - 6) + ' ' + (y - 6) + ' L' + x + ' ' + (y + 7) + ' L' + (x + 6) + ' ' + (y - 6) + ' Z" fill="#f2c14e"/>', rackLayer, 'c7-funnel');
          tap(funnel, () => pour('col', col));
          funnels.push({ element: funnel, kind: 'col', index: col });
        }
      }

      // Vide le présentoir en cours (au début, ou après une couleur en trop).
      function emptyRack() {
        rowMasks = new Array(size).fill(0);
        colMasks = new Array(size).fill(0);
        pourCount = 0;
        render();
      }

      function startRack(index) {
        rackIndex = index;
        rack = RACKS[index];
        size = rack.rows.length;
        isHintShown = false;
        buildRack();
        renderOrder();
        emptyRack();
      }

      function render() {
        for (let row = 0; row < size; row += 1) {
          for (let col = 0; col < size; col += 1) {
            const mask = rowMasks[row] | colMasks[col];
            const liquid = vials[row][col].querySelector('.c7-vial-liquid');
            liquid.setAttribute('fill', MIX_COLORS[mask].fill);
            liquid.setAttribute('opacity', mask === 0 ? '0.25' : '0.95');
            vials[row][col].classList.remove('c7-spoiled');
          }
        }
        stats.textContent = 'Versements : ' + pourCount;
        for (const funnel of funnels) funnel.element.classList.remove('hinted');
        if (isHintShown) showNextPour();
      }

      function isRackDone() {
        for (let row = 0; row < size; row += 1) {
          for (let col = 0; col < size; col += 1) {
            if ((rowMasks[row] | colMasks[col]) !== targetMask(row, col)) return false;
          }
        }
        return true;
      }

      // Les fioles qui contiennent une couleur absente de la commande.
      function spoiledVials() {
        const spoiled = [];
        for (let row = 0; row < size; row += 1) {
          for (let col = 0; col < size; col += 1) {
            const extra = (rowMasks[row] | colMasks[col]) & ~targetMask(row, col);
            if (extra !== 0) spoiled.push(vials[row][col]);
          }
        }
        return spoiled;
      }

      function pour(kind, index) {
        if (api.isSolved() || isSwitching) return;
        if (kind === 'row') rowMasks[index] |= selectedColor;
        else colMasks[index] |= selectedColor;
        pourCount += 1;
        Game.playTone(kind === 'row' ? 520 : 620, 90);
        render();
        for (let other = 0; other < size; other += 1) {
          const vial = kind === 'row' ? vials[index][other] : vials[other][index];
          replayClass(vial, 'c7-poured');
        }
        const spoiled = spoiledVials();
        if (spoiled.length > 0) {
          // Une couleur en trop : les fioles gâchées tournent, puis tout le présentoir se vide.
          isSwitching = true;
          for (const vial of spoiled) vial.classList.add('c7-spoiled');
          api.shakeScene();
          Game.playSound('wrong');
          Game.emote(svg, 150, 80, '🤢');
          api.later(() => {
            isSwitching = false;
            emptyRack();
          }, SPOIL_MS);
          return;
        }
        if (!isRackDone()) return;
        isSwitching = true;
        if (rackIndex + 1 < RACKS.length) {
          Game.emote(svg, 150, 80, '✨');
          Game.playSound('pick');
          api.later(() => {
            isSwitching = false;
            startRack(rackIndex + 1);
          }, 1600);
          return;
        }
        api.later(() => api.solve(), 900);
      }

      // Pour l'indice : le prochain bon versement (l'entonnoir brille).
      function showNextPour() {
        for (const funnel of funnels) {
          const wanted = funnel.kind === 'row' ? rack.rows[funnel.index] : rack.cols[funnel.index];
          const done = funnel.kind === 'row' ? rowMasks[funnel.index] : colMasks[funnel.index];
          const missing = wanted & ~done;
          if (missing === 0) continue;
          funnel.element.classList.add('hinted');
          const color = BASE_COLORS.find(base => missing & base.mask);
          return 'Verse du ' + color.label.toLowerCase() + ' dans l’entonnoir qui brille.';
        }
        return '';
      }

      selectColor(RED);
      startRack(0);

      return {
        showHint(level) {
          if (level !== 2) return '';
          isHintShown = true;
          return showNextPour();
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : les bulles numérotées (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  const BUBBLE_COUNT = 15;
  const BUBBLE_ERRORS = 3;
  const BUBBLE_TOP = 18;
  // Toujours au moins trois bulles en l'air : il faut chercher le bon numéro, toucher au hasard ne suffit pas.
  const BUBBLE_MIN_SHOWN = 4;

  const bubbleRoom = {
    id: 'c7-bulles',
    goal: 'Touche les bulles dans l’ordre, de 1 à 15. Une mauvaise bulle, ou la bonne qui s’envole, compte une erreur : à 3, tout recommence.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Repère le prochain numéro dès qu’il sort du chaudron, avant de toucher. Les autres bulles peuvent s’envoler sans risque.',
      'Le prochain numéro brille. Les bulles montent de plus en plus vite : garde le doigt près du chaudron.',
    ],
    victory: 'Quinze bulles crevées dans l’ordre ! Le chaudron, vexé, ne fait plus qu’un petit « blop ». Lumignon fait un looping de joie dans la vapeur.',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300, shelves: [{ from: 10, to: 70, y: 210 }, { from: 230, to: 290, y: 210 }] });
      svgGroup(cauldronMarkup(150, 306), svg);
      const bubbleLayer = svgGroup('', svg);
      Game.drawCat(svg, 50, 352, 0.8);
      Game.drawMouse(svg, 252, 352, 1);
      const lumignon = drawLumignon(svg, 236, 268, 1);
      lumignon.classList.add('c7-idle');

      const status = Game.el('div', 'duel-status');
      api.panel.appendChild(status);

      let next = 1;
      let errors = 0;
      let queue = [];
      let bubbles = [];
      let spawnTimer = 0;
      let isRunning = false;
      let isHintShown = false;

      function updateStatus() {
        status.textContent = 'Prochaine bulle : ' + Math.min(next, BUBBLE_COUNT) + '   Erreurs : ' + errors + ' / ' + BUBBLE_ERRORS;
      }

      // Ordre d'apparition un peu mélangé : un numéro sort au plus cinq places avant ou après son tour.
      function shuffledQueue() {
        const items = [];
        for (let number = 1; number <= BUBBLE_COUNT; number += 1) {
          items.push({ number, key: number + api.random() * 5 });
        }
        items.sort((a, b) => a.key - b.key);
        return items.map(item => item.number);
      }

      function restart() {
        for (const bubble of bubbles) bubble.element.remove();
        bubbles = [];
        next = 1;
        errors = 0;
        queue = shuffledQueue();
        spawnTimer = 0.4;
        updateStatus();
      }

      function refreshHint() {
        for (const bubble of bubbles) {
          bubble.element.classList.toggle('hinted', isHintShown && bubble.number === next);
        }
      }

      // Une nouvelle bulle sort du chaudron, à l'écart des bulles encore basses pour ne pas les cacher.
      // Si plusieurs sortent ensemble, chacune démarre un peu plus bas que la précédente.
      function spawn() {
        const number = queue.shift();
        let x = 46 + api.random() * 208;
        let lowBubbles = 0;
        for (let attempt = 0; attempt < 8; attempt += 1) {
          let isFree = true;
          for (const other of bubbles) {
            if (other.y > 200 && Math.abs(other.x - x) < 40) isFree = false;
          }
          if (isFree) break;
          x = 46 + api.random() * 208;
        }
        for (const other of bubbles) {
          if (other.y > 240) lowBubbles += 1;
        }
        const element = svgGroup(
          '<circle r="17" fill="url(#c7-bubble-fill)" stroke="#e8f6ff" stroke-opacity="0.8" stroke-width="1.2"/>' +
          '<path d="M-9 -7 a11 11 0 0 1 8 -5" stroke="#fff" stroke-width="2" opacity="0.7" fill="none" stroke-linecap="round"/>' +
          '<text y="6" text-anchor="middle" font-size="17" font-weight="700" font-family="Georgia" fill="#2a1a3a">' + number + '</text>', bubbleLayer, 'c7-num-bubble tap');
        const bubble = { number, x, y: 262 + lowBubbles * 30, phase: api.random() * 6, element };
        element.addEventListener('pointerdown', event => {
          event.preventDefault();
          popBubble(bubble);
        });
        bubbles.push(bubble);
        placeBubble(bubble);
        refreshHint();
      }

      function placeBubble(bubble) {
        const wobble = Math.sin(bubble.phase) * 8;
        bubble.element.setAttribute('transform', 'translate(' + (bubble.x + wobble).toFixed(1) + ' ' + bubble.y.toFixed(1) + ')');
      }

      function removeBubble(bubble) {
        bubbles = bubbles.filter(other => other !== bubble);
        bubble.element.remove();
      }

      // Une erreur : mauvaise bulle touchée, ou la bonne qui s'est envolée. À la troisième, tout repart du 1.
      function addError() {
        errors += 1;
        api.shakeScene();
        Game.playSound('wrong');
        updateStatus();
        if (errors < BUBBLE_ERRORS) return;
        api.toast('Trois erreurs : le chaudron recommence au 1.', 2200);
        isRunning = false;
        restart();
        countdown(api, 150, 170, () => {
          isRunning = true;
        });
      }

      function popBubble(bubble) {
        if (!isRunning || api.isSolved()) return;
        if (bubble.number !== next) {
          replayClass(bubble.element, 'c7-wrong');
          addError();
          return;
        }
        Game.playTone(420 + next * 40, 90);
        const pop = svgGroup('<circle cx="' + bubble.x.toFixed(1) + '" cy="' + bubble.y.toFixed(1) + '" r="17" fill="none" stroke="#e8f6ff" stroke-width="2"/>', bubbleLayer, 'c7-pop-ring');
        api.later(() => pop.remove(), 400);
        removeBubble(bubble);
        next += 1;
        updateStatus();
        if (next > BUBBLE_COUNT) {
          isRunning = false;
          for (const other of bubbles) other.element.remove();
          bubbles = [];
          api.later(() => api.solve(), 600);
          return;
        }
        refreshHint();
      }

      // Une bulle qui s'envole (en haut de l'aire de jeu) repart dans la file. Si c'était la prochaine, elle compte une erreur
      // et repart en tête.
      function escape(bubble) {
        removeBubble(bubble);
        if (bubble.number < next) return;
        if (bubble.number === next) {
          const puff = svgGroup('<circle cx="' + bubble.x.toFixed(1) + '" cy="' + (BUBBLE_TOP + 4) + '" r="17" fill="none" stroke="#e0483e" stroke-width="2"/>', bubbleLayer, 'c7-pop-ring');
          api.later(() => puff.remove(), 400);
          queue.unshift(bubble.number);
          addError();
          return;
        }
        queue.splice(Math.min(queue.length, 2 + Math.floor(api.random() * 3)), 0, bubble.number);
      }

      api.onFrame(elapsed => {
        if (!isRunning) return;
        const speed = 36 + (next - 1) * 2.4;
        for (const bubble of bubbles.slice()) {
          // Une troisième erreur vient de tout relancer : les bulles de cette image n'existent plus.
          if (!isRunning) return;
          bubble.y -= speed * elapsed;
          bubble.phase += elapsed * 2.2;
          placeBubble(bubble);
          if (bubble.y < BUBBLE_TOP) escape(bubble);
        }
        spawnTimer -= elapsed;
        const isTimeToSpawn = spawnTimer <= 0 && bubbles.length < 6;
        if (queue.length > 0 && (isTimeToSpawn || bubbles.length < BUBBLE_MIN_SHOWN)) {
          spawn();
          spawnTimer = 0.85;
        }
      });

      svgGroup('<defs><radialGradient id="c7-bubble-fill" cx="0.35" cy="0.35" r="0.75">' +
        '<stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.55" stop-color="#d8c8ff" stop-opacity="0.55"/>' +
        '<stop offset="1" stop-color="#9fe0c8" stop-opacity="0.6"/></radialGradient></defs>', svg);
      restart();
      countdown(api, 150, 170, () => {
        isRunning = true;
      });

      return {
        showHint(level) {
          if (level !== 2) return;
          isHintShown = true;
          refreshHint();
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : les bocaux en symboles (logique, difficile)
     ------------------------------------------------------------------ */

  // Chaque lettre s'écrit avec un symbole d'alchimiste. Dessins dans une boîte de -8 à 8.
  const GLYPHS = {
    A: '<circle r="6.5" fill="none"/><circle r="1.6" stroke="none" fill="currentColor"/>',
    N: '<path d="M2 -6.7 A7 7 0 1 0 2 6.7 A6.7 6.7 0 0 1 2 -6.7 Z" stroke="none" fill="currentColor"/>',
    I: '<path d="M0 -7 L7 6 H-7 Z" fill="none"/>',
    S: '<path d="M0 7 L7 -6 H-7 Z" fill="none"/>',
    M: '<path d="M0 -7 L7 6 H-7 Z M-4.5 1.5 H4.5" fill="none"/>',
    E: '<path d="M0 7 L7 -6 H-7 Z M-4.5 -1.5 H4.5" fill="none"/>',
    T: '<circle cy="-3" r="4" fill="none"/><path d="M0 1 V8 M-3.5 4.5 H3.5" fill="none"/>',
    H: '<circle cx="-2" cy="2" r="4.5" fill="none"/><path d="M1.4 -1.4 L6.5 -6.5 M2.5 -6.5 H6.5 V-2.5" fill="none"/>',
    L: '<path d="M-2 -7 V5 M-5 -4 H1 M-2 0 Q4 -2 4 3 Q4 7 1 7" fill="none"/>',
    U: '<circle r="6.5" fill="none"/><path d="M0 -6.5 V6.5 M-6.5 0 H6.5" fill="none"/>',
    O: '<circle r="6.5" fill="none"/><path d="M-6.5 0 H6.5" fill="none"/>',
    R: '<path d="M-7 -3 q1.75 -3 3.5 0 q1.75 3 3.5 0 q1.75 -3 3.5 0 q1.75 3 3.5 0 M-7 4 q1.75 -3 3.5 0 q1.75 3 3.5 0 q1.75 -3 3.5 0 q1.75 3 3.5 0" fill="none"/>',
    G: '<rect x="-6" y="-6" width="12" height="12" fill="none"/><circle r="1.6" stroke="none" fill="currentColor"/>',
  };
  // Les noms du carnet, dans l'ordre du carnet. Deux noms de chaque longueur : la longueur seule ne suffit pas.
  // Le chemin : les deux bocaux de cinq symboles finissent par le même (E), celui de six où E revient est MENTHE,
  // l'autre SUREAU (U revient) ; MIEL a un E, ANIS non ; SAUGE a un U, ORTIE non.
  const JAR_WORDS = ['ANIS', 'MENTHE', 'MIEL', 'ORTIE', 'SAUGE', 'SUREAU'];
  // Les étiquettes des bocaux, dans l'ordre de l'étagère (pas celui du carnet).
  const JAR_LABELS = ['SUREAU', 'MIEL', 'ORTIE', 'MENTHE', 'ANIS', 'SAUGE'];
  const SAFE_WORD = 'ROMARIN';
  const CIPHER_KEYS = 'AEGHILMNORSTU';
  const CIPHER_LOCK_MS = 2500;

  // data-glyph sert à allumer ensemble tous les symboles identiques quand on en touche un.
  function glyphSvg(letter, size) {
    return '<svg class="c7-glyph" data-glyph="' + letter + '" width="' + size + '" height="' + size + '" viewBox="-9 -9 18 18" aria-hidden="true">' +
      '<g stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + GLYPHS[letter] + '</g></svg>';
  }

  function glyphMarkup(letter, x, y, scale, color) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')" stroke="' + color + '" color="' + color + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + GLYPHS[letter] + '</g>';
  }

  const cipherRoom = {
    id: 'c7-symboles',
    goal: 'Tape le mot du coffre, écrit en symboles. Les bocaux portent les six noms du carnet en symboles, dans le désordre : reconnais-les.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Deux noms de chaque longueur : la longueur ne suffit pas. Regarde les deux bocaux de cinq symboles : ils finissent par le même symbole. Quelle lettre termine ORTIE et SAUGE ?',
      'Ce dernier symbole, c’est E. Le bocal de six symboles où E revient deux fois, c’est MENTHE ; l’autre, SUREAU. Le bocal de quatre symboles avec un E, c’est MIEL.',
    ],
    victory: 'ROMARIN ! Le coffre s’ouvre sur… dix ans de réserve de tisane. « Voilà pourquoi le Baron dort jusqu’à midi », souffle Pépite. Scotty en glisse un sachet dans sa botte. On ne sait jamais.',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300 });
      // Les six noms du carnet, en clair, l'un sous l'autre.
      function notebookLines() {
        let markup = '';
        JAR_WORDS.forEach((word, index) => {
          markup += '<text x="112" y="' + (112 + index * 14) + '" text-anchor="middle" font-size="10" font-family="Georgia" fill="#2a1a10">' + word + '</text>';
        });
        return markup;
      }
      // le bureau, le carnet de Grimoald et le coffre
      svgGroup(
        '<rect x="8" y="196" width="150" height="10" fill="#6b4226"/><rect x="8" y="196" width="150" height="2" fill="#9a6a3c"/>' +
        '<rect x="16" y="206" width="9" height="94" fill="#4a2e1a"/><rect x="141" y="206" width="9" height="94" fill="#4a2e1a"/>' +
        '<g transform="rotate(-3 80 150)"><rect x="18" y="96" width="126" height="98" fill="#e8dcbc"/>' +
        '<rect x="18" y="96" width="126" height="98" fill="none" stroke="#a08a5a" stroke-width="1"/>' +
        '<path d="M81 96 V194" stroke="#c8b890" stroke-width="1.5"/>' +
        '<text x="50" y="113" text-anchor="middle" font-size="9.5" font-family="Georgia" font-style="italic" fill="#5a2a1a">Tisane</text>' +
        '<text x="50" y="124" text-anchor="middle" font-size="9.5" font-family="Georgia" font-style="italic" fill="#5a2a1a">du Baron</text>' +
        '<path d="M30 130 h40" stroke="#a08a5a" stroke-width="0.8"/>' +
        notebookLines() +
        '<path d="M34 150 q8 -10 16 0 q8 10 16 0 M36 168 l10 6 l12 -14" stroke="#7a5a3a" stroke-width="1" fill="none"/></g>' +
        candleMarkup(146, 196, 14), svg);
      let safeGlyphs = '';
      SAFE_WORD.split('').forEach((letter, index) => {
        safeGlyphs += glyphMarkup(letter, 196 + index * 12, 222, 0.62, '#3a2410');
      });
      const safe = svgGroup(
        '<rect x="176" y="190" width="112" height="110" rx="6" fill="#3a3e4e" stroke="#1e2030" stroke-width="2"/>' +
        '<rect x="184" y="198" width="96" height="94" rx="4" fill="#4a4f62"/>' +
        '<rect x="184" y="198" width="96" height="3" fill="#6a7088"/>' +
        '<rect x="188" y="210" width="88" height="24" rx="3" fill="#e8dcbc"/>' + safeGlyphs +
        '<circle cx="232" cy="262" r="15" fill="#2a2d39" stroke="#8a90a8" stroke-width="2"/>' +
        '<path d="M232 250 V256 M232 268 V274 M220 262 H226 M238 262 H244" stroke="#8a90a8" stroke-width="2"/>' +
        '<circle cx="232" cy="262" r="4" fill="#c9a24a"/>' +
        '<rect x="180" y="300" width="12" height="4" fill="#1e2030"/><rect x="272" y="300" width="12" height="4" fill="#1e2030"/>', svg);
      // l'étagère des bocaux, étiquetés en symboles
      svgGroup('<rect x="6" y="80" width="288" height="6" fill="#5a3a22"/><rect x="6" y="80" width="288" height="1.5" fill="#8a5c34"/>', svg);
      JAR_LABELS.forEach((word, index) => {
        const x = 30 + index * 48;
        let label = '';
        word.split('').forEach((letter, position) => {
          const offset = (position - (word.length - 1) / 2) * 6.4;
          label += glyphMarkup(letter, x + offset, 60, 0.36, '#3a2410');
        });
        const jar = svgGroup(
          '<path d="M' + (x - 21) + ' 80 V44 Q' + (x - 21) + ' 38 ' + (x - 15) + ' 38 H' + (x + 15) + ' Q' + (x + 21) + ' 38 ' + (x + 21) + ' 44 V80 Z" fill="#6a5a48" stroke="#3a2e22" stroke-width="1"/>' +
          '<rect x="' + (x - 17) + '" y="30" width="34" height="9" rx="2" fill="#8a5a34"/>' +
          '<path d="M' + (x - 17) + ' 46 v26" stroke="#fff" stroke-width="1.6" opacity="0.15" stroke-linecap="round"/>' +
          '<rect x="' + (x - 20) + '" y="52" width="40" height="16" rx="2" fill="#e8dcbc"/>' + label, svg);
        tap(jar, () => Game.wiggle(jar, true));
      });
      tap(safe, () => Game.wiggle(safe));
      Game.drawCat(svg, 120, 352, 0.85);
      Game.drawMouse(svg, 152, 353, 1);
      drawLumignon(svg, 168, 160, 1).classList.add('c7-idle');

      // Le panneau : les étiquettes en grand, le mot du coffre, puis le clavier.
      const labelNote = Game.el('div', 'panel-note', 'Touche un symbole : il s’allume partout où il revient.');
      const labels = Game.el('div', 'c7-labels');
      const labelRows = JAR_LABELS.map((word, index) => {
        const row = Game.el('div', 'c7-label-row');
        row.appendChild(Game.el('span', 'c7-label-name', 'Bocal ' + (index + 1)));
        const glyphs = Game.el('span', 'c7-label-glyphs');
        glyphs.innerHTML = word.split('').map(letter => glyphSvg(letter, 20)).join('');
        row.appendChild(glyphs);
        labels.appendChild(row);
        return row;
      });
      const safeRow = Game.el('div', 'c7-label-row c7-safe-row');
      safeRow.appendChild(Game.el('span', 'c7-label-name', 'Coffre'));
      const safeGlyphRow = Game.el('span', 'c7-label-glyphs');
      safeGlyphRow.innerHTML = SAFE_WORD.split('').map(letter => glyphSvg(letter, 22)).join('');
      safeRow.appendChild(safeGlyphRow);
      labels.appendChild(safeRow);
      const slots = Game.el('div', 'c7-slots');
      const keyboard = Game.el('div', 'c7-keyboard');
      const eraseButton = Game.el('button', 'button secondary small', 'Effacer');
      api.panel.append(labelNote, labels, slots, keyboard, eraseButton);

      // Toucher un symbole allume tous les symboles identiques, sur les bocaux comme sur le coffre :
      // on voit d'un coup d'œil où il revient, sans rien noter. Le toucher encore l'éteint.
      let litLetter = '';
      labels.addEventListener('click', event => {
        const glyph = event.target.closest('.c7-glyph');
        if (glyph === null) return;
        const letter = glyph.dataset.glyph;
        litLetter = litLetter === letter ? '' : letter;
        for (const other of labels.querySelectorAll('.c7-glyph')) {
          other.classList.toggle('lit', other.dataset.glyph === litLetter);
        }
        Game.playSound('select');
      });

      let entered = '';
      let isLocked = false;

      function renderSlots() {
        slots.replaceChildren();
        for (let index = 0; index < SAFE_WORD.length; index += 1) {
          const isFilled = index < entered.length;
          slots.appendChild(Game.el('span', isFilled ? 'c7-slot filled' : 'c7-slot', isFilled ? entered[index] : ''));
        }
      }

      function typeLetter(letter) {
        if (api.isSolved() || isLocked || entered.length >= SAFE_WORD.length) return;
        entered += letter;
        renderSlots();
        if (entered.length < SAFE_WORD.length) return;
        if (entered === SAFE_WORD) {
          Game.playTone(660, 150);
          api.later(() => api.solve(), 600);
          return;
        }
        // Mauvais mot : le coffre tremble et le clavier reste bloqué un moment.
        isLocked = true;
        keyboard.classList.add('locked');
        api.shakeScene();
        Game.playSound('wrong');
        Game.wiggle(safe, true);
        Game.emote(svg, 232, 186, '🔒');
        api.later(() => {
          isLocked = false;
          keyboard.classList.remove('locked');
          entered = '';
          renderSlots();
        }, CIPHER_LOCK_MS);
      }

      for (const letter of CIPHER_KEYS) {
        const button = Game.el('button', 'c7-letter', letter);
        button.addEventListener('click', () => typeLetter(letter));
        keyboard.appendChild(button);
      }
      eraseButton.addEventListener('click', () => {
        if (isLocked) return;
        entered = entered.slice(0, -1);
        renderSlots();
      });
      renderSlots();

      return {
        showHint(level) {
          if (level !== 2) return;
          labelRows[JAR_LABELS.indexOf('ORTIE')].classList.add('hinted');
          labelRows[JAR_LABELS.indexOf('SAUGE')].classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : marmite surveillée ne bout jamais (astuce, moyen). Astuce d'interface : quitter le jeu un instant
     ------------------------------------------------------------------ */

  const AWAY_MS = 3000;

  Game.addItems('chateau', {
    chandelle: {
      name: 'Chandelle',
      icon: '<svg viewBox="0 0 40 40"><ellipse cx="20" cy="35" rx="11" ry="3" fill="#8a6a3a"/><rect x="15" y="14" width="10" height="21" rx="2" fill="#efe6cf"/><path d="M20 14 v-3" stroke="#3a2a1a" stroke-width="1.4"/><ellipse cx="20" cy="7" rx="3" ry="5" fill="#f2c14e"/><ellipse cx="20" cy="8" rx="1.4" ry="2.4" fill="#fff6d0"/></svg>',
    },
  });

  const watchedPotRoom = {
    id: 'c7-marmite',
    goal: 'Fais bouillir la potion du chaudron. Tu peux prendre des objets et t’en servir ; l’écriteau au-dessus du chaudron donne la clé.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Le feu sous le chaudron est éteint : trouve de quoi le rallumer. Puis relis l’écriteau. Et si plus personne ne regardait la marmite ?',
      'Prends la chandelle sur l’étagère de droite et utilise-la sur le foyer. Ensuite quitte le jeu au moins trois secondes (change d’application ou éteins l’écran), puis reviens.',
    ],
    victory: 'Pendant que personne ne regardait, la potion a bouilli à gros bouillons. La vapeur soulève la trappe du plafond : un passage ! Scotty jure qu’il n’a rien vu.',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300, shelves: [{ from: 12, to: 96, y: 150 }, { from: 204, to: 288, y: 150 }] });
      svgGroup(
        '<rect x="88" y="96" width="124" height="38" rx="3" fill="#6b4226" stroke="#3a2414" stroke-width="2"/>' +
        '<path d="M100 96 L112 70 M200 96 L188 70" stroke="#3a2414" stroke-width="1.5"/>' +
        '<text x="150" y="112" text-anchor="middle" font-size="10.5" font-family="Georgia" font-style="italic" fill="#f1e6d0">Marmite surveillée</text>' +
        '<text x="150" y="126" text-anchor="middle" font-size="10.5" font-family="Georgia" font-style="italic" fill="#f1e6d0">ne bout jamais.</text>', svg);
      const sign = svgGroup('<rect x="88" y="96" width="124" height="38" fill="transparent"/>', svg);
      const steam = svgGroup(
        '<path d="M126 196 q-10 -20 4 -36 q12 -14 0 -30 M150 190 q10 -24 -2 -44 q-10 -16 4 -32 M174 196 q10 -20 -4 -36 q-12 -14 0 -30" stroke="#e8f6ff" stroke-width="7" fill="none" opacity="0.55" stroke-linecap="round"/>', svg, 'c7-steam');
      // le gros chaudron, avec deux yeux qui dépassent de la potion
      const pot = svgGroup(
        '<circle class="glow-pulse" cx="150" cy="240" r="90" fill="url(#c7-green-glow)"/>' +
        '<path d="M108 300 l8 -14 M192 300 l-8 -14" stroke="#1a1a22" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M100 226 q-6 46 50 50 q56 -4 50 -50 Z" fill="#23222c"/>' +
        '<path d="M108 236 q4 26 30 32" stroke="#4a4858" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="150" cy="226" rx="54" ry="10" fill="#33323e"/>' +
        '<ellipse class="c7-pot-liquid" cx="150" cy="226" rx="47" ry="7" fill="#6fd64a"/>' +
        '<g class="c7-pot-eyes">' +
        '<ellipse cx="136" cy="220" rx="8" ry="9" fill="#f4fbe8" stroke="#3a6a2a" stroke-width="1"/><ellipse cx="164" cy="220" rx="8" ry="9" fill="#f4fbe8" stroke="#3a6a2a" stroke-width="1"/>' +
        '<circle class="c7-pupil" cx="136" cy="221" r="3.6" fill="#1a1a1a"/><circle class="c7-pupil" cx="164" cy="221" r="3.6" fill="#1a1a1a"/>' +
        '<path d="M126 211 q10 -5 20 0 M154 211 q10 -5 20 0" stroke="#3a6a2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '</g>' +
        '<ellipse class="c7-pot-liquid" cx="150" cy="229" rx="47" ry="4" fill="#6fd64a"/>', svg, 'c7-pot');
      // le foyer : des braises grises tant que le feu n'est pas rallumé
      const hearth = svgGroup(
        '<ellipse cx="150" cy="298" rx="30" ry="5" fill="#2a1a14"/>' +
        '<circle cx="138" cy="296" r="3" fill="#5a3a30"/><circle cx="150" cy="297" r="3.5" fill="#6a4a3a"/><circle cx="162" cy="296" r="3" fill="#5a3a30"/>' +
        '<path d="M130 299 l40 -4 M134 294 l32 5" stroke="#3a2418" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="112" y="270" width="76" height="34" fill="transparent"/>', svg);
      const fire = svgGroup(
        '<g class="flicker"><path d="M122 300 q8 -20 14 -6 q4 -16 12 -2 q6 -18 12 0 q6 -14 10 4 q4 -10 8 4 Z" fill="#ff8f2a"/>' +
        '<path d="M134 300 q5 -10 8 -2 q4 -9 7 0 q4 -8 6 2 Z" fill="#ffe27a"/></g>', svg, 'c7-fire out');
      const bellows = svgGroup(
        '<path d="M44 290 L82 276 L82 300 Z" fill="#8a5a34" stroke="#4a2e1a" stroke-width="1.5"/>' +
        '<path d="M50 288 q14 -6 30 -10 M52 294 q14 -4 28 -6" stroke="#5a3a22" stroke-width="1"/>' +
        '<path d="M82 288 L102 290" stroke="#5a5a62" stroke-width="3"/>' +
        '<path d="M44 290 l-14 -6 M44 292 l-14 6" stroke="#6b4226" stroke-width="3" stroke-linecap="round"/>', svg);
      const hourglass = svgGroup(
        '<path d="M236 132 h20 M236 150 h20" stroke="#8a6a3a" stroke-width="2.4"/>' +
        '<path d="M238 133 h16 l-8 8 l8 8 h-16 l8 -8 Z" fill="#e8dcc0" opacity="0.7"/><path d="M242 149 h8 l-4 -4 Z" fill="#d9b45a"/>' +
        '<rect x="228" y="124" width="36" height="34" fill="transparent"/>', svg, 'c7-hourglass');
      // la chandelle allumée, sur l'étagère de droite
      const candle = svgGroup(candleMarkup(272, 150, 14) + '<rect x="256" y="112" width="32" height="40" fill="transparent"/>', svg);
      const cat = Game.drawCat(svg, 248, 350, 0.9);
      Game.drawMouse(svg, 214, 352, 1);
      drawLumignon(svg, 60, 230, 1).classList.add('c7-idle');

      let awaySince = null;
      let isFireLit = false;
      let isBoiling = false;

      function boil() {
        if (isBoiling) return;
        isBoiling = true;
        pot.classList.add('boiling');
        steam.classList.add('visible');
        Game.playTone(330, 200);
        api.later(() => Game.playTone(440, 200), 200);
        api.later(() => Game.playTone(660, 300), 400);
        api.later(() => api.solve(), 1500);
      }

      function goAway() {
        if (awaySince === null) awaySince = Date.now();
      }

      function comeBack() {
        if (awaySince === null || isBoiling || api.isSolved()) return;
        const awayMs = Date.now() - awaySince;
        awaySince = null;
        if (!isFireLit) {
          // Sans feu, la potion n'a même pas tiédi : elle grelotte.
          replayClass(pot, 'blink');
          Game.emote(svg, 150, 196, '🥶');
          return;
        }
        if (awayMs >= AWAY_MS) {
          boil();
          return;
        }
        // Parti trop peu de temps : la potion a frémi puis s'est figée en te voyant revenir.
        replayClass(pot, 'blink');
        Game.emote(svg, 150, 196, '❗');
        api.toast('Presque ! Elle t’a vu revenir trop vite.');
      }

      api.listen(document, 'visibilitychange', () => {
        if (document.hidden) goAway();
        else comeBack();
      });
      api.listen(window, 'blur', goAway);
      api.listen(window, 'focus', comeBack);

      // Les yeux de la potion suivent le doigt (ou la souris).
      const pupils = pot.querySelectorAll('.c7-pupil');
      api.listen(svg, 'pointermove', event => {
        const point = Game.toSvgPoint(svg, event);
        pupils.forEach((pupil, index) => {
          const eyeX = index === 0 ? 136 : 164;
          const dx = clamp((point.x - eyeX) / 30, -1, 1) * 3.2;
          const dy = clamp((point.y - 220) / 40, -1, 1) * 3.4;
          pupil.setAttribute('cx', (eyeX + dx).toFixed(1));
          pupil.setAttribute('cy', (221 + dy).toFixed(1));
        });
      });

      // Tout ce qu'on touche ramène le regard de la potion vers toi : elle cligne et te fixe.
      function stareBack() {
        replayClass(pot, 'blink');
        Game.emote(svg, 150, 200, '👀');
      }

      function lightFire() {
        isFireLit = true;
        api.bag.remove('chandelle');
        fire.classList.remove('out');
        replayClass(fire, 'roaring');
        Game.playTone(180, 260);
        api.later(stareBack, 700);
      }

      tap(candle, () => {
        if (api.bag.has('chandelle') || isFireLit) return;
        api.bag.add('chandelle');
        candle.style.display = 'none';
      });
      tap(hearth, () => {
        if (isBoiling) return;
        if (isFireLit) {
          Game.wiggle(fire, true);
          api.later(stareBack, 300);
          return;
        }
        if (api.bag.selected() === 'chandelle') {
          lightFire();
          return;
        }
        Game.wiggle(hearth);
        Game.emote(svg, 150, 268, '🌑');
      });
      tap(pot, () => {
        if (isBoiling) return;
        stareBack();
      });
      tap(sign, () => Game.wiggle(sign, true));
      tap(bellows, () => {
        if (isBoiling) return;
        if (!isFireLit) {
          // Souffler sur des braises mortes : un nuage de cendre, rien de plus.
          Game.wiggle(bellows);
          Game.emote(svg, 120, 284, '💨');
          return;
        }
        replayClass(fire, 'roaring');
        Game.playTone(140, 220);
        api.later(stareBack, 400);
      });
      tap(hourglass, () => replayClass(hourglass, 'c7-flip'));
      tap(cat, () => {
        Game.wiggle(cat, true);
        stareBack();
      });

      return {
        showHint(level) {
          if (level === 1) {
            sign.classList.add('hinted');
            return;
          }
          if (isFireLit) return;
          if (api.bag.has('chandelle')) hearth.classList.add('hinted');
          else candle.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : la fiole à secouer (téléphone, moyen)
     ------------------------------------------------------------------ */

  const FIZZ_DECAY = 15;
  const FIZZ_PER_SWING = 4.5;
  const FIZZ_SHAKE_GAIN = 0.055;
  // Un aller ou un retour de la fiole compte s'il fait au moins cette largeur (unités du dessin).
  const FIZZ_SWING_WIDTH = 28;
  // La fiole se calme dès qu'on la laisse tranquille un instant (secondes).
  const FIZZ_QUIET_SECONDS = 0.35;

  const shakeRoom = {
    id: 'c7-secoue',
    goal: 'Fais pétiller la fiole jusqu’à remplir la jauge. Secoue le téléphone, ou garde le doigt sur la fiole et agite-la vite, sans t’arrêter.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'La jauge redescend dès que tu t’arrêtes, même une demi-seconde. Secoue fort et longtemps, comme pour mélanger une boisson.',
      'Sur l’écran : de grands allers-retours, d’un bord à l’autre de la fiole. Les petits gestes ne comptent pas.',
    ],
    victory: 'Pop ! Le bouchon saute jusqu’au crocodile empaillé. Une goutte de remontant, et Lumignon se rallume comme un lampion, tout fier, en faisant trois fois le tour du chapeau de Scotty.',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300, shelves: [{ from: 16, to: 110, y: 120 }, { from: 190, to: 284, y: 120 }] });
      // la table, le petit lit de Lumignon dans une boîte d'allumettes
      svgGroup(
        '<rect x="20" y="246" width="260" height="10" fill="#6b4226"/><rect x="20" y="246" width="260" height="2" fill="#9a6a3c"/>' +
        '<rect x="30" y="256" width="10" height="44" fill="#4a2e1a"/><rect x="260" y="256" width="10" height="44" fill="#4a2e1a"/>' +
        '<rect x="40" y="226" width="54" height="20" rx="2" fill="#c0392b"/><rect x="44" y="230" width="46" height="14" fill="#e9d3a8"/>' +
        '<ellipse cx="67" cy="232" rx="20" ry="5" fill="#9454c4"/><rect x="58" y="226" width="14" height="6" rx="3" fill="#f1e6d0"/>' +
        candleMarkup(262, 246, 18), svg);
      const lumignon = drawLumignon(svg, 66, 232, 1.1);
      lumignon.classList.add('c7-asleep');
      const zzz = svgGroup('<text x="80" y="210" font-size="12" font-family="Georgia" fill="#e8e2d0">z</text><text x="88" y="200" font-size="10" font-family="Georgia" fill="#e8e2d0">z</text>', svg, 'zzz');
      // la fiole de remontant
      const flask = svgGroup(
        '<g class="c7-flask-body">' +
        '<ellipse cx="160" cy="247" rx="28" ry="4" fill="#000" opacity="0.3"/>' +
        '<path d="M150 150 v26 l-26 50 q-4 20 16 20 h40 q20 0 16 -20 l-26 -50 v-26 Z" fill="#d8eef4" fill-opacity="0.15" stroke="#cfe6ee" stroke-opacity="0.8" stroke-width="1.6"/>' +
        '<path class="c7-tonic" d="M128 218 l-4 8 q-4 20 16 20 h40 q20 0 16 -20 l-4 -8 Z" fill="#8a7a9a"/>' +
        '<g class="c7-tonic-bubbles"></g>' +
        '<rect x="146" y="150" width="28" height="6" fill="#cfe6ee" opacity="0.4"/>' +
        '<rect class="c7-cork" x="149" y="138" width="22" height="14" rx="3" fill="#8a5a34" stroke="#5a3a22" stroke-width="1"/>' +
        '<rect x="134" y="196" width="52" height="16" rx="2" fill="#efe2c4"/>' +
        '<text x="160" y="207.5" text-anchor="middle" font-size="9" font-family="Georgia" fill="#5a2a1a">Remontant</text>' +
        '<path d="M140 184 l-8 18" stroke="#fff" stroke-width="2" opacity="0.35" stroke-linecap="round"/>' +
        '</g>' +
        '<rect x="112" y="132" width="96" height="120" fill="transparent"/>', svg, 'c7-flask tap');
      const tonic = flask.querySelector('.c7-tonic');
      const bubbleHolder = flask.querySelector('.c7-tonic-bubbles');
      const body = flask.querySelector('.c7-flask-body');
      const cork = flask.querySelector('.c7-cork');
      Game.drawCat(svg, 236, 352, 0.9);
      Game.drawMouse(svg, 200, 353, 1);

      const note = Game.el('div', 'panel-note', 'Secoue le téléphone. Sans capteur : garde le doigt sur la fiole et fais de grands allers-retours.');
      const progress = Game.el('div', 'progress c7-fizz-bar');
      const progressFill = Game.el('div', 'progress-fill');
      progress.appendChild(progressFill);
      api.panel.append(progress, note);
      Game.addSensorButton(api.panel, api.toast);

      let fizz = 0;
      let quietTime = 0;
      let isDone = false;
      let drag = null;
      let lastMagnitude = null;
      const bubbles = [];
      for (let index = 0; index < 14; index += 1) {
        const bubble = Game.svgEl('circle', { cx: 134 + api.random() * 52, cy: 230 + api.random() * 12, r: 1 + api.random() * 2, fill: '#fff', opacity: 0 });
        bubbleHolder.appendChild(bubble);
        bubbles.push({ element: bubble, speed: 8 + api.random() * 16, baseX: Number(bubble.getAttribute('cx')) });
      }

      function addFizz(amount) {
        if (isDone || api.isSolved()) return;
        fizz = clamp(fizz + amount, 0, 100);
        quietTime = 0;
        if (fizz >= 100) finish();
      }

      function finish() {
        isDone = true;
        cork.classList.add('popped');
        Game.playTone(880, 120);
        api.later(() => {
          Game.moveCat(lumignon, 66, 222, 300);
          lumignon.classList.remove('c7-asleep');
          lumignon.classList.add('c7-awake');
          zzz.remove();
          Game.playTone(1180, 200);
        }, 900);
        api.later(() => api.solve(), 1900);
      }

      // Secousses du téléphone : chaque à-coup un peu franc fait pétiller la fiole.
      api.listen(window, 'devicemotion', event => {
        const acceleration = event.accelerationIncludingGravity;
        if (!acceleration || acceleration.x === null) return;
        const magnitude = Math.sqrt(acceleration.x ** 2 + acceleration.y ** 2 + acceleration.z ** 2);
        if (lastMagnitude !== null) {
          const jolt = Math.abs(magnitude - lastMagnitude);
          if (jolt > 8) {
            addFizz((jolt - 8) * FIZZ_SHAKE_GAIN);
            replayClass(body, 'c7-jiggle');
          }
        }
        lastMagnitude = magnitude;
      });

      // Sans capteur : on attrape la fiole et on l'agite. Chaque aller ou retour bien ample compte.
      flask.addEventListener('pointerdown', event => {
        if (isDone) return;
        event.preventDefault();
        Game.capturePointer(flask, event);
        const point = Game.toSvgPoint(svg, event);
        drag = { startX: point.x, lastX: point.x, turnX: point.x, direction: 0 };
      });
      flask.addEventListener('pointermove', event => {
        if (drag === null) return;
        const point = Game.toSvgPoint(svg, event);
        const offset = clamp(point.x - drag.startX, -60, 60);
        body.style.transform = 'translate(' + offset + 'px, 0) rotate(' + (offset / 4) + 'deg)';
        const step = point.x - drag.lastX;
        if (Math.abs(step) > 0.5) {
          const direction = step > 0 ? 1 : -1;
          if (direction !== drag.direction) {
            if (Math.abs(drag.lastX - drag.turnX) > FIZZ_SWING_WIDTH) addFizz(FIZZ_PER_SWING);
            drag.turnX = drag.lastX;
            drag.direction = direction;
          }
        }
        drag.lastX = point.x;
      });
      function release() {
        if (drag === null) return;
        if (Math.abs(drag.lastX - drag.turnX) > FIZZ_SWING_WIDTH) addFizz(FIZZ_PER_SWING);
        drag = null;
        body.style.transform = '';
      }
      flask.addEventListener('pointerup', release);
      flask.addEventListener('pointercancel', release);

      api.onFrame(elapsed => {
        quietTime += elapsed;
        if (!isDone && quietTime > FIZZ_QUIET_SECONDS) fizz = Math.max(0, fizz - FIZZ_DECAY * elapsed);
        progressFill.style.width = fizz.toFixed(1) + '%';
        const level = fizz / 100;
        tonic.setAttribute('fill', level > 0.98 ? '#f2c84b' : 'rgb(' + Math.round(138 + level * 104) + ',' + Math.round(122 + level * 78) + ',' + Math.round(154 - level * 80) + ')');
        bubbles.forEach((bubble, index) => {
          const isShown = index < level * bubbles.length;
          let y = Number(bubble.element.getAttribute('cy')) - bubble.speed * elapsed * (0.5 + level);
          if (y < 214) y = 244;
          bubble.element.setAttribute('cy', y.toFixed(1));
          bubble.element.setAttribute('opacity', isShown ? '0.85' : '0');
        });
      });

      return {
        showHint(level) {
          if (level === 2) flask.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : les constellations d'un seul trait (logique, difficile)
     ------------------------------------------------------------------ */

  // Coordonnées dans la carte du ciel (disque centré en 150, 150). Trois constellations, de plus en plus grandes.
  // Chance de réussir en marchant au hasard depuis une bonne étoile de départ (calculée par ordinateur) :
  // le Crapaud savant 1 sur 4, le Chat botté 13 sur 100, le Grand Hibou 9 sur 100. Il n'y a chaque fois que deux étoiles de départ.
  // Les deux dernières sont tracées sur un réseau en triangles : deux traits ne se croisent jamais.
  const CONSTELLATIONS = [
    {
      name: 'Le Crapaud savant',
      stars: [[70, 70], [150, 45], [230, 70], [45, 150], [118, 118], [182, 118], [255, 150], [88, 205], [150, 178], [212, 205], [150, 255]],
      lines: [[4, 8], [5, 9], [7, 8], [7, 10], [2, 6], [3, 4], [4, 7], [0, 4], [0, 3], [5, 8], [5, 6], [1, 2], [8, 9], [1, 5]],
    },
    {
      name: 'Le Chat botté',
      stars: [[98, 60], [150, 60], [202, 60], [72, 105], [124, 105], [176, 105], [98, 150], [150, 150], [72, 195], [124, 195], [176, 195], [98, 240], [150, 240], [202, 240]],
      lines: [[11, 12], [9, 12], [8, 9], [6, 8], [3, 6], [3, 4], [1, 4], [1, 5], [2, 5], [1, 2], [0, 1], [0, 4], [4, 6], [6, 9], [7, 9], [7, 10], [10, 12], [12, 13]],
    },
    {
      name: 'Le Grand Hibou',
      stars: [[98, 60], [150, 60], [72, 105], [124, 105], [176, 105], [228, 105], [46, 150], [98, 150], [202, 150], [254, 150], [72, 195], [124, 195], [176, 195], [228, 195], [98, 240], [150, 240], [202, 240]],
      lines: [[0, 3], [2, 3], [2, 7], [6, 7], [6, 10], [10, 14], [11, 14], [11, 15], [15, 16], [12, 16], [8, 12], [4, 8], [4, 5], [5, 9], [8, 9], [8, 13], [12, 13], [11, 12], [10, 11], [7, 10], [3, 7], [1, 3]],
    },
  ];

  // Peut-on finir la constellation depuis l'étoile at avec les traits encore libres ?
  function canFinishTrail(lines, used, at, remaining) {
    if (remaining === 0) return true;
    for (let index = 0; index < lines.length; index += 1) {
      if (used[index]) continue;
      const line = lines[index];
      if (line[0] !== at && line[1] !== at) continue;
      used[index] = true;
      const other = line[0] === at ? line[1] : line[0];
      const isPossible = canFinishTrail(lines, used, other, remaining - 1);
      used[index] = false;
      if (isPossible) return true;
    }
    return false;
  }

  const starRoom = {
    id: 'c7-etoiles',
    goal: 'Touche les étoiles l’une après l’autre pour repasser sur tous les pointillés d’un seul tracé, sans reprendre un trait. Trois constellations.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Compte les traits qui partent de chaque étoile. Seules deux étoiles en ont un nombre impair : le tracé commence par l’une et finit par l’autre.',
      'Ne prends jamais le dernier trait qui relie une partie du ciel encore à tracer au reste : tu ne pourrais plus y revenir.',
    ],
    victory: 'Les trois constellations brillent d’un seul trait. Dans l’oculaire, Scotty aperçoit la tour de l’horloge, toute proche. Grimoald, lui, regarde toujours dans le mauvais bout de sa lunette.',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 304, isWindowShown: false });
      svgGroup(
        '<defs><radialGradient id="c7-sky-disc" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#2a3170"/><stop offset="1" stop-color="#0c0f2e"/></radialGradient></defs>' +
        '<circle cx="150" cy="150" r="140" fill="#3a2a1a" stroke="#1e140c" stroke-width="3"/>' +
        '<circle cx="150" cy="150" r="133" fill="url(#c7-sky-disc)"/>' +
        '<circle cx="150" cy="150" r="133" fill="none" stroke="#c9a24a" stroke-width="2"/>' +
        '<circle cx="150" cy="150" r="126" fill="none" stroke="#c9a24a" stroke-width="0.6" stroke-dasharray="2 4"/>', svg);
      let dust = '';
      const dustRandom = Game.createRandom(5);
      for (let index = 0; index < 50; index += 1) {
        const angle = dustRandom() * Math.PI * 2;
        const radius = Math.sqrt(dustRandom()) * 125;
        dust += '<circle cx="' + (150 + Math.cos(angle) * radius).toFixed(1) + '" cy="' + (150 + Math.sin(angle) * radius).toFixed(1) + '" r="' + (0.4 + dustRandom() * 0.7).toFixed(2) + '" fill="#fff" opacity="' + (0.25 + dustRandom() * 0.4).toFixed(2) + '"/>';
      }
      svgGroup(dust, svg);
      const chartLayer = svgGroup('', svg);
      // la lunette de Grimoald
      svgGroup(
        '<path d="M262 300 l14 -40 M262 300 l-8 -36" stroke="#4a2e1a" stroke-width="4" stroke-linecap="round"/>' +
        '<g transform="rotate(-34 270 262)"><rect x="230" y="254" width="70" height="16" rx="4" fill="#c9a24a" stroke="#7a5a1a" stroke-width="1"/>' +
        '<rect x="222" y="256" width="10" height="12" rx="2" fill="#8a6a2a"/><rect x="296" y="251" width="10" height="22" rx="3" fill="#7a5a1a"/>' +
        '<rect x="252" y="254" width="4" height="16" fill="#7a5a1a"/></g>', svg);
      Game.drawCat(svg, 34, 352, 0.75);
      Game.drawMouse(svg, 66, 353, 1);
      drawLumignon(svg, 252, 328, 1).classList.add('c7-idle');

      const title = Game.el('div', 'duel-status');
      const stats = Game.el('div', 'stats');
      const row = Game.el('div', 'row');
      const undoButton = Game.el('button', 'button secondary small', 'Annuler');
      const resetButton = Game.el('button', 'button secondary small', 'Recommencer');
      row.append(undoButton, resetButton);
      api.panel.append(title, stats, row);

      let chartIndex = 0;
      let chart = CONSTELLATIONS[0];
      let used = [];
      let path = [];
      let usedOrder = [];
      let starElements = [];
      let lineElements = [];
      let isLocked = false;
      let isDragging = false;
      let isHintShown = false;

      function buildChart() {
        chartLayer.replaceChildren();
        lineElements = chart.lines.map(line => {
          const from = chart.stars[line[0]];
          const to = chart.stars[line[1]];
          return svgGroup(
            '<line class="c7-guide" x1="' + from[0] + '" y1="' + from[1] + '" x2="' + to[0] + '" y2="' + to[1] + '"/>' +
            '<line class="c7-trace" x1="' + from[0] + '" y1="' + from[1] + '" x2="' + to[0] + '" y2="' + to[1] + '"/>', chartLayer, 'c7-line');
        });
        starElements = chart.stars.map((star, index) => {
          const element = svgGroup(
            '<circle cx="' + star[0] + '" cy="' + star[1] + '" r="16" fill="transparent"/>' +
            '<circle class="c7-star-glow" cx="' + star[0] + '" cy="' + star[1] + '" r="9" fill="#fff6c8" opacity="0.25"/>' +
            '<path d="M' + star[0] + ' ' + (star[1] - 6) + ' L' + (star[0] + 1.6) + ' ' + (star[1] - 1.6) + ' L' + (star[0] + 6) + ' ' + star[1] + ' L' + (star[0] + 1.6) + ' ' + (star[1] + 1.6) +
            ' L' + star[0] + ' ' + (star[1] + 6) + ' L' + (star[0] - 1.6) + ' ' + (star[1] + 1.6) + ' L' + (star[0] - 6) + ' ' + star[1] + ' L' + (star[0] - 1.6) + ' ' + (star[1] - 1.6) + ' Z" fill="#fff6c8"/>', chartLayer, 'c7-star');
          element.classList.add('tap');
          element.addEventListener('pointerdown', event => {
            event.preventDefault();
            isDragging = true;
            visit(index, false);
          });
          return element;
        });
      }

      function startChart(index) {
        chartIndex = index;
        chart = CONSTELLATIONS[index];
        buildChart();
        clearTrail();
      }

      function clearTrail() {
        used = new Array(chart.lines.length).fill(false);
        usedOrder = [];
        path = [];
        isLocked = false;
        render();
      }

      function render() {
        title.textContent = chart.name + ' (' + (chartIndex + 1) + ' sur ' + CONSTELLATIONS.length + ')';
        stats.textContent = 'Traits : ' + usedOrder.length + ' / ' + chart.lines.length;
        lineElements.forEach((element, index) => element.classList.toggle('drawn', used[index]));
        starElements.forEach((element, index) => {
          element.classList.toggle('current', path.length > 0 && path[path.length - 1] === index);
          element.classList.remove('hinted');
        });
        if (isHintShown) showNextStar();
      }

      function lineBetween(a, b) {
        return chart.lines.findIndex(line => (line[0] === a && line[1] === b) || (line[0] === b && line[1] === a));
      }

      function visit(star, isFromDrag) {
        if (isLocked || api.isSolved()) return;
        if (path.length === 0) {
          path.push(star);
          Game.playTone(520, 80);
          render();
          return;
        }
        const last = path[path.length - 1];
        if (star === last) return;
        const lineIndex = lineBetween(last, star);
        // Pas de trait libre vers cette étoile : elle frétille (seulement sur un toucher, pas en glissant au-dessus).
        if (lineIndex < 0 || used[lineIndex]) {
          if (!isFromDrag) Game.wiggle(starElements[star]);
          return;
        }
        used[lineIndex] = true;
        usedOrder.push(lineIndex);
        path.push(star);
        Game.playTone(560 + usedOrder.length * 30, 80);
        render();
        checkEnd(star);
      }

      function checkEnd(star) {
        if (usedOrder.length === chart.lines.length) {
          isLocked = true;
          isDragging = false;
          chartLayer.classList.add('complete');
          if (chartIndex + 1 < CONSTELLATIONS.length) {
            Game.emote(svg, 150, 40, '✨');
            Game.playSound('pick');
            api.later(() => {
              chartLayer.classList.remove('complete');
              startChart(chartIndex + 1);
            }, 1800);
          } else {
            api.later(() => api.solve(), 1200);
          }
          return;
        }
        const isStuck = chart.lines.every((line, index) => used[index] || (line[0] !== star && line[1] !== star));
        // Coincé : il reste des traits mais aucun ne part d'ici. Le ciel tremble et tout s'efface.
        if (isStuck) {
          isLocked = true;
          isDragging = false;
          api.shakeScene();
          Game.playSound('wrong');
          Game.emote(svg, chart.stars[star][0], chart.stars[star][1] - 14, '💫');
          api.later(() => clearTrail(), 1400);
        }
      }

      // Glisser le doigt d'étoile en étoile trace aussi.
      api.listen(svg, 'pointermove', event => {
        if (!isDragging) return;
        const point = Game.toSvgPoint(svg, event);
        chart.stars.forEach((star, index) => {
          if (Math.hypot(point.x - star[0], point.y - star[1]) < 13) visit(index, true);
        });
      });
      api.listen(window, 'pointerup', () => {
        isDragging = false;
      });

      undoButton.addEventListener('click', () => {
        if (isLocked) return;
        if (usedOrder.length === 0) {
          path = [];
          render();
          return;
        }
        used[usedOrder.pop()] = false;
        path.pop();
        render();
      });
      resetButton.addEventListener('click', () => {
        if (isLocked) return;
        clearTrail();
      });

      // Pour l'indice : une étoile de départ possible, ou la prochaine étoile qui garde le tracé faisable.
      function showNextStar() {
        if (path.length === 0) {
          const degrees = chart.stars.map((star, index) => chart.lines.filter(line => line[0] === index || line[1] === index).length);
          const start = degrees.findIndex(degree => degree % 2 === 1);
          starElements[start].classList.add('hinted');
          return 'Commence par l’étoile qui brille.';
        }
        const last = path[path.length - 1];
        const remaining = chart.lines.length - usedOrder.length;
        for (let index = 0; index < chart.lines.length; index += 1) {
          const line = chart.lines[index];
          if (used[index] || (line[0] !== last && line[1] !== last)) continue;
          used[index] = true;
          const other = line[0] === last ? line[1] : line[0];
          const isPossible = canFinishTrail(chart.lines, used, other, remaining - 1);
          used[index] = false;
          if (isPossible) {
            starElements[other].classList.add('hinted');
            return 'Continue vers l’étoile qui brille.';
          }
        }
        return 'Ce début ne mène nulle part : recommence depuis une étoile d’où partent un nombre impair de traits.';
      }

      startChart(0);

      return {
        showHint(level) {
          if (level !== 2) return '';
          isHintShown = true;
          return showNextStar();
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : l’alambic (mini-jeu, difficile)
     ------------------------------------------------------------------ */

  // Quatre étapes de distillation, chacune avec sa zone de température (sur 100), de plus en plus étroite.
  const STILL_STEPS = [
    { low: 30, high: 45, label: 'Étape 1 sur 4 : chauffer doucement' },
    { low: 64, high: 78, label: 'Étape 2 sur 4 : à gros bouillons' },
    { low: 42, high: 55, label: 'Étape 3 sur 4 : laisser frémir' },
    { low: 72, high: 84, label: 'Étape 4 sur 4 : coup de feu final' },
  ];
  const STILL_SECONDS_PER_STEP = 5;
  // Au-dessus, l'alambic déborde : l'étape en cours est perdue.
  const STILL_OVERFLOW = 92;
  const STILL_TOP = 60;
  const STILL_BOTTOM = 262;

  const stillRoom = {
    id: 'c7-alambic',
    goal: 'Remplis le flacon : l’élixir ne coule que si le mercure est dans la zone verte. Garde le bouton appuyé pour chauffer, relâche pour refroidir.',
    type: 'minijeu',
    difficulty: 3,
    hints: [
      'Souffle par petites touches : le feu met un instant à réagir, et la chaleur continue de monter quand tu relâches. Tout en haut, l’alambic déborde et l’étape recommence.',
      'Relâche un peu avant d’atteindre le haut de la zone verte. Quand le vent 🌬️ souffle, rappuie aussitôt : il refroidit d’un coup.',
    ],
    victory: 'Goutte après goutte, le flacon d’élixir se remplit et brille comme un rayon de soleil. Grimoald, qui rentre de sa sieste, renifle l’air : « Qui a touché à mon alambic ? »',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300, shelves: [{ from: 12, to: 120, y: 56 }] });
      svgGroup(
        // le fourneau de briques
        '<rect x="30" y="226" width="86" height="74" rx="4" fill="#7a3a2a" stroke="#3a1a12" stroke-width="2"/>' +
        '<path d="M30 244 H116 M30 262 H116 M30 280 H116 M52 226 V244 M84 226 V244 M40 244 V262 M72 244 V262 M104 244 V262 M52 262 V280 M84 262 V280" stroke="#4a2218" stroke-width="1"/>' +
        '<path d="M52 300 V276 Q73 256 94 276 V300 Z" fill="#1a0c08"/>' +
        // la cornue de cuivre et le serpentin
        '<circle cx="73" cy="200" r="30" fill="#c9783a" stroke="#7a4220" stroke-width="2"/>' +
        '<path d="M58 186 a20 20 0 0 1 14 -10" stroke="#f2b27a" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8"/>' +
        '<path d="M90 178 Q130 120 176 132 L182 138" stroke="#c9783a" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<path d="M90 178 Q130 120 176 132" stroke="#f2b27a" stroke-width="1.5" fill="none" opacity="0.7"/>' +
        '<rect x="168" y="136" width="44" height="80" rx="6" fill="#5a6a78" stroke="#2a3440" stroke-width="2"/>' +
        '<path d="M172 146 q18 6 36 0 M172 160 q18 6 36 0 M172 174 q18 6 36 0 M172 188 q18 6 36 0 M172 202 q18 6 36 0" stroke="#c9783a" stroke-width="3" fill="none"/>' +
        '<path d="M190 216 V236" stroke="#c9783a" stroke-width="4"/>' +
        '<rect x="160" y="300" width="60" height="4" fill="#1a1008"/>', svg);
      const fire = svgGroup(
        '<g class="c7-still-fire"><path d="M56 300 q6 -22 12 -6 q4 -20 10 -2 q6 -18 10 2 q4 -10 6 6 Z" fill="#ff8f2a"/>' +
        '<path d="M64 300 q4 -12 7 -2 q4 -10 6 0 q4 -6 5 2 Z" fill="#ffe27a"/></g>', svg);
      const fireShape = fire.querySelector('.c7-still-fire');
      // le flacon qui reçoit l'élixir
      svgGroup(
        '<path d="M182 238 v10 l-18 40 q-2 12 10 12 h32 q12 0 10 -12 l-18 -40 v-10 Z" fill="#d8eef4" fill-opacity="0.12" stroke="#cfe6ee" stroke-opacity="0.8" stroke-width="1.4"/>' +
        '<clipPath id="c7-flask-clip"><path d="M182 238 v10 l-18 40 q-2 12 10 12 h32 q12 0 10 -12 l-18 -40 v-10 Z"/></clipPath>', svg);
      const elixir = svgGroup('<rect class="c7-elixir" x="160" y="300" width="60" height="0" fill="#f2c84b" clip-path="url(#c7-flask-clip)"/>', svg).querySelector('.c7-elixir');
      const drop = svgGroup('<ellipse cx="190" cy="240" rx="2" ry="3" fill="#f2c84b"/>', svg, 'c7-drop');
      // le thermomètre
      const thermo = svgGroup(
        '<rect x="246" y="52" width="34" height="222" rx="8" fill="#2c2f47" stroke="#11131f" stroke-width="2"/>' +
        '<rect class="c7-band" x="252" y="100" width="22" height="40" fill="#4fae5a" opacity="0.55"/>' +
        '<rect x="259" y="' + STILL_TOP + '" width="8" height="' + (STILL_BOTTOM - STILL_TOP) + '" rx="4" fill="#d8eef4" opacity="0.25"/>' +
        '<rect class="c7-mercury" x="259" y="200" width="8" height="62" rx="4" fill="#e0483e"/>' +
        '<circle cx="263" cy="266" r="8" fill="#e0483e"/>' +
        '<path d="M252 80 h6 M252 120 h6 M252 160 h6 M252 200 h6 M252 240 h6" stroke="#9d9ab3" stroke-width="1"/>', svg);
      const band = thermo.querySelector('.c7-band');
      const mercury = thermo.querySelector('.c7-mercury');
      Game.drawCat(svg, 136, 352, 0.85);
      Game.drawMouse(svg, 240, 353, 1);
      drawLumignon(svg, 128, 250, 1).classList.add('c7-idle');

      const status = Game.el('div', 'duel-status');
      const progress = Game.el('div', 'progress');
      const progressFill = Game.el('div', 'progress-fill');
      progress.appendChild(progressFill);
      const bellows = Game.el('button', 'hold-button', 'Souffler sur le feu (garde appuyé)');
      api.panel.append(status, progress, bellows);

      let temperature = 20;
      let velocity = 0;
      let flame = 0;
      let fill = 0;
      let isHolding = false;
      let hasStarted = false;
      let gustTimer = 5;
      let isDone = false;

      function stepIndex() {
        return Math.min(STILL_STEPS.length - 1, Math.floor(fill * STILL_STEPS.length));
      }

      function setHolding(isPressed) {
        isHolding = isPressed;
        bellows.classList.toggle('pressed', isPressed);
        if (isPressed) hasStarted = true;
      }
      bellows.addEventListener('pointerdown', event => {
        event.preventDefault();
        Game.capturePointer(bellows, event);
        setHolding(true);
      });
      bellows.addEventListener('pointerup', () => setHolding(false));
      bellows.addEventListener('pointercancel', () => setHolding(false));
      bellows.addEventListener('lostpointercapture', () => setHolding(false));

      function toY(value) {
        return STILL_BOTTOM - (value / 100) * (STILL_BOTTOM - STILL_TOP);
      }

      api.onFrame(elapsed => {
        if (isDone) return;
        const step = STILL_STEPS[stepIndex()];
        flame += ((isHolding ? 1 : 0) - flame) * Math.min(1, elapsed * 3);
        if (hasStarted) {
          const push = flame * 72 - 26 - temperature * 0.12;
          velocity += (push - velocity) * Math.min(1, elapsed * 2.2);
          temperature = clamp(temperature + velocity * elapsed, 0, 100);
          gustTimer -= elapsed;
          if (gustTimer <= 0) {
            gustTimer = 4 + api.random() * 3;
            velocity -= 28;
            // Le courant d'air froid se voit : un souffle sur le fourneau, le feu qui se couche.
            Game.emote(svg, 150, 112, '🌬️');
            Game.wiggle(fire, true);
          }
          const isInBand = temperature >= step.low && temperature <= step.high;
          if (isInBand) {
            fill = Math.min(1, fill + elapsed / (STILL_SECONDS_PER_STEP * STILL_STEPS.length));
            drop.classList.add('dripping');
          } else {
            drop.classList.remove('dripping');
          }
          if (temperature > STILL_OVERFLOW) {
            // Débordement : l'élixir de l'étape en cours est perdu.
            const stepStart = stepIndex() / STILL_STEPS.length;
            fill = stepStart;
            temperature = 62;
            velocity = -10;
            api.shakeScene();
            Game.playSound('wrong');
            Game.emote(svg, 190, 228, '💦');
          }
          if (fill >= 1) {
            isDone = true;
            drop.classList.remove('dripping');
            setHolding(false);
            api.later(() => api.solve(), 900);
          }
        }
        fireShape.setAttribute('transform', 'translate(73 300) scale(' + (0.6 + flame * 0.9).toFixed(2) + ') translate(-73 -300)');
        const shownStep = STILL_STEPS[stepIndex()];
        band.setAttribute('y', toY(shownStep.high).toFixed(1));
        band.setAttribute('height', (toY(shownStep.low) - toY(shownStep.high)).toFixed(1));
        const mercuryY = toY(temperature);
        mercury.setAttribute('y', mercuryY.toFixed(1));
        mercury.setAttribute('height', (STILL_BOTTOM - mercuryY + 4).toFixed(1));
        elixir.setAttribute('y', (300 - fill * 52).toFixed(1));
        elixir.setAttribute('height', (fill * 52).toFixed(1));
        progressFill.style.width = (fill * 100).toFixed(1) + '%';
        status.textContent = hasStarted ? shownStep.label : 'Appuie pour allumer le feu';
      });

      return {
        showHint(level) {
          if (level === 2) bellows.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : la recette secrète (logique, difficile)
     ------------------------------------------------------------------ */

  // Quatre ingrédients différents parmi huit (1 680 recettes possibles). Le chaudron répond pour chaque place,
  // comme au jeu du mot à deviner : bulle dorée = bon ingrédient à la bonne place, bulle argentée = ingrédient
  // de la recette mais à une autre place, pas de bulle = pas dans la recette. Tout se lit sur la ligne de l'essai
  // et sur les boutons d'ingrédients (éteints, argentés ou dorés) : rien à noter.
  // Vérifié par ordinateur (script jetable, 2026-12-29) : en goûtant toujours une recette qui colle avec tout ce
  // qu'on a vu, on trouve en trois ou quatre essais, cinq pour 7 recettes sur 100, jamais plus. On en laisse cinq :
  // un essai qui ne tient pas compte des bulles déjà vues se paie.
  const INGREDIENTS = [
    { name: 'Champignon', icon: '<path d="M-8 1 Q-8 -8 0 -8 Q8 -8 8 1 Z" fill="#d2453a"/><circle cx="-3" cy="-4" r="1.6" fill="#fff"/><circle cx="3" cy="-2" r="1.3" fill="#fff"/><rect x="-2.5" y="1" width="5" height="7" rx="2" fill="#efe2c4"/>' },
    { name: 'Plume de corbeau', icon: '<path d="M-7 8 Q-4 -6 7 -8 Q3 4 -7 8 Z" fill="#3a3a48"/><path d="M-7 8 L7 -8" stroke="#8a8aa0" stroke-width="1"/>' },
    { name: 'Lavande', icon: '<path d="M0 8 V-2" stroke="#4f8a45" stroke-width="1.6"/><ellipse cx="0" cy="-6" rx="2.6" ry="2" fill="#9454c4"/><ellipse cx="-2.4" cy="-2.5" rx="2.4" ry="1.8" fill="#9454c4"/><ellipse cx="2.4" cy="-2.5" rx="2.4" ry="1.8" fill="#9454c4"/><ellipse cx="0" cy="0.5" rx="2.2" ry="1.7" fill="#b27ad8"/>' },
    { name: 'Écaille de dragon', icon: '<path d="M0 -8 L7 -2 L4 7 H-4 L-7 -2 Z" fill="#4fae5a" stroke="#2c6a34" stroke-width="1"/><path d="M0 -5 V5 M-4 -1 L0 3 L4 -1" stroke="#2c6a34" stroke-width="0.8" fill="none"/>' },
    { name: 'Poudre d’étoile', icon: '<path d="M0 -8 L2.2 -2.4 L8 -2.4 L3.4 1.2 L5 7 L0 3.6 L-5 7 L-3.4 1.2 L-8 -2.4 L-2.2 -2.4 Z" fill="#f2c84b" stroke="#b8902a" stroke-width="0.8"/>' },
    { name: 'Goutte de rosée', icon: '<path d="M0 -8 Q7 2 5 5 Q2 9 0 9 Q-2 9 -5 5 Q-7 2 0 -8 Z" fill="#3a86c8"/><path d="M-2 0 q0 3 2 4" stroke="#fff" stroke-width="1" fill="none" opacity="0.7"/>' },
    { name: 'Racine de mandragore', icon: '<path d="M-3 -6 h6 l-1 5 q4 5 1 11 l-2 -4 l-1 5 l-1 -5 l-2 4 q-3 -6 1 -11 Z" fill="#a8754a" stroke="#6a4424" stroke-width="0.8"/><path d="M-1 -6 q-4 -4 -5 -2 M1 -6 q4 -4 5 -2 M0 -6 v-3" stroke="#4f8a45" stroke-width="1.5" fill="none" stroke-linecap="round"/>' },
    { name: 'Pétale de rose', icon: '<path d="M0 -8 Q8 -6 6 2 Q4 8 0 8 Q-4 8 -6 2 Q-8 -6 0 -8 Z" fill="#e8609c" stroke="#a83a6a" stroke-width="0.8"/><path d="M0 -5 Q2 1 0 6" stroke="#a83a6a" stroke-width="1" fill="none"/>' },
  ];
  const RECIPE_LENGTH = 4;
  const RECIPE_TRIES = 5;

  function ingredientSvg(index, size) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="-10 -10 20 20" aria-hidden="true">' + INGREDIENTS[index].icon + '</svg>';
  }

  // La réponse du chaudron, place par place : 'gold', 'silver' ou 'none'.
  function markRecipe(guess, secret) {
    const marks = [];
    for (let index = 0; index < RECIPE_LENGTH; index += 1) {
      if (guess[index] === secret[index]) marks.push('gold');
      else if (secret.includes(guess[index])) marks.push('silver');
      else marks.push('none');
    }
    return marks;
  }

  const BUBBLE_COLORS = { gold: '#f2c14e', silver: '#d8dce6' };

  const recipeRoom = {
    id: 'c7-recette',
    goal: 'Trouve la recette en 5 essais : 4 ingrédients différents parmi 8, dans l’ordre. Doré : bonne place ; argenté : ailleurs ; éteint : absent.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Avec deux premiers essais sans ingrédient commun, tu sais déjà lesquels sont dans la recette. Les boutons d’ingrédients gardent la couleur de ce que tu as appris.',
      'Garde chaque ingrédient doré à sa place. Un ingrédient argenté ne va jamais à une place où il a déjà été goûté.',
    ],
    victory: 'Le chaudron vire au rose et chante une petite note : c’est la recette de la tisane-qui-endort ! Scotty la recopie soigneusement… en remplaçant la lavande par du piment. Le Baron risque d’avoir des réveils très matinaux.',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300, shelves: [{ from: 160, to: 290, y: 150 }] });
      // Grimoald ronfle dans son fauteuil
      svgGroup(
        '<path d="M10 300 V196 Q10 176 30 176 H86 Q106 176 106 196 V300 Z" fill="#7a2e3a" stroke="#3a141c" stroke-width="2"/>' +
        '<rect x="4" y="232" width="20" height="50" rx="8" fill="#8e3a46"/><rect x="92" y="232" width="20" height="50" rx="8" fill="#8e3a46"/>' +
        '<rect x="18" y="262" width="80" height="26" rx="6" fill="#8e3a46"/>', svg);
      const grimoald = drawFigure(svg, GRIMOALD_MARKUP, 58, 286, 0.9, 'figure');
      grimoald.classList.add('c7-snoring');
      svgGroup('<text x="84" y="190" font-size="13" font-family="Georgia" fill="#e8e2d0">z</text><text x="94" y="178" font-size="10" font-family="Georgia" fill="#e8e2d0">z</text>', svg, 'zzz');
      svgGroup(cauldronMarkup(206, 300, '#b77ad8'), svg);
      const bubbleLayer = svgGroup('', svg);
      let jarsMarkup = '';
      INGREDIENTS.forEach((ingredient, index) => {
        const x = 167 + index * 17;
        jarsMarkup += '<rect x="' + (x - 7.5) + '" y="' + 124 + '" width="15" height="26" rx="3" fill="#d8eef4" fill-opacity="0.15" stroke="#cfe6ee" stroke-opacity="0.6"/>' +
          '<rect x="' + (x - 6.5) + '" y="120" width="13" height="5" fill="#8a5a34"/>' +
          '<g transform="translate(' + x + ' 139) scale(0.6)">' + ingredient.icon + '</g>';
      });
      svgGroup(jarsMarkup, svg);
      Game.drawCat(svg, 150, 352, 0.85);
      Game.drawMouse(svg, 262, 353, 1);
      drawLumignon(svg, 128, 210, 1).classList.add('c7-idle');

      const status = Game.el('div', 'stats');
      const historyList = Game.el('div', 'c7-history');
      const current = Game.el('div', 'c7-current');
      const choices = Game.el('div', 'c7-ingredients');
      const actions = Game.el('div', 'row');
      const eraseButton = Game.el('button', 'button secondary small', 'Effacer');
      const tasteButton = Game.el('button', 'button small', 'Goûter');
      actions.append(eraseButton, tasteButton);
      api.panel.append(status, historyList, current, choices, actions);

      let secret = [];
      let guess = [];
      let history = [];
      let isWaiting = false;
      let hintedIngredient = -1;

      function newSecret() {
        const pool = [];
        for (let index = 0; index < INGREDIENTS.length; index += 1) pool.push(index);
        secret = [];
        for (let index = 0; index < RECIPE_LENGTH; index += 1) {
          const picked = Game.randomInt(api.random, 0, pool.length - 1);
          secret.push(pool[picked]);
          pool.splice(picked, 1);
        }
        history = [];
        guess = [];
        hintedIngredient = -1;
        render();
      }

      // Ce que les essais ont appris sur un ingrédient : 'gold' (déjà vu à sa place), 'silver' (dans la recette),
      // 'none' (pas dans la recette) ou '' (jamais goûté).
      function knownState(kind) {
        let state = '';
        for (const entry of history) {
          entry.guess.forEach((tried, index) => {
            if (tried !== kind) return;
            const mark = entry.marks[index];
            if (mark === 'gold') state = 'gold';
            else if (mark === 'silver' && state !== 'gold') state = 'silver';
            else if (mark === 'none') state = 'none';
          });
        }
        return state;
      }

      function render() {
        status.textContent = 'Essais : ' + history.length + ' / ' + RECIPE_TRIES;
        historyList.replaceChildren();
        history.forEach((entry, number) => {
          const row = Game.el('div', 'c7-history-row');
          row.appendChild(Game.el('span', 'c7-history-number', String(number + 1)));
          const icons = Game.el('span', 'c7-history-icons');
          entry.guess.forEach((kind, index) => {
            const cell = Game.el('span', 'c7-taste ' + entry.marks[index]);
            cell.innerHTML = ingredientSvg(kind, 24);
            icons.appendChild(cell);
          });
          row.appendChild(icons);
          historyList.appendChild(row);
        });
        current.replaceChildren();
        for (let index = 0; index < RECIPE_LENGTH; index += 1) {
          const slot = Game.el('button', 'c7-recipe-slot');
          if (index < guess.length) slot.innerHTML = ingredientSvg(guess[index], 28);
          slot.addEventListener('click', () => {
            if (index < guess.length) {
              guess.splice(index, 1);
              render();
            }
          });
          current.appendChild(slot);
        }
        ingredientButtons.forEach((button, kind) => {
          const state = knownState(kind);
          button.classList.toggle('gold', state === 'gold');
          button.classList.toggle('silver', state === 'silver');
          button.classList.toggle('absent', state === 'none');
          button.classList.toggle('chosen', guess.includes(kind));
          button.classList.toggle('hinted', kind === hintedIngredient);
        });
        tasteButton.disabled = guess.length < RECIPE_LENGTH || isWaiting;
      }

      const ingredientButtons = INGREDIENTS.map((ingredient, index) => {
        const button = Game.el('button', 'c7-ingredient');
        button.innerHTML = ingredientSvg(index, 28);
        button.setAttribute('aria-label', ingredient.name);
        button.title = ingredient.name;
        button.addEventListener('click', () => {
          if (isWaiting || guess.length >= RECIPE_LENGTH) return;
          // Quatre ingrédients différents : celui qui est déjà dans la recette en cours refuse de revenir.
          if (guess.includes(index)) {
            Game.wiggle(button);
            return;
          }
          guess.push(index);
          Game.playTone(440 + index * 50, 70);
          render();
        });
        choices.appendChild(button);
        return button;
      });

      // Une bulle par place, de gauche à droite : dorée, argentée, ou une petite fumée grise quand rien ne va.
      function riseBubbles(marks) {
        marks.forEach((mark, index) => {
          const x = 182 + index * 16;
          const color = BUBBLE_COLORS[mark] || '#6a5a7a';
          const radius = mark === 'none' ? 3 : 5.5;
          const bubble = svgGroup('<circle cx="' + x + '" cy="258" r="' + radius + '" fill="' + color + '" stroke="#fff" stroke-opacity="0.6"/>', bubbleLayer, 'c7-rise');
          bubble.style.animationDelay = (index * 0.18) + 's';
          api.later(() => bubble.remove(), 2600);
        });
      }

      tasteButton.addEventListener('click', () => {
        if (isWaiting || guess.length < RECIPE_LENGTH || api.isSolved()) return;
        const marks = markRecipe(guess, secret);
        history.push({ guess: guess.slice(), marks });
        guess = [];
        riseBubbles(marks);
        const isFound = marks.every(mark => mark === 'gold');
        isWaiting = true;
        render();
        if (isFound) {
          Game.playTone(784, 300);
          api.later(() => api.solve(), 1200);
          return;
        }
        Game.playTone(300 + marks.filter(mark => mark === 'gold').length * 80, 120);
        if (history.length >= RECIPE_TRIES) {
          // Cinq essais ratés : Grimoald se retourne dans son sommeil et change de recette.
          api.later(() => {
            replayClass(grimoald, 'c7-stagger');
            Game.emote(svg, 58, 190, '💢');
            api.shakeScene();
            api.toast('Grimoald marmonne en dormant… et change de recette !', 2600);
          }, 900);
          api.later(() => {
            isWaiting = false;
            newSecret();
          }, 3200);
          return;
        }
        // Le temps de voir monter les bulles avant le prochain essai.
        api.later(() => {
          isWaiting = false;
          render();
        }, 1000);
      });
      eraseButton.addEventListener('click', () => {
        guess = [];
        render();
      });
      tap(grimoald, () => Game.emote(svg, 80, 196, '💤'));

      newSecret();

      return {
        showHint(level) {
          if (level !== 2) return '';
          // Une place pas encore trouvée : son ingrédient brille.
          for (let index = 0; index < RECIPE_LENGTH; index += 1) {
            const isFound = history.some(entry => entry.guess[index] === secret[index]);
            if (isFound) continue;
            hintedIngredient = secret[index];
            render();
            return 'L’ingrédient qui brille va à la place ' + (index + 1) + '.';
          }
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : Maître Grimoald (boss, difficile). Duel de potions simples, puis doubles, puis bonneteau
     ------------------------------------------------------------------ */

  // Trois manches. 1 : une potion à la fois, de moins en moins de temps. 2 : deux potions à la fois, il faut
  // renvoyer leur mélange (une couleur déjà présente ne change rien : rouge + violet = violet). 3 : le bonneteau.
  const SINGLE_ROUNDS = [YELLOW | RED, BLUE | YELLOW, RED | BLUE, RED | YELLOW | BLUE, BLUE, RED | YELLOW];
  const DOUBLE_ROUNDS = [
    [RED, BLUE],
    [RED | YELLOW, BLUE],
    [RED | BLUE, RED],
    [YELLOW, YELLOW | BLUE],
    [YELLOW | BLUE, RED | YELLOW],
  ];
  const DUEL_HEARTS = 3;
  const CUP_XS = [112, 150, 188];
  // Deux bonneteaux : Grimoald, méfiant, renifle la première bonne tasse et remélange plus vite.
  const CUP_ROUNDS = [
    { swaps: 10, swapMs: 420 },
    { swaps: 14, swapMs: 320 },
  ];

  const grimoaldRoom = {
    id: 'c7-grimoald',
    goal: 'Renvoie à Grimoald la couleur qu’il lance (s’il en lance deux, leur mélange) en allumant tes fioles de base. Puis suis la tasse qui brille.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Allume les fioles dont la couleur est faite : orange = rouge + jaune, vert = jaune + bleu, violet = rouge + bleu, brun = les trois. Pour deux potions, allume les fioles de l’une et de l’autre.',
      'Les fioles à allumer brillent. Rouge et violet donnent violet : une couleur déjà là ne change rien. Au bonneteau, suis une seule tasse des yeux. Sans cœur, seule la manche en cours recommence.',
    ],
    victory: 'Grimoald avale sa « potion de victoire » d’un trait… et blop ! Le voilà têtard, faisant des bulles furieuses au fond d’un bocal. Pépite colle une étiquette dessus : « Ne pas boire. »',
    build(api) {
      const svg = api.scene;
      drawTower(svg, { floorY: 300, shelves: [{ from: 200, to: 290, y: 132 }] });
      svgGroup(cauldronMarkup(272, 300) + candleMarkup(18, 300, 18), svg);
      // la table du duel
      svgGroup(
        '<rect x="88" y="252" width="124" height="9" fill="#6b4226"/><rect x="88" y="252" width="124" height="2" fill="#9a6a3c"/>' +
        '<rect x="98" y="261" width="8" height="39" fill="#4a2e1a"/><rect x="194" y="261" width="8" height="39" fill="#4a2e1a"/>', svg);
      const grimoald = drawFigure(svg, GRIMOALD_MARKUP, 236, 300, 1.15, 'figure');

      // Une fiole de Grimoald : elle part de sa main (handX, handY).
      function makeEnemyFlask(handX, handY) {
        const group = svgGroup('<g class="c7-enemy-flask"><path d="M-4 -26 v8 l-9 16 q-2 8 6 8 h14 q8 0 6 -8 l-9 -16 v-8 Z" fill="#d8eef4" fill-opacity="0.2" stroke="#cfe6ee" stroke-width="1.2"/>' +
          '<path class="c7-enemy-liquid" d="M-9 -8 l-4 6 q-2 8 6 8 h14 q8 0 6 -8 l-4 -6 Z" fill="#e98a2b"/><rect x="-5" y="-29" width="10" height="4" fill="#8a5a34"/></g>', svg, 'c7-thrown');
        group.style.opacity = '0';
        return { group, liquid: group.querySelector('.c7-enemy-liquid'), handX, handY };
      }
      const enemyFlasks = [makeEnemyFlask(212, 250), makeEnemyFlask(262, 250)];
      const playerFlask = svgGroup('<path d="M-4 -24 v8 l-8 14 q-2 8 6 8 h12 q8 0 6 -8 l-8 -14 v-8 Z" fill="#d8eef4" fill-opacity="0.2" stroke="#cfe6ee" stroke-width="1.2"/>' +
        '<path class="c7-player-liquid" d="M-8 -7 l-4 5 q-2 8 6 8 h12 q8 0 6 -8 l-4 -5 Z" fill="#d8eef4"/><rect x="-5" y="-27" width="10" height="4" fill="#8a5a34"/>', svg, 'c7-thrown');
      const playerLiquid = playerFlask.querySelector('.c7-player-liquid');
      playerFlask.style.opacity = '0';
      const cupLayer = svgGroup('', svg);
      const cat = Game.drawCat(svg, 56, 350, 0.95);
      Game.drawMouse(svg, 92, 352, 1);
      drawLumignon(svg, 40, 250, 1).classList.add('c7-idle');
      const puffLayer = svgGroup('', svg);

      const status = Game.el('div', 'duel-status');
      const timer = Game.el('div', 'progress c7-timer');
      const timerFill = Game.el('div', 'progress-fill');
      timer.appendChild(timerFill);
      const colorRow = Game.el('div', 'row');
      const colorButtons = BASE_COLORS.map(base => {
        const button = Game.el('button', 'c7-color-button', base.label);
        button.style.setProperty('--color', MIX_COLORS[base.mask].fill);
        button.addEventListener('click', () => toggleColor(base.mask));
        colorRow.appendChild(button);
        return button;
      });
      const throwButton = Game.el('button', 'button', 'Lancer !');
      api.panel.append(status, timer, colorRow, throwButton);

      // phase : 'single' (manche 1), 'double' (manche 2), 'cups' (manche 3) puis 'done'.
      let phase = 'single';
      let round = 0;
      let hearts = DUEL_HEARTS;
      let selection = 0;
      let target = 0;
      let timeLeft = 0;
      let roundTime = 0;
      let isRoundOpen = false;
      let isHintShown = false;
      let cups = [];
      let cupRound = 0;
      let isShuffling = false;

      function isDuelPhase() {
        return phase === 'single' || phase === 'double';
      }

      function roundsOfPhase() {
        return phase === 'single' ? SINGLE_ROUNDS : DOUBLE_ROUNDS;
      }

      function heartsText() {
        return '♥'.repeat(hearts) + '♡'.repeat(DUEL_HEARTS - hearts);
      }

      function renderStatus() {
        if (isDuelPhase()) {
          const manche = phase === 'single' ? 1 : 2;
          status.textContent = 'Manche ' + manche + ' sur 3 · ' + round + ' / ' + roundsOfPhase().length + '   ' + heartsText();
        } else if (phase === 'cups') {
          status.textContent = 'Manche 3 sur 3 · tasse ' + (cupRound + 1) + ' / ' + CUP_ROUNDS.length + '   ' + heartsText();
        }
      }

      function toggleColor(mask) {
        if (!isDuelPhase()) return;
        selection ^= mask;
        playerLiquid.setAttribute('fill', MIX_COLORS[selection].fill);
        colorButtons.forEach((button, index) => button.classList.toggle('selected', (selection & BASE_COLORS[index].mask) !== 0));
      }

      function clearSelection() {
        selection = 0;
        playerLiquid.setAttribute('fill', MIX_COLORS[0].fill);
        colorButtons.forEach(button => button.classList.remove('selected', 'hinted'));
      }

      function refreshHint() {
        colorButtons.forEach((button, index) => {
          const isWanted = isDuelPhase() && isHintShown && (target & BASE_COLORS[index].mask) !== 0;
          button.classList.toggle('hinted', isWanted);
        });
      }

      // Grimoald tient une potion (manche 1) ou deux (manche 2), de ces couleurs.
      function showEnemyFlasks(masks) {
        enemyFlasks.forEach((flask, index) => {
          const isUsed = index < masks.length;
          flask.group.style.opacity = isUsed ? '1' : '0';
          if (!isUsed) return;
          flask.liquid.setAttribute('fill', MIX_COLORS[masks[index]].fill);
          Game.place(flask.group, flask.handX, flask.handY, 0);
        });
      }

      function shownEnemyFlasks() {
        return enemyFlasks.filter(flask => flask.group.style.opacity === '1');
      }

      function startRound() {
        let masks = [];
        if (phase === 'single') {
          target = SINGLE_ROUNDS[round];
          masks = [target];
          roundTime = 6 - round * 0.45;
        } else {
          masks = DOUBLE_ROUNDS[round];
          target = masks[0] | masks[1];
          roundTime = 8 - round * 0.4;
        }
        showEnemyFlasks(masks);
        replayClass(grimoald, 'c7-wind-up');
        timeLeft = roundTime;
        isRoundOpen = true;
        clearSelection();
        refreshHint();
        renderStatus();
      }

      function puff(x, y, color) {
        const cloud = svgGroup('<circle cx="' + x + '" cy="' + y + '" r="10" fill="' + color + '" opacity="0.8"/><circle cx="' + (x - 9) + '" cy="' + (y + 4) + '" r="7" fill="' + color + '" opacity="0.7"/><circle cx="' + (x + 9) + '" cy="' + (y + 3) + '" r="7" fill="' + color + '" opacity="0.7"/>', puffLayer, 'c7-puff');
        api.later(() => cloud.remove(), 900);
      }

      // Scotty reçoit les potions lancées : un cœur de moins. Plus de cœur : la manche en cours recommence.
      // afterHit : ce qui suit quand il reste des cœurs (la manche suivante, ou un nouveau bonneteau).
      function hitScotty(color, afterHit) {
        isRoundOpen = false;
        const flying = shownEnemyFlasks();
        // Un instant plus tard, pour que le navigateur parte bien de la main de Grimoald.
        api.later(() => {
          for (const flask of flying) Game.place(flask.group, 64, 300, 450);
        }, 20);
        api.later(() => {
          for (const flask of flying) flask.group.style.opacity = '0';
          puff(64, 300, color);
          replayClass(cat, 'c7-splashed');
          api.shakeScene();
          Game.playSound('wrong');
          hearts -= 1;
          renderStatus();
          if (hearts <= 0) {
            api.toast('Plus de cœur ! Grimoald ricane : « On recommence cette manche, petit chat. »', 2800);
            api.later(restartManche, 2200);
            return;
          }
          api.later(afterHit, 1500);
        }, 490);
      }

      function restartManche() {
        hearts = DUEL_HEARTS;
        if (phase === 'cups') {
          startCups();
          return;
        }
        round = 0;
        startRound();
      }

      throwButton.addEventListener('click', () => {
        if (!isDuelPhase() || !isRoundOpen || api.isSolved()) return;
        if (selection === 0) {
          Game.wiggle(throwButton);
          return;
        }
        if (selection !== target) {
          // Les potions ne s'annulent pas : celles de Grimoald passent et arrosent Scotty.
          hitScotty(MIX_COLORS[target].fill, startRound);
          return;
        }
        isRoundOpen = false;
        const flying = shownEnemyFlasks();
        playerLiquid.setAttribute('fill', MIX_COLORS[selection].fill);
        Game.place(playerFlask, 70, 300, 0);
        playerFlask.style.opacity = '1';
        api.later(() => {
          Game.place(playerFlask, 150, 236, 380);
          for (const flask of flying) Game.place(flask.group, 150, 236, 380);
        }, 20);
        api.later(() => {
          playerFlask.style.opacity = '0';
          for (const flask of flying) flask.group.style.opacity = '0';
          puff(150, 228, MIX_COLORS[target].fill);
          Game.playTone(520 + round * 60, 140);
          replayClass(grimoald, 'c7-stagger');
          round += 1;
          renderStatus();
          if (round < roundsOfPhase().length) {
            api.later(startRound, 900);
            return;
          }
          if (phase === 'single') {
            api.later(startDoubles, 900);
            return;
          }
          api.later(startCups, 900);
        }, 420);
      });

      api.onFrame(elapsed => {
        if (!isDuelPhase() || !isRoundOpen) return;
        timeLeft -= elapsed;
        timerFill.style.width = Math.max(0, (timeLeft / roundTime) * 100).toFixed(1) + '%';
        if (timeLeft <= 0) hitScotty(MIX_COLORS[target].fill, startRound);
      });

      // Deuxième manche : deux potions à la fois.
      function startDoubles() {
        phase = 'double';
        round = 0;
        renderStatus();
        Game.emote(svg, 236, 196, '😠');
        api.toast('Deux potions à la fois ! Renvoie leur mélange.', 2600);
        api.later(startRound, 2400);
      }

      // Troisième manche : le bonneteau. Pépite a versé la potion du têtard dans une tasse.
      function startCups() {
        phase = 'cups';
        cupRound = 0;
        isShuffling = true;
        for (const flask of enemyFlasks) flask.group.style.opacity = '0';
        timer.style.display = 'none';
        colorRow.style.display = 'none';
        throwButton.style.display = 'none';
        renderStatus();
        api.toast('« Assez ! Je vais boire ma potion de victoire ! » Pépite verse en douce la potion du têtard dans une des tasses.', 4200);
        cupLayer.replaceChildren();
        cups = CUP_XS.map((x, index) => {
          const cup = svgGroup(
            '<circle class="c7-cup-glow" cx="0" cy="-12" r="18" fill="url(#c7-violet-glow)"/>' +
            '<path d="M-11 -20 h22 l-3 18 q-8 4 -16 0 Z" fill="#efe6d8" stroke="#8a7a6a" stroke-width="1"/>' +
            '<path d="M11 -16 q7 0 6 6 q-1 5 -7 4" stroke="#8a7a6a" stroke-width="1.6" fill="none"/>' +
            '<ellipse cx="0" cy="-20" rx="11" ry="2.6" fill="#6b4a2a"/>' +
            '<path d="M-6 -14 q6 2 12 0" stroke="#d9b45a" stroke-width="1" fill="none"/>' +
            '<rect x="-16" y="-30" width="32" height="34" fill="transparent"/>', cupLayer, 'c7-cup');
          cup.dataset.slot = index;
          Game.place(cup, x, 252, 0);
          cup.addEventListener('click', () => chooseCup(cup));
          return cup;
        });
        const potionCup = cups[Game.randomInt(api.random, 0, 2)];
        potionCup.dataset.potion = 'yes';
        api.later(() => potionCup.classList.add('glowing'), 1400);
        api.later(() => potionCup.classList.remove('glowing'), 3000);
        api.later(shuffleCups, 3500);
      }

      function shuffleCups() {
        isShuffling = true;
        renderStatus();
        cups.forEach(cup => {
          cup.classList.remove('tap', 'hinted');
          cup.style.opacity = '1';
          Game.place(cup, CUP_XS[Number(cup.dataset.slot)], 252, 250);
        });
        const swapCount = CUP_ROUNDS[cupRound].swaps;
        const swapMs = CUP_ROUNDS[cupRound].swapMs;
        const firstSwapMs = 350;
        for (let swap = 0; swap < swapCount; swap += 1) {
          api.later(() => {
            const first = Game.randomInt(api.random, 0, 2);
            const second = (first + 1 + Game.randomInt(api.random, 0, 1)) % 3;
            const cupA = cups.find(cup => Number(cup.dataset.slot) === first);
            const cupB = cups.find(cup => Number(cup.dataset.slot) === second);
            cupA.dataset.slot = second;
            cupB.dataset.slot = first;
            Game.place(cupA, CUP_XS[second], 252, swapMs - 40, 'translateY(-6px)');
            Game.place(cupB, CUP_XS[first], 252, swapMs - 40);
            Game.playTone(260 + swap * 20, 60);
          }, firstSwapMs + swap * swapMs);
        }
        api.later(() => {
          cups.forEach(cup => Game.place(cup, CUP_XS[Number(cup.dataset.slot)], 252, 150));
          isShuffling = false;
          cups.forEach(cup => cup.classList.add('tap'));
          Game.emote(svg, 236, 200, '❓');
          if (isHintShown) refreshCupHint();
        }, firstSwapMs + swapCount * swapMs + 150);
      }

      function refreshCupHint() {
        cups.forEach(cup => cup.classList.toggle('hinted', cup.dataset.potion === 'yes'));
      }

      function chooseCup(cup) {
        if (phase !== 'cups' || isShuffling || api.isSolved()) return;
        isShuffling = true;
        cups.forEach(other => other.classList.remove('tap', 'hinted'));
        Game.place(cup, 214, 240, 500);
        if (cup.dataset.potion !== 'yes') {
          // Du thé : Grimoald le boit, ragaillardi, et relance une potion sur Scotty avant de remélanger.
          api.later(() => {
            Game.emote(svg, 236, 200, '😋');
            Game.place(cup, CUP_XS[Number(cup.dataset.slot)], 252, 400);
          }, 600);
          const revengeColor = SINGLE_ROUNDS[Game.randomInt(api.random, 0, SINGLE_ROUNDS.length - 1)];
          api.later(() => {
            showEnemyFlasks([revengeColor]);
            hitScotty(MIX_COLORS[revengeColor].fill, shuffleCups);
          }, 1200);
          return;
        }
        if (cupRound + 1 < CUP_ROUNDS.length) {
          // La bonne tasse, mais Grimoald la renifle, méfiant, la repose et remélange plus vite.
          cupRound += 1;
          api.later(() => {
            Game.emote(svg, 236, 200, '🤨');
            replayClass(grimoald, 'c7-wind-up');
            Game.place(cup, CUP_XS[Number(cup.dataset.slot)], 252, 400);
          }, 600);
          api.later(() => {
            cup.classList.add('glowing');
            Game.playSound('pick');
          }, 1100);
          api.later(() => cup.classList.remove('glowing'), 2100);
          api.later(shuffleCups, 2400);
          return;
        }
        phase = 'done';
        status.textContent = 'Glou… glou… blop !';
        api.later(() => {
          cup.style.opacity = '0';
          grimoald.style.opacity = '0';
          puff(236, 270, '#9fe0c8');
          const jar = drawFigure(svg, TADPOLE_JAR_MARKUP, 236, 300, 1.3, 'figure');
          jar.classList.add('c7-appear');
          Game.playTone(990, 160);
          api.later(() => Game.playTone(660, 160), 180);
        }, 700);
        api.later(() => api.solve(), 2100);
      }

      tap(grimoald, () => {
        if (phase === 'done') return;
        Game.wiggle(grimoald, true);
        Game.emote(svg, 236, 196, '😏');
      });

      renderStatus();
      api.later(startRound, 900);

      return {
        showHint(level) {
          if (level !== 2) return;
          isHintShown = true;
          if (isDuelPhase()) refreshHint();
          else if (phase === 'cups' && !isShuffling) refreshCupHint();
        },
      };
    },
  };

  Game.addRooms('chateau', 'c7', [
    shrinkRoom,
    mixingRoom,
    bubbleRoom,
    cipherRoom,
    watchedPotRoom,
    shakeRoom,
    starRoom,
    stillRoom,
    recipeRoom,
    grimoaldRoom,
  ]);
})();
