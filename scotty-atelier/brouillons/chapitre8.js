'use strict';

/* Aventure 1, chapitre 8 : les toits.
   Même format de salle que chapitre1.js. Sous la lune, Plume-Noire le corbeau nargue Scotty de cheminée en
   cheminée et s'échappe toujours (la fin du jeu en fait le mystère d'une suite). Suie, une chauve-souris ramoneuse
   coincée dans une cheminée, devient l'alliée. Pépite et Lumignon accompagnent Scotty.
   Mécaniques nouvelles : la lucarne qui claque au vent, les cheminées couchées qui coulissent (façon Rush Hour),
   la course sur les toits (petit et grand saut), le cerf-volant qui suit le vent, les cordes à linge à démêler,
   la corde descendue dans la bonne cheminée, les tuiles tranchées à l'épée, les guirlandes de lanternes
   (façon Flow), les pigeons à rentrer au pigeonnier, et le corbeau qu'il faut devancer. */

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

  function distance(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  // Distance d'un point (px, py) au segment [a, b].
  function distanceToSegment(px, py, a, b) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthSquared = dx * dx + dy * dy;
    let t = lengthSquared === 0 ? 0 : ((px - a.x) * dx + (py - a.y) * dy) / lengthSquared;
    t = clamp(t, 0, 1);
    return distance(px, py, a.x + t * dx, a.y + t * dy);
  }

  // Relance une animation CSS déjà jouée.
  function replayClass(element, className) {
    element.classList.remove(className);
    void element.getBoundingClientRect();
    element.classList.add(className);
  }

  // Un bouton du panneau, qui réagit dès qu'on le touche (pointerdown) plutôt qu'au relâcher :
  // dans une course, un dixième de seconde compte.
  function quickButton(label, className, onPress) {
    const button = Game.el('button', className, label);
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      onPress();
    });
    return button;
  }

  // Bouton qu'on garde appuyé : isHeld() dit s'il l'est en ce moment.
  function holdButton(label) {
    const button = Game.el('button', 'hold-button c8-hold', label);
    let isHeld = false;
    function press(event) {
      event.preventDefault();
      isHeld = true;
      button.classList.add('pressed');
    }
    function release() {
      isHeld = false;
      button.classList.remove('pressed');
    }
    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);
    return {
      element: button,
      isHeld: () => isHeld,
    };
  }

  // Petit compte à rebours « 3, 2, 1, Go ! » au milieu de la scène, puis onGo().
  function countdown(api, x, y, onGo) {
    const label = svgGroup('<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="60" font-family="Georgia" fill="#f2c14e" stroke="#1a1838" stroke-width="3" paint-order="stroke">3</text>', api.scene, 'c8-countdown');
    const text = label.querySelector('text');
    const steps = ['2', '1', 'Go !'];
    steps.forEach((step, index) => {
      api.later(() => {
        text.textContent = step;
        replayClass(label, 'c8-pop');
      }, 650 * (index + 1));
    });
    api.later(() => {
      label.remove();
      onGo();
    }, 650 * steps.length + 450);
  }

  /* ---------- Décor partagé : les toits sous la lune ---------- */

  const ROOF_DEFS =
    '<defs>' +
    // ardoises en écailles, bleu de nuit
    '<pattern id="c8-slates" width="14" height="10" patternUnits="userSpaceOnUse">' +
    '<rect width="14" height="10" fill="#262b48"/>' +
    '<path d="M0 5 Q0 10 7 10 Q14 10 14 5 Z" fill="#363e66" stroke="#1a1e36" stroke-width="0.8"/>' +
    '<path d="M-7 0 Q-7 5 0 5 Q7 5 7 0 Z M7 0 Q7 5 14 5 Q21 5 21 0 Z" fill="#323a60" stroke="#1a1e36" stroke-width="0.8"/>' +
    '<path d="M2 7 Q4 9 7 9.2" stroke="#5a6494" stroke-width="0.6" fill="none" opacity="0.6"/></pattern>' +
    // tuiles rondes, rouge sombre
    '<pattern id="c8-tiles" width="12" height="9" patternUnits="userSpaceOnUse">' +
    '<rect width="12" height="9" fill="#3e2226"/>' +
    '<path d="M0 4.5 Q0 9 6 9 Q12 9 12 4.5 Z" fill="#6a3834" stroke="#2c1416" stroke-width="0.7"/>' +
    '<path d="M-6 0 Q-6 4.5 0 4.5 Q6 4.5 6 0 Z M6 0 Q6 4.5 12 4.5 Q18 4.5 18 0 Z" fill="#5e322f" stroke="#2c1416" stroke-width="0.7"/>' +
    '<path d="M2 6.5 Q3.5 8.2 6 8.3" stroke="#a0605a" stroke-width="0.5" fill="none" opacity="0.6"/></pattern>' +
    // briques des cheminées
    '<pattern id="c8-bricks" width="16" height="8" patternUnits="userSpaceOnUse">' +
    '<rect width="16" height="8" fill="#3a1e1a"/>' +
    '<rect x="0.6" y="0.6" width="9.2" height="3" rx="0.5" fill="#7a3e30"/><rect x="10.6" y="0.6" width="4.8" height="3" rx="0.5" fill="#6e382c"/>' +
    '<rect x="-3.4" y="4.6" width="6.8" height="3" rx="0.5" fill="#6e382c"/><rect x="4.2" y="4.6" width="9.2" height="3" rx="0.5" fill="#7d4232"/>' +
    '<rect x="14.2" y="4.6" width="6.8" height="3" rx="0.5" fill="#6e382c"/></pattern>' +
    // plomb du toit plat, vu de dessus
    '<pattern id="c8-lead" width="40" height="40" patternUnits="userSpaceOnUse">' +
    '<rect width="40" height="40" fill="#3a405e"/><rect x="1" y="1" width="38" height="38" rx="2" fill="#434a6c"/>' +
    '<path d="M3 3 H37" stroke="#5c648c" stroke-width="1" opacity="0.6"/>' +
    '<circle cx="8" cy="30" r="1" fill="#30354e"/><circle cx="30" cy="12" r="0.8" fill="#30354e"/></pattern>' +
    // lumière de lune sur les pans de toit
    '<linearGradient id="c8-moonlit" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#c8d0ff" stop-opacity="0.22"/><stop offset="0.25" stop-color="#c8d0ff" stop-opacity="0"/>' +
    '<stop offset="1" stop-color="#05060f" stop-opacity="0.45"/></linearGradient>' +
    '<radialGradient id="c8-window-glow"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.55"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="c8-lantern-glow"><stop offset="0" stop-color="#fff" stop-opacity="0.6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
    '</defs>';

  // Une tour lointaine en silhouette, avec son toit pointu, une fenêtre allumée et un fanion.
  function farTowerMarkup(x, baseY, width, height, isFlagShown) {
    const top = baseY - height;
    let markup = '<rect x="' + (x - width / 2) + '" y="' + top + '" width="' + width + '" height="' + (height + 400) + '" fill="#171836"/>' +
      '<path d="M' + (x - width / 2 - 4) + ' ' + top + ' L' + x + ' ' + (top - width * 1.3) + ' L' + (x + width / 2 + 4) + ' ' + top + ' Z" fill="#12132c"/>' +
      '<rect class="c8-far-window" x="' + (x - 2.5) + '" y="' + (top + 14) + '" width="5" height="8" rx="2.5" fill="#f2c46a"/>';
    if (isFlagShown) {
      const tip = top - width * 1.3;
      markup += '<path d="M' + x + ' ' + tip + ' v-12" stroke="#12132c" stroke-width="1.2"/>' +
        '<path class="c8-flag" d="M' + x + ' ' + (tip - 12) + ' l11 3 l-11 3 Z" fill="#8a2f2f"/>';
    }
    return markup;
  }

  // La tour de l'horloge, au loin : son cadran luit sous la lune (le tic-tac vient de là).
  function clockTowerMarkup(x, baseY) {
    return '<rect x="' + (x - 13) + '" y="' + (baseY - 120) + '" width="26" height="520" fill="#1a1a3a"/>' +
      '<path d="M' + (x - 17) + ' ' + (baseY - 120) + ' L' + x + ' ' + (baseY - 160) + ' L' + (x + 17) + ' ' + (baseY - 120) + ' Z" fill="#141430"/>' +
      '<circle cx="' + x + '" cy="' + (baseY - 100) + '" r="9" fill="#e9dcae" opacity="0.85"/>' +
      '<circle cx="' + x + '" cy="' + (baseY - 100) + '" r="9" fill="none" stroke="#6a5a32" stroke-width="1.2"/>' +
      '<path d="M' + x + ' ' + (baseY - 100) + ' v-6 M' + x + ' ' + (baseY - 100) + ' h4" stroke="#3a2e18" stroke-width="1.2" stroke-linecap="round"/>' +
      '<rect x="' + (x - 2.5) + '" y="' + (baseY - 74) + '" width="5" height="8" rx="2.5" fill="#f2c46a"/>';
  }

  // Une cheminée de briques (cx : milieu, baseY : pied, w et h : largeur et hauteur), avec ses deux pots.
  function chimneyMarkup(cx, baseY, width, height) {
    const left = cx - width / 2;
    const top = baseY - height;
    return '<rect x="' + left + '" y="' + top + '" width="' + width + '" height="' + height + '" fill="url(#c8-bricks)" stroke="#1e0e0c" stroke-width="1"/>' +
      '<rect x="' + (cx + width * 0.18) + '" y="' + top + '" width="' + (width * 0.32) + '" height="' + height + '" fill="#000" opacity="0.28"/>' +
      '<rect x="' + (left - 3) + '" y="' + (top - 5) + '" width="' + (width + 6) + '" height="6" rx="1" fill="#4e3a38" stroke="#1e0e0c" stroke-width="0.8"/>' +
      '<rect x="' + (left - 3) + '" y="' + (top - 5) + '" width="' + (width + 6) + '" height="1.6" fill="#8a7470" opacity="0.7"/>' +
      '<rect x="' + (cx - width * 0.3) + '" y="' + (top - 12) + '" width="' + (width * 0.22) + '" height="8" fill="#8a4a32" stroke="#3a1a10" stroke-width="0.7"/>' +
      '<rect x="' + (cx + width * 0.08) + '" y="' + (top - 10) + '" width="' + (width * 0.22) + '" height="6" fill="#7a4230" stroke="#3a1a10" stroke-width="0.7"/>';
  }

  // De la fumée qui monte en volutes au-dessus d'un point (x, y). L'animation est dans chapitre8.css.
  function smokeMarkup(x, y, color) {
    const fill = color || '#9aa0bc';
    let markup = '<g class="c8-smoke" transform="translate(' + x + ' ' + y + ')">';
    for (let index = 0; index < 4; index += 1) {
      markup += '<circle class="c8-puff" style="animation-delay:' + (-index * 0.9) + 's" cx="0" cy="0" r="5" fill="' + fill + '"/>';
    }
    return markup + '</g>';
  }

  // Une girouette au coq doré (x, y : pied du mât).
  function weathervaneMarkup(x, y, scale) {
    const size = scale || 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + size + ')">' +
      '<path d="M0 0 V-46" stroke="#2a2a3a" stroke-width="2"/>' +
      '<path d="M-12 -30 H12 M0 -36 V-24" stroke="#2a2a3a" stroke-width="1.2"/>' +
      '<text x="-15" y="-28" font-size="6" font-family="Georgia" fill="#c9a24a" text-anchor="middle">O</text>' +
      '<text x="15" y="-28" font-size="6" font-family="Georgia" fill="#c9a24a" text-anchor="middle">E</text>' +
      '<g class="c8-vane">' +
      '<path d="M-10 -46 h20 M8 -48 l4 2 l-4 2" stroke="#d9b45a" stroke-width="1.4" fill="none"/>' +
      '<path d="M-6 -48 q2 -10 8 -12 q-1 -4 3 -5 q3 0 2 4 l3 1 l-3 1 q3 4 2 9 q-6 4 -15 2 Z" fill="#d9b45a" stroke="#8a6a2a" stroke-width="0.6"/>' +
      '<path d="M-6 -50 q-6 -2 -6 -9 q4 3 7 3" fill="#c48f30"/>' +
      '</g></g>';
  }

  // Un pan de toit de tuiles entre x1 et x2, du faîte (ridgeY) jusqu'en bas du dessin.
  function roofBandMarkup(x1, x2, ridgeY, pattern) {
    return '<rect x="' + x1 + '" y="' + ridgeY + '" width="' + (x2 - x1) + '" height="' + (400 - ridgeY) + '" fill="url(#' + pattern + ')"/>' +
      '<rect x="' + x1 + '" y="' + ridgeY + '" width="' + (x2 - x1) + '" height="' + (400 - ridgeY) + '" fill="url(#c8-moonlit)"/>' +
      '<rect x="' + x1 + '" y="' + (ridgeY - 3) + '" width="' + (x2 - x1) + '" height="5" rx="2" fill="#4a3236" stroke="#1e1012" stroke-width="0.8"/>' +
      '<rect x="' + x1 + '" y="' + (ridgeY - 3) + '" width="' + (x2 - x1) + '" height="1.4" fill="#b8a0a0" opacity="0.4"/>';
  }

  // Un toit à deux pans vu de face (pignon), entre x1 et x2, faîte en peakY, gouttière en eaveY.
  function gableMarkup(x1, x2, peakY, eaveY, pattern) {
    const middle = (x1 + x2) / 2;
    const shape = 'M' + x1 + ' ' + eaveY + ' L' + middle + ' ' + peakY + ' L' + x2 + ' ' + eaveY + ' Z';
    return '<path d="' + shape + '" fill="url(#' + pattern + ')" stroke="#141224" stroke-width="1.2"/>' +
      '<path d="' + shape + '" fill="url(#c8-moonlit)"/>' +
      '<path d="M' + (x1 - 3) + ' ' + (eaveY + 1) + ' L' + middle + ' ' + (peakY - 2) + ' L' + (x2 + 3) + ' ' + (eaveY + 1) + '" stroke="#5a4446" stroke-width="3" fill="none" stroke-linejoin="round"/>';
  }

  // Fond commun : ciel étoilé et lune, château lointain en silhouette (tours, tour de l'horloge),
  // puis une rangée de toits plus proches, avec leurs cheminées qui fument.
  // options : moonX, moonY, horizonY (pied des toits du milieu), isMiddleShown (false pour un toit plat vu de dessus).
  function drawRooftops(svg, options) {
    const settings = options || {};
    const horizonY = settings.horizonY || 150;
    Game.drawSky(svg, { moonX: settings.moonX === undefined ? 236 : settings.moonX, moonY: settings.moonY === undefined ? 34 : settings.moonY, seed: settings.seed || 8 });
    let markup = ROOF_DEFS;
    // le château, très loin
    markup += '<path d="M-300 ' + (horizonY - 30) + ' H600 V700 H-300 Z" fill="#191a3c"/>';
    markup += farTowerMarkup(-30, horizonY - 30, 22, 50, true) + farTowerMarkup(36, horizonY - 30, 16, 34, false) +
      clockTowerMarkup(118, horizonY - 26) + farTowerMarkup(190, horizonY - 30, 18, 40, true) +
      farTowerMarkup(282, horizonY - 30, 24, 58, true) + farTowerMarkup(350, horizonY - 30, 18, 36, false);
    if (settings.isMiddleShown !== false) {
      // les toits du milieu, en pignons, et leurs cheminées
      markup += gableMarkup(-120, 40, horizonY - 46, horizonY + 10, 'c8-slates') +
        gableMarkup(150, 330, horizonY - 52, horizonY + 10, 'c8-tiles') +
        gableMarkup(20, 190, horizonY - 34, horizonY + 14, 'c8-slates') +
        chimneyMarkup(-10, horizonY - 20, 12, 22) + chimneyMarkup(268, horizonY - 18, 12, 26) +
        smokeMarkup(-10, horizonY - 52) + smokeMarkup(268, horizonY - 58) +
        weathervaneMarkup(240, horizonY - 52, 0.8) +
        '<rect x="-300" y="' + (horizonY + 10) + '" width="900" height="400" fill="#141530"/>';
    }
    return svgGroup(markup, svg);
  }

  /* ---------- Personnages ---------- */

  // Plume-Noire, le corbeau bibliothécaire, avec ses lunettes rondes et son écharpe. Tourné vers la gauche.
  // Origine : sous ses pattes. L'aile (.c8-wing) bat quand il porte la classe c8-flap.
  const CROW_MARKUP =
    '<ellipse cx="0" cy="1" rx="13" ry="2.4" fill="#000" opacity="0.3"/>' +
    '<g class="c8-crow-body">' +
    '<path d="M8 -12 L26 -4 L24 -1 L9 -6 Z" fill="#15151d"/>' +
    '<path d="M9 -10 L24 -9 L22 -6 Z" fill="#23232e"/>' +
    '<ellipse cx="0" cy="-13" rx="13" ry="9.5" fill="#20202a"/>' +
    '<path d="M-6 -8 q6 4 14 0" stroke="#34344a" stroke-width="1.2" fill="none"/>' +
    '<path class="c8-wing" d="M-3 -18 Q12 -26 19 -10 Q6 -13 -3 -9 Z" fill="#34344a" stroke="#15151d" stroke-width="0.6"/>' +
    '<path d="M2 -15 q6 -2 10 2 M4 -12 q5 -1 8 2" stroke="#4a4a64" stroke-width="0.7" fill="none"/>' +
    // écharpe rouge qui flotte
    '<path d="M-14 -20 q6 3 12 0 l1 3 q-7 3 -13 0 Z" fill="#b8342f"/>' +
    '<path class="c8-scarf" d="M-1 -19 q8 0 12 4 l-2 3 q-4 -3 -9 -4 Z" fill="#9a2a26"/>' +
    '<circle cx="-10" cy="-26" r="7" fill="#20202a"/>' +
    '<path d="M-12 -33 q2 -5 6 -4 q-2 2 -2 4" fill="#20202a"/>' +
    '<path d="M-16 -27.5 L-27 -24 L-16 -22 Z" fill="#d9b45a" stroke="#8a6a2a" stroke-width="0.5"/>' +
    '<circle cx="-12" cy="-27.5" r="2" fill="#f2c14e"/><circle cx="-12.4" cy="-27.5" r="1" fill="#111"/>' +
    '<circle cx="-12" cy="-27.5" r="3.4" fill="none" stroke="#d9b45a" stroke-width="0.9"/>' +
    '<path d="M-8.6 -28 q2 -1 3.6 0.5" stroke="#d9b45a" stroke-width="0.8" fill="none"/>' +
    '</g>' +
    '<path d="M-3 -4 V0 M3 -4 V0 M-5 0 h4 M1 0 h4" stroke="#d9b45a" stroke-width="1.2" stroke-linecap="round"/>';

  // Suie, la chauve-souris ramoneuse : pelage gris de suie, grandes oreilles, foulard rouge, petit hérisson
  // de ramoneur. Origine : sous ses pieds. Les ailes (.c8-batwing) battent avec la classe c8-flying.
  const BAT_MARKUP =
    '<ellipse cx="0" cy="1" rx="9" ry="2" fill="#000" opacity="0.3"/>' +
    '<g class="c8-bat-body">' +
    '<path class="c8-batwing left" d="M-5 -14 Q-16 -24 -24 -16 Q-20 -14 -20 -10 Q-16 -12 -14 -8 Q-10 -11 -5 -8 Z" fill="#4a4652" stroke="#2a2630" stroke-width="0.7"/>' +
    '<path class="c8-batwing right" d="M5 -14 Q16 -24 24 -16 Q20 -14 20 -10 Q16 -12 14 -8 Q10 -11 5 -8 Z" fill="#4a4652" stroke="#2a2630" stroke-width="0.7"/>' +
    '<ellipse cx="0" cy="-9" rx="7" ry="8" fill="#5a5560"/>' +
    '<ellipse cx="0" cy="-7" rx="4.2" ry="5" fill="#7a7480"/>' +
    '<circle cx="-2" cy="-6" r="1.2" fill="#2a2630" opacity="0.6"/><circle cx="2.5" cy="-9" r="0.9" fill="#2a2630" opacity="0.6"/>' +
    '<path d="M-6 -17 L-8 -27 L-2 -19 Z M6 -17 L8 -27 L2 -19 Z" fill="#5a5560" stroke="#2a2630" stroke-width="0.6"/>' +
    '<path d="M-6 -19 L-7 -24 L-3.6 -19.6 Z M6 -19 L7 -24 L3.6 -19.6 Z" fill="#d99aa0"/>' +
    '<ellipse cx="0" cy="-17" rx="6.4" ry="5.4" fill="#5a5560"/>' +
    '<circle cx="-2.4" cy="-18" r="2" fill="#fff"/><circle cx="2.4" cy="-18" r="2" fill="#fff"/>' +
    '<circle cx="-2.1" cy="-17.8" r="1.1" fill="#111"/><circle cx="2.7" cy="-17.8" r="1.1" fill="#111"/>' +
    '<path d="M-1.2 -14.6 l0.6 1.2 l0.6 -1.2 M0.6 -14.6 l0.6 1.2 l0.6 -1.2" stroke="#fff" stroke-width="0.6" fill="none"/>' +
    '<path d="M-5 -12.5 q5 2.4 10 0 l-1 2 q-4 1.6 -8 0 Z" fill="#c0392b"/>' +
    '<path d="M7 -10 l8 -12" stroke="#6b4226" stroke-width="1.2"/>' +
    '<circle cx="15.5" cy="-23" r="3.6" fill="#2a2630"/>' +
    '<path d="M12 -23 h7 M15.5 -26.5 v7 M13 -25.5 l5 5 M18 -25.5 l-5 5" stroke="#3a3640" stroke-width="0.8"/>' +
    '</g>' +
    '<path d="M-2 -1 V0.6 M2 -1 V0.6" stroke="#2a2630" stroke-width="1.2" stroke-linecap="round"/>';

  // Lumignon la luciole (même dessin qu'aux chapitres 4 à 7). Origine : sous son ventre.
  const LUMIGNON_MARKUP =
    '<defs><radialGradient id="c8-lumignon-glow"><stop offset="0" stop-color="#fff7a0" stop-opacity="0.85"/><stop offset="1" stop-color="#fff7a0" stop-opacity="0"/></radialGradient></defs>' +
    '<g class="c8-hover">' +
    '<circle class="glow-pulse" cx="0" cy="-8" r="15" fill="url(#c8-lumignon-glow)"/>' +
    '<ellipse class="c8-fly-wing" cx="-4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(-28 -4.5 -12)"/>' +
    '<ellipse class="c8-fly-wing" cx="4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(28 4.5 -12)"/>' +
    '<ellipse cx="0" cy="-6.5" rx="3.2" ry="4.6" fill="#f4e04d"/>' +
    '<path d="M-2.6 -5 H2.6 M-2.4 -3 H2.4" stroke="#c9b23a" stroke-width="0.6"/>' +
    '<circle cx="0" cy="-12.4" r="2.5" fill="#5a4a2a"/>' +
    '<path d="M-1 -14.4 Q-3 -18 -5 -18.6 M1 -14.4 Q3 -18 5 -18.6" stroke="#5a4a2a" stroke-width="0.7" fill="none"/>' +
    '<circle cx="-0.9" cy="-12.8" r="0.55" fill="#fff"/><circle cx="0.9" cy="-12.8" r="0.55" fill="#fff"/>' +
    '</g>';

  function drawFigure(parent, markup, x, y, scale, className) {
    const figure = svgGroup(markup, parent, className);
    figure.dataset.scale = scale;
    Game.moveCat(figure, x, y, 0);
    return figure;
  }

  function drawCrow(parent, x, y, scale) {
    return drawFigure(parent, CROW_MARKUP, x, y, scale, 'c8-crow');
  }

  function drawBat(parent, x, y, scale) {
    return drawFigure(parent, BAT_MARKUP, x, y, scale, 'c8-bat');
  }

  function drawLumignon(parent, x, y, scale) {
    return drawFigure(parent, LUMIGNON_MARKUP, x, y, scale, 'c8-lumignon');
  }

  // Plume-Noire ricane : il se dandine et un 😏 monte au-dessus de lui.
  function crowSneers(svg, crow, x, y) {
    replayClass(crow, 'c8-sneer');
    Game.emote(svg, x, y, '😏');
  }

  /* ------------------------------------------------------------------
     Salle 1 : la lucarne (astuce, facile)
     La lucarne claque au vent : elle ne s'ouvre qu'un instant, à chaque rafale. Pépite et Lumignon sont restés
     derrière la vitre. Il faut glisser la tuile branlante sous le battant pendant qu'il est ouvert, pour le caler.
     Lâchée contre la vitre fermée, la tuile rebondit et revient à sa place. Une plume de Plume-Noire traîne aussi
     sur le toit : trop légère, la rafale l'emporte (elle revient se poser un peu plus tard).
     ------------------------------------------------------------------ */

  const GUST_PERIOD = 3.0;

  // Ouverture du battant selon le moment de la rafale : 0 fermé, 1 grand ouvert.
  function sashOpening(time) {
    const phase = time % GUST_PERIOD;
    if (phase < 0.3) return phase / 0.3;
    if (phase < 1.1) return 1;
    if (phase < 1.3) return 1 - (phase - 1.1) / 0.2;
    return 0;
  }

  const skylightRoom = {
    id: 'c8-lucarne',
    goal: 'Cale la lucarne ouverte pour libérer Pépite et Lumignon. Elle s’ouvre à chaque rafale ; tu peux déplacer ce qui traîne sur le toit.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Le battant ne s’ouvre qu’un instant, à chaque rafale. Glisse dessous, pendant qu’il est ouvert, quelque chose d’assez lourd pour que le vent ne l’emporte pas.',
      'La plume est trop légère. Prends la tuile branlante, à gauche, et lâche-la sous le battant pendant qu’il est ouvert.',
    ],
    victory: 'La tuile tient bon : le battant reste ouvert. Pépite saute sur le toit, Lumignon la suit en grésillant de joie. Toute la troupe est dehors, sous une lune énorme.',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 62, moonY: 40, horizonY: 140 });
      // le grand toit d'ardoises sur lequel se tient Scotty, avec la lucarne au milieu
      svgGroup(roofBandMarkup(-300, 600, 188, 'c8-slates') +
        // la lucarne : petit pignon, joues de bois, cadre
        '<path d="M150 262 V186 H250 V262 Z" fill="#2a2240"/>' +
        gableMarkup(140, 260, 140, 192, 'c8-tiles') +
        '<rect x="160" y="190" width="80" height="78" fill="#3a2a22" stroke="#1a100c" stroke-width="1.2"/>' +
        '<rect x="166" y="196" width="68" height="66" fill="#2a1a12"/>' +
        // l'intérieur éclairé, derrière la vitre
        '<rect x="168" y="198" width="64" height="62" fill="#5a3a26"/>' +
        '<circle cx="200" cy="230" r="40" fill="url(#c8-window-glow)"/>' +
        '<rect x="168" y="248" width="64" height="12" fill="#3a2418"/>' +
        '<rect x="156" y="262" width="88" height="8" rx="1.5" fill="#5a4636" stroke="#1a100c" stroke-width="0.8"/>' +
        chimneyMarkup(56, 198, 22, 40) + smokeMarkup(56, 144) +
        weathervaneMarkup(200, 140, 0.9), svg);
      // Pépite et Lumignon, derrière la vitre
      const mouse = Game.drawMouse(svg, 188, 258, 1);
      const lumignon = drawLumignon(svg, 214, 236, 1);
      // le battant vitré, accroché en haut (s'ouvre vers le dehors)
      const sash = svgGroup(
        '<rect x="166" y="196" width="68" height="66" fill="#8fb0d8" fill-opacity="0.28" stroke="#5a4030" stroke-width="3"/>' +
        '<path d="M200 196 V262 M166 229 H234" stroke="#5a4030" stroke-width="2.4"/>' +
        '<path d="M172 204 l12 -6 M174 214 l20 -10" stroke="#fff" stroke-width="1.4" opacity="0.35" stroke-linecap="round"/>', svg, 'c8-sash');
      // des traits de vent, visibles pendant la rafale
      const wind = svgGroup(
        '<path d="M20 120 q30 -6 60 0 q20 4 40 -2" stroke="#cfd8ff" stroke-width="1.6" fill="none" opacity="0.6" stroke-linecap="round"/>' +
        '<path d="M60 160 q30 -6 60 0 q16 3 30 -1" stroke="#cfd8ff" stroke-width="1.4" fill="none" opacity="0.5" stroke-linecap="round"/>' +
        '<path d="M-10 190 q24 -4 50 0" stroke="#cfd8ff" stroke-width="1.2" fill="none" opacity="0.45" stroke-linecap="round"/>', svg, 'c8-wind');
      const cat = Game.drawCat(svg, 90, 300, 1);
      // la tuile branlante, un peu soulevée sur le toit
      const tile = svgGroup(
        '<ellipse cx="44" cy="333" rx="18" ry="4" fill="#000" opacity="0.35"/>' +
        '<path d="M28 330 Q28 314 44 314 Q60 314 60 330 Z" fill="#4a5490" stroke="#1a1e36" stroke-width="1"/>' +
        '<path d="M33 326 Q35 318 44 317" stroke="#8a94c8" stroke-width="1.2" fill="none" opacity="0.7"/>' +
        '<rect x="20" y="304" width="48" height="36" fill="transparent"/>', svg, 'c8-loose');
      // la plume noire laissée par le corbeau, de l'autre côté du toit
      const feather = svgGroup(
        '<rect x="232" y="306" width="56" height="36" fill="transparent"/>' +
        '<path d="M240 334 Q256 316 282 312 Q268 326 244 336 Z" fill="#20202a" stroke="#4a4a64" stroke-width="0.8"/>' +
        '<path d="M238 337 L282 312" stroke="#8a8aa4" stroke-width="1"/>', svg, 'c8-feather');

      let isWedged = false;
      let time = 0;
      let wasOpen = false;

      api.onFrame(elapsed => {
        if (isWedged) return;
        time += elapsed;
        const opening = sashOpening(time);
        sash.style.transform = 'scaleY(' + (1 - 0.62 * opening).toFixed(3) + ')';
        wind.style.opacity = opening > 0 ? '1' : '0';
        const isOpen = opening > 0.5;
        // Le battant retombe : petit claquement.
        if (wasOpen && !isOpen) Game.playTone(140, 70);
        wasOpen = isOpen;
      });

      Game.makeDraggable(svg, tile, {
        onTap() {
          Game.wiggle(tile, true);
        },
        onDrop(point) {
          if (isWedged) return true;
          const isUnderSash = point.x > 150 && point.x < 250 && point.y > 190 && point.y < 290;
          if (!isUnderSash) return false;
          if (sashOpening(time) < 0.6) {
            // Contre la vitre fermée : la tuile rebondit.
            Game.wiggle(sash);
            Game.emote(svg, 200, 214, '💨');
            return false;
          }
          wedge();
          return true;
        },
      });

      // La plume, trop légère : sous le battant ouvert, la rafale l'emporte, puis elle revient se poser.
      let isFeatherFlying = false;
      const featherDrag = Game.makeDraggable(svg, feather, {
        canDrag: () => !isFeatherFlying && !isWedged,
        onTap() {
          Game.wiggle(feather, true);
        },
        onDrop(point, offset) {
          const isUnderSash = point.x > 150 && point.x < 250 && point.y > 190 && point.y < 290;
          if (!isUnderSash) return false;
          if (sashOpening(time) < 0.6) {
            Game.wiggle(sash);
            Game.emote(svg, 200, 214, '💨');
            return false;
          }
          blowFeatherAway(offset);
          return true;
        },
      });

      function blowFeatherAway(offset) {
        isFeatherFlying = true;
        Game.playSound('nope');
        Game.emote(svg, 200, 214, '💨');
        featherDrag.setOffset(offset.x - 180, offset.y - 220, 900);
        // Elle redescend du ciel jusqu'à sa place.
        api.later(() => featherDrag.setOffset(0, -120, 0), 1800);
        api.later(() => featherDrag.setOffset(0, 0, 900), 1850);
        api.later(() => {
          isFeatherFlying = false;
        }, 2800);
      }

      function wedge() {
        isWedged = true;
        api.clearHints();
        tile.classList.remove('draggable');
        tile.style.pointerEvents = 'none';
        tile.style.transition = 'transform 0.25s ease-out';
        tile.style.transform = 'translate(156px, -66px) scale(0.8)';
        sash.style.transform = 'scaleY(0.4)';
        wind.style.opacity = '0';
        Game.playSound('pick');
        api.later(() => {
          Game.moveCat(mouse, 150, 300, 700);
          Game.moveCat(lumignon, 130, 250, 900);
        }, 500);
        api.later(() => Game.emote(svg, 120, 240, '✨'), 1300);
        api.later(() => api.solve(), 1900);
      }

      tap(sash, () => {
        if (isWedged) return;
        Game.wiggle(sash);
        Game.emote(svg, 200, 214, '💨');
      });
      tap(cat, () => {
        Game.wiggle(cat, true);
        Game.emote(svg, 90, 236, '❓');
      });

      return {
        showHint(level) {
          if (level === 2 && !isWedged) tile.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : les cheminées couchées (logique, difficile), façon Rush Hour
     Sur le toit plat, la tempête a couché des cheminées. Chacune ne glisse que dans sa longueur. Il faut dégager la
     rangée de Scotty pour que sa planche roule jusqu'à la gouttière. Position trouvée par ordinateur : 31 coups au
     mieux (un coup = une pièce glissée d'autant de cases qu'on veut), 12 326 positions dans sa famille ; la planche
     part tout près de la sortie mais doit d'abord reculer jusqu'au bout (scotty-atelier : montée de colline et
     recherche en largeur jetables). Annuler et Recommencer : on tâtonne sans crainte. L'indice 2 montre la prochaine
     cheminée à bouger.
     ------------------------------------------------------------------ */

  const RUSH_CELL = 40;
  const RUSH_LEFT = 30;
  const RUSH_TOP = 84;
  const RUSH_EXIT_ROW = 2;
  // La première pièce est la planche de Scotty. horizontal : glisse de gauche à droite ; row, col : case du haut à gauche.
  const RUSH_PIECES = [
    { horizontal: true, row: 2, col: 3, length: 2 },
    { horizontal: false, row: 3, col: 2, length: 2 },
    { horizontal: false, row: 0, col: 5, length: 3 },
    { horizontal: false, row: 0, col: 3, length: 2 },
    { horizontal: false, row: 1, col: 2, length: 2 },
    { horizontal: false, row: 3, col: 3, length: 2 },
    { horizontal: true, row: 0, col: 1, length: 2 },
    { horizontal: true, row: 4, col: 4, length: 2 },
    { horizontal: true, row: 3, col: 4, length: 2 },
    { horizontal: false, row: 1, col: 1, length: 2 },
    { horizontal: false, row: 0, col: 0, length: 2 },
    { horizontal: false, row: 0, col: 4, length: 2 },
    { horizontal: true, row: 5, col: 3, length: 2 },
    { horizontal: true, row: 5, col: 1, length: 2 },
  ];

  // Position d'une pièce le long de son axe : la colonne si elle est couchée en largeur, la rangée sinon.
  function rushStartPositions() {
    const positions = [];
    for (const piece of RUSH_PIECES) {
      positions.push(piece.horizontal ? piece.col : piece.row);
    }
    return positions;
  }

  // Grille 6 x 6 : numéro de la pièce dans chaque case, -1 si elle est libre.
  function rushGrid(positions) {
    const grid = new Array(36).fill(-1);
    RUSH_PIECES.forEach((piece, index) => {
      for (let step = 0; step < piece.length; step += 1) {
        const row = piece.horizontal ? piece.row : positions[index] + step;
        const col = piece.horizontal ? positions[index] + step : piece.col;
        grid[row * 6 + col] = index;
      }
    });
    return grid;
  }

  function rushCellIsFree(grid, piece, along) {
    const row = piece.horizontal ? piece.row : along;
    const col = piece.horizontal ? along : piece.col;
    return grid[row * 6 + col] === -1;
  }

  // Jusqu'où une pièce peut glisser de chaque côté, les autres restant en place.
  function rushRange(positions, index) {
    const grid = rushGrid(positions);
    const piece = RUSH_PIECES[index];
    let low = positions[index];
    while (low > 0 && rushCellIsFree(grid, piece, low - 1)) low -= 1;
    let high = positions[index];
    while (high + piece.length < 6 && rushCellIsFree(grid, piece, high + piece.length)) high += 1;
    return { low, high };
  }

  // Le prochain coup du chemin le plus court depuis cette position (recherche en largeur), ou null.
  function rushNextMove(start) {
    const startKey = start.join(',');
    const cameFrom = new Map();
    cameFrom.set(startKey, null);
    let frontier = [start];
    while (frontier.length > 0) {
      const next = [];
      for (const positions of frontier) {
        if (positions[0] === 4) {
          // On remonte jusqu'au coup joué juste après la position de départ.
          let key = positions.join(',');
          let previous = cameFrom.get(key);
          while (previous !== null && previous.key !== startKey) {
            key = previous.key;
            previous = cameFrom.get(key);
          }
          return previous === null ? null : previous.move;
        }
        RUSH_PIECES.forEach((piece, index) => {
          const range = rushRange(positions, index);
          for (let along = range.low; along <= range.high; along += 1) {
            if (along === positions[index]) continue;
            const moved = positions.slice();
            moved[index] = along;
            const key = moved.join(',');
            if (cameFrom.has(key)) continue;
            cameFrom.set(key, { key: positions.join(','), move: { index, along } });
            next.push(moved);
          }
        });
      }
      frontier = next;
    }
    return null;
  }

  // Une cheminée couchée, vue de dessus : briques, chapeau, et la bouche noire des pots.
  function lyingChimneyMarkup(piece) {
    const width = piece.horizontal ? piece.length * RUSH_CELL - 6 : RUSH_CELL - 6;
    const height = piece.horizontal ? RUSH_CELL - 6 : piece.length * RUSH_CELL - 6;
    let markup = '<rect x="3" y="3" width="' + width + '" height="' + height + '" rx="5" fill="url(#c8-bricks)" stroke="#1e0e0c" stroke-width="1.2"/>' +
      '<rect x="3" y="3" width="' + width + '" height="' + height + '" rx="5" fill="#000" opacity="0.12"/>';
    const potCount = piece.length === 3 ? 2 : 1;
    for (let pot = 0; pot < potCount; pot += 1) {
      const along = 20 + pot * 40;
      const cx = piece.horizontal ? along + (piece.length - potCount) * 20 : 20;
      const cy = piece.horizontal ? 20 : along + (piece.length - potCount) * 20;
      markup += '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="#8a4a32" stroke="#3a1a10" stroke-width="1"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="6.4" fill="#120808"/>' +
        '<path d="M' + (cx - 7) + ' ' + (cy - 4) + ' a8 8 0 0 1 8 -5" stroke="#c88a6a" stroke-width="1.2" fill="none" opacity="0.6"/>';
    }
    // reflet de lune sur l'arête
    markup += piece.horizontal ?
      '<rect x="6" y="5" width="' + (width - 6) + '" height="2" rx="1" fill="#e8c0a8" opacity="0.3"/>' :
      '<rect x="5" y="6" width="2" height="' + (height - 6) + '" rx="1" fill="#e8c0a8" opacity="0.3"/>';
    return markup;
  }

  // La planche à roulettes du ramoneur, avec Scotty assis dessus.
  function sledMarkup() {
    return '<rect x="4" y="9" width="72" height="22" rx="10" fill="#8a5a34" stroke="#3a2414" stroke-width="1.2"/>' +
      '<path d="M10 14 H70 M10 20 H70 M10 26 H70" stroke="#6b4226" stroke-width="1"/>' +
      '<circle cx="14" cy="33" r="4" fill="#2a2a3a"/><circle cx="66" cy="33" r="4" fill="#2a2a3a"/>' +
      '<circle cx="14" cy="7" r="4" fill="#2a2a3a"/><circle cx="66" cy="7" r="4" fill="#2a2a3a"/>';
  }

  const chimneySlideRoom = {
    id: 'c8-cheminees',
    goal: 'Fais glisser les cheminées dans leur longueur pour ouvrir un chemin à la planche jusqu’à la gouttière. Puis glisse la planche dehors.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Remonte la chaîne à l’envers : qu’est-ce qui bloque la planche, puis qu’est-ce qui bloque ces cheminées-là ? Annuler défait le dernier coup.',
      'La longue cheminée tout à droite doit finir tout en bas, et la planche doit d’abord reculer jusqu’au bord gauche. La cheminée qui brille est celle à bouger maintenant.',
    ],
    victory: 'La dernière cheminée s’écarte : la planche file sur le plomb du toit, Scotty debout dessus comme un capitaine. Il saute au dernier moment sur la gouttière. Là-haut, Plume-Noire applaudit du bout des ailes, l’air moqueur.',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 250, moonY: 22, horizonY: 72, isMiddleShown: false });
      // le toit plat vu de dessus, son parapet et l'ouverture vers la gouttière
      const exitY = RUSH_TOP + RUSH_EXIT_ROW * RUSH_CELL;
      svgGroup(
        '<rect x="-300" y="' + (RUSH_TOP - 16) + '" width="900" height="400" fill="#1c1e36"/>' +
        '<rect x="' + (RUSH_LEFT - 12) + '" y="' + (RUSH_TOP - 12) + '" width="' + (6 * RUSH_CELL + 24) + '" height="' + (6 * RUSH_CELL + 24) + '" rx="4" fill="#6a6478" stroke="#2a2838" stroke-width="1.5"/>' +
        '<rect x="' + (RUSH_LEFT - 12) + '" y="' + (RUSH_TOP - 12) + '" width="' + (6 * RUSH_CELL + 24) + '" height="3" fill="#a8a2b8" opacity="0.5"/>' +
        '<rect x="' + RUSH_LEFT + '" y="' + RUSH_TOP + '" width="' + (6 * RUSH_CELL) + '" height="' + (6 * RUSH_CELL) + '" fill="url(#c8-lead)"/>' +
        '<rect x="' + RUSH_LEFT + '" y="' + RUSH_TOP + '" width="' + (6 * RUSH_CELL) + '" height="' + (6 * RUSH_CELL) + '" fill="#000" opacity="0.1"/>' +
        // l'ouverture dans le parapet et la gouttière dorée de lune
        '<rect x="' + (RUSH_LEFT + 6 * RUSH_CELL - 1) + '" y="' + (exitY + 2) + '" width="14" height="' + (RUSH_CELL - 4) + '" fill="#434a6c"/>' +
        '<rect x="' + (RUSH_LEFT + 6 * RUSH_CELL + 12) + '" y="' + (exitY - 20) + '" width="10" height="' + (RUSH_CELL + 40) + '" rx="4" fill="#8a8ea8" stroke="#3a3c50" stroke-width="1"/>' +
        '<path d="M' + (RUSH_LEFT + 6 * RUSH_CELL + 4) + ' ' + (exitY + 20) + ' l8 -6 v12 Z" fill="#f2c14e" opacity="0.8"/>', svg);
      // un pigeon endormi dans un coin du parapet, pour le décor
      svgGroup('<ellipse cx="22" cy="' + (RUSH_TOP + 6 * RUSH_CELL + 4) + '" rx="7" ry="5" fill="#7a7c94"/><circle cx="17" cy="' + (RUSH_TOP + 6 * RUSH_CELL) + '" r="3.4" fill="#8a8ca4"/>', svg);
      const crow = drawCrow(svg, 272, RUSH_TOP - 14, 0.9);

      let positions = rushStartPositions();
      let history = [];
      let isSolvedHere = false;
      const pieceElements = [];

      RUSH_PIECES.forEach((piece, index) => {
        const isSled = index === 0;
        const element = svgGroup(isSled ? sledMarkup() : lyingChimneyMarkup(piece), svg, isSled ? 'c8-rush-piece c8-sled draggable' : 'c8-rush-piece draggable');
        if (isSled) Game.drawCat(element, 40, 30, 0.5);
        pieceElements.push(element);
        listenPieceDrag(element, index);
      });

      const moveLabel = Game.el('div', 'duel-status', 'Coups : 0');
      const undoButton = Game.el('button', 'button small secondary', 'Annuler');
      const resetButton = Game.el('button', 'button small secondary', 'Recommencer');
      const row = Game.el('div', 'row');
      row.append(undoButton, resetButton);
      api.panel.append(moveLabel, row);
      placeAll();

      function pieceOrigin(index, along) {
        const piece = RUSH_PIECES[index];
        const col = piece.horizontal ? along : piece.col;
        const pieceRow = piece.horizontal ? piece.row : along;
        return { x: RUSH_LEFT + col * RUSH_CELL, y: RUSH_TOP + pieceRow * RUSH_CELL };
      }

      function placePiece(index, along, durationMs) {
        const origin = pieceOrigin(index, along);
        Game.place(pieceElements[index], origin.x, origin.y, durationMs);
      }

      function placeAll() {
        positions.forEach((along, index) => placePiece(index, along, 0));
        moveLabelUpdate();
      }

      function moveLabelUpdate() {
        moveLabel.textContent = 'Coups : ' + history.length;
      }

      function listenPieceDrag(element, index) {
        let drag = null;
        element.addEventListener('pointerdown', event => {
          if (isSolvedHere) return;
          event.preventDefault();
          Game.capturePointer(element, event);
          const point = Game.toSvgPoint(svg, event);
          drag = { start: point, from: positions[index], range: rushRange(positions, index), along: positions[index] };
          Game.playSound('select');
        });
        element.addEventListener('pointermove', event => {
          if (drag === null) return;
          const point = Game.toSvgPoint(svg, event);
          const piece = RUSH_PIECES[index];
          const shift = piece.horizontal ? point.x - drag.start.x : point.y - drag.start.y;
          drag.along = clamp(drag.from + shift / RUSH_CELL, drag.range.low, drag.range.high);
          placePiece(index, drag.along, 0);
        });
        function release() {
          if (drag === null) return;
          const landed = Math.round(drag.along);
          const from = drag.from;
          drag = null;
          placePiece(index, landed, 120);
          if (landed === from) {
            Game.wiggle(element, true);
            return;
          }
          history.push(positions.slice());
          positions[index] = landed;
          api.clearHints();
          moveLabelUpdate();
          if (positions[0] === 4) escape();
        }
        element.addEventListener('pointerup', release);
        element.addEventListener('pointercancel', release);
      }

      function escape() {
        isSolvedHere = true;
        const sled = pieceElements[0];
        const exitOrigin = pieceOrigin(0, 7);
        api.later(() => Game.place(sled, exitOrigin.x, exitOrigin.y, 700), 150);
        api.later(() => crowSneers(svg, crow, 262, RUSH_TOP - 52), 700);
        api.later(() => api.solve(), 1500);
      }

      undoButton.addEventListener('click', () => {
        if (isSolvedHere || history.length === 0) return;
        positions = history.pop();
        api.clearHints();
        positions.forEach((along, index) => placePiece(index, along, 150));
        moveLabelUpdate();
      });
      resetButton.addEventListener('click', () => {
        if (isSolvedHere) return;
        positions = rushStartPositions();
        history = [];
        api.clearHints();
        positions.forEach((along, index) => placePiece(index, along, 200));
        moveLabelUpdate();
      });
      tap(crow, () => crowSneers(svg, crow, 262, RUSH_TOP - 52));

      return {
        showHint(level) {
          if (level !== 2 || isSolvedHere) return;
          const move = rushNextMove(positions);
          if (move) pieceElements[move.index].classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : la course sur les toits (mini-jeu, difficile)
     Scotty court tout seul derrière Plume-Noire, vite. Petit saut pour une cheminée, grand saut pour un vide entre
     deux toits ; sous un drap qui sèche, seulement le petit saut (le grand s'emmêle dans le drap). Trois cœurs : une
     chute ou un choc en coûte un et Scotty repart du dernier drapeau ; plus de cœur, il repart du tout début.
     Taper au hasard ne passe pas : chaque obstacle veut le bon saut au bon moment (fenêtre d'environ 0,2 s).
     ------------------------------------------------------------------ */

  const RUN_SPEED = 98;
  const RUN_GROUND = 300;
  const RUN_CAT_X = 74;
  const RUN_SMALL = { duration: 0.54, height: 46 };
  const RUN_BIG = { duration: 0.78, height: 84 };
  const RUN_HEARTS = 3;
  // Le parcours : 'chimney' (petit saut), 'gap' (grand saut), 'sheet' (drap au-dessus d'une cheminée : petit saut seulement),
  // 'flag' (drapeau de reprise). at : distance depuis le départ.
  const RUN_COURSE = [
    { kind: 'chimney', at: 280 }, { kind: 'gap', at: 400 }, { kind: 'chimney', at: 520 },
    { kind: 'sheet', at: 640 }, { kind: 'chimney', at: 720 }, { kind: 'gap', at: 820 },
    { kind: 'flag', at: 940 },
    { kind: 'chimney', at: 1040 }, { kind: 'chimney', at: 1120 }, { kind: 'gap', at: 1220 },
    { kind: 'sheet', at: 1350 }, { kind: 'gap', at: 1450 }, { kind: 'chimney', at: 1560 },
    { kind: 'chimney', at: 1640 }, { kind: 'sheet', at: 1760 }, { kind: 'gap', at: 1860 },
    { kind: 'gap', at: 1970 }, { kind: 'chimney', at: 2080 }, { kind: 'sheet', at: 2170 },
    { kind: 'chimney', at: 2250 }, { kind: 'gap', at: 2340 },
    { kind: 'flag', at: 2460 },
    { kind: 'gap', at: 2560 }, { kind: 'chimney', at: 2670 }, { kind: 'chimney', at: 2750 },
    { kind: 'sheet', at: 2850 }, { kind: 'gap', at: 2950 }, { kind: 'chimney', at: 3060 },
    { kind: 'gap', at: 3150 }, { kind: 'sheet', at: 3270 }, { kind: 'chimney', at: 3350 },
    { kind: 'gap', at: 3440 },
  ];
  const RUN_FINISH = 3600;
  const GAP_WIDTH = 62;
  const CHIMNEY_WIDTH = 14;
  const CHIMNEY_HEIGHT = 20;
  const SHEET_BOTTOM = 76;

  const rooftopRunRoom = {
    id: 'c8-course',
    goal: 'Cours jusqu’au drapeau 🏁 sans perdre tes trois cœurs. Petit saut pour une cheminée ou un drap, grand saut pour un vide entre deux toits.',
    type: 'minijeu',
    difficulty: 3,
    hints: [
      'Le grand saut monte haut : sous un drap qui sèche, il s’y prend les pattes. Là, seulement le petit saut. Après une chute, tu repars du dernier drapeau rouge.',
      'Saute une cheminée quand elle arrive au bout du museau de Scotty. Pour un vide, attends le bord du toit : un grand saut trop tôt retombe dans le trou.',
    ],
    victory: 'Scotty atterrit sur la dernière cheminée, à un bec de Plume-Noire… qui s’envole en ricanant, lui laissant une plume sur le nez. Atchoum ! Le corbeau est déjà deux toits plus loin.',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 200, moonY: 60, horizonY: 236 });
      // une rangée de toits plus proches, dans l'ombre, derrière la course
      svgGroup(gableMarkup(-70, 70, 254, 304, 'c8-slates') + gableMarkup(50, 190, 244, 304, 'c8-tiles') +
        gableMarkup(170, 330, 256, 304, 'c8-slates') + chimneyMarkup(120, 262, 12, 20) +
        '<rect x="-300" y="236" width="900" height="70" fill="#05060f" opacity="0.4"/>', svg);
      // Le monde défile dans ce groupe : les toits, les obstacles, les drapeaux.
      const world = svgGroup('', svg, 'c8-run-world');
      buildCourse();
      const crow = drawCrow(svg, 250, 210, 0.9);
      crow.classList.add('c8-flap');
      const cat = Game.drawCat(svg, RUN_CAT_X, RUN_GROUND, 0.55);
      const heartLabel = Game.el('div', 'duel-status', '');
      const progressBar = Game.el('div', 'progress');
      const progressFill = Game.el('div', 'progress-fill');
      progressBar.appendChild(progressFill);
      const row = Game.el('div', 'row c8-jump-row');
      const smallButton = quickButton('Petit saut', 'hold-button c8-jump', () => jump(RUN_SMALL));
      const bigButton = quickButton('Grand saut', 'hold-button c8-jump big', () => jump(RUN_BIG));
      row.append(smallButton, bigButton);
      api.panel.append(heartLabel, progressBar, row);

      let distanceRun = 0;
      let checkpoint = 0;
      let hearts = RUN_HEARTS;
      let isRunning = false;
      let isFinished = false;
      let jumpState = null;
      let catHeight = 0;

      function buildCourse() {
        let markup = '';
        // Les toits : une bande continue coupée par les vides.
        const gaps = [];
        for (const obstacle of RUN_COURSE) {
          if (obstacle.kind === 'gap') gaps.push(obstacle.at);
        }
        // Chaque pan de toit va du bord du vide précédent jusqu'au vide suivant ; le dernier, au-delà de l'arrivée.
        const edges = gaps.concat([RUN_FINISH + 400]);
        let from = -200;
        edges.forEach((edge, index) => {
          markup += roofBandMarkup(from, edge, RUN_GROUND, index % 2 === 0 ? 'c8-tiles' : 'c8-slates');
          from = edge + GAP_WIDTH;
        });
        for (const obstacle of RUN_COURSE) {
          const x = obstacle.at;
          if (obstacle.kind === 'chimney' || obstacle.kind === 'sheet') {
            markup += chimneyMarkup(x, RUN_GROUND, CHIMNEY_WIDTH, CHIMNEY_HEIGHT);
          }
          if (obstacle.kind === 'sheet') {
            // un drap qui sèche sur une corde tendue entre deux perches
            const top = RUN_GROUND - SHEET_BOTTOM - 34;
            markup += '<path d="M' + (x - 34) + ' ' + RUN_GROUND + ' V' + (top - 6) + ' M' + (x + 34) + ' ' + RUN_GROUND + ' V' + (top - 6) + '" stroke="#5a4030" stroke-width="2.4"/>' +
              '<path d="M' + (x - 34) + ' ' + (top - 4) + ' Q' + x + ' ' + (top + 2) + ' ' + (x + 34) + ' ' + (top - 4) + '" stroke="#ddd" stroke-width="1" fill="none"/>' +
              '<path class="c8-sheet" d="M' + (x - 26) + ' ' + (top - 2) + ' H' + (x + 26) + ' V' + (RUN_GROUND - SHEET_BOTTOM) + ' q-13 4 -26 0 q-13 -4 -26 0 Z" fill="#e8e4f0" stroke="#a8a4c0" stroke-width="0.8"/>' +
              '<path d="M' + (x - 10) + ' ' + top + ' V' + (RUN_GROUND - SHEET_BOTTOM - 2) + '" stroke="#c8c4dc" stroke-width="1"/>';
          }
          if (obstacle.kind === 'flag') {
            markup += '<path d="M' + x + ' ' + RUN_GROUND + ' V' + (RUN_GROUND - 40) + '" stroke="#d9b45a" stroke-width="1.6"/>' +
              '<path d="M' + x + ' ' + (RUN_GROUND - 40) + ' l16 5 l-16 5 Z" fill="#d64541"/>';
          }
        }
        markup += chimneyMarkup(RUN_FINISH + 40, RUN_GROUND, 26, 46) +
          '<text x="' + (RUN_FINISH + 40) + '" y="' + (RUN_GROUND - 60) + '" font-size="14" text-anchor="middle">🏁</text>';
        world.innerHTML = markup;
      }

      function showHearts() {
        let text = '';
        for (let index = 0; index < RUN_HEARTS; index += 1) text += index < hearts ? '❤️' : '🖤';
        heartLabel.textContent = text;
      }

      function placeWorld() {
        world.setAttribute('transform', 'translate(' + (RUN_CAT_X - distanceRun) + ' 0)');
      }

      function jump(kind) {
        if (!isRunning || jumpState !== null) return;
        jumpState = { kind: kind, time: 0 };
        Game.playSound('select');
      }

      // Où est Scotty par rapport aux obstacles ? Renvoie 'fall', 'bump' ou null.
      function collision() {
        for (const obstacle of RUN_COURSE) {
          const offset = distanceRun - obstacle.at;
          if (obstacle.kind === 'gap') {
            // Au-dessus du vide, les pattes au niveau du toit : il tombe.
            const isOverGap = distanceRun > obstacle.at + 6 && distanceRun < obstacle.at + GAP_WIDTH - 6;
            if (isOverGap && catHeight <= 0) return 'fall';
          }
          if (obstacle.kind === 'chimney' || obstacle.kind === 'sheet') {
            const isTouchingChimney = Math.abs(offset) < CHIMNEY_WIDTH / 2 + 3 && catHeight < CHIMNEY_HEIGHT;
            if (isTouchingChimney) return 'bump';
          }
          if (obstacle.kind === 'sheet') {
            // La tête de Scotty (24 au-dessus des pattes) dans le drap : seul le grand saut monte jusque-là.
            const isUnderSheet = Math.abs(offset) < 30;
            if (isUnderSheet && catHeight + 24 > SHEET_BOTTOM) return 'bump';
          }
        }
        return null;
      }

      function crash(kind) {
        isRunning = false;
        jumpState = null;
        Game.playSound('wrong');
        if (kind === 'fall') {
          Game.moveCat(cat, RUN_CAT_X, RUN_GROUND + 70, 400);
          Game.emote(svg, RUN_CAT_X, RUN_GROUND - 10, '😱');
        } else {
          replayClass(cat, 'c8-bonk');
          Game.emote(svg, RUN_CAT_X, RUN_GROUND - 40, '💫');
        }
        crowSneers(svg, crow, 250, 160);
        hearts -= 1;
        showHearts();
        api.later(() => {
          // Plus de cœur : tout le parcours est à refaire.
          if (hearts <= 0) {
            hearts = RUN_HEARTS;
            checkpoint = 0;
            showHearts();
          }
          distanceRun = checkpoint;
          catHeight = 0;
          placeWorld();
          Game.moveCat(cat, RUN_CAT_X, RUN_GROUND, 0);
          countdown(api, 150, 150, () => {
            isRunning = true;
          });
        }, 1100);
      }

      function finish() {
        isRunning = false;
        isFinished = true;
        Game.moveCat(crow, 360, 60, 1400);
        Game.emote(svg, 250, 170, '😏');
        api.later(() => api.solve(), 1500);
      }

      api.onFrame(elapsed => {
        if (!isRunning) return;
        distanceRun += RUN_SPEED * elapsed;
        if (jumpState !== null) {
          jumpState.time += elapsed;
          const progress = jumpState.time / jumpState.kind.duration;
          if (progress >= 1) {
            jumpState = null;
            catHeight = 0;
          } else {
            catHeight = 4 * jumpState.kind.height * progress * (1 - progress);
          }
        }
        // Les drapeaux de reprise passés.
        for (const obstacle of RUN_COURSE) {
          if (obstacle.kind === 'flag' && distanceRun >= obstacle.at && checkpoint < obstacle.at) {
            checkpoint = obstacle.at;
            Game.playTone(990, 120);
          }
        }
        placeWorld();
        Game.moveCat(cat, RUN_CAT_X, RUN_GROUND - catHeight, 0);
        progressFill.style.width = (100 * Math.min(1, distanceRun / RUN_FINISH)).toFixed(1) + '%';
        const hit = collision();
        if (hit) {
          crash(hit);
          return;
        }
        if (distanceRun >= RUN_FINISH) finish();
      });

      placeWorld();
      showHearts();
      countdown(api, 150, 150, () => {
        isRunning = true;
      });
      tap(crow, () => crowSneers(svg, crow, 250, 160));

      return {
        showHint(level) {
          if (level === 2 && !isFinished) {
            smallButton.classList.add('hinted');
            bigButton.classList.add('hinted');
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : le cerf-volant (téléphone, moyen mais exigeant)
     Le vent souffle en un couloir qui se promène dans le ciel (les traits qui montent). Le cerf-volant ne grimpe que
     dans ce couloir ; dehors, il descend. Il faut le suivre en penchant le téléphone (ou en gardant ◀ ▶ appuyé)
     jusqu'à décrocher la clé que Plume-Noire a pendue tout en haut de la flèche. La girouette annonce de quel côté
     le vent va partir. Au sol, le cerf-volant s'écrase et repart de presque rien. Le couloir est étroit, le vent
     vif et peu reposé : il faut partir dès que la girouette tourne.
     ------------------------------------------------------------------ */

  const KITE_CLIMB = 6.5;
  const KITE_FALL = 14;
  const KITE_LOW_Y = 300;
  const KITE_HIGH_Y = 52;

  const kiteRoom = {
    id: 'c8-cerf-volant',
    goal: 'Fais monter le cerf-volant jusqu’à la clé. Il ne monte que dans le couloir de vent : penche le téléphone (ou ◀ ▶) pour l’y garder.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'Le couloir de vent, c’est la bande pâle où les traits blancs filent vers le haut. Il rétrécit en montant : reste bien au milieu.',
      'Regarde la girouette sur la cheminée : son coq montre de quel côté le vent va partir. Pars dès qu’il tourne, sans attendre de sortir du couloir.',
    ],
    victory: 'Le cerf-volant cueille la clé au bout de la flèche, juste sous le bec de Plume-Noire, qui en perd une plume de rage. Scotty enroule la ficelle, la clé dorée se balance au bout.',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 60, moonY: 66, horizonY: 300 });
      // la flèche du château, tout en haut, avec la clé pendue et Plume-Noire perché
      svgGroup(
        '<path d="M150 -40 L138 60 H162 Z" fill="#1a1838"/>' +
        '<path d="M150 -40 V-70" stroke="#2a2a3a" stroke-width="2"/>' +
        '<path d="M150 22 q10 4 6 14" stroke="#d9b45a" stroke-width="1" fill="none"/>', svg);
      const key = svgGroup('<g class="c8-key-swing"><circle cx="157" cy="40" r="4" fill="none" stroke="#f2c14e" stroke-width="2"/><path d="M157 44 v12 M157 50 h4 M157 54 h3" stroke="#f2c14e" stroke-width="2"/></g>', svg, 'c8-key');
      const crow = drawCrow(svg, 150, 22, 0.8);
      // le couloir de vent : une bande pâle et des traits qui montent
      const windBand = svgGroup(
        // la bande a la largeur du couloir : 27 de chaque côté en bas, 16 tout en haut
        '<path class="c8-band-body" d="M-27 330 L-16 40 H16 L27 330 Z" fill="#cfd8ff" opacity="0.1"/>' +
        '<path class="c8-streak" d="M-15 330 L-9 40" stroke="#e8eeff" stroke-width="1.4" stroke-dasharray="10 26" opacity="0.6"/>' +
        '<path class="c8-streak slow" d="M1 330 V40" stroke="#e8eeff" stroke-width="1.2" stroke-dasharray="14 30" opacity="0.5"/>' +
        '<path class="c8-streak" d="M16 330 L10 40" stroke="#e8eeff" stroke-width="1.4" stroke-dasharray="8 22" opacity="0.6"/>', svg, 'c8-wind-band');
      // le toit de Scotty, la cheminée et la girouette qui annonce le vent
      svgGroup(roofBandMarkup(-300, 600, 330, 'c8-tiles') + chimneyMarkup(40, 330, 22, 40), svg);
      const vane = svgGroup(weathervaneMarkup(0, 0, 1.1), svg, 'c8-big-vane');
      vane.setAttribute('transform', 'translate(40 278)');
      const vaneArrow = vane.querySelector('.c8-vane');
      vaneArrow.classList.remove('c8-vane');
      vaneArrow.classList.add('c8-vane-turn');
      const string = Game.svgEl('path', { d: '', stroke: '#e8e2d0', 'stroke-width': 0.9, fill: 'none', opacity: 0.8 }, svg);
      const kite = svgGroup(
        '<path d="M0 -16 L11 0 L0 18 L-11 0 Z" fill="#d64541" stroke="#7a1f1b" stroke-width="1"/>' +
        '<path d="M0 -16 V18 M-11 0 H11" stroke="#f2c14e" stroke-width="1"/>' +
        '<path d="M0 -16 L11 0 L0 0 Z" fill="#e8655e"/>' +
        '<path class="c8-kite-tail" d="M0 18 q-6 8 0 14 q6 8 0 14 q-6 8 0 14" stroke="#f2c14e" stroke-width="1.2" fill="none"/>' +
        '<path d="M-3 26 l6 2 M-3 40 l6 2 M-3 54 l6 2" stroke="#4fae5a" stroke-width="2.4"/>', svg, 'c8-kite');
      kite.dataset.scale = 1;
      Game.drawMouse(svg, 176, 346, 1);
      const cat = Game.drawCat(svg, 120, 346, 0.95);

      const leftButton = holdButton('◀');
      const rightButton = holdButton('▶');
      const row = Game.el('div', 'row c8-jump-row');
      row.append(leftButton.element, rightButton.element);
      const note = Game.el('div', 'panel-note', 'Penche le téléphone, ou garde ◀ ▶ appuyé.');
      api.panel.append(row, note);
      Game.addSensorButton(api.panel, api.toast);

      let kiteX = 150;
      let altitude = 12;
      let windX = 150;
      let windTarget = 150;
      let windSpeed = 30;
      let isWindMoving = false;
      let calmTime = 2;
      let tilt = 0;
      let isCrashed = false;
      let isDone = false;

      api.onTilt(x => {
        tilt = x;
      });

      // Le vent choisit sa prochaine destination pendant qu'il se repose ; la girouette la montre aussitôt.
      function chooseNextWind() {
        let target = 40 + api.random() * 220;
        if (Math.abs(target - windX) < 80) target = windX < 150 ? windX + 110 : windX - 110;
        windTarget = clamp(target, 40, 260);
        vaneArrow.style.transform = windTarget < windX ? 'scaleX(-1)' : 'scaleX(1)';
      }

      function kiteY() {
        return KITE_LOW_Y - (KITE_LOW_Y - KITE_HIGH_Y) * altitude / 100;
      }

      function crash() {
        isCrashed = true;
        Game.playSound('wrong');
        Game.moveCat(kite, kiteX, 320, 500);
        Game.emote(svg, kiteX, 300, '💥');
        crowSneers(svg, crow, 150, -4);
        api.later(() => {
          altitude = 12;
          kiteX = 150;
          windX = 150;
          isWindMoving = false;
          calmTime = 1.6;
          chooseNextWind();
          isCrashed = false;
        }, 1600);
      }

      function grabKey() {
        isDone = true;
        Game.playSound('pick');
        replayClass(crow, 'c8-sneer');
        Game.emote(svg, 150, -6, '😤');
        key.style.transition = 'transform 1.2s ease-in';
        key.style.transform = 'translate(' + (120 - 157) + 'px, ' + (300 - 50) + 'px)';
        Game.moveCat(kite, 120, 300, 1200);
        api.later(() => api.solve(), 1400);
      }

      chooseNextWind();

      api.onFrame(elapsed => {
        if (isDone) return;
        // Le vent : un temps de repos (la girouette annonce le départ), puis il file vers sa destination.
        if (!isWindMoving) {
          calmTime -= elapsed;
          if (calmTime <= 0) {
            isWindMoving = true;
            windSpeed = 34 + api.random() * 26;
          }
        } else {
          const gap = windTarget - windX;
          windX += Math.sign(gap) * Math.min(windSpeed * elapsed, Math.abs(gap));
          if (Math.abs(windTarget - windX) < 0.5) {
            isWindMoving = false;
            calmTime = 0.7 + api.random() * 0.9;
            chooseNextWind();
          }
        }
        windBand.setAttribute('transform', 'translate(' + windX.toFixed(1) + ' 0)');
        if (isCrashed) return;
        // Le cerf-volant : le téléphone penché ou les boutons le poussent de côté.
        let push = tilt * 110;
        if (leftButton.isHeld()) push = -80;
        if (rightButton.isHeld()) push = 80;
        kiteX = clamp(kiteX + push * elapsed, 14, 286);
        // Le couloir rétrécit en montant.
        const halfWidth = 27 - altitude * 0.11;
        const isInWind = Math.abs(kiteX - windX) < halfWidth;
        altitude += (isInWind ? KITE_CLIMB : -KITE_FALL) * elapsed;
        kite.classList.toggle('c8-kite-drooping', !isInWind);
        if (altitude >= 100) {
          grabKey();
          return;
        }
        if (altitude <= 0) {
          crash();
          return;
        }
        const y = kiteY();
        Game.moveCat(kite, kiteX, y, 0);
        string.setAttribute('d', 'M132 318 Q' + ((132 + kiteX) / 2) + ' ' + (y + 40 + (100 - altitude) * 0.3) + ' ' + kiteX + ' ' + (y + 18));
      });

      Game.moveCat(kite, kiteX, kiteY(), 0);
      tap(crow, () => crowSneers(svg, crow, 150, -4));
      tap(cat, () => Game.wiggle(cat, true));

      return {
        showHint(level) {
          if (level === 2) vane.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : les cordes à linge (logique, difficile), façon « Untangle »
     Douze crochets, vingt-trois cordes : déplacer les crochets jusqu'à ce qu'aucune corde n'en croise une autre.
     Les cordes qui se croisent, ou qui passent sur un crochet qui n'est pas le leur, sont rouges. Un crochet lâché
     sur un autre revient d'où il vient (empiler les crochets ou les aligner ne triche pas). Le dessin démêlé existe :
     un quadrillage de 3 crochets sur 4 avec une diagonale dans chaque case ; presque tout triangulé, il ne laisse
     guère de jeu. Départ : 46 croisements. Douze crochets lâchés au hasard : jamais démêlés en 200 000 essais
     (essai jetable).
     ------------------------------------------------------------------ */

  const LINE_PAIRS = [
    [0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11],
    [0, 3], [3, 6], [6, 9], [1, 4], [4, 7], [7, 10], [2, 5], [5, 8], [8, 11],
    [1, 3], [1, 5], [4, 6], [4, 8], [7, 9], [8, 10],
  ];
  // Départ : douze points sur un cercle, dans le désordre.
  const HOOK_STARTS = [[181, 326], [264, 181], [233, 295], [181, 98], [264, 243], [119, 326], [67, 295], [36, 243], [36, 181], [233, 129], [67, 129], [119, 98]];
  // Deux crochets plus proches que ça : le second revient d'où il vient.
  const HOOK_MIN_GAP = 30;
  // Une corde qui passe à moins de ça du centre d'un autre crochet passe dessus : elle compte comme un croisement.
  const HOOK_ROPE_GAP = 9;
  const LAUNDRY_COLORS = ['#e8e4f0', '#d64541', '#3a86c8', '#f2c84b', '#4fae5a', '#e8609c', '#9454c4'];

  // Les segments [a, b] et [c, d] se croisent-ils (hors extrémités communes) ?
  function segmentsCross(a, b, c, d) {
    function side(p, q, r) {
      return Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    }
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  }

  // Un petit linge qui pend sous le milieu d'une corde : chaussette, chemise, culotte ou mouchoir.
  function laundryMarkup(kind, color) {
    if (kind === 0) return '<path d="M-3 0 v9 q0 4 5 4 h3 v-4 h-3 v-9 Z" fill="' + color + '" stroke="#0004" stroke-width="0.6"/>';
    if (kind === 1) return '<path d="M-8 0 h16 l3 5 l-3 1 v9 h-10 v-9 l-3 -1 Z" fill="' + color + '" stroke="#0004" stroke-width="0.6"/>';
    if (kind === 2) return '<path d="M-7 0 h14 v5 l-2 8 h-4 l-1 -6 l-1 6 h-4 l-2 -8 Z" fill="' + color + '" stroke="#0004" stroke-width="0.6"/>';
    return '<path d="M-6 0 h12 l-6 10 Z" fill="' + color + '" stroke="#0004" stroke-width="0.6"/>';
  }

  const clotheslineRoom = {
    id: 'c8-linge',
    goal: 'Déplace les crochets jusqu’à ce qu’aucune corde n’en croise une autre. Une corde rouge en croise une autre ou passe sur un crochet.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Repère les crochets qui ont le plus de cordes : ils vont au milieu. Range ensuite leurs voisins autour d’eux, un par un, en regardant le compteur baisser.',
      'Une fois démêlé, le dessin est un quadrillage de trois crochets de large sur quatre de haut, avec une diagonale dans chaque case. Les deux crochets qui brillent vont au milieu.',
    ],
    victory: 'Plus un seul nœud : les draps claquent au vent comme des voiles. Pépite fait un tour de corde en équilibriste, et Plume-Noire, vexé, trouve une chaussette sur sa tête.',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 236, moonY: 30, horizonY: 96, isMiddleShown: false });
      // la terrasse de toit, plate, avec une margelle
      svgGroup('<rect x="-300" y="64" width="900" height="400" fill="url(#c8-lead)"/>' +
        '<rect x="-300" y="64" width="900" height="400" fill="#05060f" opacity="0.25"/>' +
        '<rect x="-300" y="60" width="900" height="7" fill="#6a6478"/>', svg);
      const crow = drawCrow(svg, 272, 58, 0.8);
      // Scotty et Pépite regardent depuis le coin ; les crochets passent par-dessus eux.
      Game.drawCat(svg, 30, 352, 0.6);
      Game.drawMouse(svg, 62, 352, 0.8);
      const lineLayer = svgGroup('', svg, 'c8-lines');
      const hookLayer = svgGroup('', svg);

      const hooks = [];
      const lines = [];
      LINE_PAIRS.forEach((pair, index) => {
        const line = Game.svgEl('line', { stroke: '#d8d0c0', 'stroke-width': 2, 'stroke-linecap': 'round' }, lineLayer);
        const cloth = svgGroup(laundryMarkup(index % 4, LAUNDRY_COLORS[index % LAUNDRY_COLORS.length]), lineLayer, 'c8-cloth');
        lines.push({ pair: pair, line: line, cloth: cloth });
      });
      HOOK_STARTS.forEach((start, index) => {
        const hook = svgGroup(
          '<circle r="18" fill="transparent"/>' +
          '<circle r="11" fill="#5a4030" stroke="#2a1a10" stroke-width="1.2"/>' +
          '<circle r="6" fill="none" stroke="#d9b45a" stroke-width="2.4"/>' +
          '<circle cx="-3" cy="-4" r="2" fill="#fff" opacity="0.3"/>', hookLayer, 'c8-hook draggable');
        hooks.push({ x: start[0], y: start[1], element: hook });
        listenHookDrag(index);
      });

      const crossLabel = Game.el('div', 'duel-status', '');
      api.panel.append(crossLabel);
      let isDone = false;

      function crossingCount() {
        let count = 0;
        for (const item of lines) item.isCrossing = false;
        for (let i = 0; i < lines.length; i += 1) {
          for (let j = i + 1; j < lines.length; j += 1) {
            const first = lines[i].pair;
            const second = lines[j].pair;
            const isSharingHook = first[0] === second[0] || first[0] === second[1] || first[1] === second[0] || first[1] === second[1];
            if (isSharingHook) continue;
            if (segmentsCross(hooks[first[0]], hooks[first[1]], hooks[second[0]], hooks[second[1]])) {
              count += 1;
              lines[i].isCrossing = true;
              lines[j].isCrossing = true;
            }
          }
        }
        // Une corde qui passe sur un crochet qui n'est pas le sien.
        for (const item of lines) {
          const a = hooks[item.pair[0]];
          const b = hooks[item.pair[1]];
          hooks.forEach((hook, index) => {
            const isOwnHook = index === item.pair[0] || index === item.pair[1];
            if (isOwnHook) return;
            if (distanceToSegment(hook.x, hook.y, a, b) < HOOK_ROPE_GAP) {
              count += 1;
              item.isCrossing = true;
            }
          });
        }
        return count;
      }

      function redraw() {
        hooks.forEach(hook => hook.element.setAttribute('transform', 'translate(' + hook.x.toFixed(1) + ' ' + hook.y.toFixed(1) + ')'));
        const count = crossingCount();
        for (const item of lines) {
          const a = hooks[item.pair[0]];
          const b = hooks[item.pair[1]];
          item.line.setAttribute('x1', a.x);
          item.line.setAttribute('y1', a.y);
          item.line.setAttribute('x2', b.x);
          item.line.setAttribute('y2', b.y);
          item.line.setAttribute('stroke', item.isCrossing ? '#e0483e' : '#e8e0cc');
          item.cloth.setAttribute('transform', 'translate(' + ((a.x + b.x) / 2).toFixed(1) + ' ' + ((a.y + b.y) / 2).toFixed(1) + ')');
        }
        crossLabel.textContent = 'Croisements : ' + count;
        return count;
      }

      // Ce crochet est-il posé à moins de HOOK_MIN_GAP d'un autre ?
      function isTooCloseToAnotherHook(index) {
        const hook = hooks[index];
        for (let other = 0; other < hooks.length; other += 1) {
          if (other === index) continue;
          if (distance(hook.x, hook.y, hooks[other].x, hooks[other].y) < HOOK_MIN_GAP) return true;
        }
        return false;
      }

      function listenHookDrag(index) {
        const hook = hooks[index];
        let isDragging = false;
        let dragStart = null;
        hook.element.addEventListener('pointerdown', event => {
          if (isDone) return;
          event.preventDefault();
          Game.capturePointer(hook.element, event);
          isDragging = true;
          dragStart = { x: hook.x, y: hook.y };
          hook.element.classList.add('c8-grabbed');
          Game.playSound('select');
        });
        hook.element.addEventListener('pointermove', event => {
          if (!isDragging) return;
          const point = Game.toSvgPoint(svg, event);
          hook.x = clamp(point.x, 16, 284);
          hook.y = clamp(point.y, 78, 338);
          redraw();
        });
        function release() {
          if (!isDragging) return;
          isDragging = false;
          hook.element.classList.remove('c8-grabbed');
          api.clearHints();
          if (isTooCloseToAnotherHook(index)) {
            // Posé sur un autre crochet : il revient d'où il vient.
            hook.x = dragStart.x;
            hook.y = dragStart.y;
            Game.wiggle(hook.element);
          }
          if (redraw() === 0) untangled();
        }
        hook.element.addEventListener('pointerup', release);
        hook.element.addEventListener('pointercancel', release);
      }

      function untangled() {
        isDone = true;
        for (const item of lines) item.cloth.classList.add('c8-flutter');
        api.later(() => {
          Game.emote(svg, 272, 20, '🧦');
          replayClass(crow, 'c8-sneer');
        }, 500);
        api.later(() => api.solve(), 1500);
      }

      redraw();
      tap(crow, () => crowSneers(svg, crow, 272, 20));

      return {
        showHint(level) {
          // Les deux crochets du milieu (ceux qui ont le plus de cordes).
          if (level === 2 && !isDone) {
            hooks[4].element.classList.add('hinted');
            hooks[7].element.classList.add('hinted');
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : Suie la ramoneuse (astuce, moyen, en deux étapes)
     Une petite voix tousse dans une des six cheminées. Sa fumée à elle sort par bouffées noires, À CONTRE-VENT
     (Suie bat des ailes), quand celle des autres file tranquillement avec le vent. Piège : une autre cheminée
     crache aussi une fumée noire (un feu de charbon), mais avec le vent. Deux étapes :
       1. la corde seule est trop légère : le tirage de la cheminée la recrache. Il faut d'abord y attacher le
          boulet du ramoneur, qui traîne sur le toit (le glisser sur le bout de la corde) ;
       2. glisser le bout de la corde dans la bonne cheminée, puis attendre qu'elle tressaute pour tirer (1,1 s).
     Mauvaise cheminée : une vieille chaussette, un nuage de suie, Scotty tout noir le temps de s'ébrouer, et Suie,
     effrayée, file par les conduits dans une autre cheminée. Tirer trop tôt ou trop tard : la corde remonte vide.
     Toucher une cheminée ne dit rien : il faut regarder les fumées.
     ------------------------------------------------------------------ */

  const SUIE_CHIMNEYS = [
    { x: 30, height: 52 }, { x: 80, height: 74 }, { x: 128, height: 46 },
    { x: 176, height: 66 }, { x: 224, height: 50 }, { x: 270, height: 70 },
  ];
  const SUIE_BASE = 278;
  const ROPE_HOME = { x: 34, y: 318 };
  // La cheminée du feu de charbon : fumée noire, mais avec le vent. Suie n'y va jamais.
  const SUIE_DECOY = 4;
  const BALL_HOME = { x: 250, y: 336 };
  const TUG_WINDOW_MS = 1100;

  const sootRoom = {
    id: 'c8-suie',
    goal: 'Remonte celui qui tousse dans une des cheminées. Glisse le bout de la corde dans la bonne, puis touche-la dès qu’elle tressaute.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Le vent couche toutes les fumées du même côté, sauf une. Attention, la noirceur ne suffit pas : regarde dans quel sens part la fumée.',
      'Si la corde ressort toute seule, elle est trop légère : glisse d’abord le boulet de fer sur son bout. Puis descends-la là où la fumée remonte le vent.',
    ],
    victory: 'Une petite chauve-souris jaillit de la cheminée, noire de suie, un hérisson de ramoneur à la patte. « Atchoum ! Merci, le chat. Moi, c’est Suie. Je vois dans le noir : je connais tous les chemins de ces toits. »',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 54, moonY: 40, horizonY: 160 });
      let markup = roofBandMarkup(-300, 600, SUIE_BASE, 'c8-slates');
      SUIE_CHIMNEYS.forEach(chimney => {
        markup += chimneyMarkup(chimney.x, SUIE_BASE + 4, 26, chimney.height);
      });
      svgGroup(markup, svg);
      // les fumées : une par cheminée
      const smokes = SUIE_CHIMNEYS.map(chimney => svgGroup(smokeMarkup(chimney.x, SUIE_BASE - chimney.height - 14), svg).firstChild);
      // des zones à toucher sur la bouche de chaque cheminée
      const mouths = SUIE_CHIMNEYS.map(chimney => Game.svgEl('rect', {
        x: chimney.x - 20, y: SUIE_BASE - chimney.height - 22, width: 40, height: 34, fill: 'transparent',
      }, svg));
      const crow = drawCrow(svg, 252, 128, 0.7);
      // Scotty et la corde enroulée à ses pieds ; le bout de la corde se glisse jusqu'à une cheminée
      svgGroup('<ellipse cx="34" cy="330" rx="16" ry="6" fill="#c9a26a" stroke="#6b4a2a" stroke-width="1.2"/>' +
        '<ellipse cx="34" cy="326" rx="12" ry="4.5" fill="none" stroke="#a8824a" stroke-width="1.4"/>' +
        '<ellipse cx="34" cy="323" rx="8" ry="3" fill="none" stroke="#a8824a" stroke-width="1.4"/>', svg);
      const cat = Game.drawCat(svg, 92, 346, 0.95);
      Game.drawMouse(svg, 140, 348, 0.9);
      const ropeLine = Game.svgEl('path', { d: '', stroke: '#c9a26a', 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' }, svg);
      const ropeEnd = svgGroup(
        '<circle r="20" fill="transparent"/>' +
        '<circle r="7" fill="none" stroke="#c9a26a" stroke-width="3"/>' +
        '<path d="M-3 6 l3 8 l3 -8" fill="#6b4a2a"/>', svg, 'c8-rope-end');
      // le boulet du ramoneur, au bout du toit, et le même boulet une fois attaché au bout de la corde
      const ball = svgGroup(
        '<circle cx="' + BALL_HOME.x + '" cy="' + BALL_HOME.y + '" r="20" fill="transparent"/>' +
        '<ellipse cx="' + BALL_HOME.x + '" cy="' + (BALL_HOME.y + 8) + '" rx="10" ry="3" fill="#000" opacity="0.35"/>' +
        '<circle cx="' + BALL_HOME.x + '" cy="' + BALL_HOME.y + '" r="8" fill="#3a3a46" stroke="#14141a" stroke-width="1"/>' +
        '<circle cx="' + (BALL_HOME.x - 2.5) + '" cy="' + (BALL_HOME.y - 2.5) + '" r="2.4" fill="#8a8aa0" opacity="0.6"/>' +
        '<circle cx="' + BALL_HOME.x + '" cy="' + (BALL_HOME.y - 10) + '" r="3" fill="none" stroke="#6a6a7a" stroke-width="1.6"/>', svg, 'c8-ball');
      const ropeBall = svgGroup('<circle cx="0" cy="18" r="7" fill="#3a3a46" stroke="#14141a" stroke-width="1"/><circle cx="-2" cy="16" r="2" fill="#8a8aa0" opacity="0.6"/>', ropeEnd, 'c8-rope-ball');
      ropeBall.style.display = 'none';
      const bat = drawBat(svg, 0, 0, 1.1);
      bat.style.display = 'none';

      let suieAt = 3;
      let state = 'ready';
      let ropeAt = null;
      let tugTimer = null;
      let hasWeight = false;

      function showSmokes() {
        smokes.forEach((smoke, index) => {
          smoke.classList.toggle('against', index === suieAt);
          // Les bouffées noires (Suie, et le feu de charbon), cernées de clair pour se voir sur le ciel de nuit.
          const isBlack = index === suieAt || index === SUIE_DECOY;
          const puffs = smoke.querySelectorAll('.c8-puff');
          for (const puff of puffs) {
            puff.setAttribute('fill', isBlack ? '#141218' : '#9aa0bc');
            puff.setAttribute('stroke', isBlack ? '#b0aac0' : 'none');
            puff.setAttribute('stroke-width', '0.8');
          }
        });
      }

      // La toux de Suie, toutes les deux secondes et demie.
      function cough() {
        if (state === 'free') return;
        Game.playTone(210, 70);
        api.later(() => Game.playTone(190, 80), 160);
        api.later(cough, 2500);
      }

      function mouthPoint(index) {
        const chimney = SUIE_CHIMNEYS[index];
        return { x: chimney.x, y: SUIE_BASE - chimney.height - 14 };
      }

      function placeRope(x, y, depth) {
        ropeEnd.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        const sag = Math.max(10, 50 - distance(ROPE_HOME.x, ROPE_HOME.y, x, y) * 0.1);
        let path = 'M' + ROPE_HOME.x + ' ' + ROPE_HOME.y + ' Q' + ((ROPE_HOME.x + x) / 2) + ' ' + (Math.max(ROPE_HOME.y, y) + sag) + ' ' + x + ' ' + y;
        if (depth) path += ' V' + (y + depth);
        ropeLine.setAttribute('d', path);
      }

      function ropeHome(isDim) {
        ropeAt = null;
        placeRope(ROPE_HOME.x + 6, ROPE_HOME.y - 6, 0);
        ropeEnd.classList.toggle('c8-dim', Boolean(isDim));
      }

      // Glisser le bout de la corde.
      let drag = false;
      ropeEnd.classList.add('draggable');
      ropeEnd.addEventListener('pointerdown', event => {
        if (state === 'tug') {
          pull();
          return;
        }
        if (state !== 'ready') {
          if (state === 'lowering') pullTooEarly();
          return;
        }
        event.preventDefault();
        Game.capturePointer(ropeEnd, event);
        drag = true;
      });
      ropeEnd.addEventListener('pointermove', event => {
        if (!drag) return;
        const point = Game.toSvgPoint(svg, event);
        placeRope(point.x, point.y, 0);
      });
      function release(event) {
        if (!drag) return;
        drag = false;
        const point = Game.toSvgPoint(svg, event);
        let chosen = -1;
        SUIE_CHIMNEYS.forEach((chimney, index) => {
          const mouth = mouthPoint(index);
          if (Math.abs(point.x - mouth.x) < 14 && Math.abs(point.y - mouth.y) < 12) chosen = index;
        });
        if (chosen < 0) {
          ropeHome(false);
          return;
        }
        lower(chosen);
      }
      ropeEnd.addEventListener('pointerup', release);
      ropeEnd.addEventListener('pointercancel', release);

      // Le boulet : lâché sur le bout de la corde (ou sur le rouleau), il s'y attache.
      Game.makeDraggable(svg, ball, {
        canDrag: () => !hasWeight,
        onTap() {
          Game.wiggle(ball, true);
        },
        onDrop(point) {
          const isOnRope = distance(point.x, point.y, ROPE_HOME.x + 6, ROPE_HOME.y - 6) < 34;
          if (!isOnRope) return false;
          hasWeight = true;
          api.clearHints();
          ball.style.display = 'none';
          ropeBall.style.display = '';
          Game.playSound('pick');
          return true;
        },
      });

      function lower(index) {
        state = 'lowering';
        ropeAt = index;
        api.clearHints();
        const mouth = mouthPoint(index);
        placeRope(mouth.x, mouth.y, 0);
        Game.playSound('select');
        if (!hasWeight) {
          // Trop légère : le tirage de la cheminée la recrache.
          api.later(() => {
            if (state === 'lowering' && ropeAt === index) ropeBlownOut(index);
          }, 800);
          return;
        }
        api.later(() => {
          if (state !== 'lowering' || ropeAt !== index) return;
          if (index === suieAt) {
            // Suie attrape la corde : elle tressaute.
            state = 'tug';
            ropeEnd.classList.add('c8-tug');
            Game.emote(svg, mouth.x, mouth.y - 20, '❗');
            Game.playTone(660, 90);
            tugTimer = api.later(slip, TUG_WINDOW_MS);
          } else {
            wrongChimney(index);
          }
        }, 1300);
      }

      function ropeBlownOut(index) {
        state = 'wait';
        const mouth = mouthPoint(index);
        Game.playSound('nope');
        Game.emote(svg, mouth.x, mouth.y - 24, '💨');
        placeRope(mouth.x, mouth.y - 40, 0);
        api.later(() => {
          ropeHome(true);
          Game.wiggle(ball, true);
        }, 400);
        api.later(() => {
          state = 'ready';
          ropeEnd.classList.remove('c8-dim');
        }, 1800);
      }

      function pullTooEarly() {
        // Remonte trop tôt : rien au bout.
        state = 'wait';
        Game.wiggle(ropeEnd);
        Game.emote(svg, mouthPoint(ropeAt).x, mouthPoint(ropeAt).y - 20, '💨');
        ropeHome(true);
        api.later(() => {
          state = 'ready';
          ropeEnd.classList.remove('c8-dim');
        }, 2500);
      }

      function slip() {
        // Trop tard : Suie lâche prise, la corde remonte vide.
        if (state !== 'tug') return;
        state = 'wait';
        ropeEnd.classList.remove('c8-tug');
        Game.playSound('nope');
        Game.emote(svg, mouthPoint(ropeAt).x, mouthPoint(ropeAt).y - 20, '💨');
        ropeHome(true);
        api.later(() => {
          state = 'ready';
          ropeEnd.classList.remove('c8-dim');
        }, 2500);
      }

      function wrongChimney(index) {
        state = 'wait';
        const mouth = mouthPoint(index);
        Game.playSound('wrong');
        // une vieille chaussette au bout de la corde, et un nuage de suie
        const sock = svgGroup('<path d="M-4 0 v10 q0 5 6 5 h4 v-5 h-4 v-10 Z" fill="#6a6a7a" stroke="#2a2a3a" stroke-width="0.8"/>', svg, 'c8-sock');
        sock.setAttribute('transform', 'translate(' + mouth.x + ' ' + (mouth.y + 4) + ')');
        const cloud = svgGroup('<circle cx="0" cy="0" r="16" fill="#1a1820"/><circle cx="14" cy="-6" r="12" fill="#22202a"/><circle cx="-12" cy="-8" r="11" fill="#22202a"/>', svg, 'c8-soot');
        cloud.setAttribute('transform', 'translate(' + mouth.x + ' ' + (mouth.y - 6) + ')');
        cat.classList.add('c8-sooty');
        Game.emote(svg, 92, 280, '🤧');
        crowSneers(svg, crow, 252, 96);
        // Suie, effrayée, file par les conduits jusqu'à une autre cheminée.
        let next = suieAt;
        while (next === suieAt || next === index || next === SUIE_DECOY) next = Math.floor(api.random() * SUIE_CHIMNEYS.length);
        suieAt = next;
        showSmokes();
        ropeHome(true);
        api.later(() => sock.remove(), 1600);
        api.later(() => cloud.remove(), 1800);
        api.later(() => {
          cat.classList.remove('c8-sooty');
          ropeEnd.classList.remove('c8-dim');
          state = 'ready';
        }, 6000);
      }

      function pull() {
        if (state !== 'tug') return;
        clearTimeout(tugTimer);
        state = 'free';
        ropeEnd.classList.remove('c8-tug');
        const mouth = mouthPoint(suieAt);
        smokes[suieAt].classList.remove('against');
        Game.playSound('pick');
        bat.style.display = '';
        bat.classList.add('c8-flying');
        Game.moveCat(bat, mouth.x, mouth.y + 10, 0);
        api.later(() => Game.moveCat(bat, mouth.x, mouth.y - 40, 500), 30);
        api.later(() => Game.moveCat(bat, 130, 290, 900), 700);
        api.later(() => Game.emote(svg, 130, 250, '✨'), 1500);
        ropeHome(false);
        api.later(() => api.solve(), 1800);
      }

      // Toucher une cheminée : Scotty y jette un œil, rien de plus ; pendant que la corde tressaute, c'est tirer.
      mouths.forEach((mouth, index) => {
        tap(mouth, () => {
          if (state === 'tug' && ropeAt === index) {
            pull();
            return;
          }
          // Scotty tend l'oreille, mais la toux résonne partout pareil.
          Game.wiggle(mouth, true);
          Game.emote(svg, mouthPoint(index).x, mouthPoint(index).y - 16, '👂');
        });
      });
      tap(crow, () => crowSneers(svg, crow, 252, 96));

      showSmokes();
      ropeHome(false);
      api.later(cough, 1200);

      return {
        showHint(level) {
          if (level !== 2 || state === 'free') return;
          if (!hasWeight) ball.classList.add('hinted');
          else if (state === 'tug') ropeEnd.classList.add('hinted');
          else mouths[suieAt].classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : les tuiles volantes (mini-jeu, moyen mais exigeant)
     Plume-Noire arrache des tuiles et les lance sur Scotty, de plus en plus vite, et par deux à partir de la
     douzième. On les tranche en plein vol d'un coup de doigt (glisser à travers la tuile : l'épée suit). Une tuile
     qui touche Scotty lui coûte un cœur ; trois cœurs perdus, tout est à refaire. Suie chasse les moucherons au
     milieu : la trancher fait perdre cinq tuiles.
     Toucher sans glisser ne tranche rien : le hasard ne gagne pas.
     ------------------------------------------------------------------ */

  const SLASH_GOAL = 30;
  const BAT_PENALTY = 5;
  // À partir de ce score, Plume-Noire lance parfois deux tuiles à la fois.
  const DOUBLE_THROW_SCORE = 12;
  const TILE_GRAVITY = 150;
  const CAT_SPOT = { x: 74, y: 296 };

  const flyingTilesRoom = {
    id: 'c8-tuiles',
    goal: 'Tranche 30 tuiles en plein vol avant qu’elles ne touchent Scotty. Glisse le doigt d’un trait à travers une tuile, sans trancher Suie.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Toucher sans glisser ne tranche rien : un vrai coup d’épée, d’un trait. Un seul geste peut couper deux tuiles s’il passe sur les deux.',
      'Trancher Suie coûte cinq tuiles. Coupe les tuiles près de Scotty, à gauche, une fois qu’elles ont dépassé Suie, plutôt qu’au milieu.',
    ],
    victory: 'Trente tuiles en morceaux ! Plume-Noire, à court de munitions, n’a plus qu’à remettre ses plumes en ordre en grommelant. Suie applaudit des deux ailes.',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 150, moonY: 50, horizonY: 200 });
      svgGroup(gableMarkup(190, 350, 168, 268, 'c8-tiles') + chimneyMarkup(262, 184, 24, 34) +
        // le toit de Plume-Noire, plein de trous là où il a arraché des tuiles
        '<rect x="222" y="226" width="12" height="9" fill="#120a0c"/><rect x="246" y="244" width="12" height="9" fill="#120a0c"/>' +
        '<rect x="292" y="222" width="12" height="9" fill="#120a0c"/><rect x="306" y="248" width="12" height="9" fill="#120a0c"/>' +
        roofBandMarkup(-300, 600, 312, 'c8-tiles'), svg);
      const crow = drawCrow(svg, 262, 142, 0.95);
      crow.classList.add('c8-flap');
      const bat = drawBat(svg, 150, 200, 1);
      bat.classList.add('c8-flying');
      const cat = Game.drawCat(svg, CAT_SPOT.x, 326, 1);
      Game.drawMouse(svg, 30, 330, 0.9);
      const tileLayer = svgGroup('', svg);
      const trail = Game.svgEl('polyline', { points: '', stroke: '#fff7d0', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', opacity: 0.85 }, svg);
      trail.classList.add('c8-slash');

      const status = Game.el('div', 'duel-status', '');
      const progressBar = Game.el('div', 'progress');
      const progressFill = Game.el('div', 'progress-fill');
      progressBar.appendChild(progressFill);
      api.panel.append(status, progressBar);

      let tiles = [];
      let score = 0;
      let hearts = 3;
      let spawnTime = 1.6;
      let clock = 0;
      let batClock = 0;
      let batPausedUntil = 0;
      let isPaused = true;
      let isDone = false;
      let stroke = null;

      function showStatus() {
        let heartText = '';
        for (let index = 0; index < 3; index += 1) heartText += index < hearts ? '❤️' : '🖤';
        status.textContent = 'Tuiles : ' + score + ' / ' + SLASH_GOAL + '   ' + heartText;
        progressFill.style.width = (100 * score / SLASH_GOAL) + '%';
      }

      function batPosition() {
        return { x: 150 + 80 * Math.sin(batClock * 0.9), y: 210 + 46 * Math.sin(batClock * 1.7) };
      }

      // Une tuile part du toit de Plume-Noire et vise Scotty ; elles vont de plus en plus vite.
      function spawnTile() {
        const from = { x: 230 + api.random() * 60, y: 150 + api.random() * 30 };
        const flightTime = Math.max(1.05, 1.9 - score * 0.035) + api.random() * 0.3;
        const element = svgGroup(
          '<path d="M-10 4 Q-10 -8 0 -8 Q10 -8 10 4 Z" fill="#7a4038" stroke="#2c1416" stroke-width="1"/>' +
          '<path d="M-6 1 Q-5 -5 0 -5.5" stroke="#b07068" stroke-width="1" fill="none"/>', tileLayer, 'c8-flying-tile');
        tiles.push({
          x: from.x, y: from.y, spin: 0,
          vx: (CAT_SPOT.x - from.x) / flightTime,
          vy: (CAT_SPOT.y - from.y - 0.5 * TILE_GRAVITY * flightTime * flightTime) / flightTime,
          element: element,
        });
        replayClass(crow, 'c8-sneer');
      }

      function removeTile(tile) {
        tile.element.remove();
        tiles = tiles.filter(other => other !== tile);
      }

      function slashTile(tile) {
        removeTile(tile);
        // deux moitiés qui tombent
        const halves = svgGroup('<path class="c8-half left" d="M-10 4 Q-10 -8 0 -8 V4 Z" fill="#7a4038"/><path class="c8-half right" d="M0 -8 Q10 -8 10 4 H0 Z" fill="#6a3830"/>', svg, 'c8-halves');
        halves.setAttribute('transform', 'translate(' + tile.x.toFixed(1) + ' ' + tile.y.toFixed(1) + ')');
        api.later(() => halves.remove(), 700);
        Game.playTone(880 + score * 20, 60);
        score += 1;
        showStatus();
        if (score >= SLASH_GOAL) finish();
      }

      function hitCat(tile) {
        removeTile(tile);
        hearts -= 1;
        Game.playSound('wrong');
        replayClass(cat, 'c8-bonk');
        Game.emote(svg, CAT_SPOT.x, 250, '💥');
        showStatus();
        if (hearts > 0) return;
        // Trois cœurs perdus : tout est à refaire.
        isPaused = true;
        for (const other of tiles.slice()) removeTile(other);
        Game.emote(svg, CAT_SPOT.x, 240, '💫');
        crowSneers(svg, crow, 262, 92);
        api.later(() => {
          score = 0;
          hearts = 3;
          spawnTime = 1.2;
          showStatus();
          countdown(api, 150, 150, () => {
            isPaused = false;
          });
        }, 1400);
      }

      function slashBat() {
        batPausedUntil = clock + 2.2;
        score = Math.max(0, score - BAT_PENALTY);
        showStatus();
        Game.playSound('wrong');
        const spot = batPosition();
        Game.emote(svg, spot.x, spot.y - 30, '😵');
      }

      function finish() {
        isDone = true;
        for (const other of tiles.slice()) removeTile(other);
        crow.classList.remove('c8-flap');
        Game.emote(svg, 262, 92, '😤');
        api.later(() => api.solve(), 1200);
      }

      // Le coup d'épée : le doigt doit avoir glissé d'au moins 18 unités depuis qu'il s'est posé.
      api.listen(svg, 'pointerdown', event => {
        const point = Game.toSvgPoint(svg, event);
        stroke = { start: point, last: point, points: [point] };
        Game.capturePointer(svg, event);
      });
      api.listen(svg, 'pointermove', event => {
        if (stroke === null || isPaused || isDone) return;
        const point = Game.toSvgPoint(svg, event);
        const from = stroke.last;
        stroke.last = point;
        stroke.points.push(point);
        if (stroke.points.length > 6) stroke.points.shift();
        // La traînée de l'épée suit les derniers points du doigt.
        let trailPoints = '';
        for (const trailPoint of stroke.points) {
          trailPoints += trailPoint.x.toFixed(1) + ',' + trailPoint.y.toFixed(1) + ' ';
        }
        trail.setAttribute('points', trailPoints);
        replayClass(trail, 'c8-slash-fade');
        const isSwiping = distance(stroke.start.x, stroke.start.y, point.x, point.y) > 18;
        if (!isSwiping) return;
        for (const tile of tiles.slice()) {
          if (distanceToSegment(tile.x, tile.y, from, point) < 16) slashTile(tile);
        }
        const spot = batPosition();
        const isBatHere = clock > batPausedUntil && distanceToSegment(spot.x, spot.y - 10, from, point) < 14;
        if (isBatHere) slashBat();
      });
      function endStroke() {
        stroke = null;
      }
      api.listen(svg, 'pointerup', endStroke);
      api.listen(svg, 'pointercancel', endStroke);

      api.onFrame(elapsed => {
        if (isDone) return;
        clock += elapsed;
        // Suie virevolte ; après un coup d'épée, elle s'écarte un moment, tout en haut.
        if (clock > batPausedUntil) batClock += elapsed;
        const spot = batPosition();
        const batY = clock > batPausedUntil ? spot.y : 40;
        Game.moveCat(bat, spot.x, batY, 0);
        if (isPaused) return;
        spawnTime -= elapsed;
        if (spawnTime <= 0) {
          spawnTile();
          // Une seconde tuile, un peu décalée, une fois sur trois passé DOUBLE_THROW_SCORE.
          if (score >= DOUBLE_THROW_SCORE && api.random() < 0.35) {
            api.later(() => {
              if (!isPaused && !isDone) spawnTile();
            }, 260);
          }
          spawnTime = Math.max(0.6, 1.15 - score * 0.02) + api.random() * 0.4;
        }
        for (const tile of tiles.slice()) {
          tile.vy += TILE_GRAVITY * elapsed;
          tile.x += tile.vx * elapsed;
          tile.y += tile.vy * elapsed;
          tile.spin += 400 * elapsed;
          tile.element.setAttribute('transform', 'translate(' + tile.x.toFixed(1) + ' ' + tile.y.toFixed(1) + ') rotate(' + tile.spin.toFixed(0) + ')');
          tile.element.dataset.x = tile.x.toFixed(1);
          tile.element.dataset.y = tile.y.toFixed(1);
          if (distance(tile.x, tile.y, CAT_SPOT.x, CAT_SPOT.y) < 18) hitCat(tile);
        }
      });

      showStatus();
      countdown(api, 150, 150, () => {
        isPaused = false;
      });

      return {
        showHint(level) {
          if (level === 2) bat.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : les guirlandes de lanternes (logique, difficile), façon « Flow »
     Relier chaque paire de lanternes de même couleur par une guirlande tracée au doigt, de case en case, sans
     croiser, en couvrant tout le toit. Grille 8 x 8 (cases de 34, soit environ 44 pixels sur un téléphone de 390),
     8 couleurs dont deux guirlandes de 15 cases qui longent les bords ; une seule solution, vérifiée par ordinateur
     (générateur et compteur de solutions jetables, modèle des chemins : une guirlande peut longer ses propres
     cases). Tracer sur une autre guirlande la coupe ; Annuler défait le dernier tracé. L'indice 2 dessine en
     pointillés une guirlande juste.
     ------------------------------------------------------------------ */

  const FLOW_SIZE = 8;
  const FLOW_CELL = 34;
  const FLOW_LEFT = 14;
  const FLOW_TOP = 82;
  // La solution, couleur par couleur (cases numérotées ligne par ligne) ; ses deux bouts sont les lanternes.
  const FLOW_SOLUTION = [
    [49, 57, 56, 48, 40, 32, 24, 16, 17, 9, 8, 0, 1, 2, 10],
    [11, 3, 4, 5, 6, 7, 15, 23, 31, 30, 38, 39, 47, 46, 54],
    [55, 63, 62, 61],
    [60, 52, 53, 45],
    [37, 36, 44, 43, 51, 59, 58],
    [50, 42, 41, 33],
    [34, 35, 27, 28, 29, 21, 22, 14],
    [13, 12, 20, 19, 18, 26, 25],
  ];
  const FLOW_COLORS = ['#e0483e', '#f08a2a', '#f2d34b', '#4fbf5a', '#3fc6d0', '#3a7fd0', '#a45ad8', '#ee6aa8'];

  function flowCellCenter(cell) {
    return {
      x: FLOW_LEFT + (cell % FLOW_SIZE) * FLOW_CELL + FLOW_CELL / 2,
      y: FLOW_TOP + Math.floor(cell / FLOW_SIZE) * FLOW_CELL + FLOW_CELL / 2,
    };
  }

  function flowCellsAreNeighbors(a, b) {
    const isSameRow = Math.floor(a / FLOW_SIZE) === Math.floor(b / FLOW_SIZE);
    return (isSameRow && Math.abs(a - b) === 1) || Math.abs(a - b) === FLOW_SIZE;
  }

  // Une petite lanterne de papier, de la couleur de sa paire (origine : son centre).
  function lanternMarkup(color) {
    return '<circle r="16" fill="url(#c8-lantern-glow)" opacity="0.5"/>' +
      '<path d="M0 -15 V-11" stroke="#2a2a3a" stroke-width="1.4"/>' +
      '<rect x="-5" y="-12" width="10" height="3" rx="1" fill="#2a2a3a"/>' +
      '<ellipse cx="0" cy="0" rx="10" ry="10" fill="' + color + '" stroke="#1a1828" stroke-width="1.2"/>' +
      '<path d="M-5 -8 Q-8 0 -5 8 M5 -8 Q8 0 5 8 M0 -10 V10" stroke="#000" stroke-width="0.7" opacity="0.3" fill="none"/>' +
      '<ellipse cx="-3" cy="-3" rx="2.6" ry="3.4" fill="#fff" opacity="0.45"/>' +
      '<rect x="-4" y="9" width="8" height="3" rx="1" fill="#2a2a3a"/>';
  }

  const lanternRoom = {
    id: 'c8-lanternes',
    goal: 'Relie chaque paire de lanternes de même couleur en traçant de case en case. Les guirlandes ne se croisent pas et couvrent tout le toit.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Les coins et les bords vides doivent bien être couverts par quelqu’un : demande-toi quelle couleur peut y aller sans couper les autres.',
      'Les deux plus longues guirlandes longent les bords : la rouge par la gauche et le coin du haut, l’orange par le haut et le bord droit. La guirlande en pointillés est juste.',
    ],
    victory: 'La dernière guirlande s’allume : le toit entier scintille comme un gâteau d’anniversaire. Au loin, quelqu’un dans le village doit croire à une fête. Plume-Noire, ébloui, éternue.',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 60, moonY: 30, horizonY: 96, isMiddleShown: false });
      // le toit plat et sa grille de dalles
      let markup = '<rect x="-300" y="' + (FLOW_TOP - 12) + '" width="900" height="400" fill="#1c1e36"/>' +
        '<rect x="' + (FLOW_LEFT - 6) + '" y="' + (FLOW_TOP - 6) + '" width="' + (FLOW_SIZE * FLOW_CELL + 12) + '" height="' + (FLOW_SIZE * FLOW_CELL + 12) + '" rx="5" fill="#5a5468" stroke="#24222e" stroke-width="1.2"/>';
      for (let cell = 0; cell < FLOW_SIZE * FLOW_SIZE; cell += 1) {
        const center = flowCellCenter(cell);
        markup += '<rect x="' + (center.x - FLOW_CELL / 2 + 1) + '" y="' + (center.y - FLOW_CELL / 2 + 1) + '" width="' + (FLOW_CELL - 2) + '" height="' + (FLOW_CELL - 2) + '" rx="3" fill="#353a58"/>';
      }
      svgGroup(markup, svg);
      const crow = drawCrow(svg, 276, FLOW_TOP - 8, 0.75);
      Game.drawCat(svg, 34, FLOW_TOP - 8, 0.55);
      const emptyLayer = svgGroup('', svg);
      const ghostLayer = svgGroup('', svg);
      const pathLayer = svgGroup('', svg);
      const lanternLayer = svgGroup('', svg);

      const endpointColor = new Array(FLOW_SIZE * FLOW_SIZE).fill(-1);
      const lanterns = [];
      FLOW_SOLUTION.forEach((solution, color) => {
        const ends = [solution[0], solution[solution.length - 1]];
        lanterns.push([]);
        for (const cell of ends) {
          endpointColor[cell] = color;
          const center = flowCellCenter(cell);
          const lantern = svgGroup(lanternMarkup(FLOW_COLORS[color]), lanternLayer, 'c8-lantern');
          lantern.setAttribute('transform', 'translate(' + center.x + ' ' + center.y + ')');
          lanterns[color].push(lantern);
        }
      });
      const pathElements = FLOW_COLORS.map(color => Game.svgEl('polyline', {
        points: '', stroke: color, 'stroke-width': 12, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.9,
      }, pathLayer));

      // paths[couleur] : la liste des cases de sa guirlande, depuis une lanterne.
      let paths = FLOW_COLORS.map(() => []);
      let history = [];
      let drawing = null;
      let isDone = false;

      const undoButton = Game.el('button', 'button small secondary', 'Annuler');
      const clearButton = Game.el('button', 'button small secondary', 'Tout effacer');
      const row = Game.el('div', 'row');
      row.append(undoButton, clearButton);
      api.panel.append(row);

      function copyPaths(source) {
        return source.map(path => path.slice());
      }

      function ownerOf(cell) {
        for (let color = 0; color < paths.length; color += 1) {
          if (paths[color].includes(cell)) return color;
        }
        return -1;
      }

      function isComplete(color) {
        const path = paths[color];
        if (path.length < 2) return false;
        const first = path[0];
        const last = path[path.length - 1];
        return first !== last && endpointColor[first] === color && endpointColor[last] === color;
      }

      function redraw() {
        paths.forEach((path, color) => {
          const points = [];
          for (const cell of path) {
            const center = flowCellCenter(cell);
            points.push(center.x + ',' + center.y);
          }
          pathElements[color].setAttribute('points', points.join(' '));
          for (const lantern of lanterns[color]) lantern.classList.toggle('c8-lit', isComplete(color));
        });
      }

      function cellAt(event) {
        const point = Game.toSvgPoint(svg, event);
        const col = Math.floor((point.x - FLOW_LEFT) / FLOW_CELL);
        const rowIndex = Math.floor((point.y - FLOW_TOP) / FLOW_CELL);
        if (col < 0 || col >= FLOW_SIZE || rowIndex < 0 || rowIndex >= FLOW_SIZE) return -1;
        return rowIndex * FLOW_SIZE + col;
      }

      // Coupe la guirlande d'une couleur à partir d'une case (la case et la suite s'effacent).
      function cutPath(color, cell) {
        const index = paths[color].indexOf(cell);
        if (index >= 0) paths[color] = paths[color].slice(0, index);
      }

      api.listen(svg, 'pointerdown', event => {
        if (isDone) return;
        const cell = cellAt(event);
        if (cell < 0) return;
        const before = copyPaths(paths);
        let color = endpointColor[cell];
        if (color >= 0) {
          // On part d'une lanterne : sa guirlande repart de zéro.
          paths[color] = [cell];
        } else {
          color = ownerOf(cell);
          if (color < 0) return;
          // On reprend une guirlande au milieu : la suite s'efface.
          paths[color] = paths[color].slice(0, paths[color].indexOf(cell) + 1);
        }
        drawing = { color: color, before: before };
        Game.capturePointer(svg, event);
        Game.playSound('select');
        api.clearHints();
        ghostLayer.replaceChildren();
        redraw();
      });

      api.listen(svg, 'pointermove', event => {
        if (drawing === null) return;
        const cell = cellAt(event);
        const path = paths[drawing.color];
        const head = path[path.length - 1];
        if (cell < 0 || cell === head || !flowCellsAreNeighbors(cell, head)) return;
        // Revenir sur ses pas efface la dernière case.
        if (path.length >= 2 && cell === path[path.length - 2]) {
          path.pop();
          redraw();
          return;
        }
        if (isComplete(drawing.color)) return;
        if (path.includes(cell)) return;
        const lanternColor = endpointColor[cell];
        if (lanternColor >= 0 && lanternColor !== drawing.color) return;
        const owner = ownerOf(cell);
        if (owner >= 0 && owner !== drawing.color) cutPath(owner, cell);
        path.push(cell);
        Game.playTone(500 + path.length * 30, 40);
        redraw();
      });

      function endDrawing() {
        if (drawing === null) return;
        // Une guirlande d'une seule case (la lanterne touchée) ne compte pas.
        if (paths[drawing.color].length === 1) paths[drawing.color] = [];
        history.push(drawing.before);
        drawing = null;
        redraw();
        checkSolved();
      }
      api.listen(svg, 'pointerup', endDrawing);
      api.listen(svg, 'pointercancel', endDrawing);

      function checkSolved() {
        let isEveryPairJoined = true;
        for (let color = 0; color < paths.length; color += 1) {
          if (!isComplete(color)) isEveryPairJoined = false;
        }
        if (!isEveryPairJoined) return;
        const empty = [];
        for (let cell = 0; cell < FLOW_SIZE * FLOW_SIZE; cell += 1) {
          if (ownerOf(cell) < 0) empty.push(cell);
        }
        if (empty.length > 0) {
          // Toutes les paires sont reliées, mais des dalles restent nues : elles clignotent.
          emptyLayer.replaceChildren();
          for (const cell of empty) {
            const center = flowCellCenter(cell);
            Game.svgEl('rect', { x: center.x - 14, y: center.y - 14, width: 28, height: 28, rx: 3, class: 'c8-empty-cell' }, emptyLayer);
          }
          Game.playSound('nope');
          api.later(() => emptyLayer.replaceChildren(), 1600);
          return;
        }
        isDone = true;
        Game.playSound('pick');
        lanternLayer.classList.add('c8-all-lit');
        api.later(() => Game.emote(svg, 276, FLOW_TOP - 40, '🤧'), 600);
        api.later(() => api.solve(), 1500);
      }

      undoButton.addEventListener('click', () => {
        if (isDone || history.length === 0) return;
        paths = history.pop();
        redraw();
      });
      clearButton.addEventListener('click', () => {
        if (isDone) return;
        history.push(copyPaths(paths));
        paths = FLOW_COLORS.map(() => []);
        redraw();
      });
      tap(crow, () => crowSneers(svg, crow, 276, FLOW_TOP - 40));

      return {
        showHint(level) {
          if (level !== 2 || isDone) return;
          // La première guirlande qui n'est pas celle de la solution, en pointillés.
          let color = 0;
          while (color < FLOW_SOLUTION.length - 1 && paths[color].join() === FLOW_SOLUTION[color].join()) color += 1;
          const points = [];
          for (const cell of FLOW_SOLUTION[color]) {
            const center = flowCellCenter(cell);
            points.push(center.x + ',' + center.y);
          }
          ghostLayer.replaceChildren();
          const ghost = Game.svgEl('polyline', { points: points.join(' '), stroke: FLOW_COLORS[color], 'stroke-width': 4, 'stroke-dasharray': '6 5', fill: 'none' }, ghostLayer);
          ghost.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : les pigeons de la verrière (mini-jeu, moyen mais exigeant)
     Sept pigeons dorment sur la verrière par où il faudra descendre. Scotty suit le doigt (garder appuyé) ; les
     pigeons s'écartent de lui. Il faut les pousser jusqu'à la porte du pigeonnier, en haut à gauche. Trop près :
     le pigeon s'envole, affolé, va se reposer à l'autre bout de la verrière, et affole au passage ceux qui
     picoraient tout près de lui. Mieux vaut les séparer avant de les pousser.
     ------------------------------------------------------------------ */

  const PIGEON_AREA = { left: 26, right: 274, top: 120, bottom: 328 };
  const LOFT_DOOR = { x: 56, y: 120 };
  const PIGEON_STARTS = [[150, 230], [200, 270], [110, 290], [230, 190], [170, 310], [90, 220], [250, 300]];
  const CAT_WALK_SPEED = 72;
  const FLEE_RADIUS = 70;
  const PANIC_RADIUS = 27;
  // Un pigeon qui s'envole affole ceux qui sont à moins de ça de lui.
  const PANIC_SPREAD_RADIUS = 30;

  const pigeonRoom = {
    id: 'c8-pigeons',
    goal: 'Pousse les sept pigeons dans le pigeonnier, en haut à gauche. Scotty suit ton doigt posé ; les pigeons le fuient et s’envolent s’il les frôle.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Place Scotty derrière un pigeon, du côté opposé à la porte : il s’écarte droit devant lui. Un pigeon qui s’envole affole aussi ses voisins tout proches.',
      'Sépare d’abord un pigeon du groupe, puis pousse-le le long du bord gauche ou du bord du haut jusqu’à la porte qui brille. Approche-toi sans jamais le toucher.',
    ],
    victory: 'Le dernier pigeon rentre en roucoulant, la porte du pigeonnier se referme. La verrière est libre : en dessous, on devine de grands cadres dorés. Suie fait un petit signe de tête : c’est par là.',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 240, moonY: 34, horizonY: 96, isMiddleShown: false });
      // la verrière vue de dessus : carreaux, armature de fer, lueur de la galerie en dessous
      let markup = '<rect x="-300" y="84" width="900" height="400" fill="url(#c8-slates)"/>' +
        '<rect x="-300" y="84" width="900" height="400" fill="#05060f" opacity="0.3"/>' +
        '<rect x="' + (PIGEON_AREA.left - 8) + '" y="' + (PIGEON_AREA.top - 8) + '" width="' + (PIGEON_AREA.right - PIGEON_AREA.left + 16) + '" height="' + (PIGEON_AREA.bottom - PIGEON_AREA.top + 16) + '" rx="4" fill="#3a3a4e" stroke="#16161f" stroke-width="1.5"/>' +
        '<rect x="' + PIGEON_AREA.left + '" y="' + PIGEON_AREA.top + '" width="' + (PIGEON_AREA.right - PIGEON_AREA.left) + '" height="' + (PIGEON_AREA.bottom - PIGEON_AREA.top) + '" fill="#2e4466"/>' +
        '<ellipse cx="150" cy="226" rx="110" ry="90" fill="url(#c8-window-glow)" opacity="0.6"/>';
      for (let x = PIGEON_AREA.left + 31; x < PIGEON_AREA.right; x += 31) {
        markup += '<path d="M' + x + ' ' + PIGEON_AREA.top + ' V' + PIGEON_AREA.bottom + '" stroke="#1e1e2c" stroke-width="2.4"/>';
      }
      for (let y = PIGEON_AREA.top + 52; y < PIGEON_AREA.bottom; y += 52) {
        markup += '<path d="M' + PIGEON_AREA.left + ' ' + y + ' H' + PIGEON_AREA.right + '" stroke="#1e1e2c" stroke-width="2"/>';
      }
      markup += '<path d="M40 140 l40 -14 M60 200 l70 -24 M150 300 l60 -20" stroke="#fff" stroke-width="2" opacity="0.12" stroke-linecap="round"/>' +
        // le reflet de la lune dans la verrière
        '<circle cx="214" cy="160" r="9" fill="#f5eed2" opacity="0.35"/>' +
        // le pigeonnier, en haut à gauche, sa porte ronde
        '<rect x="22" y="70" width="68" height="44" fill="#6b4a2e" stroke="#2a1a10" stroke-width="1.2"/>' +
        '<path d="M16 72 L56 44 L96 72 Z" fill="url(#c8-tiles)" stroke="#2a1a10" stroke-width="1.2"/>' +
        '<path d="M22 84 H90 M22 98 H90" stroke="#4a3220" stroke-width="1"/>' +
        '<path d="M44 114 V104 Q56 90 68 104 V114 Z" fill="#120a06"/>' +
        '<rect x="40" y="112" width="32" height="4" fill="#8a6a44"/>';
      svgGroup(markup, svg);
      const doorGlow = svgGroup('<path d="M44 114 V104 Q56 90 68 104 V114 Z" fill="#f2c14e" opacity="0"/>', svg, 'c8-door-glow');
      const loftCounter = svgGroup('<text x="56" y="62" text-anchor="middle" font-size="12" font-family="Georgia" fill="#f2c14e">0 / ' + PIGEON_STARTS.length + '</text>', svg);
      drawBat(svg, 262, 100, 0.8);

      const pigeons = PIGEON_STARTS.map(start => {
        const element = svgGroup(
          '<ellipse cx="0" cy="2" rx="9" ry="3" fill="#000" opacity="0.3"/>' +
          '<g class="c8-pigeon-body">' +
          '<path d="M6 -4 L14 -1 L6 0 Z" fill="#5a5c70"/>' +
          '<ellipse cx="0" cy="-5" rx="9" ry="6" fill="#8a8ca4"/>' +
          '<path class="c8-pigeon-wing" d="M-2 -8 Q6 -10 9 -4 Q3 -5 -2 -3 Z" fill="#6e7088"/>' +
          '<circle cx="-7" cy="-10" r="4" fill="#7a7c96"/>' +
          '<path d="M-9 -8 q2 3 5 2" stroke="#5ab08a" stroke-width="1.6" fill="none"/>' +
          '<path d="M-11 -10.5 l-3 1 l3 1 Z" fill="#d9a05a"/>' +
          '<circle cx="-8" cy="-11" r="0.9" fill="#d94a2a"/>' +
          '</g>', svg, 'c8-pigeon');
        return { x: start[0], y: start[1], element: element, isHome: false, flyUntil: 0, wanderAngle: api.random() * 6.28 };
      });
      const cat = Game.drawCat(svg, 150, 340, 0.62);
      let catX = 150;
      let catY = 340;
      let target = null;
      let homeCount = 0;
      let clock = 0;
      let isDone = false;

      // Scotty marche vers le doigt tant qu'il est posé.
      api.listen(svg, 'pointerdown', event => {
        target = Game.toSvgPoint(svg, event);
        Game.capturePointer(svg, event);
      });
      api.listen(svg, 'pointermove', event => {
        if (target !== null) target = Game.toSvgPoint(svg, event);
      });
      function stopWalking() {
        target = null;
      }
      api.listen(svg, 'pointerup', stopWalking);
      api.listen(svg, 'pointercancel', stopWalking);

      // Affolé, le pigeon s'envole et se pose à l'autre bout de la verrière, loin de la porte ;
      // ceux qui picoraient tout près de lui s'envolent aussi.
      function panic(pigeon) {
        const from = { x: pigeon.x, y: pigeon.y };
        pigeon.flyUntil = clock + 1.2;
        pigeon.x = 150 + api.random() * 110;
        pigeon.y = 250 + api.random() * 70;
        pigeon.element.classList.add('c8-pigeon-flying');
        pigeon.element.style.transition = 'transform 1.2s ease-in-out';
        pigeon.element.style.transform = 'translate(' + pigeon.x.toFixed(1) + 'px, ' + pigeon.y.toFixed(1) + 'px)';
        pigeon.element.dataset.x = pigeon.x.toFixed(1);
        pigeon.element.dataset.y = pigeon.y.toFixed(1);
        Game.playTone(300, 80);
        Game.emote(svg, catX, catY - 40, '💨');
        api.later(() => {
          pigeon.element.classList.remove('c8-pigeon-flying');
          pigeon.element.style.transition = 'none';
        }, 1200);
        for (const other of pigeons) {
          const isCalmNeighbor = !other.isHome && clock >= other.flyUntil && distance(other.x, other.y, from.x, from.y) < PANIC_SPREAD_RADIUS;
          if (isCalmNeighbor) panic(other);
        }
      }

      function goHome(pigeon) {
        pigeon.isHome = true;
        homeCount += 1;
        pigeon.element.style.transition = 'transform 0.5s ease-in, opacity 0.5s';
        pigeon.element.style.transform = 'translate(' + LOFT_DOOR.x + 'px, ' + (LOFT_DOOR.y - 8) + 'px) scale(0.6)';
        pigeon.element.style.opacity = '0';
        loftCounter.querySelector('text').textContent = homeCount + ' / ' + pigeons.length;
        replayClass(doorGlow, 'c8-door-flash');
        Game.playSound('pick');
        if (homeCount === pigeons.length) {
          isDone = true;
          api.later(() => api.solve(), 1000);
        }
      }

      api.onFrame(elapsed => {
        if (isDone) return;
        clock += elapsed;
        if (target !== null) {
          const gap = distance(catX, catY, target.x, target.y);
          if (gap > 1) {
            const step = Math.min(gap, CAT_WALK_SPEED * elapsed);
            catX += (target.x - catX) / gap * step;
            catY += (target.y - catY) / gap * step;
          }
        }
        catX = clamp(catX, 10, 290);
        catY = clamp(catY, 128, 352);
        Game.moveCat(cat, catX, catY, 0);
        for (const pigeon of pigeons) {
          if (pigeon.isHome) continue;
          if (clock < pigeon.flyUntil) continue;
          const gap = distance(pigeon.x, pigeon.y, catX, catY - 6);
          if (gap < PANIC_RADIUS) {
            panic(pigeon);
            continue;
          }
          let vx = 0;
          let vy = 0;
          if (gap < FLEE_RADIUS) {
            // Il s'écarte de Scotty, d'autant plus vite qu'il est près.
            const speed = 18 + 50 * (1 - gap / FLEE_RADIUS);
            vx = (pigeon.x - catX) / gap * speed;
            vy = (pigeon.y - catY + 6) / gap * speed;
          } else {
            // Tranquille, il picore en tournant un peu.
            pigeon.wanderAngle += (api.random() - 0.5) * 2 * elapsed;
            vx = Math.cos(pigeon.wanderAngle) * 4;
            vy = Math.sin(pigeon.wanderAngle) * 4;
          }
          pigeon.x = clamp(pigeon.x + vx * elapsed, PIGEON_AREA.left + 8, PIGEON_AREA.right - 8);
          pigeon.y = clamp(pigeon.y + vy * elapsed, PIGEON_AREA.top + 4, PIGEON_AREA.bottom - 4);
          pigeon.element.style.transform = 'translate(' + pigeon.x.toFixed(1) + 'px, ' + pigeon.y.toFixed(1) + 'px)' + (vx > 0 ? ' scale(-1, 1)' : '');
          pigeon.element.dataset.x = pigeon.x.toFixed(1);
          pigeon.element.dataset.y = pigeon.y.toFixed(1);
          if (distance(pigeon.x, pigeon.y, LOFT_DOOR.x, LOFT_DOOR.y) < 16) goHome(pigeon);
        }
      });

      for (const pigeon of pigeons) {
        pigeon.element.style.transform = 'translate(' + pigeon.x + 'px, ' + pigeon.y + 'px)';
      }

      return {
        showHint(level) {
          if (level === 2) doorGlow.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : Plume-Noire (boss)
     Le corbeau saute de cheminée en cheminée. Il faut deviner où il va se poser et y sauter AVANT lui.
     Quatre manches, chacune avec sa règle, qu'on découvre en le regardant d'abord faire :
       1. il refait toujours le même petit tour de quatre cheminées ;
       2. il zigzague d'un bord à l'autre en se rapprochant du milieu, puis repart vers les bords ;
       3. il déteste la fumée : il se pose sur la cheminée qui vient de s'éteindre (il faut être rapide) ;
       4. deux cheminées s'éteignent à la fois : il choisit toujours la plus haute des deux.
     Trois plumes par manche : une mauvaise cheminée ou un retard coûte une plume ; plus de plume, la manche
     recommence depuis la démonstration. Le hasard ne passe pas (une chance sur cinq à chaque saut, quatre manches).
     Plume-Noire n'est jamais pris : à la fin, il lâche une clé et s'envole.
     ------------------------------------------------------------------ */

  const BOSS_CHIMNEYS = [
    { x: 30, height: 70 }, { x: 78, height: 96 }, { x: 126, height: 60 },
    { x: 174, height: 104 }, { x: 222, height: 66 }, { x: 270, height: 88 },
  ];
  const BOSS_BASE = 292;
  // demo : les cheminées de la démonstration ; pour 'deux fumées', les paires de cheminées qui s'éteignent.
  const BOSS_ROUNDS = [
    { rule: 'tour', start: 1, demo: [4, 2, 5, 1, 4, 2, 5], wanted: 4 },
    { rule: 'zigzag', start: 0, demo: [5, 1, 4, 2, 3, 2, 4, 1, 5, 0], wanted: 5 },
    { rule: 'fumée', start: 0, demo: [3, 5], wanted: 5 },
    { rule: 'deux fumées', start: 3, demo: [[1, 2], [5, 0]], wanted: 4 },
  ];
  const TOUR_CYCLE = [1, 4, 2, 5];
  const ZIGZAG_CYCLE = [0, 5, 1, 4, 2, 3, 2, 4, 1, 5];

  const crowBossRoom = {
    id: 'c8-plume-noire',
    goal: 'Touche la cheminée où Plume-Noire va se poser, avant lui. Regarde-le d’abord faire : à chaque manche, il suit une règle à deviner.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Chaque manche commence par une démonstration : compte ses sauts. Aux deux dernières manches, ne le regarde plus lui, regarde les fumées.',
      'Manche 1 : un tour de quatre cheminées, toujours le même. Manche 2 : un bord, l’autre bord, en se rapprochant du milieu, puis retour. Manche 3 : il déteste la fumée. Manche 4 : la plus haute des deux. La cheminée où il va se poser brille.',
    ],
    victory: 'Devancé une fois de trop, Plume-Noire s’étrangle de rage : une clé lui échappe du bec et tinte sur les tuiles. « Garde-la, le chat ! » Il file vers la grande verrière en ricanant… pourquoi ricane-t-il ?',
    build(api) {
      const svg = api.scene;
      drawRooftops(svg, { moonX: 150, moonY: 40, horizonY: 190 });
      let markup = roofBandMarkup(-300, 600, BOSS_BASE, 'c8-tiles');
      BOSS_CHIMNEYS.forEach(chimney => {
        markup += chimneyMarkup(chimney.x, BOSS_BASE + 4, 28, chimney.height);
      });
      svgGroup(markup, svg);
      const smokes = BOSS_CHIMNEYS.map(chimney => svgGroup(smokeMarkup(chimney.x, BOSS_BASE - chimney.height - 14), svg).firstChild);
      const zones = BOSS_CHIMNEYS.map(chimney => Game.svgEl('rect', {
        x: chimney.x - 22, y: BOSS_BASE - chimney.height - 30, width: 44, height: chimney.height + 30, fill: 'transparent',
      }, svg));
      const cat = Game.drawCat(svg, 150, 346, 0.7);
      Game.drawMouse(svg, 40, 350, 0.9);
      const crow = drawCrow(svg, 0, 0, 0.85);

      const status = Game.el('div', 'duel-status', '');
      api.panel.append(status);

      let roundIndex = 0;
      let feathers = 3;
      let successes = 0;
      let crowAt = 0;
      let expected = -1;
      let phase = 'demo';
      let cyclePosition = 0;
      let isHintShown = false;
      let turnTimers = [];
      // Manche 4 : les deux cheminées éteintes de ce tour.
      let stoppedPair = [];

      function topOf(index) {
        return { x: BOSS_CHIMNEYS[index].x, y: BOSS_BASE - BOSS_CHIMNEYS[index].height - 10 };
      }

      function showStatus(text) {
        let featherText = '';
        for (let index = 0; index < 3; index += 1) featherText += index < feathers ? '🪶' : '·';
        status.textContent = 'Manche ' + (roundIndex + 1) + ' / ' + BOSS_ROUNDS.length + '   ' + featherText + '   ' + successes + ' / ' + BOSS_ROUNDS[roundIndex].wanted + '\n' + text;
      }

      function later(callback, delayMs) {
        const timer = api.later(callback, delayMs);
        turnTimers.push(timer);
        return timer;
      }

      function cancelTurn() {
        for (const timer of turnTimers) clearTimeout(timer);
        turnTimers = [];
      }

      // Le vol du corbeau : il monte, puis redescend sur la cheminée.
      function flyCrow(index, durationMs) {
        const from = topOf(crowAt);
        const to = topOf(index);
        crow.classList.add('c8-flap');
        Game.moveCat(crow, (from.x + to.x) / 2, Math.min(from.y, to.y) - 40, durationMs / 2);
        later(() => Game.moveCat(crow, to.x, to.y, durationMs / 2), durationMs / 2);
        later(() => {
          crow.classList.remove('c8-flap');
          crowAt = index;
        }, durationMs);
      }

      // stoppedList : les cheminées qui ne fument plus.
      function setSmokes(stoppedList) {
        smokes.forEach((smoke, index) => smoke.classList.toggle('stopped', stoppedList.includes(index)));
      }

      // La plus haute des deux cheminées.
      function higherOf(pair) {
        return BOSS_CHIMNEYS[pair[0]].height > BOSS_CHIMNEYS[pair[1]].height ? pair[0] : pair[1];
      }

      function startRound() {
        cancelTurn();
        const round = BOSS_ROUNDS[roundIndex];
        phase = 'demo';
        feathers = 3;
        successes = 0;
        crowAt = round.start;
        const start = topOf(crowAt);
        Game.moveCat(crow, start.x, start.y, 0);
        Game.moveCat(cat, 150, 346, 300);
        setSmokes([]);
        showStatus('Regarde-le faire…');
        let delay = 900;
        for (const index of round.demo) {
          const hop = index;
          if (round.rule === 'fumée') {
            later(() => setSmokes([hop]), delay);
            later(() => flyCrow(hop, 1000), delay + 400);
            later(() => setSmokes([]), delay + 1500);
            delay += 2300;
          } else if (round.rule === 'deux fumées') {
            later(() => setSmokes(hop), delay);
            later(() => flyCrow(higherOf(hop), 1000), delay + 700);
            later(() => setSmokes([]), delay + 1900);
            delay += 2700;
          } else {
            later(() => flyCrow(hop, 800), delay);
            delay += 1300;
          }
        }
        later(() => {
          phase = 'play';
          if (round.rule === 'tour') cyclePosition = TOUR_CYCLE.indexOf(crowAt);
          if (round.rule === 'zigzag') cyclePosition = 0;
          crowSneers(svg, crow, topOf(crowAt).x, topOf(crowAt).y - 40);
          nextTurn();
        }, delay + 400);
      }

      function nextHop() {
        const round = BOSS_ROUNDS[roundIndex];
        if (round.rule === 'tour') {
          cyclePosition = (cyclePosition + 1) % TOUR_CYCLE.length;
          return TOUR_CYCLE[cyclePosition];
        }
        if (round.rule === 'zigzag') {
          cyclePosition = (cyclePosition + 1) % ZIGZAG_CYCLE.length;
          return ZIGZAG_CYCLE[cyclePosition];
        }
        if (round.rule === 'deux fumées') {
          // Deux cheminées au hasard, ni l'une ni l'autre sous ses pattes.
          let first = crowAt;
          while (first === crowAt) first = Math.floor(api.random() * BOSS_CHIMNEYS.length);
          let second = crowAt;
          while (second === crowAt || second === first) second = Math.floor(api.random() * BOSS_CHIMNEYS.length);
          stoppedPair = [first, second];
          return higherOf(stoppedPair);
        }
        let index = crowAt;
        while (index === crowAt) index = Math.floor(api.random() * BOSS_CHIMNEYS.length);
        return index;
      }

      // Un tour : il se repose, puis s'envole vers sa prochaine cheminée. Le joueur doit y être avant lui.
      function nextTurn() {
        const round = BOSS_ROUNDS[roundIndex];
        expected = nextHop();
        phase = 'guess';
        showStatus('À toi !');
        refreshHint();
        if (round.rule === 'fumée') {
          // La fumée s'arrête là où il va se poser, et il part aussitôt : vite !
          later(() => {
            setSmokes([expected]);
            flyCrow(expected, 1100);
            later(() => landed(), 1100);
          }, 700);
        } else if (round.rule === 'deux fumées') {
          // Deux fumées s'arrêtent ; il hésite un instant (sans trahir son choix), puis file vers la plus haute.
          later(() => {
            setSmokes(stoppedPair);
            later(() => flyCrow(expected, 900), 600);
            later(() => landed(), 1500);
          }, 700);
        } else {
          later(() => {
            flyCrow(expected, 900);
            later(() => landed(), 900);
          }, 1300);
        }
      }

      function refreshHint() {
        zones.forEach((zone, index) => zone.classList.toggle('hinted', isHintShown && phase === 'guess' && index === expected));
      }

      // Il se pose : si Scotty n'y est pas encore, c'est une plume de perdue.
      function landed() {
        if (phase !== 'guess') return;
        loseFeather('⌛');
      }

      function loseFeather(symbol) {
        phase = 'wait';
        cancelTurn();
        refreshHint();
        feathers -= 1;
        Game.playSound('wrong');
        const spot = topOf(expected);
        Game.moveCat(crow, spot.x, spot.y, 300);
        crowAt = expected;
        crow.classList.remove('c8-flap');
        api.later(() => crowSneers(svg, crow, spot.x, spot.y - 40), 300);
        Game.emote(svg, 150, 300, symbol);
        showStatus('Raté !');
        api.later(() => {
          setSmokes([]);
          if (feathers <= 0) {
            Game.emote(svg, 150, 260, '💫');
            startRound();
          } else {
            nextTurn();
          }
        }, 1400);
      }

      function beatCrow(index) {
        phase = 'wait';
        cancelTurn();
        refreshHint();
        successes += 1;
        const spot = topOf(index);
        Game.moveCat(cat, spot.x, spot.y + 12, 260);
        Game.playSound('select');
        // Plume-Noire arrive, trouve Scotty à sa place, et se pose de travers à côté.
        Game.moveCat(crow, spot.x + 14, spot.y - 26, 400);
        crow.classList.remove('c8-flap');
        crowAt = index;
        api.later(() => Game.emote(svg, spot.x + 14, spot.y - 60, '😠'), 400);
        showStatus('Bien vu !');
        api.later(() => {
          setSmokes([]);
          Game.moveCat(crow, spot.x, spot.y, 200);
          if (successes >= BOSS_ROUNDS[roundIndex].wanted) {
            endRound();
          } else {
            nextTurn();
          }
        }, 1200);
      }

      function endRound() {
        if (roundIndex < BOSS_ROUNDS.length - 1) {
          roundIndex += 1;
          Game.playTone(990, 160);
          Game.emote(svg, 150, 200, '⭐');
          api.later(startRound, 900);
          return;
        }
        // Fin : la clé tombe, le corbeau file.
        phase = 'done';
        setSmokes([]);
        const spot = topOf(crowAt);
        const key = svgGroup('<circle cx="0" cy="0" r="4" fill="none" stroke="#f2c14e" stroke-width="2"/><path d="M0 4 v10 M0 9 h4 M0 13 h3" stroke="#f2c14e" stroke-width="2"/>', svg, 'c8-key');
        key.style.transform = 'translate(' + spot.x + 'px, ' + (spot.y - 20) + 'px)';
        api.later(() => {
          key.style.transition = 'transform 0.8s ease-in';
          key.style.transform = 'translate(' + (spot.x + 10) + 'px, ' + (BOSS_BASE + 30) + 'px)';
        }, 100);
        crow.classList.add('c8-flap');
        Game.moveCat(crow, 340, -60, 1600);
        api.later(() => api.solve(), 1500);
      }

      zones.forEach((zone, index) => {
        tap(zone, () => {
          if (phase === 'guess') {
            if (index === expected) beatCrow(index);
            else loseFeather('❌');
            return;
          }
          Game.wiggle(zone, true);
        });
      });
      tap(crow, () => {
        if (phase === 'demo') crowSneers(svg, crow, topOf(crowAt).x, topOf(crowAt).y - 40);
      });

      startRound();

      return {
        showHint(level) {
          if (level !== 2) return;
          isHintShown = true;
          refreshHint();
        },
      };
    },
  };

  Game.addRooms('chateau', 'c8', [
    skylightRoom,
    chimneySlideRoom,
    rooftopRunRoom,
    kiteRoom,
    clotheslineRoom,
    sootRoom,
    flyingTilesRoom,
    lanternRoom,
    pigeonRoom,
    crowBossRoom,
  ]);
})();
