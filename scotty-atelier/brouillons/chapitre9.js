'use strict';

/* Aventure 1, chapitre 9 : la galerie des portraits.
   Même format de salle que chapitre1.js. Les ancêtres du Baron suivent Scotty des yeux depuis leurs cadres dorés ;
   Dame Moustache, la chatte d'un petit tableau, devient son alliée ; Plume-Noire se cache dans un tableau.
   Pépite et Lumignon accompagnent Scotty.
   Nouveautés du chapitre : les regards qui convergent, les différences à la bougie, le tableau en morceaux
   (échanger et tourner), le mikado de pinceaux, la révérence à un portrait, les lustres qui se balancent,
   les anneaux du cadre qui s'entraînent, les chapeaux des ancêtres (carré latin), l'ombre qui forme une clé
   et le portrait qui change dans le noir. */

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

  // Position du doigt en unités du dessin.
  function scenePoint(svg, event) {
    return Game.toSvgPoint(svg, event);
  }

  /* ---------- Décor partagé : la galerie ---------- */

  const GALLERY_DEFS =
    '<defs>' +
    // papier peint damassé bordeaux
    '<pattern id="c9-damask" width="26" height="34" patternUnits="userSpaceOnUse">' +
    '<rect width="26" height="34" fill="#3a1420"/>' +
    '<path d="M13 5 q6 6 0 13 q-6 -7 0 -13 Z" fill="#511c2c"/>' +
    '<path d="M13 18 q7 3 5 11 q-4 -2 -5 -6 q-1 4 -5 6 q-2 -8 5 -11 Z" fill="#511c2c"/>' +
    '<circle cx="0" cy="0" r="2" fill="#4a1a28"/><circle cx="26" cy="0" r="2" fill="#4a1a28"/><circle cx="0" cy="34" r="2" fill="#4a1a28"/><circle cx="26" cy="34" r="2" fill="#4a1a28"/>' +
    '</pattern>' +
    '<linearGradient id="c9-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e3820"/><stop offset="1" stop-color="#3a2012"/></linearGradient>' +
    '<linearGradient id="c9-gilt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7de8e"/><stop offset="0.35" stop-color="#c8963a"/><stop offset="0.6" stop-color="#f0cc6a"/><stop offset="1" stop-color="#8a6220"/></linearGradient>' +
    '<linearGradient id="c9-canvas" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34402e"/><stop offset="1" stop-color="#151b13"/></linearGradient>' +
    '<linearGradient id="c9-canvas-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2a26"/><stop offset="1" stop-color="#241010"/></linearGradient>' +
    '<linearGradient id="c9-canvas-blue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3a5a"/><stop offset="1" stop-color="#10172a"/></linearGradient>' +
    '<radialGradient id="c9-glow"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="c9-ceiling" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0608"/><stop offset="1" stop-color="#0b0608" stop-opacity="0"/></linearGradient>' +
    '<pattern id="c9-parquet" width="44" height="14" patternUnits="userSpaceOnUse">' +
    '<rect width="44" height="14" fill="#4a2c18"/><rect width="44" height="1.4" fill="#6a4424"/>' +
    '<path d="M0 13.5 H44 M30 0 V14" stroke="#28170c" stroke-width="1"/>' +
    '<path d="M5 6 q9 2 18 0" stroke="#5a3820" stroke-width="0.8" fill="none"/></pattern>' +
    '<pattern id="c9-carpet-motif" width="22" height="22" patternUnits="userSpaceOnUse">' +
    '<rect width="22" height="22" fill="#7a1c24"/>' +
    '<path d="M11 3 L19 11 L11 19 L3 11 Z" fill="none" stroke="#a8322e" stroke-width="1.4"/>' +
    '<circle cx="11" cy="11" r="2" fill="#c99a3a" opacity="0.7"/></pattern>' +
    '</defs>';

  // Une applique murale : bras doré, bougie, flamme qui vacille et halo.
  function sconceMarkup(x, y) {
    return '<circle class="glow-pulse" cx="' + x + '" cy="' + (y - 14) + '" r="34" fill="url(#c9-glow)"/>' +
      '<path d="M' + x + ' ' + (y + 16) + ' q-10 -4 -2 -14 h4 q8 10 -2 14 Z" fill="#c8963a" stroke="#7a5a1a" stroke-width="0.8"/>' +
      '<ellipse cx="' + x + '" cy="' + (y + 1) + '" rx="8" ry="2.4" fill="#e0b450"/>' +
      '<rect x="' + (x - 2.6) + '" y="' + (y - 12) + '" width="5.2" height="13" rx="1.2" fill="#f2ead6"/>' +
      '<path class="c9-flame" d="M' + x + ' ' + (y - 21) + ' q4 5 0 8 q-4 -3 0 -8 Z" fill="#ffcf5a"/>';
  }

  // Un lustre doré à cinq bougies, suspendu à sa chaîne (x, y = bas de la couronne).
  function chandelierMarkup(x, y, chainLength) {
    let markup = '<path d="M' + x + ' ' + (y - chainLength) + ' V' + (y - 12) + '" stroke="#8a6a2a" stroke-width="2" stroke-dasharray="3 2"/>' +
      '<circle class="glow-pulse" cx="' + x + '" cy="' + (y - 12) + '" r="46" fill="url(#c9-glow)"/>' +
      '<path d="M' + (x - 30) + ' ' + (y - 6) + ' Q' + x + ' ' + (y + 12) + ' ' + (x + 30) + ' ' + (y - 6) + '" stroke="#c8963a" stroke-width="3" fill="none"/>' +
      '<ellipse cx="' + x + '" cy="' + (y - 4) + '" rx="8" ry="6" fill="#e0b450" stroke="#7a5a1a" stroke-width="0.8"/>' +
      '<path d="M' + x + ' ' + (y + 2) + ' l-3 8 h6 Z" fill="#c8963a"/>';
    for (const dx of [-30, -15, 0, 15, 30]) {
      const top = y - 12 - (dx === 0 ? 8 : 0) + (Math.abs(dx) === 15 ? 3 : 0);
      markup += '<rect x="' + (x + dx - 2) + '" y="' + (top - 8) + '" width="4" height="9" rx="1" fill="#f2ead6"/>' +
        '<path class="c9-flame" d="M' + (x + dx) + ' ' + (top - 15) + ' q3 4 0 6.5 q-3 -2.5 0 -6.5 Z" fill="#ffcf5a"/>' +
        '<ellipse cx="' + (x + dx) + '" cy="' + (top + 1) + '" rx="4.5" ry="1.5" fill="#e0b450"/>';
    }
    // pampilles de cristal
    for (const dx of [-24, -8, 8, 24]) {
      markup += '<path d="M' + (x + dx) + ' ' + (y + 1) + ' l-1.6 4 l1.6 3 l1.6 -3 Z" fill="#d8eef8" opacity="0.8"/>';
    }
    return markup;
  }

  // Fond de la galerie : papier peint damassé, corniche, boiseries à panneaux, plinthe, parquet et tapis rouge.
  // options : floorY, sconces (liste de x), isCarpetShown, darkness (voile sombre de 0 à 1).
  function drawGallery(svg, options) {
    const settings = options || {};
    const floorY = settings.floorY || 300;
    const railY = floorY - 64;
    let markup = GALLERY_DEFS +
      '<rect x="-300" y="-600" width="900" height="' + (600 + floorY) + '" fill="url(#c9-damask)"/>' +
      '<rect x="-300" y="-600" width="900" height="540" fill="#0b0608"/>' +
      '<rect x="-300" y="-62" width="900" height="80" fill="url(#c9-ceiling)"/>' +
      // corniche dorée
      '<rect x="-300" y="-66" width="900" height="9" fill="#5a3820"/><rect x="-300" y="-57" width="900" height="2.5" fill="#c8963a" opacity="0.7"/>';
    // boiseries : cimaise, panneaux moulurés, plinthe
    markup += '<rect x="-300" y="' + railY + '" width="900" height="' + (floorY - railY) + '" fill="url(#c9-wood)"/>' +
      '<rect x="-300" y="' + (railY - 3) + '" width="900" height="7" fill="#6e4426"/>' +
      '<rect x="-300" y="' + (railY - 3) + '" width="900" height="1.6" fill="#b07a40"/>' +
      '<rect x="-300" y="' + (railY + 4) + '" width="900" height="3" fill="#000" opacity="0.3"/>';
    for (let x = -296; x < 600; x += 52) {
      markup += '<rect x="' + x + '" y="' + (railY + 10) + '" width="44" height="' + (floorY - railY - 22) + '" rx="2" fill="none" stroke="#2a160a" stroke-width="2"/>' +
        '<rect x="' + (x + 1.5) + '" y="' + (railY + 11.5) + '" width="41" height="' + (floorY - railY - 25) + '" rx="1.5" fill="none" stroke="#8a5a30" stroke-width="0.8" opacity="0.6"/>';
    }
    markup += '<rect x="-300" y="' + (floorY - 9) + '" width="900" height="9" fill="#2e1a0c"/>' +
      '<rect x="-300" y="' + (floorY - 9) + '" width="900" height="1.5" fill="#6e4426"/>';
    // parquet et tapis en perspective
    markup += '<rect x="-300" y="' + floorY + '" width="900" height="400" fill="url(#c9-parquet)"/>' +
      '<rect x="-300" y="' + floorY + '" width="900" height="12" fill="#000" opacity="0.3"/>';
    if (settings.isCarpetShown !== false) {
      markup += '<path d="M62 ' + (floorY + 4) + ' H238 L330 460 H-30 Z" fill="url(#c9-carpet-motif)"/>' +
        '<path d="M62 ' + (floorY + 4) + ' H238 L330 460 H-30 Z" fill="none" stroke="#c99a3a" stroke-width="3"/>' +
        '<path d="M70 ' + (floorY + 8) + ' H230 L316 460 H-16 Z" fill="none" stroke="#c99a3a" stroke-width="1" opacity="0.6"/>';
    }
    for (const x of settings.sconces || []) {
      markup += sconceMarkup(x, railY - 70);
    }
    const layer = svgGroup(markup, svg);
    if (settings.darkness) {
      svgGroup('<rect x="-300" y="-600" width="900" height="1100" fill="#05030a" opacity="' + settings.darkness + '"/>', svg, 'c9-veil');
    }
    return layer;
  }

  /* ---------- Les ancêtres du Baron ---------- */

  // Les yeux d'un portrait : blanc, pupille mobile (classe c9-pupil, déplacée par lookAt) et paupière.
  function eyesMarkup(leftX, rightX, y, size) {
    const r = size || 4.2;
    let markup = '';
    for (const x of [leftX, rightX]) {
      markup += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 0.85) + '" fill="#fbf6e8" stroke="#3a2a1a" stroke-width="0.6"/>' +
        '<circle class="c9-pupil" cx="' + x + '" cy="' + y + '" r="' + (r * 0.48) + '" fill="#1e1a16"/>';
    }
    return markup;
  }

  // Tête et buste d'un ancêtre, dans une toile de 60 × 76 (origine en haut à gauche).
  // Chaque ancêtre a sa trogne ; la tête (classe c9-head) peut pivoter vers ce qu'elle regarde.
  const ANCESTORS = {
    // le Général Ronchon : bicorne, moustache en guidon, épaulettes
    general:
      '<path d="M4 76 Q6 56 30 54 Q54 56 56 76 Z" fill="#2a3a6a"/>' +
      '<path d="M6 62 q6 -6 12 -2 M54 62 q-6 -6 -12 -2" stroke="#e0b450" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="24" cy="66" r="2.4" fill="#e0b450"/><circle cx="36" cy="66" r="2.4" fill="#d64541"/>' +
      '<g class="c9-head"><circle cx="30" cy="38" r="15" fill="#efc9a4"/>' +
      '<ellipse cx="30" cy="44" rx="4" ry="3.4" fill="#e0a088"/>' +
      eyesMarkup(24, 36, 35) +
      '<path d="M20 30 l7 2 M40 30 l-7 2" stroke="#5a4a3a" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M30 46 q-8 -3 -14 2 q2 -6 -4 -6 M30 46 q8 -3 14 2 q-2 -6 4 -6" stroke="#6a5a4a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<g class="c9-anc-hat"><path d="M8 22 Q30 2 52 22 Q30 16 8 22 Z" fill="#1a1a22"/><circle cx="30" cy="15" r="3" fill="#d64541"/><path d="M30 12 q4 -8 10 -6" stroke="#f2ead6" stroke-width="2" fill="none"/></g></g>',
    // la Duchesse Ronchonne : perruque poudrée immense avec un nid d'oiseau, perles
    duchesse:
      '<path d="M6 76 Q8 56 30 56 Q52 56 54 76 Z" fill="#8a3a6a"/>' +
      '<path d="M18 60 q12 6 24 0" stroke="#f6f0e0" stroke-width="2.4" stroke-dasharray="0.1 4" stroke-linecap="round"/>' +
      '<g class="c9-head"><path d="M14 36 Q10 8 30 2 Q50 8 46 36 Z" fill="#e8e4ec"/>' +
      '<circle cx="18" cy="16" r="5" fill="#f2eef4"/><circle cx="42" cy="14" r="5" fill="#f2eef4"/><circle cx="30" cy="8" r="5" fill="#f2eef4"/>' +
      '<path d="M36 4 q6 -4 10 0 q-5 3 -10 0 Z" fill="#7a5a3a"/><circle cx="44" cy="1" r="2.4" fill="#5a8ac8"/>' +
      '<circle cx="30" cy="40" r="13" fill="#f6d8c4"/>' +
      eyesMarkup(25, 35, 38, 3.8) +
      '<circle cx="23" cy="44" r="2.4" fill="#f0a0a8" opacity="0.6"/><circle cx="37" cy="44" r="2.4" fill="#f0a0a8" opacity="0.6"/>' +
      '<path d="M27 47 q3 2 6 0" stroke="#b03a4a" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<circle cx="35" cy="43" r="0.9" fill="#3a2a2a"/></g>',
    // Bébé Ronchon : bonnet de dentelle et mine renfrognée, déjà
    bebe:
      '<path d="M8 76 Q10 58 30 58 Q50 58 52 76 Z" fill="#f2ead6"/>' +
      '<path d="M44 62 l8 -8" stroke="#c8963a" stroke-width="2"/><circle cx="53" cy="52" r="4" fill="#e0b450"/>' +
      '<g class="c9-head"><circle cx="30" cy="40" r="16" fill="#f6dcc8"/>' +
      '<path d="M12 40 Q12 18 30 18 Q48 18 48 40 Q44 26 30 26 Q16 26 12 40 Z" fill="#f6f0f4" stroke="#d8c8d8" stroke-width="1"/>' +
      '<path d="M14 40 q-4 6 -2 10 M46 40 q4 6 2 10" stroke="#f6f0f4" stroke-width="3" fill="none"/>' +
      eyesMarkup(24, 36, 40, 3.4) +
      '<path d="M20 34 l7 3 M40 34 l-7 3" stroke="#a08070" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M26 50 q4 -3 8 0" stroke="#a04a4a" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>',
    // le Grand-Oncle Savant : perruque à rouleaux, monocle, plume d'écrivain
    savant:
      '<path d="M4 76 Q6 56 30 55 Q54 56 56 76 Z" fill="#3a5a3a"/>' +
      '<path d="M26 56 l4 10 l4 -10 Z" fill="#f6f0e0"/>' +
      '<path d="M46 76 L56 50" stroke="#f6f0e0" stroke-width="2"/><path d="M56 50 q2 -8 -2 -12 q-2 8 2 12 Z" fill="#f6f0e0"/>' +
      '<g class="c9-head"><path d="M13 44 Q10 18 30 16 Q50 18 47 44" fill="#d8d0c0"/>' +
      '<circle cx="13" cy="34" r="4" fill="#e2dccc"/><circle cx="13" cy="42" r="4" fill="#e2dccc"/><circle cx="47" cy="34" r="4" fill="#e2dccc"/><circle cx="47" cy="42" r="4" fill="#e2dccc"/>' +
      '<circle cx="30" cy="38" r="13" fill="#efcfb0"/>' +
      eyesMarkup(25, 35, 36, 3.8) +
      '<circle cx="35" cy="36" r="5.4" fill="none" stroke="#c8963a" stroke-width="1.2"/><path d="M40 37 q4 6 2 14" stroke="#c8963a" stroke-width="0.6" fill="none"/>' +
      '<path d="M30 39 q3 4 0 5" stroke="#b08060" stroke-width="1.4" fill="none"/>' +
      '<path d="M25 46 q5 2 10 0" stroke="#7a4a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>',
    // Sire Ronchon le Preux : heaume à visière levée et grand plumet
    chevalier:
      '<path d="M4 76 Q6 56 30 55 Q54 56 56 76 Z" fill="#8a909c"/>' +
      '<path d="M10 66 H50" stroke="#5a606c" stroke-width="1.4"/><path d="M30 58 V76" stroke="#5a606c" stroke-width="1.4"/>' +
      '<g class="c9-head"><path d="M14 52 V30 Q14 14 30 14 Q46 14 46 30 V52 Z" fill="#b8bec8" stroke="#5a606c" stroke-width="1"/>' +
      '<rect x="18" y="28" width="24" height="20" rx="3" fill="#efcfb0"/>' +
      eyesMarkup(25, 35, 35, 3.6) +
      '<path d="M24 44 h12" stroke="#7a4a3a" stroke-width="1.6" stroke-linecap="round"/>' +
      '<path d="M16 28 Q30 20 44 28 V24 Q30 16 16 24 Z" fill="#9aa0ac"/>' +
      '<path class="c9-plume" d="M38 14 q10 -14 20 -8 q-8 0 -12 10 Z" fill="#d64541"/></g>',
    // le Baron Ronchon lui-même, jeune et déjà grognon : perruque bouclée, double menton, gros sourcils
    baron:
      '<path d="M4 76 Q6 56 30 55 Q54 56 56 76 Z" fill="#5a2a5a"/>' +
      '<path d="M24 56 l6 8 l6 -8 Z" fill="#f6f0e0"/><circle cx="30" cy="66" r="2" fill="#e0b450"/>' +
      '<g class="c9-head"><path d="M12 46 Q8 16 30 14 Q52 16 48 46 Q44 30 30 28 Q16 30 12 46 Z" fill="#7a5a3a"/>' +
      '<circle cx="12" cy="40" r="5" fill="#8a6a44"/><circle cx="48" cy="40" r="5" fill="#8a6a44"/>' +
      '<ellipse cx="30" cy="39" rx="14" ry="15" fill="#f0c8a8"/><ellipse cx="30" cy="51" rx="9" ry="3.5" fill="#e8b898"/>' +
      eyesMarkup(24.5, 35.5, 36, 3.8) +
      '<path d="M19 30 q5 -3 10 1 M41 30 q-5 -3 -10 1" stroke="#4a3a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="30" cy="42" rx="3.4" ry="2.6" fill="#e09a88"/>' +
      '<path d="M25 48 q5 -2 10 0" stroke="#8a4a3a" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>',
  };

  // Dame Moustache, chatte de l'arrière-grand-mère du Baron : robe de bal, diadème, éventail.
  // Les éléments à animer ont une classe : c9-fan (éventail), c9-head (tête).
  const DAME_MOUSTACHE =
    '<path d="M2 76 Q4 54 30 54 Q56 54 58 76 Z" fill="#3a8a8a"/>' +
    '<path d="M10 76 Q14 60 30 58 Q46 60 50 76" fill="none" stroke="#f6f0e0" stroke-width="2" stroke-dasharray="0.1 3.4" stroke-linecap="round"/>' +
    '<path d="M22 56 q8 6 16 0" stroke="#f2ead6" stroke-width="2.6" fill="none"/>' +
    '<g class="c9-head">' +
    '<path d="M15 30 L13 14 L25 24 Z M45 30 L47 14 L35 24 Z" fill="#f2f0ec" stroke="#8a8a8a" stroke-width="0.8"/>' +
    '<path d="M16 26 L15 18 L22 24 Z M44 26 L45 18 L38 24 Z" fill="#f0b0b8"/>' +
    '<ellipse cx="30" cy="38" rx="16" ry="14" fill="#f6f4f0" stroke="#8a8a8a" stroke-width="0.8"/>' +
    '<path d="M22 26 q8 -4 16 0 q-8 6 -16 0 Z" fill="#e8a040"/>' +
    eyesMarkup(24, 36, 36, 4.2) +
    '<path d="M28 41 h4 l-2 2.4 Z" fill="#f09aa8"/>' +
    '<path d="M30 43.4 q-3 3 -6 1 M30 43.4 q3 3 6 1" stroke="#8a6a6a" stroke-width="1" fill="none"/>' +
    '<path d="M22 42 L6 39 M22 44 L7 46 M38 42 L54 39 M38 44 L53 46" stroke="#a09a9a" stroke-width="0.7"/>' +
    '<path d="M22 22 l3 -6 l3 4 l2 -6 l2 6 l3 -4 l3 6 Z" fill="#f2c14e" stroke="#a87a1a" stroke-width="0.6"/>' +
    '<circle cx="30" cy="17" r="1.4" fill="#d64541"/></g>' +
    '<g class="c9-fan"><path d="M40 70 L52 52 A20 20 0 0 1 60 66 Z" fill="#f0b0c8" stroke="#a05a7a" stroke-width="0.8"/>' +
    '<path d="M40 70 L55 56 M40 70 L58 61" stroke="#a05a7a" stroke-width="0.6"/></g>';

  const CANVAS_FILLS = { green: 'url(#c9-canvas)', red: 'url(#c9-canvas-red)', blue: 'url(#c9-canvas-blue)' };

  // Un portrait encadré : cadre doré mouluré, toile, personnage. Renvoie { markup, height, scale, inner }.
  // x, y : coin haut gauche du cadre ; width : largeur du cadre ; figure : texte SVG dans une toile de 60 × 76.
  function framedPortrait(x, y, width, figure, canvasColor) {
    const border = Math.max(5, Math.round(width * 0.08));
    const scale = (width - 2 * border) / 60;
    const height = 76 * scale + 2 * border;
    const markup =
      '<rect x="' + (x + 3) + '" y="' + (y + 4) + '" width="' + width + '" height="' + height + '" fill="#000" opacity="0.35"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" rx="2" fill="url(#c9-gilt)" stroke="#5a3a10" stroke-width="1"/>' +
      '<rect x="' + (x + border * 0.45) + '" y="' + (y + border * 0.45) + '" width="' + (width - border * 0.9) + '" height="' + (height - border * 0.9) + '" fill="none" stroke="#8a6220" stroke-width="0.8"/>' +
      '<circle cx="' + (x + border / 2) + '" cy="' + (y + border / 2) + '" r="' + (border * 0.3) + '" fill="#fff3c0" opacity="0.7"/>' +
      '<g transform="translate(' + (x + border) + ' ' + (y + border) + ') scale(' + scale.toFixed(4) + ')">' +
      '<rect class="c9-canvas-bg" width="60" height="76" fill="' + CANVAS_FILLS[canvasColor || 'green'] + '"/>' +
      figure +
      '<rect width="60" height="76" fill="none" stroke="#000" stroke-opacity="0.5" stroke-width="1.5"/></g>';
    return { markup: markup, height: height, scale: scale, inner: { x: x + border, y: y + border } };
  }

  // Une plaque dorée sous un cadre, avec un nom.
  function nameplateMarkup(cx, y, text) {
    const width = text.length * 3.6 + 10;
    return '<rect x="' + (cx - width / 2) + '" y="' + y + '" width="' + width + '" height="9" rx="1.5" fill="#c8963a" stroke="#6a4a10" stroke-width="0.6"/>' +
      '<text x="' + cx + '" y="' + (y + 6.6) + '" text-anchor="middle" font-size="6" font-family="Georgia" fill="#3a2410">' + text + '</text>';
  }

  // Tourne les pupilles d'un portrait vers un point du dessin (ou au hasard si target est null).
  // portrait : { group, inner, scale } ; les pupilles se décalent au plus de `reach` unités de la toile.
  function lookAt(portrait, target, reach) {
    const pupils = portrait.group.querySelectorAll('.c9-pupil');
    for (const pupil of pupils) {
      let dx = 0;
      let dy = 0;
      if (target) {
        const eyeX = portrait.inner.x + Number(pupil.getAttribute('cx')) * portrait.scale;
        const eyeY = portrait.inner.y + Number(pupil.getAttribute('cy')) * portrait.scale;
        const length = Math.hypot(target.x - eyeX, target.y - eyeY) || 1;
        dx = (target.x - eyeX) / length * reach;
        dy = (target.y - eyeY) / length * reach;
      }
      pupil.style.transform = 'translate(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px)';
    }
  }

  /* ---------- Personnages ---------- */

  // Lumignon la luciole (même dessin qu'aux chapitres 4 à 7). Origine : sous son ventre.
  const LUMIGNON_MARKUP =
    '<defs><radialGradient id="c9-lumignon-glow"><stop offset="0" stop-color="#fff7a0" stop-opacity="0.85"/><stop offset="1" stop-color="#fff7a0" stop-opacity="0"/></radialGradient></defs>' +
    '<g class="c9-hover">' +
    '<circle class="glow-pulse" cx="0" cy="-8" r="15" fill="url(#c9-lumignon-glow)"/>' +
    '<ellipse class="c9-wing" cx="-4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(-28 -4.5 -12)"/>' +
    '<ellipse class="c9-wing" cx="4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(28 4.5 -12)"/>' +
    '<ellipse cx="0" cy="-6.5" rx="3.2" ry="4.6" fill="#f4e04d"/>' +
    '<path d="M-2.6 -5 H2.6 M-2.4 -3 H2.4" stroke="#c9b23a" stroke-width="0.6"/>' +
    '<circle cx="0" cy="-12.4" r="2.5" fill="#5a4a2a"/>' +
    '<path d="M-1 -14.4 Q-3 -18 -5 -18.6 M1 -14.4 Q3 -18 5 -18.6" stroke="#5a4a2a" stroke-width="0.7" fill="none"/>' +
    '<circle cx="-0.9" cy="-12.8" r="0.55" fill="#fff"/><circle cx="0.9" cy="-12.8" r="0.55" fill="#fff"/>' +
    '</g>';

  function drawLumignon(parent, x, y, scale) {
    const lumignon = svgGroup(LUMIGNON_MARKUP, parent, 'lumignon c9-lumignon');
    lumignon.dataset.scale = scale;
    Game.moveCat(lumignon, x, y, 0);
    return lumignon;
  }

  // Plume-Noire, le corbeau bibliothécaire (même dessin qu'au chapitre 3), tourné vers la gauche. Origine : sous ses pattes.
  const CROW_MARKUP =
    '<path d="M6 -10 L22 -3 L8 -5 Z" fill="#1a1a22"/>' +
    '<ellipse cx="0" cy="-12" rx="11" ry="8" fill="#22222c"/>' +
    '<path class="c9-crow-wing" d="M-2 -16 Q10 -22 15 -9 Q4 -12 -2 -8 Z" fill="#3a3a48"/>' +
    '<circle cx="-9" cy="-22" r="6" fill="#22222c"/>' +
    '<path d="M-14 -23.5 L-23 -20.5 L-14 -18.5 Z" fill="#d9b45a"/>' +
    '<circle cx="-10.5" cy="-23.5" r="1.7" fill="#f2c14e"/>' +
    '<circle cx="-10.9" cy="-23.5" r="0.8" fill="#111"/>' +
    '<path d="M-3 -4 V0 M3 -4 V0" stroke="#d9b45a" stroke-width="1.2"/>';

  function drawCrow(parent, x, y, scale) {
    const crow = svgGroup(CROW_MARKUP, parent, 'c9-crow');
    crow.dataset.scale = scale;
    Game.moveCat(crow, x, y, 0);
    return crow;
  }

  // Scotty, Pépite et Lumignon en bas de la scène, comme dans chaque salle du chapitre.
  function drawFriends(svg, catX, catY, catScale) {
    const cat = Game.drawCat(svg, catX, catY, catScale || 0.8);
    const mouse = Game.drawMouse(svg, catX + 30, catY + 1, 0.9);
    const lumignon = drawLumignon(svg, catX - 26, catY - 52, 1);
    lumignon.classList.add('c9-idle');
    return { cat: cat, mouse: mouse, lumignon: lumignon };
  }

  /* ------------------------------------------------------------------
     Salle 1 : les regards (astuce, facile)
     ------------------------------------------------------------------ */

  // Les trois ancêtres regardent chacun une latte au hasard, mais de temps en temps ils fixent tous la même :
  // la latte creuse. Une mauvaise latte sonne plein, les ancêtres lèvent les yeux au ciel et tout se bloque deux secondes.
  const GAZE_PANELS = 7;
  const GAZE_SECRET = 4;
  const GAZE_PANEL_WIDTH = 36;
  const GAZE_PANEL_STEP = 41;
  const GAZE_LOCK_MS = 2000;
  const GAZE_PORTRAITS = [
    { who: 'general', x: 14, canvas: 'green' },
    { who: 'duchesse', x: 108, canvas: 'red' },
    { who: 'savant', x: 202, canvas: 'blue' },
  ];

  const gazeRoom = {
    id: 'c9-regards',
    goal: 'Trouve la latte creuse parmi les sept de la boiserie. Touche une latte pour la sonder : une latte pleine bloque tout deux secondes.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Les portraits ne regardent pas n’importe où. Observe-les un moment : chacun fixe une latte, et de temps en temps les trois fixent la même.',
      'Quand les trois regards tombent ensemble sur une seule latte, c’est elle. La latte qui brille est la bonne.',
    ],
    victory: 'Toc… creux ! La latte glisse et découvre un passage tout juste à la taille d’un chat. Les trois ancêtres font semblant de regarder ailleurs.',
    build(api) {
      const svg = api.scene;
      const floorY = 300;
      drawGallery(svg, { floorY: floorY, sconces: [-40, 340] });

      // les trois grands portraits
      const portraits = [];
      for (const entry of GAZE_PORTRAITS) {
        const framed = framedPortrait(entry.x, 34, 84, ANCESTORS[entry.who], entry.canvas);
        const group = svgGroup(framed.markup, svg, 'c9-portrait');
        portraits.push({ group: group, inner: framed.inner, scale: framed.scale });
      }
      svgGroup(nameplateMarkup(56, 156, 'Général Ronchon') + nameplateMarkup(150, 156, 'Duchesse Ronchonne') + nameplateMarkup(244, 156, 'Oncle Savant'), svg);

      // les panneaux de la boiserie, chacun touchable
      const panels = [];
      const width = GAZE_PANEL_WIDTH;
      for (let index = 0; index < GAZE_PANELS; index += 1) {
        const x = 10 + index * GAZE_PANEL_STEP;
        const panel = svgGroup(
          '<rect x="' + x + '" y="' + (floorY - 54) + '" width="' + width + '" height="45" rx="2" fill="#4a2a14" stroke="#24120a" stroke-width="2"/>' +
          '<rect x="' + (x + 5) + '" y="' + (floorY - 48) + '" width="' + (width - 10) + '" height="33" rx="2" fill="none" stroke="#8a5a30" stroke-width="1" opacity="0.7"/>' +
          '<path d="M' + (x + 10) + ' ' + (floorY - 30) + ' h' + (width - 20) + '" stroke="#2a160a" stroke-width="0.8" opacity="0.5"/>', svg, 'c9-panel');
        panel.dataset.x = x + width / 2;
        panels.push(panel);
      }
      const secretPanel = panels[GAZE_SECRET];
      const target = { x: Number(secretPanel.dataset.x), y: floorY - 30 };
      // derrière la latte creuse : un passage sombre (caché tant que la latte n'a pas glissé)
      const passage = svgGroup('<rect x="' + (target.x - 16) + '" y="' + (floorY - 50) + '" width="32" height="41" rx="3" fill="#07040a"/>' +
        '<path d="M' + (target.x - 14) + ' ' + (floorY - 9) + ' Q' + target.x + ' ' + (floorY - 40) + ' ' + (target.x + 14) + ' ' + (floorY - 9) + '" fill="#120a10"/>', svg, 'c9-passage');
      passage.style.opacity = '0';
      svg.insertBefore(passage, secretPanel);

      const friends = drawFriends(svg, 70, 348, 0.8);

      let isLooking = false;
      let isRolling = false;

      // Un portrait regarde une latte : pupilles et tête tournées vers elle, pour que le regard se voie de loin.
      function gazeAtPanel(portrait, panel) {
        const point = { x: Number(panel.dataset.x), y: floorY - 30 };
        lookAt(portrait, point, 2.4);
        const headX = portrait.inner.x + 30 * portrait.scale;
        const angle = clamp((point.x - headX) / 12, -10, 10);
        portrait.group.querySelector('.c9-head').style.transform = 'rotate(' + angle.toFixed(1) + 'deg)';
      }

      // Chacun regarde une latte au hasard, jamais les trois la même (sinon le joueur serait trompé).
      function wander() {
        const picks = [];
        for (let index = 0; index < portraits.length; index += 1) {
          picks.push(Math.floor(api.random() * GAZE_PANELS));
        }
        const isSameForAll = picks[0] === picks[1] && picks[1] === picks[2];
        if (isSameForAll) picks[2] = (picks[2] + 1) % GAZE_PANELS;
        portraits.forEach((portrait, index) => gazeAtPanel(portrait, panels[picks[index]]));
      }

      function stare() {
        isLooking = true;
        for (const portrait of portraits) {
          gazeAtPanel(portrait, secretPanel);
        }
        Game.playTone(196, 260);
      }

      // Cycle : quatre coups d'œil au hasard, puis les trois regards fixent la latte un peu plus d'une seconde.
      let tick = 0;
      function nextGlance() {
        if (api.isSolved()) return;
        tick += 1;
        if (isRolling) {
          api.later(nextGlance, 700);
          return;
        }
        if (tick % 5 === 0) {
          stare();
          api.later(() => {
            isLooking = false;
            nextGlance();
          }, 1300);
          return;
        }
        wander();
        api.later(nextGlance, 800);
      }
      api.later(nextGlance, 500);

      for (const panel of panels) {
        tap(panel, () => {
          // pendant que les ancêtres lèvent les yeux au ciel, les lattes ne répondent plus
          if (api.isSolved() || isRolling) return;
          if (panel !== secretPanel) {
            // latte pleine : son mat, et les ancêtres lèvent les yeux au ciel
            Game.wiggle(panel);
            Game.playTone(110, 120);
            isRolling = true;
            for (const portrait of portraits) {
              lookAt(portrait, { x: portrait.inner.x + 30 * portrait.scale, y: -200 }, 2.4);
            }
            Game.emote(svg, 150, 130, '🙄');
            api.later(() => {
              isRolling = false;
            }, GAZE_LOCK_MS);
            return;
          }
          Game.playTone(330, 120);
          api.later(() => Game.playTone(392, 160), 120);
          secretPanel.classList.add('c9-slid');
          passage.style.opacity = '1';
          Game.moveCat(friends.cat, target.x, floorY + 2, 900);
          Game.moveCat(friends.mouse, target.x + 16, floorY + 2, 700);
          api.later(() => {
            friends.cat.style.opacity = '0';
            friends.mouse.style.opacity = '0';
          }, 1000);
          api.later(() => api.solve(), 1300);
        });
      }

      tap(friends.cat, () => {
        Game.wiggle(friends.cat, true);
        Game.emote(svg, 70, 290, isLooking ? '👀' : '❓');
      });

      return {
        showHint(level) {
          if (level === 2) secretPanel.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : les sept différences (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  // Le Baron en grand portrait, dans une toile de 60 × 76. `copy` à true : la copie du faussaire, avec ses neuf erreurs.
  function bigBaronMarkup(isCopy) {
    let markup =
      // fond : rideau et colonne (l'original a une bague dorée en haut de la colonne)
      '<path d="M0 0 H22 Q14 30 20 76 H0 Z" fill="#4a1a2a" opacity="0.8"/>' +
      '<rect x="48" y="20" width="8" height="56" fill="#3a3a2a" opacity="0.6"/><rect x="46" y="18" width="12" height="4" fill="#3a3a2a" opacity="0.6"/>';
    if (!isCopy) {
      markup += '<rect x="48" y="24" width="8" height="2.4" fill="#c8963a"/>';
    }
    // habit, jabot, boutons, épaulette (dorée sur l'original, argentée sur la copie)
    markup += '<path d="M2 76 Q4 54 30 53 Q56 54 58 76 Z" fill="#5a2a5a"/>' +
      '<path d="M22 54 L30 70 L38 54 Z" fill="#f6f0e0"/><path d="M25 56 q5 3 10 0 M26 60 q4 3 8 0" stroke="#d8d0c0" stroke-width="0.8" fill="none"/>' +
      '<circle cx="30" cy="60" r="2.2" fill="' + (isCopy ? '#4fae5a' : '#d64541') + '" stroke="#a87a1a" stroke-width="0.6"/>' +
      '<path d="M8 62 q6 -3 10 1" stroke="' + (isCopy ? '#c8ccd4' : '#e0b450') + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    if (!isCopy) {
      markup += '<path d="M40 56 l-2 6 h4 Z" fill="#3a5aa8"/><circle cx="40" cy="64.5" r="3" fill="#e0b450" stroke="#8a6220" stroke-width="0.6"/>';
    }
    // perruque bouclée et nœud
    markup += '<path d="M12 46 Q8 16 30 14 Q52 16 48 46 Q44 30 30 28 Q16 30 12 46 Z" fill="#7a5a3a"/>' +
      '<circle cx="12" cy="40" r="5" fill="#8a6a44"/><circle cx="48" cy="40" r="5" fill="#8a6a44"/><circle cx="13" cy="31" r="4.4" fill="#8a6a44"/><circle cx="47" cy="31" r="4.4" fill="#8a6a44"/>' +
      '<path d="M10 22 l5 -3 l0 6 Z M18 22 l-5 -3 l0 6 Z" fill="' + (isCopy ? '#3a7fd0' : '#d64541') + '"/><circle cx="14" cy="22" r="1.4" fill="#f2c14e"/>';
    // visage
    markup += '<ellipse cx="30" cy="39" rx="14" ry="15" fill="#f0c8a8"/><ellipse cx="30" cy="51" rx="9" ry="3.5" fill="#e8b898"/>' +
      eyesMarkup(24.5, 35.5, 36, 3.8) +
      '<path d="M19 30 q5 -3 10 1 M41 30 q-5 -3 -10 1" stroke="#4a3a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="30" cy="42" rx="3.4" ry="2.6" fill="#e09a88"/>';
    if (!isCopy) {
      markup += '<circle cx="35.5" cy="36" r="5.2" fill="none" stroke="#c8963a" stroke-width="1.2"/><path d="M40.5 37 q3 8 1 16" stroke="#c8963a" stroke-width="0.6" fill="none"/>';
      markup += '<circle cx="22" cy="44" r="0.9" fill="#3a2a2a"/>';
    }
    // moustache : la pointe droite remonte sur l'original, retombe sur la copie
    markup += '<path d="M30 46 q-6 -3 -10 0 q-2 -4 -4 -3" stroke="#4a3a2a" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M30 46 q6 -3 10 0 ' + (isCopy ? 'q2 3 4 4' : 'q2 -4 4 -3') + '" stroke="#4a3a2a" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M26 50 q4 -1.5 8 0" stroke="#8a4a3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
    // l'araignée du coin, que le faussaire a peinte en trop
    if (isCopy) {
      markup += '<path d="M52 0 V8" stroke="#ccc" stroke-width="0.4"/><circle cx="52" cy="10" r="2" fill="#1a1a1a"/>' +
        '<path d="M50 9 l-2 -1.5 M50 11 l-2 1.5 M54 9 l2 -1.5 M54 11 l2 1.5" stroke="#1a1a1a" stroke-width="0.6"/>';
    }
    return markup;
  }

  // Les neuf différences, en unités de la toile (DIFFERENCE_HIT = rayon du toucher accepté).
  const DIFFERENCES = [
    { x: 14, y: 22, name: 'nœud' },
    { x: 35.5, y: 36, name: 'monocle' },
    { x: 41, y: 45, name: 'moustache' },
    { x: 22, y: 44, name: 'grain de beauté' },
    { x: 40, y: 62, name: 'médaille' },
    { x: 30, y: 60, name: 'pierre du jabot' },
    { x: 52, y: 8, name: 'araignée' },
    { x: 52, y: 25, name: 'bague de la colonne' },
    { x: 12, y: 62, name: 'épaulette' },
  ];
  const DIFFERENCE_HIT = 7;
  const CANDLE_SECONDS = 60;
  const CANDLE_PENALTY = 10;
  const CANDLE_HEIGHT = 46;

  const differencesRoom = {
    id: 'c9-differences',
    goal: 'Trouve les neuf différences entre le vrai Baron et sa copie. Touche-les sur l’un ou l’autre tableau avant que la bougie ait fondu.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Compare morceau par morceau : la perruque, les yeux, la moustache, les joues, l’habit, puis le fond du tableau, coins compris.',
      'Deux différences se cachent dans le fond et sur les épaules : regarde la colonne et la couleur de l’épaulette. Un cercle blanc montre une différence manquante.',
    ],
    victory: 'Neuf sur neuf ! Démasqué, le faux Baron pivote sur un gond : derrière, un couloir. Pépite souffle la bougie, très fière d’avoir trouvé l’araignée.',
    build(api) {
      const svg = api.scene;
      const floorY = 300;
      drawGallery(svg, { floorY: floorY, sconces: [-30, 330] });

      const sides = [];
      for (const entry of [{ x: 10, isCopy: false }, { x: 158, isCopy: true }]) {
        const framed = framedPortrait(entry.x, 46, 132, bigBaronMarkup(entry.isCopy), 'green');
        const group = svgGroup(framed.markup, svg, 'c9-portrait');
        group.classList.add('tap');
        sides.push({ group: group, inner: framed.inner, scale: framed.scale });
      }
      svgGroup(nameplateMarkup(76, 222, 'Baron Ronchon') + nameplateMarkup(224, 222, 'Baron Ronchon (?)'), svg);
      const marks = svgGroup('', svg, 'c9-marks');

      // la console et la bougie qui fond
      svgGroup('<rect x="112" y="296" width="76" height="8" rx="2" fill="#6e4426"/><rect x="112" y="296" width="76" height="2" fill="#b07a40"/>' +
        '<path d="M120 304 q-4 20 4 40 M180 304 q4 20 -4 40" stroke="#4a2a14" stroke-width="5" fill="none"/>' +
        '<ellipse cx="150" cy="296" rx="16" ry="3.4" fill="#e0b450"/>', svg);
      const candle = svgGroup('<circle class="glow-pulse c9-candle-glow" cx="150" cy="250" r="40" fill="url(#c9-glow)"/>' +
        '<rect class="c9-wax" x="143" y="250" width="14" height="46" rx="2" fill="#f2ead6"/>' +
        '<path class="c9-wick" d="M150 250 v-4" stroke="#2a2a2a" stroke-width="1.2"/>' +
        '<path class="c9-flame" d="M150 236 q6 7 0 11 q-6 -4 0 -11 Z" fill="#ffcf5a"/>', svg, 'c9-candle');
      const wax = candle.querySelector('.c9-wax');
      const friends = drawFriends(svg, 50, 350, 0.78);

      const status = Game.el('div', 'duel-status');
      const note = Game.el('div', 'panel-note', 'Un toucher à côté fait couler la bougie. Bougie fondue : tout est à refaire.');
      api.panel.append(status, note);

      let found = [];
      let life = CANDLE_SECONDS;
      let isDark = false;

      function render() {
        status.textContent = 'Différences : ' + found.length + ' / ' + DIFFERENCES.length;
        const height = CANDLE_HEIGHT * clamp(life / CANDLE_SECONDS, 0, 1);
        const top = 296 - height;
        wax.setAttribute('y', top.toFixed(1));
        wax.setAttribute('height', height.toFixed(1));
        candle.querySelector('.c9-wick').setAttribute('d', 'M150 ' + top.toFixed(1) + ' v-4');
        candle.querySelector('.c9-flame').setAttribute('transform', 'translate(0 ' + (top - 250).toFixed(1) + ')');
        candle.querySelector('.c9-candle-glow').setAttribute('cy', top.toFixed(1));
      }

      function markDifference(index) {
        for (const side of sides) {
          const x = side.inner.x + DIFFERENCES[index].x * side.scale;
          const y = side.inner.y + DIFFERENCES[index].y * side.scale;
          svgGroup('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="11" fill="none" stroke="#f2c14e" stroke-width="2.4"/>', marks, 'c9-found');
        }
      }

      // La bougie s'éteint : la galerie plonge dans le noir et tout est à refaire avec une bougie neuve.
      function burnOut() {
        isDark = true;
        candle.style.opacity = '0.4';
        const night = svgGroup('<rect x="-300" y="-600" width="900" height="1100" fill="#05030a" opacity="0.88"/>', svg, 'c9-night');
        Game.playSound('wrong');
        Game.emote(svg, 150, 230, '💨');
        api.later(() => {
          night.remove();
          candle.style.opacity = '1';
          found = [];
          marks.replaceChildren();
          life = CANDLE_SECONDS;
          isDark = false;
          render();
        }, 2200);
      }

      function onTouch(side, event) {
        if (isDark || api.isSolved()) return;
        const point = scenePoint(svg, event);
        const localX = (point.x - side.inner.x) / side.scale;
        const localY = (point.y - side.inner.y) / side.scale;
        // la différence la plus proche du doigt, si elle est assez près
        let hitIndex = -1;
        let bestDistance = DIFFERENCE_HIT;
        DIFFERENCES.forEach((difference, index) => {
          const distance = Math.hypot(localX - difference.x, localY - difference.y);
          if (distance < bestDistance) {
            hitIndex = index;
            bestDistance = distance;
          }
        });
        if (hitIndex >= 0 && found.includes(hitIndex)) return;
        if (hitIndex < 0) {
          // mauvaise touche : une goutte de cire coule, la bougie raccourcit d'un coup
          life -= CANDLE_PENALTY;
          Game.playSound('nope');
          Game.emote(svg, point.x, point.y, '❌');
          replayClass(candle, 'c9-drip');
          render();
          if (life <= 0) burnOut();
          return;
        }
        found.push(hitIndex);
        markDifference(hitIndex);
        Game.playTone(660 + found.length * 40, 120);
        render();
        if (found.length === DIFFERENCES.length) api.later(() => api.solve(), 700);
      }

      for (const side of sides) {
        side.group.addEventListener('pointerdown', event => onTouch(side, event));
      }

      api.onFrame(elapsed => {
        if (isDark || api.isSolved()) return;
        life -= elapsed;
        render();
        if (life <= 0) burnOut();
      });

      tap(friends.cat, () => {
        Game.wiggle(friends.cat, true);
        Game.emote(svg, 50, 292, '🔍');
      });

      render();
      return {
        showHint(level) {
          if (level !== 2) return '';
          for (let index = 0; index < DIFFERENCES.length; index += 1) {
            if (found.includes(index)) continue;
            const side = sides[1];
            const x = side.inner.x + DIFFERENCES[index].x * side.scale;
            const y = side.inner.y + DIFFERENCES[index].y * side.scale;
            const ring = svgGroup('<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="13" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3"/>', marks, 'c9-hint-ring');
            ring.classList.add('hinted');
            return '';
          }
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : le tableau en morceaux (logique, moyen)
     ------------------------------------------------------------------ */

  // Le tableau « Le château sous la lune », 180 × 180, découpé en 5 × 5 morceaux de 36.
  // Chaque morceau a un détail qui dit dans quel sens il va (étoiles, tours, chemin, mare…).
  const PUZZLE_PAINTING =
    '<defs><linearGradient id="c9-night-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121a44"/><stop offset="1" stop-color="#4a4f8a"/></linearGradient></defs>' +
    '<rect width="180" height="180" fill="url(#c9-night-sky)"/>' +
    // lune, étoiles, nuage, Plume-Noire en vol
    '<circle cx="140" cy="34" r="17" fill="#f5eed2"/><circle cx="134" cy="29" r="3" fill="#e4dbb9"/><circle cx="146" cy="40" r="2.2" fill="#e4dbb9"/>' +
    '<path d="M8 12 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3 l5 -1 Z" fill="#fff6c8"/>' +
    '<circle cx="70" cy="10" r="1.6" fill="#fff"/><circle cx="100" cy="30" r="1.3" fill="#fff"/><circle cx="170" cy="8" r="1.5" fill="#fff"/><circle cx="58" cy="62" r="1.2" fill="#fff"/><circle cx="170" cy="70" r="1.4" fill="#fff"/>' +
    '<g fill="#7a7fb0" opacity="0.8"><ellipse cx="44" cy="40" rx="24" ry="7"/><circle cx="36" cy="34" r="8"/><circle cx="50" cy="32" r="10"/></g>' +
    '<path d="M86 18 q6 -6 12 0 q6 -6 12 0 q-6 -2 -12 3 q-6 -5 -12 -3 Z" fill="#1a1a22"/>' +
    // collines
    '<path d="M0 120 Q40 98 90 112 Q140 92 180 110 V180 H0 Z" fill="#2a4a32"/>' +
    '<path d="M0 140 Q50 124 100 138 Q150 126 180 136 V180 H0 Z" fill="#1e3a26"/>' +
    // le château : tour gauche haute, corps, tour droite, drapeaux, fenêtres allumées
    '<rect x="30" y="58" width="22" height="66" fill="#6a6a7a"/><path d="M26 58 L41 36 L56 58 Z" fill="#8a3a4a"/>' +
    '<path d="M41 36 V24" stroke="#3a3a3a" stroke-width="1.4"/><path d="M41 24 l12 4 l-12 4 Z" fill="#d64541"/>' +
    '<rect x="52" y="88" width="72" height="36" fill="#5a5a6a"/>' +
    '<path d="M52 88 h8 v-6 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v6 h8 v-6 h8 v6" fill="#5a5a6a" stroke="#5a5a6a" stroke-width="0.1"/>' +
    '<rect x="124" y="70" width="18" height="54" fill="#6a6a7a"/><path d="M121 70 L133 52 L145 70 Z" fill="#8a3a4a"/>' +
    '<rect x="37" y="72" width="8" height="11" rx="4" fill="#f2c14e"/><rect x="37" y="96" width="8" height="11" rx="4" fill="#f2c14e"/>' +
    '<rect x="62" y="100" width="7" height="10" rx="3.5" fill="#f2c14e"/><rect x="106" y="100" width="7" height="10" rx="3.5" fill="#3a3a4a"/>' +
    '<rect x="129" y="82" width="7" height="10" rx="3.5" fill="#f2c14e"/>' +
    '<path d="M80 124 V108 Q88 98 96 108 V124 Z" fill="#2a1a10"/>' +
    // chemin qui serpente jusqu'en bas, arbre, mare qui reflète la lune, petit Scotty
    '<path d="M88 124 Q70 140 96 152 Q120 164 100 180 H124 Q140 162 112 150 Q92 140 98 124 Z" fill="#c8b48a"/>' +
    '<rect x="154" y="122" width="5" height="22" fill="#4a2e1a"/><circle cx="156" cy="116" r="13" fill="#2e5a2e"/><circle cx="150" cy="110" r="7" fill="#3a6a3a"/>' +
    '<ellipse cx="148" cy="164" rx="22" ry="7" fill="#2a3a6a"/><ellipse cx="144" cy="163" rx="5" ry="2" fill="#f5eed2" opacity="0.8"/>' +
    '<g transform="translate(30 172) scale(0.4)">' + Game.CAT_MARKUP + '</g>' +
    '<path d="M8 150 q4 -6 8 0 M16 158 q4 -6 8 0" stroke="#3a6a3a" stroke-width="2" fill="none"/>';

  const PUZZLE_SIZE = 5;
  const PUZZLE_TILE = 36;
  const PUZZLE_LEFT = 60;
  const PUZZLE_TOP = 64;

  const puzzleRoom = {
    id: 'c9-morceaux',
    goal: 'Reconstitue le tableau en 25 morceaux. Touche un morceau pour le tourner, glisse-le sur un autre pour les échanger.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Commence par les coins et les bords : le ciel étoilé en haut, l’herbe en bas. Un bout de dessin coupé doit continuer sur le morceau voisin.',
      'La lune est en haut à droite, la grande tour à gauche, et le chemin descend jusqu’en bas, un peu à droite du milieu.',
    ],
    victory: 'Le château sous la lune est entier. Dans le coin du tableau, un tout petit chat en cape… Scotty se reconnaît et rougit sous ses moustaches.',
    build(api) {
      const svg = api.scene;
      const floorY = 304;
      drawGallery(svg, { floorY: floorY, sconces: [-20, 320] });
      svgGroup('<defs><g id="c9-painting">' + PUZZLE_PAINTING + '</g></defs>', svg);
      // le grand cadre vide sur son chevalet
      svgGroup('<path d="M96 300 L120 250 M204 300 L180 250 M150 300 V250" stroke="#5a3a1a" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="' + (PUZZLE_LEFT - 12) + '" y="' + (PUZZLE_TOP - 12) + '" width="204" height="204" rx="3" fill="url(#c9-gilt)" stroke="#5a3a10"/>' +
        '<rect x="' + (PUZZLE_LEFT - 3) + '" y="' + (PUZZLE_TOP - 3) + '" width="186" height="186" fill="#120a08"/>', svg);
      const board = svgGroup('', svg, 'c9-board');
      const friends = drawFriends(svg, 36, 350, 0.72);

      // tiles[cell] = { piece, turns } : quel morceau est dans la case, et combien de quarts de tour il a faits
      const tiles = [];
      const order = Game.shuffle(api.random, Game.range(PUZZLE_SIZE * PUZZLE_SIZE));
      for (let cell = 0; cell < order.length; cell += 1) {
        const turns = 1 + Math.floor(api.random() * 3);
        tiles.push({ piece: order[cell], turns: turns, element: null });
      }

      function cellCenter(cell) {
        return {
          x: PUZZLE_LEFT + (cell % PUZZLE_SIZE) * PUZZLE_TILE + PUZZLE_TILE / 2,
          y: PUZZLE_TOP + Math.floor(cell / PUZZLE_SIZE) * PUZZLE_TILE + PUZZLE_TILE / 2,
        };
      }

      function placeTile(tile, cell, durationMs) {
        const center = cellCenter(cell);
        tile.element.style.transition = durationMs ? 'transform ' + durationMs + 'ms ease-out' : 'none';
        tile.element.style.transform = 'translate(' + center.x + 'px, ' + center.y + 'px) rotate(' + tile.turns * 90 + 'deg)';
      }

      function makeTileElement(tile) {
        const sourceX = (tile.piece % PUZZLE_SIZE) * PUZZLE_TILE;
        const sourceY = Math.floor(tile.piece / PUZZLE_SIZE) * PUZZLE_TILE;
        const half = PUZZLE_TILE / 2;
        const element = svgGroup(
          '<svg x="' + (-half) + '" y="' + (-half) + '" width="' + PUZZLE_TILE + '" height="' + PUZZLE_TILE + '" viewBox="' + sourceX + ' ' + sourceY + ' ' + PUZZLE_TILE + ' ' + PUZZLE_TILE + '"><use href="#c9-painting"/></svg>' +
          '<rect x="' + (-half) + '" y="' + (-half) + '" width="' + PUZZLE_TILE + '" height="' + PUZZLE_TILE + '" fill="none" stroke="#000" stroke-opacity="0.55" stroke-width="1"/>', board, 'c9-tile tap');
        return element;
      }

      for (let cell = 0; cell < tiles.length; cell += 1) {
        tiles[cell].element = makeTileElement(tiles[cell]);
        placeTile(tiles[cell], cell, 0);
      }

      function isComplete() {
        for (let cell = 0; cell < tiles.length; cell += 1) {
          if (tiles[cell].piece !== cell || tiles[cell].turns % 4 !== 0) return false;
        }
        return true;
      }

      function checkWin() {
        if (!isComplete()) return;
        board.classList.add('c9-complete');
        Game.playSound('pick');
        api.later(() => api.solve(), 900);
      }

      function cellAt(point) {
        const column = Math.floor((point.x - PUZZLE_LEFT) / PUZZLE_TILE);
        const row = Math.floor((point.y - PUZZLE_TOP) / PUZZLE_TILE);
        if (column < 0 || row < 0 || column >= PUZZLE_SIZE || row >= PUZZLE_SIZE) return -1;
        return row * PUZZLE_SIZE + column;
      }

      // Un toucher tourne le morceau d'un quart de tour ; un glissé l'échange avec celui où on le lâche.
      let drag = null;
      board.addEventListener('pointerdown', event => {
        if (api.isSolved() || drag) return;
        const point = scenePoint(svg, event);
        const cell = cellAt(point);
        if (cell < 0) return;
        event.preventDefault();
        Game.capturePointer(board, event);
        drag = { cell: cell, start: point, hasMoved: false };
      });
      board.addEventListener('pointermove', event => {
        if (!drag) return;
        const point = scenePoint(svg, event);
        if (Math.hypot(point.x - drag.start.x, point.y - drag.start.y) > 6) drag.hasMoved = true;
        if (!drag.hasMoved) return;
        const tile = tiles[drag.cell];
        board.appendChild(tile.element);
        tile.element.classList.add('c9-lifted');
        tile.element.style.transition = 'none';
        tile.element.style.transform = 'translate(' + point.x + 'px, ' + point.y + 'px) rotate(' + tile.turns * 90 + 'deg) scale(1.08)';
      });
      function release(event) {
        if (!drag) return;
        const current = drag;
        drag = null;
        const tile = tiles[current.cell];
        tile.element.classList.remove('c9-lifted');
        if (!current.hasMoved) {
          tile.turns += 1;
          placeTile(tile, current.cell, 200);
          Game.playTone(440, 60);
          api.later(checkWin, 220);
          return;
        }
        const target = cellAt(scenePoint(svg, event));
        if (target < 0 || target === current.cell) {
          placeTile(tile, current.cell, 200);
          return;
        }
        const other = tiles[target];
        tiles[target] = tile;
        tiles[current.cell] = other;
        placeTile(tile, target, 150);
        placeTile(other, current.cell, 250);
        Game.playTone(520, 70);
        api.later(checkWin, 300);
      }
      board.addEventListener('pointerup', release);
      board.addEventListener('pointercancel', release);

      tap(friends.cat, () => {
        Game.wiggle(friends.cat, true);
        Game.emote(svg, 36, 296, '🧩');
      });

      return {
        showHint(level) {
          if (level !== 2) return '';
          // le premier morceau mal placé : on fait briller celui qui doit y aller
          for (let cell = 0; cell < tiles.length; cell += 1) {
            if (tiles[cell].piece === cell && tiles[cell].turns % 4 === 0) continue;
            for (const tile of tiles) {
              if (tile.piece === cell) tile.element.classList.add('hinted');
            }
            const names = ['en haut à gauche', 'en haut, deuxième case', 'en haut, troisième case', 'en haut, quatrième case', 'en haut à droite'];
            return cell < PUZZLE_SIZE ? 'Le morceau qui brille va ' + names[cell] + '.' : 'Le morceau qui brille va dans la première case qui n’est pas encore juste (en lisant de gauche à droite, ligne par ligne).';
          }
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : le mikado de pinceaux (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  // Les pinceaux du peintre du Baron, entassés sur la clé. On ne peut retirer qu'un pinceau que rien ne recouvre ;
  // toucher un pinceau coincé fait trembler le tas, et les deux derniers pinceaux retirés y retombent.
  // Les pinceaux sont gros (manche de 10) : la difficulté vient de l'ordre de retrait, pas de la précision du doigt.
  const BRUSH_COUNT = 16;
  const BRUSH_COLORS = ['#c0392b', '#2e6da4', '#3e8e4e', '#d9a526', '#7d3c98', '#e67e22', '#1f7a7a'];
  const BRUSH_PAINTS = ['#e74c3c', '#5dade2', '#58d68d', '#f7dc6f', '#bb8fce', '#f5b041', '#48c9b0'];
  const BRUSH_WIDTH = 10;
  // un doigt posé sur le dessin d'un pinceau le prend (le plus haut d'abord) ; sinon, le plus proche à moins de BRUSH_HIT
  const BRUSH_ON_TOP_HIT = 6.5;
  const BRUSH_HIT = 12;
  const BRUSH_FALLBACK = 2;

  // Distance d'un point à un segment (pour savoir quel pinceau le doigt touche).
  function distanceToSegment(px, py, segment) {
    const dx = segment.x2 - segment.x1;
    const dy = segment.y2 - segment.y1;
    const lengthSquared = dx * dx + dy * dy;
    const t = clamp(((px - segment.x1) * dx + (py - segment.y1) * dy) / lengthSquared, 0, 1);
    return Math.hypot(px - (segment.x1 + t * dx), py - (segment.y1 + t * dy));
  }

  // Deux segments se croisent-ils ? (test des orientations, comme pour deux bâtons posés à plat)
  function segmentsCross(a, b) {
    function side(x1, y1, x2, y2, x, y) {
      return (x2 - x1) * (y - y1) - (y2 - y1) * (x - x1);
    }
    const d1 = side(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1);
    const d2 = side(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2);
    const d3 = side(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1);
    const d4 = side(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2);
    return d1 * d2 < 0 && d3 * d4 < 0;
  }

  // Deux pinceaux se touchent-ils ? Ils se croisent, ou un bout de l'un est posé sur l'autre (manches épais).
  function brushesOverlap(a, b) {
    if (segmentsCross(a, b)) return true;
    const ends = [
      distanceToSegment(a.x1, a.y1, b),
      distanceToSegment(a.x2, a.y2, b),
      distanceToSegment(b.x1, b.y1, a),
      distanceToSegment(b.x2, b.y2, a),
    ];
    return Math.min(ends[0], ends[1], ends[2], ends[3]) < BRUSH_WIDTH;
  }

  // Le tas, toujours le même : des pinceaux tirés au hasard (graine fixe) jusqu'à ce que chacun en croise au moins deux.
  function buildBrushPile() {
    const random = Game.createRandom(9031);
    for (let attempt = 0; attempt < 200; attempt += 1) {
      const brushes = [];
      for (let index = 0; index < BRUSH_COUNT; index += 1) {
        const centerX = 74 + random() * 152;
        const centerY = 262 + random() * 66;
        const angle = (random() * 2 - 1) * 1.0;
        const length = 118 + random() * 40;
        brushes.push({
          x1: centerX - Math.cos(angle) * length / 2,
          y1: centerY - Math.sin(angle) * length / 2 * 0.7,
          x2: centerX + Math.cos(angle) * length / 2,
          y2: centerY + Math.sin(angle) * length / 2 * 0.7,
          color: index % BRUSH_COLORS.length,
        });
      }
      let isTangled = true;
      for (const brush of brushes) {
        let crossings = 0;
        for (const other of brushes) {
          if (other !== brush && brushesOverlap(brush, other)) crossings += 1;
        }
        if (crossings < 2) isTangled = false;
      }
      if (isTangled) return brushes;
    }
    return [];
  }

  function brushMarkup(brush) {
    const dx = brush.x2 - brush.x1;
    const dy = brush.y2 - brush.y1;
    const length = Math.hypot(dx, dy);
    const ux = dx / length;
    const uy = dy / length;
    const ferruleX = brush.x2 - ux * 18;
    const ferruleY = brush.y2 - uy * 18;
    const tipX = brush.x2 - ux * 9;
    const tipY = brush.y2 - uy * 9;
    const angle = Math.atan2(dy, dx) * 180 / Math.PI;
    return '<line x1="' + (brush.x1 + 2) + '" y1="' + (brush.y1 + 3) + '" x2="' + (brush.x2 + 2) + '" y2="' + (brush.y2 + 3) + '" stroke="#000" stroke-opacity="0.4" stroke-width="' + (BRUSH_WIDTH + 1.5) + '" stroke-linecap="round"/>' +
      '<line x1="' + brush.x1 + '" y1="' + brush.y1 + '" x2="' + ferruleX + '" y2="' + ferruleY + '" stroke="' + BRUSH_COLORS[brush.color] + '" stroke-width="' + BRUSH_WIDTH + '" stroke-linecap="round" stroke-opacity="0.96"/>' +
      '<line x1="' + brush.x1 + '" y1="' + brush.y1 + '" x2="' + ferruleX + '" y2="' + ferruleY + '" stroke="#fff" stroke-opacity="0.25" stroke-width="2" stroke-linecap="round" transform="translate(0 -2.2)"/>' +
      '<line x1="' + ferruleX + '" y1="' + ferruleY + '" x2="' + tipX + '" y2="' + tipY + '" stroke="#c8ccd4" stroke-width="' + (BRUSH_WIDTH + 1) + '"/>' +
      '<ellipse cx="' + (brush.x2 - ux * 4) + '" cy="' + (brush.y2 - uy * 4) + '" rx="7" ry="5" transform="rotate(' + angle.toFixed(1) + ' ' + (brush.x2 - ux * 4) + ' ' + (brush.y2 - uy * 4) + ')" fill="' + BRUSH_PAINTS[brush.color] + '" stroke="#3a2a1a" stroke-width="0.6"/>';
  }

  const mikadoRoom = {
    id: 'c9-mikado',
    goal: 'Retire les seize pinceaux du tas pour dégager la clé. Touche un pinceau que rien ne recouvre : un pinceau coincé en fait retomber deux.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Regarde chaque croisement : le pinceau du dessus a son ombre posée sur celui du dessous. Avant de toucher, suis le pinceau d’un bout à l’autre.',
      'Le pinceau qui brille n’a rien par-dessus lui.',
    ],
    victory: 'Le dernier pinceau rejoint le pot. Sur la toile cirée, la clé de la galerie brille au milieu des taches de peinture. Pépite en a plein les moustaches.',
    build(api) {
      const svg = api.scene;
      const floorY = 230;
      drawGallery(svg, { floorY: floorY, sconces: [150], isCarpetShown: false });
      // le chevalet et la toile commencée, le pot à pinceaux, la toile cirée
      svgGroup('<path d="M30 228 L52 100 M86 228 L64 100 M58 228 V96" stroke="#6a4424" stroke-width="5" stroke-linecap="round"/>' +
        '<rect x="22" y="110" width="72" height="88" fill="#efe6d2" stroke="#8a6a4a" stroke-width="2"/>' +
        '<path d="M34 170 Q50 130 70 150 T88 132" stroke="#5dade2" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="46" cy="134" r="9" fill="#f7dc6f"/>' +
        '<path d="M40 190 q8 -12 16 0" stroke="#58d68d" stroke-width="4" fill="none"/>' +
        '<rect x="20" y="198" width="76" height="6" fill="#6a4424"/>', svg);
      const jar = svgGroup('<path d="M240 226 l4 -40 h32 l4 40 Z" fill="#7a8a9a" stroke="#3a4a5a" stroke-width="1.2"/>' +
        '<ellipse cx="260" cy="186" rx="16" ry="4" fill="#4a5a6a"/>' +
        '<path d="M246 196 h28" stroke="#a0b0c0" stroke-width="1.4" opacity="0.6"/>', svg, 'c9-jar');
      const jarBrushes = svgGroup('', svg);
      svg.insertBefore(jarBrushes, jar);
      svgGroup('<path d="M18 252 Q150 238 284 252 L298 352 Q150 364 2 352 Z" fill="#e8dcc0"/>' +
        '<path d="M18 252 Q150 238 284 252 L298 352 Q150 364 2 352 Z" fill="none" stroke="#b8a888" stroke-width="2"/>' +
        '<circle cx="60" cy="300" r="9" fill="#5dade2" opacity="0.5"/><circle cx="230" cy="330" r="12" fill="#e74c3c" opacity="0.4"/><circle cx="170" cy="260" r="6" fill="#f7dc6f" opacity="0.6"/>', svg);
      // la clé, sous le tas
      svgGroup('<g transform="translate(150 296) rotate(-12)"><circle cx="-16" cy="0" r="8" fill="none" stroke="#f2c14e" stroke-width="4"/>' +
        '<path d="M-8 0 H18 M12 0 v6 M18 0 v7" stroke="#f2c14e" stroke-width="4" stroke-linecap="round"/></g>', svg, 'c9-key');

      const pile = svgGroup('<rect x="0" y="236" width="300" height="124" fill="transparent"/>', svg, 'c9-pile tap');
      const friends = drawFriends(svg, 210, 226, 0.58);
      Game.moveCat(friends.lumignon, 186, 176, 0);

      const brushes = buildBrushPile();
      for (const brush of brushes) {
        brush.element = svgGroup(brushMarkup(brush), pile, 'c9-brush');
        brush.isOnPile = true;
      }
      const removed = [];
      let isTrembling = false;
      const note = Game.el('div', 'panel-note', 'Pinceaux encore sur le tas : ' + BRUSH_COUNT);
      api.panel.append(note);

      function isFree(index) {
        for (let other = index + 1; other < brushes.length; other += 1) {
          if (brushes[other].isOnPile && brushesOverlap(brushes[index], brushes[other])) return false;
        }
        return true;
      }

      // Le pinceau visé : celui qu'on voit sous le doigt (le plus haut du tas) ; à côté de tout pinceau, le plus proche.
      function brushAt(point) {
        for (let index = brushes.length - 1; index >= 0; index -= 1) {
          if (!brushes[index].isOnPile) continue;
          if (distanceToSegment(point.x, point.y, brushes[index]) < BRUSH_ON_TOP_HIT) return index;
        }
        let best = -1;
        let bestDistance = BRUSH_HIT;
        for (let index = 0; index < brushes.length; index += 1) {
          if (!brushes[index].isOnPile) continue;
          const distance = distanceToSegment(point.x, point.y, brushes[index]);
          if (distance < bestDistance) {
            best = index;
            bestDistance = distance;
          }
        }
        return best;
      }

      function remaining() {
        let count = 0;
        for (const brush of brushes) {
          if (brush.isOnPile) count += 1;
        }
        return count;
      }

      function renderCount() {
        note.textContent = 'Pinceaux encore sur le tas : ' + remaining();
      }

      // Remet un pinceau sur le tas, à sa place d'origine (donc par-dessus ceux qu'il recouvrait).
      function putBack(index) {
        const brush = brushes[index];
        brush.isOnPile = true;
        let nextAbove = null;
        for (let other = index + 1; other < brushes.length; other += 1) {
          if (brushes[other].isOnPile && other !== index) {
            nextAbove = brushes[other].element;
            break;
          }
        }
        brush.element.style.transition = 'none';
        brush.element.style.transform = 'translate(0px, -70px)';
        brush.element.style.opacity = '1';
        pile.insertBefore(brush.element, nextAbove);
        void brush.element.getBoundingClientRect();
        brush.element.style.transition = 'transform 0.35s ease-in';
        brush.element.style.transform = '';
        if (brush.jarCopy) brush.jarCopy.remove();
        renderCount();
      }

      function takeBrush(index) {
        const brush = brushes[index];
        brush.isOnPile = false;
        removed.push(index);
        brush.element.style.transition = 'transform 0.45s ease-in, opacity 0.45s';
        const middleX = (brush.x1 + brush.x2) / 2;
        const middleY = (brush.y1 + brush.y2) / 2;
        brush.element.style.transform = 'translate(' + (260 - middleX).toFixed(1) + 'px, ' + (190 - middleY).toFixed(1) + 'px)';
        brush.element.style.opacity = '0';
        Game.playTone(500 + (BRUSH_COUNT - remaining()) * 25, 70);
        // le pinceau dépasse ensuite du pot
        const slot = removed.length;
        brush.jarCopy = svgGroup('<line x1="' + (246 + slot * 2) + '" y1="196" x2="' + (240 + slot * 3) + '" y2="' + (150 - (slot % 3) * 6) + '" stroke="' + BRUSH_COLORS[brush.color] + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<circle cx="' + (240 + slot * 3) + '" cy="' + (148 - (slot % 3) * 6) + '" r="2.6" fill="' + BRUSH_PAINTS[brush.color] + '"/>', jarBrushes);
        renderCount();
        if (remaining() === 0) {
          Game.emote(svg, 150, 280, '✨');
          api.later(() => api.solve(), 800);
        }
      }

      pile.addEventListener('pointerdown', event => {
        if (isTrembling || api.isSolved()) return;
        const point = scenePoint(svg, event);
        const index = brushAt(point);
        if (index < 0) return;
        if (isFree(index)) {
          takeBrush(index);
          return;
        }
        // pinceau coincé : tout le tas tremble et les deux derniers pinceaux retirés retombent dessus
        isTrembling = true;
        Game.playSound('wrong');
        replayClass(pile, 'c9-tremble');
        Game.emote(svg, point.x, point.y - 8, '💥');
        for (let fall = 0; fall < BRUSH_FALLBACK; fall += 1) {
          api.later(() => {
            if (removed.length > 0) putBack(removed.pop());
          }, 300 + fall * 220);
        }
        api.later(() => {
          isTrembling = false;
        }, 1100);
      });

      tap(friends.cat, () => {
        Game.wiggle(friends.cat, true);
        Game.emote(svg, 210, 170, '🖌️');
      });

      return {
        showHint(level) {
          if (level !== 2) return '';
          for (let index = brushes.length - 1; index >= 0; index -= 1) {
            if (brushes[index].isOnPile && isFree(index)) {
              brushes[index].element.classList.add('hinted');
              return '';
            }
          }
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : Dame Moustache (astuce, moyen). Rencontre de l'alliée
     ------------------------------------------------------------------ */

  // Dame Moustache ne parle qu'aux portraits. Il faut donc en devenir un : l'escabeau sous le cadre vide,
  // grimper dedans, puis la saluer exactement comme le fait le Général : salut de l'épée, chapeau levé, révérence.
  // Quatre saluts sont proposés ; un mauvais salut la vexe : Scotty dégringole du cadre et l'escabeau se renverse.
  const LADDER_HOME_X = 252;
  const EMPTY_FRAME = { x: 16, y: 38, width: 68 };
  const LADY_GREETING = ['epee', 'chapeau', 'reverence'];
  // l'épée du Général, cachée tant qu'il ne salue pas (toile de 60 × 76)
  const GENERAL_SWORD =
    '<g class="c9-gen-sword"><path d="M46 74 L53 24" stroke="#dfe4ec" stroke-width="2.2" stroke-linecap="round"/>' +
    '<path d="M41 66 l10 2" stroke="#e0b450" stroke-width="2.6" stroke-linecap="round"/></g>';

  const ladyRoom = {
    id: 'c9-moustache',
    goal: 'Fais-toi saluer par Dame Moustache : elle ne parle qu’aux portraits polis. Glisse l’escabeau, touche les cadres, puis choisis tes saluts.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Pour être un portrait, il faut être dans un cadre : il y en a un vide sur ce mur. Ensuite, regarde comment le Général la salue.',
      'Pose l’escabeau sous le cadre vide et grimpe dedans. Puis salue comme le Général, dans son ordre : l’épée, le chapeau, la révérence.',
    ],
    victory: '« Enchantée, chevalier ! » Dame Moustache fait bouffer sa robe. « Le corbeau ? Il se cache tout au bout, dans un tableau. Et la clé de cette porte est dans ma poche, tenez. » Une nouvelle alliée, et quelle allure !',
    build(api) {
      const svg = api.scene;
      const floorY = 300;
      drawGallery(svg, { floorY: floorY, sconces: [-30, 330] });

      // le cadre vide, haut sur le mur
      const emptyFramed = framedPortrait(EMPTY_FRAME.x, EMPTY_FRAME.y, EMPTY_FRAME.width, '<path d="M10 66 l40 -50" stroke="#5a5a4a" stroke-width="0.6" opacity="0.5"/>', 'green');
      const emptyFrame = svgGroup(emptyFramed.markup + nameplateMarkup(EMPTY_FRAME.x + 34, EMPTY_FRAME.y + emptyFramed.height + 3, 'Portrait à venir'), svg, 'c9-empty-frame');
      const frameBottom = EMPTY_FRAME.y + emptyFramed.height - 6;
      const frameCenterX = EMPTY_FRAME.x + EMPTY_FRAME.width / 2;
      // Dame Moustache et le Général
      const ladyFramed = framedPortrait(112, 64, 76, DAME_MOUSTACHE, 'red');
      const lady = svgGroup(ladyFramed.markup + nameplateMarkup(150, 64 + ladyFramed.height + 3, 'Dame Moustache'), svg, 'c9-lady');
      const generalFramed = framedPortrait(218, 40, 68, ANCESTORS.general + GENERAL_SWORD, 'blue');
      const general = svgGroup(generalFramed.markup + nameplateMarkup(252, 40 + generalFramed.height + 3, 'Général Ronchon'), svg, 'c9-portrait');
      const ladyPortrait = { group: lady, inner: ladyFramed.inner, scale: ladyFramed.scale };
      const generalPortrait = { group: general, inner: generalFramed.inner, scale: generalFramed.scale };

      // l'escabeau du peintre, à glisser
      const ladder = svgGroup(
        '<path d="M' + (LADDER_HOME_X - 18) + ' 300 L' + (LADDER_HOME_X - 6) + ' 206 M' + (LADDER_HOME_X + 18) + ' 300 L' + (LADDER_HOME_X + 6) + ' 206" stroke="#8a5a30" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M' + (LADDER_HOME_X - 15) + ' 278 H' + (LADDER_HOME_X + 15) + ' M' + (LADDER_HOME_X - 12) + ' 254 H' + (LADDER_HOME_X + 12) + ' M' + (LADDER_HOME_X - 9) + ' 230 H' + (LADDER_HOME_X + 9) + '" stroke="#a87040" stroke-width="4"/>' +
        '<rect x="' + (LADDER_HOME_X - 12) + '" y="202" width="24" height="7" rx="2" fill="#6a4424"/>' +
        '<rect x="' + (LADDER_HOME_X - 26) + '" y="196" width="52" height="108" fill="transparent"/>', svg, 'c9-ladder');
      const catHolder = svgGroup('', svg);
      const cat = Game.drawCat(catHolder, 0, 0, 0.78);
      catHolder.setAttribute('transform', 'translate(150 348)');
      const catHat = cat.querySelector('.cat-feather').parentNode;
      catHat.classList.add('c9-cat-hat');
      const mouse = Game.drawMouse(svg, 186, 349, 0.9);
      const lumignon = drawLumignon(svg, 120, 300, 1);
      lumignon.classList.add('c9-idle');

      // les quatre saluts, sous le cadre vide (visibles seulement quand Scotty est dedans)
      const GESTURES = [
        { id: 'chapeau', symbol: '🎩' },
        { id: 'reverence', symbol: '🙇' },
        { id: 'epee', symbol: '⚔️' },
        { id: 'patte', symbol: '🐾' },
      ];
      const gestureButtons = {};
      GESTURES.forEach((gesture, index) => {
        const x = 15 + index * 29;
        const button = svgGroup('<circle cx="' + x + '" cy="153" r="14" fill="#262940" stroke="#f2c14e" stroke-width="1.5"/>' +
          '<text x="' + x + '" y="158.5" text-anchor="middle" font-size="15">' + gesture.symbol + '</text>', svg, 'c9-gesture');
        button.style.display = 'none';
        gestureButtons[gesture.id] = button;
      });

      let state = 'floor';
      let ladderIsPlaced = false;
      let greetingStep = 0;
      let isBusy = false;

      const ladderDrag = Game.makeDraggable(svg, ladder, {
        canDrag: () => state === 'floor' && !isBusy && !api.isSolved(),
        onDrop(point, offset) {
          const ladderX = LADDER_HOME_X + offset.x;
          if (Math.abs(ladderX - frameCenterX) < 34) {
            ladderDrag.setOffset(frameCenterX - LADDER_HOME_X, 0, 150);
            ladderIsPlaced = true;
            Game.playTone(330, 90);
            return true;
          }
          ladderIsPlaced = false;
          return false;
        },
        onTap() {
          climb();
        },
      });

      function placeCat(x, y, scale, durationMs) {
        catHolder.style.transition = durationMs ? 'transform ' + durationMs + 'ms ease-in-out' : 'none';
        catHolder.removeAttribute('transform');
        catHolder.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
        cat.dataset.scale = scale;
        Game.moveCat(cat, 0, 0, durationMs);
      }
      placeCat(150, 348, 0.78, 0);

      function showGestures(isShown) {
        for (const gesture of GESTURES) {
          gestureButtons[gesture.id].style.display = isShown ? '' : 'none';
        }
      }

      // Scotty grimpe à l'escabeau et se glisse dans le cadre, raide comme un vrai portrait.
      function climb() {
        if (state !== 'floor' || isBusy || api.isSolved()) return;
        isBusy = true;
        if (!ladderIsPlaced) {
          // trop haut : Scotty saute, retombe sur le derrière
          placeCat(frameCenterX, 300, 0.78, 500);
          api.later(() => {
            Game.emote(svg, frameCenterX, 250, '💫');
            Game.playSound('nope');
          }, 500);
          api.later(() => {
            placeCat(150, 348, 0.78, 500);
            isBusy = false;
          }, 1400);
          return;
        }
        placeCat(frameCenterX, 206, 0.7, 700);
        api.later(() => placeCat(frameCenterX, frameBottom, 0.62, 500), 750);
        api.later(() => {
          state = 'framed';
          greetingStep = 0;
          isBusy = false;
          showGestures(true);
          // Dame Moustache le remarque enfin
          lookAt(ladyPortrait, { x: frameCenterX, y: 80 }, 2.6);
          Game.emote(svg, 150, 70, '❗');
        }, 1300);
      }

      // Un mauvais salut : Dame Moustache se détourne, Scotty dégringole et l'escabeau se renverse.
      function fall(symbol) {
        isBusy = true;
        showGestures(false);
        Game.playSound('wrong');
        Game.emote(svg, 150, 70, symbol);
        lady.classList.add('c9-snub');
        catHat.classList.remove('c9-hat-off');
        placeCat(frameCenterX + 20, 340, 0.78, 600);
        api.later(() => {
          Game.emote(svg, frameCenterX + 20, 290, '💫');
          ladderDrag.setOffset(0, 0, 500);
          ladderIsPlaced = false;
        }, 600);
        api.later(() => {
          lady.classList.remove('c9-snub');
          lookAt(ladyPortrait, null, 0);
          placeCat(150, 348, 0.78, 500);
          state = 'floor';
          isBusy = false;
        }, 3000);
      }

      // Scotty fait le salut demandé (visuel seulement).
      function showGesture(gestureId) {
        if (gestureId === 'chapeau') catHat.classList.add('c9-hat-off');
        if (gestureId === 'reverence') cat.classList.add('c9-bow');
        if (gestureId === 'epee') Game.emote(svg, frameCenterX + 14, frameBottom - 40, '⚔️');
      }

      function greet(gestureId) {
        if (state !== 'framed' || isBusy || api.isSolved()) return;
        if (gestureId !== LADY_GREETING[greetingStep]) {
          fall(gestureId === 'epee' ? '😱' : '😤');
          return;
        }
        showGesture(gestureId);
        greetingStep += 1;
        Game.playTone(440 + greetingStep * 80, 120);
        if (greetingStep < LADY_GREETING.length) return;
        showGestures(false);
        api.later(() => {
          lady.classList.add('c9-flutter');
          Game.emote(svg, 150, 70, '💕');
          Game.playSound('pick');
        }, 600);
        api.later(() => api.solve(), 1500);
      }

      for (const gesture of GESTURES) {
        tap(gestureButtons[gesture.id], () => greet(gesture.id));
      }
      tap(emptyFrame, climb);
      tap(cat, () => {
        if (state === 'floor') {
          climb();
          return;
        }
        Game.wiggle(cat, true);
      });

      // Dame Moustache n'adresse pas la parole à un chat qui n'est pas peint.
      tap(lady, () => {
        if (isBusy || api.isSolved()) return;
        if (state === 'framed') {
          Game.wiggle(lady, true);
          Game.emote(svg, 150, 70, '🪭');
          return;
        }
        isBusy = true;
        lady.classList.add('c9-snub');
        Game.emote(svg, 150, 70, '😤');
        Game.playSound('nope');
        api.later(() => {
          lady.classList.remove('c9-snub');
          isBusy = false;
        }, 2200);
      });

      // Toutes les huit secondes, le Général salue Dame Moustache : épée levée, chapeau levé, puis révérence.
      // Chaque geste reste seul un instant, pour qu'on voie bien l'ordre. Elle minaude.
      function generalGreets() {
        if (api.isSolved()) return;
        lookAt(generalPortrait, { x: 150, y: 110 }, 2.4);
        general.classList.add('c9-greet-sword');
        api.later(() => {
          general.classList.remove('c9-greet-sword');
          general.classList.add('c9-greet-hat');
        }, 900);
        api.later(() => general.classList.add('c9-greet-bow'), 1800);
        api.later(() => {
          general.classList.remove('c9-greet-hat');
          general.classList.remove('c9-greet-bow');
          if (state === 'floor' && !lady.classList.contains('c9-snub')) {
            replayClass(lady, 'c9-flutter');
            Game.emote(svg, 196, 76, '💕');
          }
        }, 3000);
        api.later(() => Game.emote(svg, 228, 36, '💬'), 4800);
        api.later(generalGreets, 8000);
      }
      api.later(generalGreets, 1200);

      return {
        showHint(level) {
          if (level !== 2) return '';
          if (state === 'framed') {
            gestureButtons[LADY_GREETING[greetingStep]].classList.add('hinted');
          } else if (ladderIsPlaced) {
            emptyFrame.classList.add('hinted');
          } else {
            ladder.classList.add('hinted');
          }
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : les lustres (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  // Le parquet de la galerie est piégé : Scotty traverse par les airs, de lustre en lustre.
  // Les quatre lustres se balancent chacun à son rythme ; on saute quand le suivant passe tout près (il brille,
  // un quart de seconde environ). Un lustre ne tient Scotty que SWING_HOLD_SECONDS : il craque, puis le lâche.
  // Un saut trop tôt ou trop tard : Scotty tombe sur le tapis et doit tout reprendre depuis la corniche.
  // Périodes et phases choisies par un script : chaque saut a une fenêtre d'au moins 0,16 s qui revient
  // en moins de 1,6 s, donc toujours avant que le lustre lâche.
  const SWING_TOP = 6;
  const SWING_LENGTH = 146;
  const SWING_LEDGE_Y = SWING_TOP + 142;
  const CHANDELIERS = [
    { x: 78, amplitude: 0.28, period: 1.2, phase: 1.18 },
    { x: 126, amplitude: 0.26, period: 2.4, phase: 0.03 },
    { x: 174, amplitude: 0.28, period: 2.4, phase: 3.52 },
    { x: 222, amplitude: 0.29, period: 1.2, phase: 5.81 },
  ];
  const SWING_START = { x: 30, y: SWING_LEDGE_Y };
  const SWING_END = { x: 272, y: SWING_LEDGE_Y };
  const SWING_REACH = 16;
  const SWING_HOLD_SECONDS = 2.8;
  const SWING_CREAK_SECONDS = 1.6;

  const swingRoom = {
    id: 'c9-lustres',
    goal: 'Saute de lustre en lustre jusqu’à la porte. Touche l’écran quand le lustre suivant brille ; un lustre lâche au bout de trois secondes.',
    type: 'minijeu',
    difficulty: 3,
    hints: [
      'Ne regarde pas Scotty : regarde le lustre suivant. Quand ton lustre et lui se balancent l’un vers l’autre, prépare ton doigt.',
      'Le lustre visé (ou la porte, à la fin) brille quand il est assez près : touche à cet instant. S’il craque, saute à la prochaine occasion sans attendre.',
    ],
    victory: 'Hop, hop, hop, hop… et hop ! Scotty atterrit sur la corniche de la porte sans avoir touché une latte. Un lustre tinte encore derrière lui.',
    build(api) {
      const svg = api.scene;
      const floorY = 300;
      drawGallery(svg, { floorY: floorY, sconces: [] });
      // portraits du fond, et poutre du plafond où pendent les lustres
      let backdrop = '';
      const backdropWho = ['bebe', 'chevalier', 'baron', 'duchesse'];
      backdropWho.forEach((who, index) => {
        backdrop += framedPortrait(14 + index * 72, 176, 50, ANCESTORS[who], index % 2 === 0 ? 'blue' : 'green').markup;
      });
      svgGroup(backdrop + '<rect x="-300" y="' + (SWING_TOP - 8) + '" width="900" height="10" fill="#4a2c18"/><rect x="-300" y="' + (SWING_TOP + 1) + '" width="900" height="2" fill="#c8963a" opacity="0.6"/>', svg);
      // la corniche de départ (une haute armoire) et celle de la porte
      svgGroup('<rect x="-40" y="' + SWING_LEDGE_Y + '" width="74" height="' + (floorY - SWING_LEDGE_Y) + '" fill="#4a2a14" stroke="#24120a" stroke-width="2"/>' +
        '<rect x="-40" y="' + (SWING_LEDGE_Y - 4) + '" width="80" height="6" fill="#6e4426"/>' +
        '<rect x="-30" y="' + (SWING_LEDGE_Y + 14) + '" width="54" height="60" rx="2" fill="none" stroke="#8a5a30"/>' +
        '<rect x="256" y="' + (SWING_LEDGE_Y - 4) + '" width="80" height="6" fill="#6e4426"/>' +
        '<path d="M260 ' + (SWING_LEDGE_Y - 4) + ' V' + (SWING_LEDGE_Y - 62) + ' Q277 ' + (SWING_LEDGE_Y - 82) + ' 294 ' + (SWING_LEDGE_Y - 62) + ' V' + (SWING_LEDGE_Y - 4) + ' Z" fill="#2a1408" stroke="#c8963a" stroke-width="1.5"/>' +
        '<circle cx="288" cy="' + (SWING_LEDGE_Y - 30) + '" r="2" fill="#e0b450"/>' +
        '<rect x="256" y="' + (SWING_LEDGE_Y + 2) + '" width="60" height="' + (floorY - SWING_LEDGE_Y - 2) + '" fill="#3a2010" opacity="0.6"/>', svg);
      // les lattes qui grincent, bien visibles
      svgGroup('<g opacity="0.5" stroke="#f2c14e" stroke-width="1" fill="none"><path d="M90 324 q4 -6 8 0 M180 336 q4 -6 8 0 M130 316 q4 -6 8 0"/></g>', svg);

      const chandeliers = CHANDELIERS.map(settings => {
        const ringY = SWING_TOP + SWING_LENGTH;
        // lustre réduit, pour que les trois ne se chevauchent pas quand ils se croisent
        const group = svgGroup('<path d="M' + settings.x + ' ' + SWING_TOP + ' V' + (ringY - 8) + '" stroke="#8a6a2a" stroke-width="2" stroke-dasharray="3 2"/>' +
          '<g transform="translate(' + settings.x + ' ' + ringY + ') scale(0.62)">' + chandelierMarkup(0, 0, 12) + '</g>', svg, 'c9-chandelier');
        return { settings: settings, group: group, x: settings.x, y: SWING_TOP + SWING_LENGTH };
      });
      // halo de la porte : il s'allume quand le dernier lustre passe assez près pour sauter
      const doorGlow = svgGroup('<circle cx="277" cy="' + (SWING_LEDGE_Y - 34) + '" r="34" fill="url(#c9-glow)"/>', svg, 'c9-door-glow');
      const catHolder = svgGroup('', svg);
      const cat = Game.drawCat(catHolder, 0, 0, 0.5);
      Game.drawMouse(svg, 60, 352, 0.9);
      const lumignon = drawLumignon(svg, 36, 112, 1);
      lumignon.classList.add('c9-idle');
      const catchZone = svgGroup('<rect x="-300" y="-600" width="900" height="1100" fill="transparent"/>', svg, 'c9-catch tap');

      const jumpButton = Game.el('button', 'hold-button', 'Sauter !');
      api.panel.append(jumpButton);

      // where : -1 = corniche de départ, 0 à 3 = lustre, 4 = arrivée
      let where = -1;
      let isFlying = false;
      let time = 0;
      let hangSeconds = 0;
      let catPoint = { x: SWING_START.x, y: SWING_START.y };

      function pointOf(index) {
        if (index < 0) return SWING_START;
        if (index >= chandeliers.length) return SWING_END;
        return { x: chandeliers[index].x, y: chandeliers[index].y };
      }

      function setCat(point) {
        catHolder.setAttribute('transform', 'translate(' + point.x.toFixed(1) + ' ' + (point.y - 2).toFixed(1) + ')');
      }
      setCat(catPoint);

      api.onFrame(elapsed => {
        time += elapsed;
        for (const chandelier of chandeliers) {
          const settings = chandelier.settings;
          const angle = settings.amplitude * Math.sin(time * 2 * Math.PI / settings.period + settings.phase);
          chandelier.x = settings.x + SWING_LENGTH * Math.sin(angle);
          chandelier.y = SWING_TOP + SWING_LENGTH * Math.cos(angle);
          chandelier.group.setAttribute('transform', 'rotate(' + (-angle * 180 / Math.PI).toFixed(2) + ' ' + settings.x + ' ' + SWING_TOP + ')');
        }
        if (isFlying) return;
        if (where >= 0 && where < chandeliers.length) {
          catPoint = pointOf(where);
          setCat(catPoint);
          // le lustre ne tient pas longtemps : il craque, puis lâche Scotty
          const wasCreaking = hangSeconds > SWING_CREAK_SECONDS;
          hangSeconds += elapsed;
          const isCreaking = hangSeconds > SWING_CREAK_SECONDS;
          if (isCreaking && !wasCreaking) Game.playTone(130, 160);
          chandeliers[where].group.classList.toggle('c9-creaking', isCreaking);
          if (hangSeconds > SWING_HOLD_SECONDS) {
            chandeliers[where].group.classList.remove('c9-creaking');
            fall();
            return;
          }
        }
        // le lustre visé brille quand il est à portée
        const next = where + 1;
        chandeliers.forEach((chandelier, index) => {
          const isInReach = index === next && Math.abs(pointOf(next).x - catPoint.x) < SWING_REACH;
          chandelier.group.classList.toggle('c9-in-reach', isInReach);
        });
        const isDoorInReach = next === chandeliers.length && Math.abs(SWING_END.x - catPoint.x) < SWING_REACH;
        doorGlow.classList.toggle('c9-in-reach', isDoorInReach);
      });

      // Saut le long d'une petite courbe, en quelques images.
      function flyTo(getTarget, durationMs, onLanded) {
        isFlying = true;
        const from = { x: catPoint.x, y: catPoint.y };
        const start = performance.now();
        function step() {
          const t = clamp((performance.now() - start) / durationMs, 0, 1);
          const target = getTarget();
          const x = from.x + (target.x - from.x) * t;
          const y = from.y + (target.y - from.y) * t - Math.sin(t * Math.PI) * 26;
          setCat({ x: x, y: y });
          if (t < 1) {
            api.later(step, 16);
            return;
          }
          catPoint = { x: target.x, y: target.y };
          isFlying = false;
          onLanded();
        }
        step();
      }

      function jump() {
        if (isFlying || api.isSolved()) return;
        const next = where + 1;
        const target = pointOf(next);
        if (Math.abs(target.x - catPoint.x) < SWING_REACH) {
          Game.playTone(520 + next * 80, 90);
          if (where >= 0) chandeliers[where].group.classList.remove('c9-creaking');
          flyTo(() => pointOf(next), 260, () => {
            where = next;
            hangSeconds = 0;
            if (where >= chandeliers.length) {
              Game.emote(svg, SWING_END.x, SWING_END.y - 40, '✨');
              api.later(() => api.solve(), 500);
            }
          });
          return;
        }
        fall();
      }

      // Raté (ou lustre lâché) : Scotty tombe sur le tapis, la latte grince, retour à l'armoire.
      function fall() {
        if (where >= 0 && where < chandeliers.length) chandeliers[where].group.classList.remove('c9-creaking');
        Game.playSound('wrong');
        const landing = { x: clamp(catPoint.x + 20, 40, 260), y: 340 };
        flyTo(() => landing, 520, () => {
          isFlying = true;
          Game.emote(svg, landing.x, landing.y - 46, '💫');
          api.shakeScene();
          api.later(() => {
            where = -1;
            hangSeconds = 0;
            catPoint = { x: SWING_START.x, y: SWING_START.y };
            setCat(catPoint);
            isFlying = false;
          }, 1500);
        });
      }

      catchZone.addEventListener('pointerdown', jump);
      jumpButton.addEventListener('pointerdown', event => {
        event.preventDefault();
        jump();
      });

      return {
        showHint(level) {
          if (level === 2) jumpButton.classList.add('hinted');
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : les anneaux du cadre (logique, difficile)
     ------------------------------------------------------------------ */

  // Le blason des Ronchon est peint sur un médaillon fait d'un disque et de trois anneaux qui tournent.
  // Toucher une pièce la fait tourner d'un huitième de tour… et en entraîne d'autres :
  // le petit anneau entraîne le disque et fait reculer l'anneau extérieur ; l'extérieur entraîne le disque
  // et l'anneau du milieu ; le disque fait reculer l'anneau du milieu ; seul l'anneau du milieu tourne tout seul.
  // Il faut donc trouver dans quel ordre tout remettre droit (petit anneau, extérieur, disque, milieu) :
  // l'ordre ne suit pas les rayons, et chaque pièce réglée trop tôt est redérangée.
  const MEDAL = { x: 150, y: 166 };
  const RING_STEPS = 8;
  // de l'extérieur vers le centre : rayons extérieur et intérieur de chaque pièce
  const RINGS = [
    { outer: 116, inner: 86, name: 'outer' },
    { outer: 86, inner: 58, name: 'middle' },
    { outer: 58, inner: 32, name: 'inner' },
    { outer: 32, inner: 0, name: 'center' },
  ];
  // RING_PULLS[i] : les pièces que fait tourner un toucher sur la pièce i, et de combien de crans
  const RING_PULLS = [
    [{ ring: 0, step: 1 }, { ring: 3, step: 1 }, { ring: 1, step: 1 }],
    [{ ring: 1, step: 1 }],
    [{ ring: 2, step: 1 }, { ring: 0, step: -1 }, { ring: 3, step: 1 }],
    [{ ring: 3, step: 1 }, { ring: 1, step: -1 }],
  ];
  // Position de départ (en crans) : solution unique en 21 touchers, vérifiée par un script
  // (petit anneau 5, extérieur 6, disque 3, milieu 7 ; l'ordre des touchers ne change rien au compte).
  const RING_START = [7, 6, 3, 2];
  const RING_SOLVE_ORDER = [2, 0, 3, 1];

  function annulusPath(cx, cy, outer, inner) {
    let path = 'M' + (cx - outer) + ' ' + cy + ' a' + outer + ' ' + outer + ' 0 1 0 ' + (2 * outer) + ' 0 a' + outer + ' ' + outer + ' 0 1 0 ' + (-2 * outer) + ' 0 Z';
    if (inner > 0) {
      path += ' M' + (cx - inner) + ' ' + cy + ' a' + inner + ' ' + inner + ' 0 1 0 ' + (2 * inner) + ' 0 a' + inner + ' ' + inner + ' 0 1 0 ' + (-2 * inner) + ' 0 Z';
    }
    return path;
  }

  // Le blason entier : fond écartelé bleu et or, la lune en bonnet de nuit des Ronchon en très grand,
  // la devise sur l'anneau extérieur, des étoiles et des feuilles de laurier.
  function blasonMarkup() {
    const cx = MEDAL.x;
    const cy = MEDAL.y;
    let markup = '<defs><path id="c9-motto-path" d="M' + (cx - 101) + ' ' + cy + ' a101 101 0 1 1 202 0 a101 101 0 1 1 -202 0"/></defs>' +
      '<path d="M' + cx + ' ' + cy + ' V' + (cy - 116) + ' A116 116 0 0 1 ' + (cx + 116) + ' ' + cy + ' Z" fill="#c8963a"/>' +
      '<path d="M' + cx + ' ' + cy + ' H' + (cx + 116) + ' A116 116 0 0 1 ' + cx + ' ' + (cy + 116) + ' Z" fill="#23346a"/>' +
      '<path d="M' + cx + ' ' + cy + ' V' + (cy + 116) + ' A116 116 0 0 1 ' + (cx - 116) + ' ' + cy + ' Z" fill="#c8963a"/>' +
      '<path d="M' + cx + ' ' + cy + ' H' + (cx - 116) + ' A116 116 0 0 1 ' + cx + ' ' + (cy - 116) + ' Z" fill="#23346a"/>' +
      // bandeau de la devise
      '<path d="' + annulusPath(cx, cy, 114, 88) + '" fill="#5a1a24" fill-rule="evenodd" opacity="0.85"/>' +
      '<text font-size="15" font-family="Georgia" fill="#f6dc8a" letter-spacing="2"><textPath href="#c9-motto-path">★ RONCHON · DORMIR EST UN DROIT ·</textPath></text>' +
      // laurier sur l'anneau du milieu
      '<g fill="#4a8a4a">';
    for (let index = 0; index < 7; index += 1) {
      const angle = (200 + index * 20) * Math.PI / 180;
      const x = cx + Math.cos(angle) * 72;
      const y = cy + Math.sin(angle) * 72;
      markup += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="7" ry="3" transform="rotate(' + (200 + index * 20 + 90) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"/>';
    }
    markup += '</g>' +
      '<path d="M' + (cx + 50) + ' ' + (cy + 50) + ' l4 9 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1 Z" fill="#f6dc8a"/>' +
      // la grande lune en bonnet de nuit
      '<path d="M' + (cx + 14) + ' ' + (cy - 92) + ' A92 92 0 1 0 ' + (cx + 14) + ' ' + (cy + 92) + ' A70 70 0 1 1 ' + (cx + 14) + ' ' + (cy - 92) + ' Z" fill="#f2d675" stroke="#8a6220" stroke-width="2"/>' +
      '<path d="M' + (cx - 40) + ' ' + (cy - 82) + ' Q' + (cx + 10) + ' ' + (cy - 150) + ' ' + (cx + 86) + ' ' + (cy - 110) + ' L' + (cx + 96) + ' ' + (cy - 70) + ' Q' + (cx + 40) + ' ' + (cy - 96) + ' ' + (cx - 14) + ' ' + (cy - 64) + ' Z" fill="#3a4f8a" stroke="#1a2a5a" stroke-width="2"/>' +
      '<path d="M' + (cx - 24) + ' ' + (cy - 92) + ' Q' + (cx + 20) + ' ' + (cy - 126) + ' ' + (cx + 76) + ' ' + (cy - 100) + '" stroke="#f6f0e0" stroke-width="5" fill="none" stroke-dasharray="10 8"/>' +
      '<circle cx="' + (cx + 98) + '" cy="' + (cy - 66) + '" r="10" fill="#fff"/>' +
      // œil fermé et sourire de la lune, joue rose
      '<path d="M' + (cx - 62) + ' ' + (cy - 14) + ' q10 8 20 0" stroke="#7a5a20" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M' + (cx - 56) + ' ' + (cy + 30) + ' q12 10 26 2" stroke="#7a5a20" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<circle cx="' + (cx - 34) + '" cy="' + (cy + 10) + '" r="7" fill="#f0a070" opacity="0.6"/>' +
      '<text x="' + (cx - 10) + '" y="' + (cy - 20) + '" font-size="16" font-family="Georgia" fill="#3a4f8a">z</text>' +
      '<text x="' + (cx + 2) + '" y="' + (cy - 34) + '" font-size="11" font-family="Georgia" fill="#3a4f8a">z</text>';
    return markup;
  }

  const ringsRoom = {
    id: 'c9-anneaux',
    goal: 'Remets droites les quatre pièces du médaillon. Toucher une pièce la tourne d’un cran, et en fait tourner d’autres.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Touche chaque pièce une fois (puis Annuler) et regarde ce qui bouge avec elle. Une pièce qui ne dérange personne se règle en dernier.',
      'Il y a un ordre où chaque pièce remise droite ne bouge plus jamais. La pièce qui brille est la prochaine à régler, jusqu’à ce qu’elle soit juste.',
    ],
    victory: 'Clic, clic, clac : la lune des Ronchon sourit de nouveau dans son bonnet. Le médaillon pivote comme une porte et laisse passer Scotty, Pépite et Lumignon.',
    build(api) {
      const svg = api.scene;
      const floorY = 306;
      drawGallery(svg, { floorY: floorY, sconces: [-10, 310] });
      let defs = '<defs><g id="c9-blason">' + blasonMarkup() + '</g>';
      RINGS.forEach((ring, index) => {
        defs += '<clipPath id="c9-ring-clip-' + index + '"><path d="' + annulusPath(MEDAL.x, MEDAL.y, ring.outer, ring.inner) + '" clip-rule="evenodd"/></clipPath>';
      });
      defs += '</defs>';
      // cadre doré rond, avec ses vis
      svgGroup(defs + '<circle cx="' + MEDAL.x + '" cy="' + (MEDAL.y + 4) + '" r="128" fill="#000" opacity="0.4"/>' +
        '<circle cx="' + MEDAL.x + '" cy="' + MEDAL.y + '" r="126" fill="url(#c9-gilt)" stroke="#5a3a10" stroke-width="1.5"/>' +
        '<circle cx="' + MEDAL.x + '" cy="' + MEDAL.y + '" r="119" fill="#1a0e08"/>' +
        '<path d="M' + MEDAL.x + ' ' + (MEDAL.y - 126) + ' l-6 -8 h12 Z" fill="#f2c14e"/>', svg);

      const rings = RINGS.map((ring, index) => {
        const group = svgGroup(
          '<g clip-path="url(#c9-ring-clip-' + index + ')"><use href="#c9-blason"/></g>' +
          '<path class="c9-ring-edge" d="' + annulusPath(MEDAL.x, MEDAL.y, ring.outer - 0.8, ring.inner > 0 ? ring.inner + 0.8 : 0) + '" fill="none" fill-rule="evenodd" stroke="#6a4a10" stroke-width="1.6"/>', svg, 'c9-ring');
        group.style.transformOrigin = MEDAL.x + 'px ' + MEDAL.y + 'px';
        return { group: group, position: RING_START[index], turns: RING_START[index] };
      });
      // petit repère doré en haut : la pièce est droite quand son morceau de dessin y raccorde
      const hitArea = svgGroup('<circle cx="' + MEDAL.x + '" cy="' + MEDAL.y + '" r="118" fill="transparent"/>', svg, 'c9-medal tap');
      const friends = drawFriends(svg, 40, 352, 0.7);
      Game.moveCat(friends.mouse, 262, 352, 0);

      const stats = Game.el('div', 'stats');
      const undoButton = Game.el('button', 'button secondary small', 'Annuler');
      api.panel.append(stats, undoButton);

      const history = [];
      let taps = 0;
      let isLocked = false;

      function render() {
        rings.forEach(ring => {
          ring.group.style.transform = 'rotate(' + (ring.turns * 360 / RING_STEPS) + 'deg)';
        });
        stats.textContent = 'Touchers : ' + taps;
      }

      function isStraight() {
        for (const ring of rings) {
          if (ring.position % RING_STEPS !== 0) return false;
        }
        return true;
      }

      function turnRing(index, direction) {
        for (const pull of RING_PULLS[index]) {
          const ring = rings[pull.ring];
          ring.position = (ring.position + pull.step * direction + RING_STEPS * 4) % RING_STEPS;
          ring.turns += pull.step * direction;
          if (pull.ring !== index) replayClass(ring.group, 'c9-pulled');
        }
      }

      hitArea.addEventListener('pointerdown', event => {
        if (isLocked || api.isSolved()) return;
        const point = scenePoint(svg, event);
        const distance = Math.hypot(point.x - MEDAL.x, point.y - MEDAL.y);
        let index = -1;
        RINGS.forEach((ring, ringIndex) => {
          if (distance <= ring.outer && distance > ring.inner) index = ringIndex;
        });
        if (index < 0) return;
        turnRing(index, 1);
        history.push(index);
        taps += 1;
        Game.playTone(392 + index * 60, 70);
        render();
        if (isStraight()) {
          isLocked = true;
          svg.classList.add('c9-medal-done');
          Game.playSound('pick');
          api.later(() => api.solve(), 1000);
        }
      });

      undoButton.addEventListener('click', () => {
        if (isLocked || history.length === 0) return;
        turnRing(history.pop(), -1);
        taps += 1;
        render();
      });

      tap(friends.cat, () => {
        Game.wiggle(friends.cat, true);
        Game.emote(svg, 40, 296, '🌙');
      });

      render();
      return {
        showHint(level) {
          if (level !== 2) return '';
          for (const index of RING_SOLVE_ORDER) {
            if (rings[index].position % RING_STEPS !== 0) {
              rings[index].group.querySelector('.c9-ring-edge').classList.add('hinted');
              return '';
            }
          }
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : les chapeaux des ancêtres (logique, difficile)
     ------------------------------------------------------------------ */

  // Vingt-cinq petits portraits en carré. Chaque ancêtre veut un chapeau, et aucun ne supporte un cousin
  // coiffé du même chapeau sur sa ligne ou sa colonne (carré latin 5 × 5). Sept chapeaux sont déjà peints.
  // Vérifié par un script : une seule solution, et elle se trouve sans jamais deviner (à chaque étape,
  // une case n'a qu'un chapeau possible, ou un chapeau n'a qu'une place sur une ligne ou une colonne ;
  // au départ, six cases se déduisent déjà).
  const HATS = [
    { name: 'couronne', markup: '<path d="M17 31 L17 17 L23.5 24 L30 12 L36.5 24 L43 17 L43 31 Z" fill="#f2c14e" stroke="#8a6220" stroke-width="1"/><circle cx="30" cy="27" r="2.2" fill="#d64541"/><circle cx="22" cy="28" r="1.4" fill="#3a7fd0"/><circle cx="38" cy="28" r="1.4" fill="#3a7fd0"/>' },
    { name: 'bicorne', markup: '<path d="M7 32 Q30 2 53 32 Q30 23 7 32 Z" fill="#1a1a22" stroke="#000" stroke-width="0.6"/><circle cx="30" cy="20" r="3.6" fill="#d64541"/><circle cx="30" cy="20" r="1.4" fill="#fff"/>' },
    { name: 'haut-de-forme', markup: '<rect x="20" y="5" width="20" height="25" rx="1" fill="#5a3a7a"/><rect x="20" y="22" width="20" height="4" fill="#e0b450"/><rect x="13" y="28" width="34" height="5" rx="2.5" fill="#4a2e66"/>' },
    { name: 'bonnet de nuit', markup: '<path d="M15 32 Q16 8 38 9 Q52 11 52 26 Q44 15 36 17 Q44 25 45 32 Z" fill="#3a7fd0"/><path d="M20 20 Q30 12 40 14 M17 27 Q28 20 42 23" stroke="#fff" stroke-width="2" fill="none" opacity="0.8"/><circle cx="52" cy="27" r="4" fill="#fff"/>' },
    { name: 'chapeau à plume', markup: '<path d="M38 26 Q50 12 57 1 Q53 15 42 28 Z" fill="#f6f0e0" stroke="#b8b0a0" stroke-width="0.6"/><path d="M18 30 Q18 13 30 13 Q42 13 42 30 Z" fill="#3a8a4a"/><rect x="18" y="25" width="24" height="3.4" fill="#f2c14e"/><path d="M5 31 Q30 23 55 31 Q30 37 5 31 Z" fill="#2a6a36" stroke="#173e1f" stroke-width="0.6"/>' },
  ];
  const HAT_SIZE = 5;
  const HAT_SOLUTION = [
    3, 4, 1, 0, 2,
    1, 3, 0, 2, 4,
    0, 1, 2, 4, 3,
    4, 2, 3, 1, 0,
    2, 0, 4, 3, 1,
  ];
  const HAT_GIVEN_CELLS = [0, 2, 4, 5, 13, 20, 24];
  const SKINS = ['#f0c8a8', '#e8b48e', '#f6dcc8', '#d8a07a'];
  const COATS = ['#2a3a6a', '#8a3a6a', '#3a5a3a', '#5a2a2a', '#6a5a2a', '#2a5a6a'];
  const HAIRS = ['#7a5a3a', '#e8e4ec', '#3a2a1a', '#b0562a', '#9a9a9a'];

  // Un petit ancêtre sans chapeau (toile de 60 × 76), différent pour chaque case.
  function cousinMarkup(index) {
    const skin = SKINS[index % SKINS.length];
    const coat = COATS[(index * 5) % COATS.length];
    const hair = HAIRS[(index * 3 + 1) % HAIRS.length];
    let markup = '<path d="M4 76 Q6 58 30 57 Q54 58 56 76 Z" fill="' + coat + '"/>' +
      '<path d="M25 58 l5 8 l5 -8 Z" fill="#f6f0e0"/>' +
      '<g class="c9-head">';
    if (index % 3 === 0) {
      markup += '<path d="M14 50 Q12 26 30 26 Q48 26 46 50 Q42 36 30 34 Q18 36 14 50 Z" fill="' + hair + '"/>';
    } else if (index % 3 === 1) {
      markup += '<circle cx="15" cy="42" r="5" fill="' + hair + '"/><circle cx="45" cy="42" r="5" fill="' + hair + '"/>';
    }
    markup += '<circle cx="30" cy="43" r="13" fill="' + skin + '"/>' +
      eyesMarkup(25, 35, 41, 3.4) +
      '<path class="c9-brows" d="M21 36 l6 1 M39 36 l-6 1" stroke="#4a3a2a" stroke-width="1.6" stroke-linecap="round"/>' +
      '<ellipse cx="30" cy="46" rx="2.4" ry="1.8" fill="#d89080"/>';
    if (index % 4 === 1) {
      markup += '<path d="M30 49 q-5 -2 -9 1 M30 49 q5 -2 9 1" stroke="#4a3a2a" stroke-width="2" fill="none" stroke-linecap="round"/>';
    } else {
      markup += '<path class="c9-mouth" d="M26 51 q4 2 8 0" stroke="#8a4a3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>';
    }
    if (index % 5 === 2) {
      markup += '<circle cx="25" cy="41" r="4.6" fill="none" stroke="#c8963a" stroke-width="1"/><circle cx="35" cy="41" r="4.6" fill="none" stroke="#c8963a" stroke-width="1"/><path d="M29.6 41 h0.8" stroke="#c8963a"/>';
    }
    markup += '<g class="c9-hat-slot"></g></g>';
    return markup;
  }

  const HAT_COLUMNS = HAT_SIZE;
  const HAT_LEFT = 20;
  const HAT_TOP = 6;
  const HAT_STEP_X = 53;
  const HAT_STEP_Y = 61;
  const HAT_FRAME_WIDTH = 48;

  const hatsRoom = {
    id: 'c9-chapeaux',
    goal: 'Donne un chapeau à chacun des 25 ancêtres. Touche un portrait pour changer son chapeau : jamais deux pareils sur une ligne ou une colonne.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Cherche une case dont la ligne et la colonne portent déjà quatre chapeaux différents : il ne reste qu’un choix. Regarde la ligne du haut.',
      'Ou bien prends un chapeau et une ligne (ou une colonne) : souvent, il n’a plus qu’une case possible. Le portrait qui brille n’a pas encore le bon chapeau.',
    ],
    victory: 'Vingt-cinq ancêtres coiffés, et pas une dispute. Satisfaits, ils ôtent tous leur chapeau en même temps : derrière le grand cadre du milieu, un loquet fait clic.',
    build(api) {
      const svg = api.scene;
      const floorY = 312;
      drawGallery(svg, { floorY: floorY, sconces: [] });

      const cells = [];
      for (let index = 0; index < HAT_SIZE * HAT_SIZE; index += 1) {
        const x = HAT_LEFT + (index % HAT_COLUMNS) * HAT_STEP_X;
        const y = HAT_TOP + Math.floor(index / HAT_COLUMNS) * HAT_STEP_Y;
        const canvas = ['green', 'red', 'blue'][index % 3];
        const framed = framedPortrait(x, y, HAT_FRAME_WIDTH, cousinMarkup(index), canvas);
        const isGiven = HAT_GIVEN_CELLS.includes(index);
        const group = svgGroup(framed.markup, svg, 'c9-cousin');
        if (isGiven) {
          // chapeau peint : petit clou doré dans le coin du cadre
          svgGroup('<circle cx="' + (x + HAT_FRAME_WIDTH - 5) + '" cy="' + (y + 5) + '" r="3.2" fill="#fff3c0" stroke="#8a6220"/>', group);
        }
        cells.push({
          group: group,
          slot: group.querySelector('.c9-hat-slot'),
          hat: isGiven ? HAT_SOLUTION[index] : -1,
          isGiven: isGiven,
          inner: framed.inner,
          scale: framed.scale,
        });
      }
      const friends = drawFriends(svg, 30, 352, 0.56);
      Game.moveCat(friends.mouse, 268, 352, 0);
      Game.moveCat(friends.lumignon, 248, 336, 0);

      const note = Game.el('div', 'panel-note', 'Les chapeaux marqués d’un clou doré sont peints : ils ne changent pas.');
      const resetButton = Game.el('button', 'button secondary small', 'Tout décoiffer');
      api.panel.append(note, resetButton);

      // Deux cases se disputent si elles ont le même chapeau sur la même ligne ou la même colonne.
      function isClashing(index) {
        const hat = cells[index].hat;
        if (hat < 0) return false;
        const row = Math.floor(index / HAT_COLUMNS);
        const column = index % HAT_COLUMNS;
        for (let other = 0; other < cells.length; other += 1) {
          if (other === index || cells[other].hat !== hat) continue;
          const isSameRow = Math.floor(other / HAT_COLUMNS) === row;
          const isSameColumn = other % HAT_COLUMNS === column;
          if (isSameRow || isSameColumn) return true;
        }
        return false;
      }

      function render() {
        let isFullAndCalm = true;
        cells.forEach((cell, index) => {
          cell.slot.innerHTML = cell.hat >= 0 ? HATS[cell.hat].markup : '';
          const isAngry = isClashing(index);
          cell.group.classList.toggle('c9-clash', isAngry);
          if (cell.hat < 0 || isAngry) isFullAndCalm = false;
        });
        return isFullAndCalm;
      }

      cells.forEach((cell, index) => {
        tap(cell.group, () => {
          if (api.isSolved()) return;
          if (cell.isGiven) {
            Game.wiggle(cell.group);
            return;
          }
          const wasClashing = isClashing(index);
          cell.hat = cell.hat === HATS.length - 1 ? -1 : cell.hat + 1;
          Game.playTone(440 + (cell.hat + 1) * 50, 60);
          const isDone = render();
          // une nouvelle dispute : le portrait fronce les sourcils
          if (isClashing(index) && !wasClashing) {
            Game.emote(svg, cell.inner.x + 23, cell.inner.y + 8, '💢');
          }
          if (isDone) {
            Game.playSound('pick');
            for (const other of cells) {
              other.group.classList.add('c9-greet-hat');
            }
            api.later(() => api.solve(), 1200);
          }
        });
      });

      resetButton.addEventListener('click', () => {
        if (api.isSolved()) return;
        for (const cell of cells) {
          if (!cell.isGiven) cell.hat = -1;
        }
        render();
      });

      tap(friends.cat, () => {
        Game.wiggle(friends.cat, true);
        Game.emote(svg, 30, 304, '🎩');
      });

      render();
      return {
        showHint(level) {
          if (level !== 2) return '';
          for (let index = 0; index < cells.length; index += 1) {
            if (cells[index].hat !== HAT_SOLUTION[index]) {
              cells[index].group.classList.add('hinted');
              return '';
            }
          }
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : la bougie et les ombres (téléphone, moyen)
     ------------------------------------------------------------------ */

  // Sur le mur, une serrure peinte attend une clé… d'ombre. Trois objets du cabinet de curiosités, posés à
  // des distances différentes du mur, projettent chacun un morceau de clé (l'anneau, la tige, le panneton).
  // Plus un objet est près de la bougie, plus son ombre court vite : les trois morceaux ne s'assemblent
  // que pour une seule position de la bougie. Il faut l'y tenir deux secondes, pendant qu'un courant d'air
  // pousse sans cesse la flamme : il faut corriger du doigt (ou en penchant). Hors de la bonne place,
  // la jauge redescend (sans retomber d'un coup à zéro).
  // Solution tactile : tenir la bougie au doigt (lâchée, elle retourne sur son bougeoir).
  const SHADOW_GOAL = { x: 150, y: 318 };
  const SHADOW_HOME = { x: 56, y: 334 };
  const SHADOW_ZONE = { left: 26, right: 274, top: 252, bottom: 346 };
  const SHADOW_TOLERANCE = 5;
  const SHADOW_HOLD_SECONDS = 2;
  const SHADOW_DRAIN_SPEED = 1.5;

  // Le courant d'air : décalage de la bougie tenue, qui change doucement (de l'ordre de 10 unités).
  function draftOffset(seconds) {
    return {
      x: 7 * Math.sin(seconds * 1.3) + 4 * Math.sin(seconds * 2.9 + 1),
      y: 4 * Math.sin(seconds * 1.7 + 2),
    };
  }
  // chaque morceau : son dessin à la bonne place sur le mur, et la vitesse de son ombre quand la bougie bouge
  const SHADOW_PIECES = [
    { markup: '<circle cx="104" cy="118" r="17" fill="none" stroke-width="8"/>', speed: -0.35 },
    { markup: '<rect x="119" y="114" width="78" height="8" rx="2"/>', speed: -0.75 },
    { markup: '<path d="M170 122 h9 v16 h-9 Z M185 122 h12 v11 h-12 Z"/>', speed: -1.25 },
  ];

  const shadowRoom = {
    id: 'c9-ombres',
    goal: 'Assemble l’ombre de la clé dans le contour pointillé. Promène la bougie au doigt (ou en penchant), puis tiens-la là deux secondes.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'Regarde comment chaque ombre bouge : la plus rapide est celle de l’objet le plus proche. Le courant d’air pousse la flamme, suis-le en sens inverse.',
      'Les trois morceaux se rejoignent quand la bougie est à peu près au milieu, juste devant le tapis. Garde le doigt dessus et corrige par petits gestes.',
    ],
    victory: 'L’ombre de la clé se pose dans la serrure peinte… et tourne toute seule. Le mur s’entrouvre sans un bruit. Pépite applaudit, Lumignon fait une révérence.',
    build(api) {
      const svg = api.scene;
      const floorY = 284;
      drawGallery(svg, { floorY: floorY, sconces: [], darkness: 0.35 });
      // la serrure peinte et le contour de la clé attendue
      svgGroup('<defs><filter id="c9-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>' +
        '<rect x="74" y="78" width="152" height="80" rx="8" fill="#e8dcc0" opacity="0.14"/>' +
        '<rect x="74" y="78" width="152" height="80" rx="8" fill="none" stroke="#c8963a" stroke-width="2" stroke-dasharray="6 4" opacity="0.7"/>' +
        '<g fill="none" stroke="#f2c14e" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.55">' +
        '<circle cx="104" cy="118" r="17"/><path d="M121 114 H197 V122 H197 M197 122 V133 H185 V122 H179 V138 H170 V122 H121"/></g>' +
        '<g transform="translate(240 118)"><rect x="-12" y="-20" width="24" height="40" rx="5" fill="#c8963a" stroke="#6a4a10"/>' +
        '<circle cx="0" cy="-4" r="5" fill="#2a1a08"/><path d="M-2.5 -2 L-4 10 H4 L2.5 -2 Z" fill="#2a1a08"/></g>', svg);
      const shadows = SHADOW_PIECES.map(piece => svgGroup(piece.markup, svg, 'c9-shadow'));
      // les trois objets du cabinet : l'anneau de bronze (loin), le sceptre (au milieu), le peigne (tout près)
      svgGroup(
        '<rect x="198" y="236" width="20" height="50" fill="#5a4a3a"/><rect x="194" y="232" width="28" height="6" fill="#7a6a5a"/>' +
        '<circle cx="208" cy="218" r="11" fill="none" stroke="#b08040" stroke-width="5"/><path d="M208 229 v4" stroke="#7a6a5a" stroke-width="3"/>' +
        '<rect x="84" y="256" width="10" height="40" fill="#4a3a2a"/><rect x="150" y="256" width="10" height="40" fill="#4a3a2a"/>' +
        '<rect x="74" y="250" width="96" height="7" rx="3" fill="#7a5a3a"/><circle cx="76" cy="253" r="6" fill="#e0b450"/>' +
        '<rect x="226" y="296" width="44" height="40" fill="#3a2a1a"/><rect x="222" y="290" width="52" height="7" fill="#5a4030"/>' +
        '<path d="M230 290 v-20 h36 v20 M236 290 v-20 M242 290 v-20 M248 290 v-20 M254 290 v-20 M260 290 v-20" stroke="#d8c8a0" stroke-width="3" fill="none"/>', svg);
      // le bougeoir, la bougie (à tenir au doigt)
      svgGroup('<ellipse cx="' + SHADOW_HOME.x + '" cy="' + (SHADOW_HOME.y + 8) + '" rx="18" ry="5" fill="#c8963a" stroke="#6a4a10"/>', svg);
      const candle = svgGroup('<circle class="glow-pulse" cx="0" cy="-26" r="46" fill="url(#c9-glow)"/>' +
        '<rect x="-6" y="-22" width="12" height="28" rx="2" fill="#f2ead6"/><path d="M0 -22 v-4" stroke="#2a2a2a" stroke-width="1.2"/>' +
        '<path class="c9-flame" d="M0 -40 q6 7 0 12 q-6 -5 0 -12 Z" fill="#ffcf5a"/>' +
        '<rect x="-24" y="-46" width="48" height="56" fill="transparent"/>', svg, 'c9-held-candle tap');
      const friends = drawFriends(svg, 34, 354, 0.6);
      Game.moveCat(friends.mouse, 120, 354, 0);
      Game.moveCat(friends.lumignon, 268, 214, 0);
      Game.addSensorButton(api.panel, api.toast);
      const progress = Game.el('div', 'progress');
      const progressFill = Game.el('div', 'progress-fill');
      progress.appendChild(progressFill);
      const note = Game.el('div', 'panel-note', 'Un courant d’air pousse la bougie : corrige sans cesse. La jauge se remplit quand la clé est entière.');
      api.panel.append(progress, note);

      // position : là où le doigt (ou l'inclinaison) met la bougie ; flame : là où elle est vraiment, courant d'air compris
      let position = { x: SHADOW_HOME.x, y: SHADOW_HOME.y };
      let flame = { x: SHADOW_HOME.x, y: SHADOW_HOME.y };
      let isHeld = false;
      let tiltTarget = null;
      let heldSeconds = 0;
      let isOpening = false;
      let draftSeconds = 0;

      function placeCandle() {
        const isMoved = isHeld || tiltTarget !== null;
        const draft = isMoved ? draftOffset(draftSeconds) : { x: 0, y: 0 };
        flame = {
          x: clamp(position.x + draft.x, SHADOW_ZONE.left, SHADOW_ZONE.right),
          y: clamp(position.y + draft.y, SHADOW_ZONE.top, SHADOW_ZONE.bottom),
        };
        candle.style.transform = 'translate(' + flame.x.toFixed(1) + 'px, ' + flame.y.toFixed(1) + 'px)';
        SHADOW_PIECES.forEach((piece, index) => {
          const dx = (flame.x - SHADOW_GOAL.x) * piece.speed;
          const dy = (flame.y - SHADOW_GOAL.y) * piece.speed;
          shadows[index].setAttribute('transform', 'translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ')');
        });
      }

      function moveTo(point) {
        position = {
          x: clamp(point.x, SHADOW_ZONE.left, SHADOW_ZONE.right),
          y: clamp(point.y, SHADOW_ZONE.top, SHADOW_ZONE.bottom),
        };
      }

      candle.addEventListener('pointerdown', event => {
        if (isOpening) return;
        event.preventDefault();
        Game.capturePointer(candle, event);
        isHeld = true;
        candle.classList.add('c9-lifted');
      });
      candle.addEventListener('pointermove', event => {
        if (!isHeld) return;
        const point = scenePoint(svg, event);
        // la bougie reste un peu au-dessus du doigt, pour qu'on voie sa flamme
        moveTo({ x: point.x, y: point.y + 12 });
      });
      function release() {
        isHeld = false;
        candle.classList.remove('c9-lifted');
      }
      candle.addEventListener('pointerup', release);
      candle.addEventListener('pointercancel', release);

      api.onTilt((tiltX, tiltY) => {
        tiltTarget = {
          x: (SHADOW_ZONE.left + SHADOW_ZONE.right) / 2 + tiltX * 124,
          y: (SHADOW_ZONE.top + SHADOW_ZONE.bottom) / 2 + tiltY * 47,
        };
      });

      api.onFrame(elapsed => {
        if (isOpening) return;
        if (!isHeld) {
          // lâchée, la bougie retourne sur son bougeoir ; penché, le téléphone la guide doucement
          const target = tiltTarget || SHADOW_HOME;
          const follow = Math.min(1, elapsed * (tiltTarget ? 4 : 9));
          moveTo({ x: position.x + (target.x - position.x) * follow, y: position.y + (target.y - position.y) * follow });
        }
        draftSeconds += elapsed;
        placeCandle();
        const distance = Math.hypot(flame.x - SHADOW_GOAL.x, flame.y - SHADOW_GOAL.y);
        const isAligned = distance < SHADOW_TOLERANCE && (isHeld || tiltTarget !== null);
        if (isAligned) {
          heldSeconds += elapsed;
        } else {
          heldSeconds = Math.max(0, heldSeconds - elapsed * SHADOW_DRAIN_SPEED);
        }
        for (const shadow of shadows) {
          shadow.classList.toggle('c9-aligned', isAligned);
        }
        progressFill.style.width = Math.round(100 * clamp(heldSeconds / SHADOW_HOLD_SECONDS, 0, 1)) + '%';
        if (heldSeconds >= SHADOW_HOLD_SECONDS) {
          isOpening = true;
          for (const shadow of shadows) {
            shadow.classList.add('c9-golden');
          }
          Game.playSound('pick');
          api.later(() => api.solve(), 900);
        }
      });

      tap(friends.cat, () => {
        Game.wiggle(friends.cat, true);
        Game.emote(svg, 34, 304, '🕯️');
      });

      placeCandle();
      return {
        showHint(level) {
          if (level !== 2) return '';
          svgGroup('<circle cx="' + SHADOW_GOAL.x + '" cy="' + SHADOW_GOAL.y + '" r="9" fill="none" stroke="#f2c14e" stroke-width="2" stroke-dasharray="3 3"/>', svg, 'hinted c9-goal-mark');
          return 'Le petit cercle doré montre où tenir la bougie.';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : le portrait vivant (boss)
     ------------------------------------------------------------------ */

  // Plume-Noire s'est glissé dans un des neuf tableaux et s'amuse à les retoucher. À chaque éclair, la galerie
  // plonge dans le noir et un détail change dans un tableau : il faut toucher ce tableau-là.
  // Quatre manches de trois éclairs, de plus en plus fines ; à la quatrième, chaque éclair retouche DEUX tableaux,
  // à toucher tous les deux. À la fin, une plume noire dépasse d'un cadre.
  // Un mauvais tableau : la galerie se rallume, les retouches de la manche s'effacent et la manche recommence.
  const BOSS_LEFT = 22;
  const BOSS_TOP = 14;
  const BOSS_STEP_X = 93;
  const BOSS_STEP_Y = 92;
  const BOSS_WIDTH = 70;
  const BOSS_FINDS = 3;
  // les retouches possibles, de la plus voyante à la plus fine
  const BOSS_DETAILS = [
    ['hat', 'glasses', 'beard', 'canvas'],
    ['eyes', 'mouth', 'bow', 'earring'],
    ['button', 'mole', 'brooch', 'flower'],
  ];
  // les manches : retouches possibles, tableaux retouchés à chaque éclair, durée du noir
  const BOSS_ROUNDS = [
    { details: BOSS_DETAILS[0], changes: 1, darkMs: 600 },
    { details: BOSS_DETAILS[1], changes: 1, darkMs: 650 },
    { details: BOSS_DETAILS[2], changes: 1, darkMs: 750 },
    { details: ['eyes', 'mouth', 'bow', 'earring', 'button', 'mole', 'brooch', 'flower'], changes: 2, darkMs: 800 },
  ];

  // Les retouches d'un tableau, toutes dessinées d'avance : chacune s'affiche ou se cache (classe c9-d-…).
  function retouchesMarkup(index) {
    return '<g class="c9-d-hat">' + HATS[index % HATS.length].markup + '</g>' +
      '<g class="c9-d-glasses"><circle cx="25" cy="41" r="5.4" fill="#bfe4ff" fill-opacity="0.3" stroke="#222" stroke-width="1.6"/>' +
      '<circle cx="35" cy="41" r="5.4" fill="#bfe4ff" fill-opacity="0.3" stroke="#222" stroke-width="1.6"/><path d="M30.4 41 h-0.8" stroke="#222" stroke-width="1.6"/></g>' +
      '<path class="c9-d-beard" d="M17 45 Q30 70 43 45 Q37 54 30 54 Q23 54 17 45 Z" fill="#5a4030"/>' +
      '<ellipse class="c9-d-mouth" cx="30" cy="51" rx="2.8" ry="2.4" fill="#5a1a1a"/>' +
      '<path class="c9-d-bow" d="M21 58 l9 4 l9 -4 v9 l-9 -4 l-9 4 Z" fill="#d64541" stroke="#7a1a1a" stroke-width="0.6"/>' +
      '<circle class="c9-d-earring" cx="17" cy="49" r="2.2" fill="#f2c14e" stroke="#8a6220" stroke-width="0.5"/>' +
      '<circle class="c9-d-button" cx="30" cy="71" r="2.6" fill="#f2c14e" stroke="#8a6220" stroke-width="0.6"/>' +
      '<circle class="c9-d-mole" cx="36" cy="47" r="1.6" fill="#3a2a2a"/>' +
      '<circle class="c9-brooch" cx="30" cy="61" r="2.4" fill="#3a7fd0" stroke="#e0b450" stroke-width="0.8"/>' +
      '<g class="c9-d-flower"><circle cx="7" cy="9" r="2.6" fill="#f0a0c0"/><circle cx="7" cy="9" r="1" fill="#f2c14e"/><path d="M7 11.6 v6" stroke="#4a8a4a" stroke-width="0.8"/></g>';
  }

  const bossRoom = {
    id: 'c9-portrait-vivant',
    goal: 'À chaque éclair, Plume-Noire retouche un tableau : touche celui qui a changé. Quatre manches ; une erreur fait recommencer la manche.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Avant l’éclair, ne fixe pas un seul tableau : regarde toute la galerie d’un coup, comme une seule image. À la quatrième manche, deux tableaux changent à chaque éclair.',
      'Manche 1 : un chapeau, des lunettes, une barbe ou le fond du tableau. Manche 2 : les yeux, la bouche, un nœud, une boucle d’oreille. Manche 3 : un bouton, un grain de beauté, la broche, une petite fleur. Le tableau qui brille est le bon.',
    ],
    victory: 'Douze éclairs, quinze retouches et une plume : pas de doute, c’est ce tableau-là. Scotty pointe son épée vers le cadre : « Je te vois, Plume-Noire ! » Toute la toile se met à trembler…',
    build(api) {
      const svg = api.scene;
      const floorY = 302;
      drawGallery(svg, { floorY: floorY, sconces: [-26, 326] });
      const portraits = [];
      for (let index = 0; index < 9; index += 1) {
        const x = BOSS_LEFT + (index % 3) * BOSS_STEP_X;
        const y = BOSS_TOP + Math.floor(index / 3) * BOSS_STEP_Y;
        const canvas = ['green', 'red', 'blue'][(index * 2) % 3];
        const framed = framedPortrait(x, y, BOSS_WIDTH, cousinMarkup(index + 3) + retouchesMarkup(index), canvas);
        const group = svgGroup(framed.markup, svg, 'c9-boss-portrait');
        const portrait = { group: group, x: x, y: y, height: framed.height, canvas: canvas, shown: {} };
        // au départ, chaque retouche est déjà là ou pas, au hasard (toujours le même tirage pour cette salle)
        for (const level of BOSS_DETAILS) {
          for (const detail of level) {
            portrait.shown[detail] = api.random() < 0.4;
          }
        }
        portraits.push(portrait);
        tap(group, () => onPortraitTouched(index));
      }
      const feather = svgGroup('', svg, 'c9-feather');
      const friends = drawFriends(svg, 40, 354, 0.6);
      Game.moveCat(friends.mouse, 262, 354, 0);
      const night = svgGroup('<rect x="-300" y="-600" width="900" height="1100" fill="#05030a"/>', svg, 'c9-blackout');
      const flash = svgGroup('<rect x="-300" y="-600" width="900" height="1100" fill="#f4f0ff"/>', svg, 'c9-lightning');

      const status = Game.el('div', 'duel-status');
      api.panel.append(status);

      let round = 0;
      let found = 0;
      // les tableaux retouchés au dernier éclair, et ceux déjà touchés parmi eux
      let changedIndexes = [];
      let caughtIndexes = [];
      let lastIndexes = [];
      let roundChanges = [];
      let isWaiting = false;
      let isFinal = false;

      // Applique l'état d'une retouche à son dessin.
      function paintDetail(portrait, detail) {
        const isShown = portrait.shown[detail];
        if (detail === 'canvas') {
          const other = portrait.canvas === 'red' ? 'blue' : 'red';
          portrait.group.querySelector('.c9-canvas-bg').setAttribute('fill', CANVAS_FILLS[isShown ? other : portrait.canvas]);
        } else if (detail === 'eyes') {
          portrait.group.classList.toggle('c9-side-eyes', isShown);
        } else if (detail === 'brooch') {
          portrait.group.querySelector('.c9-brooch').setAttribute('fill', isShown ? '#4fae5a' : '#3a7fd0');
        } else {
          portrait.group.querySelector('.c9-d-' + detail).style.display = isShown ? '' : 'none';
        }
      }

      for (const portrait of portraits) {
        for (const detail of Object.keys(portrait.shown)) {
          paintDetail(portrait, detail);
        }
      }

      function render() {
        let stars = '';
        for (let index = 0; index < BOSS_FINDS; index += 1) {
          stars += index < found ? '★' : '☆';
        }
        const doubleText = BOSS_ROUNDS[round].changes > 1 ? '  (deux tableaux)' : '';
        status.textContent = isFinal ? 'Où est Plume-Noire ?' : 'Manche ' + (round + 1) + ' / ' + BOSS_ROUNDS.length + '   ' + stars + doubleText;
      }

      // L'éclair : un flash, le noir, et pendant le noir Plume-Noire retouche un tableau.
      function lightning() {
        if (api.isSolved()) return;
        isWaiting = false;
        flash.classList.add('c9-on');
        Game.playTone(90, 300);
        api.later(() => {
          flash.classList.remove('c9-on');
          night.classList.add('c9-on');
          retouch();
        }, 110);
        api.later(() => {
          night.classList.remove('c9-on');
          isWaiting = true;
        }, 110 + BOSS_ROUNDS[round].darkMs);
      }

      // Tire `count` tableaux différents, jamais ceux du dernier éclair.
      function pickPortraits(count) {
        const picks = [];
        while (picks.length < count) {
          const index = Math.floor(Math.random() * 9);
          const isTaken = picks.includes(index) || lastIndexes.includes(index);
          if (!isTaken) picks.push(index);
        }
        return picks;
      }

      function retouch() {
        const count = isFinal ? 1 : BOSS_ROUNDS[round].changes;
        changedIndexes = pickPortraits(count);
        caughtIndexes = [];
        lastIndexes = changedIndexes;
        if (isFinal) {
          const portrait = portraits[changedIndexes[0]];
          // la plume noire dépasse du coin du cadre
          const x = portrait.x + BOSS_WIDTH - 6;
          const y = portrait.y + 8;
          feather.innerHTML = '<path d="M' + x + ' ' + y + ' q10 -12 22 -10 q-8 4 -20 12 Z" fill="#1a1a22" stroke="#3a3a48" stroke-width="0.6"/>' +
            '<path d="M' + x + ' ' + y + ' q11 -8 21 -9" stroke="#5a5a68" stroke-width="0.6" fill="none"/>';
          return;
        }
        const details = BOSS_ROUNDS[round].details;
        for (const index of changedIndexes) {
          const portrait = portraits[index];
          const detail = details[Math.floor(Math.random() * details.length)];
          portrait.shown[detail] = !portrait.shown[detail];
          paintDetail(portrait, detail);
          roundChanges.push({ index: index, detail: detail });
        }
      }

      // Mauvais tableau : la galerie se rallume, la manche s'efface et recommence.
      function relight() {
        isWaiting = false;
        Game.playSound('wrong');
        api.shakeScene();
        Game.emote(svg, 150, 40, '😏');
        for (let index = roundChanges.length - 1; index >= 0; index -= 1) {
          const change = roundChanges[index];
          const portrait = portraits[change.index];
          portrait.shown[change.detail] = !portrait.shown[change.detail];
          paintDetail(portrait, change.detail);
        }
        roundChanges = [];
        caughtIndexes = [];
        feather.innerHTML = '';
        isFinal = false;
        found = 0;
        svg.classList.add('c9-relit');
        api.later(() => svg.classList.remove('c9-relit'), 900);
        render();
        api.later(lightning, 2000);
      }

      function onPortraitTouched(index) {
        if (!isWaiting || api.isSolved()) return;
        const portrait = portraits[index];
        if (caughtIndexes.includes(index)) return;
        if (!changedIndexes.includes(index)) {
          Game.wiggle(portrait.group, true);
          relight();
          return;
        }
        if (isFinal) {
          isWaiting = false;
          unmask(portrait);
          return;
        }
        caughtIndexes.push(index);
        replayClass(portrait.group, 'c9-caught');
        Game.emote(svg, portrait.x + BOSS_WIDTH / 2, portrait.y + 20, '✨');
        // à la quatrième manche, il reste peut-être l'autre tableau retouché à trouver
        if (caughtIndexes.length < changedIndexes.length) {
          Game.playTone(560, 90);
          return;
        }
        isWaiting = false;
        found += 1;
        Game.playTone(600 + found * 80, 120);
        if (found === BOSS_FINDS) {
          found = 0;
          roundChanges = [];
          if (round === BOSS_ROUNDS.length - 1) {
            isFinal = true;
          } else {
            round += 1;
            Game.emote(svg, 150, 40, '😾');
          }
        }
        render();
        api.later(lightning, 1100);
      }

      // Plume-Noire jaillit du tableau et s'enfuit par la porte du fond, vers la chambre du Baron.
      function unmask(portrait) {
        feather.innerHTML = '';
        const crow = drawCrow(svg, portrait.x + BOSS_WIDTH / 2, portrait.y + 60, 1.4);
        crow.classList.add('c9-flapping');
        Game.playSound('pick');
        api.later(() => Game.moveCat(crow, 330, -40, 1100), 300);
        api.later(() => api.solve(), 1400);
      }

      tap(friends.cat, () => {
        Game.wiggle(friends.cat, true);
        Game.emote(svg, 40, 300, '⚔️');
      });

      render();
      api.later(lightning, 1800);
      return {
        showHint(level) {
          if (level !== 2 || !isWaiting) return '';
          for (const index of changedIndexes) {
            if (!caughtIndexes.includes(index)) portraits[index].group.classList.add('hinted');
          }
          return '';
        },
      };
    },
  };

  Game.addRooms('chateau', 'c9', [
    gazeRoom,
    differencesRoom,
    puzzleRoom,
    mikadoRoom,
    ladyRoom,
    swingRoom,
    ringsRoom,
    hatsRoom,
    shadowRoom,
    bossRoom,
  ]);
})();
