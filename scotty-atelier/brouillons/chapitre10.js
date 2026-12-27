'use strict';

/* Aventure 1, chapitre 10 : la chambre du Baron. Le dernier chapitre.
   Même format de salle que chapitre1.js. Le Baron Ronchon ronfle dans son lit à baldaquin, l'horloge magique
   est arrêtée sur minuit sur la table de chevet. Pépite et Lumignon accompagnent Scotty.
   Fil rouge du chapitre : ne pas réveiller le Baron. Presque chaque erreur le fait bouger (jauge de réveil).
   Nouveautés : le rayon de lune, les ronflements qui couvrent les pas, le parquet qui grince (lattes à deviner
   d'après leurs voisines), le solitaire des boutons, la berceuse à jouer en rythme, l'échelle de corde à tirer
   tout doucement, le nid de Plume-Noire, la montre lue dans un miroir, le ressort en spirale à suivre au doigt,
   et le boss : le Baron somnambule, en trois manches. */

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

  // Bouton « maintenir pour avancer » du panneau. isHolding() dit si le doigt est encore dessus.
  function createHoldButton(panel, label) {
    const button = Game.el('button', 'hold-button', label);
    let isPressed = false;
    function setPressed(value) {
      isPressed = value;
      button.classList.toggle('pressed', value);
    }
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      Game.capturePointer(button, event);
      setPressed(true);
    });
    button.addEventListener('pointerup', () => setPressed(false));
    button.addEventListener('pointercancel', () => setPressed(false));
    button.addEventListener('contextmenu', event => event.preventDefault());
    panel.appendChild(button);
    return {
      element: button,
      isHolding: () => isPressed,
      release: () => setPressed(false),
    };
  }

  // Jauge de réveil du Baron, en petites lunes qui rougissent une à une.
  // add() renvoie true quand la jauge est pleine (le Baron va se réveiller à moitié).
  function createWakeGauge(panel, size) {
    const box = Game.el('div', 'c10-wake');
    box.appendChild(Game.el('span', 'c10-wake-label', 'Réveil du Baron'));
    const dots = [];
    for (let index = 0; index < size; index += 1) {
      const dot = Game.el('span', 'c10-wake-dot');
      box.appendChild(dot);
      dots.push(dot);
    }
    panel.appendChild(box);
    let level = 0;
    function render() {
      dots.forEach((dot, index) => dot.classList.toggle('on', index < level));
    }
    return {
      add() {
        level = Math.min(size, level + 1);
        render();
        replayClass(box, 'c10-bump');
        return level >= size;
      },
      reset() {
        level = 0;
        render();
      },
      level: () => level,
    };
  }

  // Jauge continue (de 0 à 1), pour les salles où le bruit s'accumule seconde après seconde.
  function createWakeBar(panel) {
    const box = Game.el('div', 'c10-wake');
    box.appendChild(Game.el('span', 'c10-wake-label', 'Réveil du Baron'));
    const bar = Game.el('div', 'progress c10-wake-bar');
    const fill = Game.el('div', 'progress-fill');
    bar.appendChild(fill);
    box.appendChild(bar);
    panel.appendChild(box);
    return {
      show(value) {
        fill.style.width = (clamp(value, 0, 1) * 100).toFixed(1) + '%';
      },
    };
  }

  // Petit message au milieu de la scène, pour un compte à rebours ou une attente qui doit se voir.
  function sceneLabel(svg, x, y, text) {
    const group = svgGroup('<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="22" font-family="Georgia" fill="#f2c14e" stroke="#120c24" stroke-width="3" paint-order="stroke"></text>', svg, 'c10-label');
    group.querySelector('text').textContent = text;
    return group;
  }

  /* ---------- Décor partagé : la chambre du Baron ---------- */

  const ROOM_DEFS =
    '<defs>' +
    '<pattern id="c10-wallpaper" width="32" height="40" patternUnits="userSpaceOnUse">' +
    '<rect width="32" height="40" fill="#2b2450"/><rect width="16" height="40" fill="#2f2856"/>' +
    '<path d="M16 8 q-4 5 0 10 q4 -5 0 -10 Z M16 18 v4 M13 21 h6" stroke="#b89a4a" stroke-width="0.8" fill="#b89a4a" opacity="0.35"/>' +
    '<circle cx="0" cy="30" r="1.2" fill="#b89a4a" opacity="0.3"/><circle cx="32" cy="30" r="1.2" fill="#b89a4a" opacity="0.3"/></pattern>' +
    '<pattern id="c10-planks" width="64" height="16" patternUnits="userSpaceOnUse">' +
    '<rect width="64" height="16" fill="#5a3620"/><rect width="64" height="1.4" fill="#7a4c2c"/>' +
    '<path d="M0 15.5 H64 M22 0 V16 M54 0 V16" stroke="#2a170c" stroke-width="1"/>' +
    '<path d="M4 7 q8 2 14 0 M30 9 q10 2 18 0" stroke="#4a2c18" stroke-width="0.8" fill="none"/></pattern>' +
    '<pattern id="c10-velvet" width="14" height="10" patternUnits="userSpaceOnUse">' +
    '<rect width="14" height="10" fill="#8a1a36"/><rect x="0" width="5" height="10" fill="#a8284a"/><rect x="11" width="3" height="10" fill="#5e0f24"/></pattern>' +
    '<pattern id="c10-quilt" width="22" height="22" patternUnits="userSpaceOnUse">' +
    '<rect width="22" height="22" fill="#3d5a8a"/><rect width="11" height="11" fill="#4a6aa0"/><rect x="11" y="11" width="11" height="11" fill="#4a6aa0"/>' +
    '<circle cx="11" cy="11" r="1.4" fill="#d9b45a"/></pattern>' +
    '<linearGradient id="c10-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d5" stop-opacity="0.5"/><stop offset="1" stop-color="#fff6d5" stop-opacity="0.12"/></linearGradient>' +
    '<radialGradient id="c10-pool"><stop offset="0" stop-color="#fff6d5" stop-opacity="0.75"/><stop offset="1" stop-color="#fff6d5" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="c10-candle-glow"><stop offset="0" stop-color="#ffc864" stop-opacity="0.45"/><stop offset="1" stop-color="#ffc864" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="c10-gold-glow"><stop offset="0" stop-color="#ffe9a0" stop-opacity="0.7"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="c10-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1030"/><stop offset="1" stop-color="#3b3a78"/></linearGradient>' +
    '<linearGradient id="c10-dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8ad0"/><stop offset="0.6" stop-color="#f0a878"/><stop offset="1" stop-color="#ffd890"/></linearGradient>' +
    '</defs>';

  // Une fenêtre à petits carreaux sur la nuit (ou l'aube), avec la lune. Origine : coin haut gauche.
  function windowMarkup(x, y, width, height, isDawn) {
    const sky = isDawn ? 'url(#c10-dawn)' : 'url(#c10-night)';
    let markup = '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="' + (width + 10) + '" height="' + (height + 10) + '" rx="3" fill="#3a2418"/>' +
      '<rect class="c10-sky" x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" fill="' + sky + '"/>';
    if (!isDawn) {
      markup += '<circle class="twinkle" cx="' + (x + width * 0.25) + '" cy="' + (y + height * 0.2) + '" r="0.9" fill="#fff"/>' +
        '<circle class="twinkle slow" cx="' + (x + width * 0.7) + '" cy="' + (y + height * 0.35) + '" r="0.8" fill="#fff"/>';
    }
    // toits du village au loin
    markup += '<path d="M' + x + ' ' + (y + height) + ' V' + (y + height * 0.78) + ' l' + (width * 0.18) + ' -' + (height * 0.1) + ' l' + (width * 0.18) + ' ' + (height * 0.1) +
      ' V' + (y + height * 0.7) + ' l' + (width * 0.16) + ' -' + (height * 0.12) + ' l' + (width * 0.16) + ' ' + (height * 0.12) + ' V' + (y + height * 0.82) +
      ' H' + (x + width) + ' V' + (y + height) + ' Z" fill="' + (isDawn ? '#5a4a6a' : '#161227') + '"/>' +
      '<path d="M' + (x + width / 2) + ' ' + y + ' V' + (y + height) + ' M' + x + ' ' + (y + height / 2) + ' H' + (x + width) + '" stroke="#3a2418" stroke-width="2.5"/>' +
      '<rect x="' + (x - 8) + '" y="' + (y + height + 3) + '" width="' + (width + 16) + '" height="5" fill="#4a2e1c"/>';
    return markup;
  }

  // Les deux pans d'un rideau de velours, avec leur lambrequin à franges. openness : 0 fermé, 1 grand ouvert.
  function curtainMarkup(x, y, width, height, openness) {
    const half = width / 2 + 6;
    const shown = half - (half - 10) * openness;
    return '<rect x="' + (x - 4) + '" y="' + y + '" width="' + shown + '" height="' + (height + 14) + '" fill="url(#c10-velvet)"/>' +
      '<rect x="' + (x + width + 4 - shown) + '" y="' + y + '" width="' + shown + '" height="' + (height + 14) + '" fill="url(#c10-velvet)"/>' +
      '<path d="M' + (x - 10) + ' ' + (y - 8) + ' H' + (x + width + 10) + ' V' + (y + 6) + ' Q' + (x + width * 0.75) + ' ' + (y + 16) + ' ' + (x + width / 2) + ' ' + (y + 6) +
      ' Q' + (x + width * 0.25) + ' ' + (y + 16) + ' ' + (x - 10) + ' ' + (y + 6) + ' Z" fill="#6e1228"/>' +
      '<path d="M' + (x - 10) + ' ' + (y + 6) + ' Q' + (x + width * 0.25) + ' ' + (y + 16) + ' ' + (x + width / 2) + ' ' + (y + 6) + ' Q' + (x + width * 0.75) + ' ' + (y + 16) + ' ' + (x + width + 10) + ' ' + (y + 6) +
      '" stroke="#d9b45a" stroke-width="2" fill="none" stroke-dasharray="1.5 1.5"/>';
  }

  // Un portrait d'ancêtre moustachu dans son cadre doré. Origine : coin haut gauche.
  function portraitMarkup(x, y) {
    return '<rect x="' + x + '" y="' + y + '" width="36" height="44" fill="#b8862b" stroke="#6a4a12" stroke-width="1.5"/>' +
      '<rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="28" height="36" fill="#3a3020"/>' +
      '<ellipse cx="' + (x + 18) + '" cy="' + (y + 20) + '" rx="8" ry="9" fill="#d9b090"/>' +
      '<path d="M' + (x + 8) + ' ' + (y + 40) + ' Q' + (x + 18) + ' ' + (y + 28) + ' ' + (x + 28) + ' ' + (y + 40) + ' Z" fill="#5a2a3a"/>' +
      '<path d="M' + (x + 12) + ' ' + (y + 24) + ' q6 -3 12 0" stroke="#4a3a2a" stroke-width="2" fill="none"/>' +
      '<path d="M' + (x + 10) + ' ' + (y + 14) + ' q8 -8 16 0" stroke="#4a3a2a" stroke-width="3" fill="none"/>';
  }

  // Une bougie sur son bougeoir (origine : sous le bougeoir). isLit : flamme et halo.
  function candleMarkup(x, y, height, isLit) {
    let markup = '<ellipse cx="' + x + '" cy="' + (y - 2) + '" rx="8" ry="2.5" fill="#b8862b"/>' +
      '<path d="M' + (x - 3.5) + ' ' + (y - 3) + ' v' + (-height) + ' h7 v' + height + ' Z" fill="#efe6cf"/>' +
      '<path d="M' + (x + 1) + ' ' + (y - height - 2) + ' v6" stroke="#d9cfb2" stroke-width="1.4" stroke-linecap="round"/>';
    if (isLit) {
      markup = '<circle class="glow-pulse" cx="' + x + '" cy="' + (y - height - 7) + '" r="26" fill="url(#c10-candle-glow)"/>' + markup +
        '<g class="flicker"><ellipse cx="' + x + '" cy="' + (y - height - 7) + '" rx="2.3" ry="4.5" fill="#f2c14e"/><ellipse cx="' + x + '" cy="' + (y - height - 6) + '" rx="1" ry="2" fill="#fff6d0"/></g>';
    }
    return markup;
  }

  // Fond de la chambre : papier peint, lambris, plancher, corniche dorée.
  // options : floorY (300 par défaut), windows (liste de { x, y, width, height }), isDawn, portraitX.
  function drawBedroom(svg, options) {
    const settings = options || {};
    const floorY = settings.floorY || 300;
    let markup = ROOM_DEFS +
      '<rect x="-300" y="-600" width="900" height="' + (600 + floorY) + '" fill="url(#c10-wallpaper)"/>' +
      '<rect x="-300" y="-600" width="900" height="' + (600 + floorY) + '" fill="#090614" opacity="' + (settings.isDawn ? 0.05 : 0.32) + '"/>' +
      '<rect x="-300" y="-600" width="900" height="560" fill="#0b0818"/>' +
      '<rect x="-300" y="-44" width="900" height="8" fill="#b8862b" opacity="0.7"/><rect x="-300" y="-36" width="900" height="3" fill="#5a3a12"/>';
    for (const item of settings.windows || []) {
      markup += windowMarkup(item.x, item.y, item.width, item.height, settings.isDawn);
    }
    if (settings.portraitX !== undefined) markup += portraitMarkup(settings.portraitX, settings.portraitY || 40);
    // lambris en bas du mur
    markup += '<rect x="-300" y="' + (floorY - 46) + '" width="900" height="46" fill="#3e2616"/>' +
      '<rect x="-300" y="' + (floorY - 48) + '" width="900" height="4" fill="#6a4426"/>';
    for (let x = -290; x < 600; x += 44) {
      markup += '<rect x="' + x + '" y="' + (floorY - 40) + '" width="36" height="32" rx="2" fill="none" stroke="#2a180c" stroke-width="1.5"/>';
    }
    // plancher
    markup += '<rect x="-300" y="' + floorY + '" width="900" height="400" fill="url(#c10-planks)"/>' +
      '<rect x="-300" y="' + floorY + '" width="900" height="400" fill="#090614" opacity="' + (settings.isDawn ? 0.05 : 0.25) + '"/>' +
      '<rect x="-300" y="' + (floorY - 4) + '" width="900" height="5" fill="#24140a"/>' +
      '<rect x="-300" y="' + (floorY + 1) + '" width="900" height="8" fill="#000" opacity="0.25"/>';
    return svgGroup(markup, svg);
  }

  /* ---------- Le lit à baldaquin et le Baron ---------- */

  // Le Baron Ronchon endormi, vu de face, la tête sur l'oreiller : bonnet de nuit rayé, gros nez rouge,
  // moustache en guidon, sourcils en broussaille. Origine : centre du visage.
  // .c10-mouth s'ouvre quand il ronfle ; .c10-eyes-open remplace .c10-eyes-closed quand il se réveille à moitié.
  const BARON_HEAD_MARKUP =
    '<g class="c10-head">' +
    '<circle cx="-18" cy="5" r="4" fill="#e8b493"/><circle cx="18" cy="5" r="4" fill="#e8b493"/>' +
    '<ellipse cx="0" cy="4" rx="18" ry="17" fill="#f2c7a5" stroke="#8a5a40" stroke-width="0.8"/>' +
    '<path d="M-10 18 Q0 24 10 18" stroke="#c99a7c" stroke-width="1.2" fill="none"/>' +
    '<circle cx="-11" cy="9" r="4" fill="#ee8a80" opacity="0.45"/><circle cx="11" cy="9" r="4" fill="#ee8a80" opacity="0.45"/>' +
    // bonnet de nuit rayé, la pointe retombe sur le côté avec son pompon
    '<path d="M-19 -2 Q-19 -24 0 -25 Q15 -25 25 -16 Q35 -7 37 7 Q29 -2 18 -5 Z" fill="#c0392b"/>' +
    '<path d="M-13 -18 Q0 -23 11 -21 M-18 -10 Q0 -15 17 -13 M23 -12 Q29 -6 32 1" stroke="#f1e6d0" stroke-width="3" fill="none"/>' +
    '<path d="M-20 -2 Q0 -9 20 -2" stroke="#f1e6d0" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
    '<circle cx="37" cy="9" r="5.5" fill="#f1e6d0"/>' +
    '<path class="c10-brows" d="M-15 -4 Q-9 -9 -3 -4 M3 -4 Q9 -9 15 -4" stroke="#9a948c" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
    '<path class="c10-eyes-closed" d="M-12 1.5 Q-8 4.5 -4 1.5 M4 1.5 Q8 4.5 12 1.5" stroke="#4a2a1a" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
    '<g class="c10-eyes-open"><circle cx="-8" cy="1.5" r="3" fill="#fff"/><circle cx="8" cy="1.5" r="3" fill="#fff"/>' +
    '<circle cx="-8" cy="2" r="1.5" fill="#2a1a10"/><circle cx="8" cy="2" r="1.5" fill="#2a1a10"/></g>' +
    '<ellipse cx="0" cy="8" rx="4.8" ry="4" fill="#e0786a"/><ellipse cx="-1.4" cy="6.6" rx="1.4" ry="1" fill="#fff" opacity="0.5"/>' +
    '<ellipse class="c10-mouth" cx="0" cy="16.5" rx="2.6" ry="1.4" fill="#6a2a2a"/>' +
    '<path d="M0 11 Q-8 9 -14 12 Q-21 15 -24 9 Q-23 16 -15 16.5 Q-7 17 0 13.5 Q7 17 15 16.5 Q23 16 24 9 Q21 15 14 12 Q8 9 0 11 Z" fill="#8a8078"/>' +
    '</g>';

  // Le bas festonné du ciel de lit, avec sa frange dorée : un feston tous les 24 environ.
  function valanceMarkup(x, y, width) {
    const count = Math.round(width / 24);
    const step = width / count;
    let path = 'M' + x + ' ' + y;
    for (let index = 0; index < count; index += 1) {
      path += ' q' + (step / 2).toFixed(1) + ' 12 ' + step.toFixed(1) + ' 0';
    }
    return '<path d="' + path + ' Z" stroke="#d9b45a" stroke-width="2" fill="#6e1228"/>';
  }

  // Le lit à baldaquin, vu du pied du lit (origine : milieu, au sol). Le Baron y est couché ;
  // son ventre (.c10-belly) se soulève quand il respire. Renvoie { group, head, belly }.
  function drawBed(svg, cx, baseY, width) {
    const half = width / 2;
    const top = baseY - 196;
    const group = svgGroup(
      // montants du lit, ciel de lit, tentures nouées
      '<rect x="' + (cx - half - 4) + '" y="' + top + '" width="8" height="' + (baseY - top) + '" fill="#4a2a16"/>' +
      '<rect x="' + (cx + half - 4) + '" y="' + top + '" width="8" height="' + (baseY - top) + '" fill="#4a2a16"/>' +
      '<rect x="' + (cx - half + 14) + '" y="' + (top + 8) + '" width="' + (width - 28) + '" height="' + (baseY - top - 60) + '" fill="#1a1230"/>' +
      // tête de lit sculptée, au fond
      '<path d="M' + (cx - half + 16) + ' ' + (baseY - 70) + ' V' + (baseY - 118) + ' Q' + cx + ' ' + (baseY - 150) + ' ' + (cx + half - 16) + ' ' + (baseY - 118) + ' V' + (baseY - 70) + ' Z" fill="#6a3e20" stroke="#3a2010" stroke-width="1.5"/>' +
      '<path d="M' + (cx - 14) + ' ' + (baseY - 132) + ' a14 10 0 0 1 28 0" stroke="#b8862b" stroke-width="2" fill="none"/>' +
      '<circle cx="' + cx + '" cy="' + (baseY - 136) + '" r="3" fill="#d9b45a"/>' +
      // oreiller, couverture en patchwork en perspective, pied de lit
      '<ellipse cx="' + cx + '" cy="' + (baseY - 100) + '" rx="' + (half - 26) + '" ry="15" fill="#efe8f4" stroke="#bfb4cc" stroke-width="1"/>' +
      '<path d="M' + (cx - half + 8) + ' ' + (baseY - 38) + ' L' + (cx - half + 22) + ' ' + (baseY - 88) + ' H' + (cx + half - 22) + ' L' + (cx + half - 8) + ' ' + (baseY - 38) + ' Z" fill="url(#c10-quilt)"/>' +
      '<path d="M' + (cx - half + 22) + ' ' + (baseY - 88) + ' H' + (cx + half - 22) + '" stroke="#efe8f4" stroke-width="6" stroke-linecap="round"/>' +
      '<rect x="' + (cx - half + 2) + '" y="' + (baseY - 42) + '" width="' + (width - 4) + '" height="42" rx="3" fill="#6a3e20" stroke="#3a2010" stroke-width="1.5"/>' +
      '<rect x="' + (cx - half + 12) + '" y="' + (baseY - 34) + '" width="' + (width - 24) + '" height="26" rx="2" fill="none" stroke="#3a2010" stroke-width="1.5"/>' +
      '<path d="M' + (cx - 10) + ' ' + (baseY - 21) + ' h20" stroke="#b8862b" stroke-width="2"/>' +
      '<circle cx="' + (cx - half) + '" cy="' + (baseY - 46) + '" r="6" fill="#b8862b"/><circle cx="' + (cx + half) + '" cy="' + (baseY - 46) + '" r="6" fill="#b8862b"/>', svg);
    const belly = svgGroup('<ellipse cx="' + cx + '" cy="' + (baseY - 62) + '" rx="' + (half - 30) + '" ry="19" fill="url(#c10-quilt)" stroke="#2e4670" stroke-width="1"/>' +
      '<path d="M' + (cx - half + 36) + ' ' + (baseY - 60) + ' q' + (half - 36) + ' -16 ' + (2 * half - 72) + ' 0" stroke="#5a7ab0" stroke-width="1.2" fill="none" opacity="0.7"/>', group, 'c10-belly');
    const head = svgGroup('<g class="c10-head-move">' + BARON_HEAD_MARKUP + '</g>', group, 'c10-baron');
    head.setAttribute('transform', 'translate(' + cx + ' ' + (baseY - 104) + ')');
    // les tentures et le ciel de lit passent devant le haut du lit
    svgGroup(
      '<path d="M' + (cx - half - 6) + ' ' + (top + 6) + ' Q' + (cx - half + 22) + ' ' + (top + 80) + ' ' + (cx - half + 6) + ' ' + (baseY - 80) + ' L' + (cx - half - 6) + ' ' + (baseY - 70) + ' Z" fill="url(#c10-velvet)"/>' +
      '<path d="M' + (cx + half + 6) + ' ' + (top + 6) + ' Q' + (cx + half - 22) + ' ' + (top + 80) + ' ' + (cx + half - 6) + ' ' + (baseY - 80) + ' L' + (cx + half + 6) + ' ' + (baseY - 70) + ' Z" fill="url(#c10-velvet)"/>' +
      '<circle cx="' + (cx - half + 8) + '" cy="' + (top + 92) + '" r="3.5" fill="#d9b45a"/><circle cx="' + (cx + half - 8) + '" cy="' + (top + 92) + '" r="3.5" fill="#d9b45a"/>' +
      '<rect x="' + (cx - half - 12) + '" y="' + (top - 10) + '" width="' + (width + 24) + '" height="18" fill="#6e1228"/>' +
      valanceMarkup(cx - half - 12, top + 8, width + 24) +
      '<path d="M' + (cx - 8) + ' ' + (top - 10) + ' l8 -10 l8 10 Z" fill="#d9b45a"/>', group);
    return { group, head, belly };
  }

  // La respiration du Baron dans son lit : il ronfle (bouche ouverte, ventre qui redescend) ou inspire en silence.
  function setSnoring(bed, isSnoring) {
    bed.group.classList.toggle('c10-snoring', isSnoring);
  }

  // Le Baron se redresse à moitié, les yeux ouverts, puis se rendort.
  function startle(bed, durationMs, api) {
    replayClass(bed.group, 'c10-startled');
    api.later(() => bed.group.classList.remove('c10-startled'), durationMs);
  }

  // Une table de chevet (origine : milieu, au sol). Le dessus est à baseY - 58.
  function nightstandMarkup(cx, baseY) {
    return '<rect x="' + (cx - 26) + '" y="' + (baseY - 58) + '" width="52" height="6" rx="2" fill="#7a4a28"/>' +
      '<rect x="' + (cx - 22) + '" y="' + (baseY - 52) + '" width="44" height="40" fill="#5e3820" stroke="#3a2010" stroke-width="1.2"/>' +
      '<rect x="' + (cx - 18) + '" y="' + (baseY - 48) + '" width="36" height="14" rx="1.5" fill="none" stroke="#3a2010" stroke-width="1.2"/>' +
      '<circle cx="' + cx + '" cy="' + (baseY - 41) + '" r="2" fill="#d9b45a"/>' +
      '<path d="M' + (cx - 20) + ' ' + (baseY - 12) + ' l-2 12 M' + (cx + 20) + ' ' + (baseY - 12) + ' l2 12" stroke="#3a2010" stroke-width="4" stroke-linecap="round"/>';
  }

  // L'horloge magique : boîtier doré, lune sur le dôme, cadran arrêté sur minuit. Origine : sous les pieds.
  // Les aiguilles (.c10-hour, .c10-minute) tournent autour du centre du cadran (0, -30).
  function clockMarkup(isGlowing) {
    let ticks = '';
    for (let hour = 0; hour < 12; hour += 1) {
      const angle = hour * Math.PI / 6;
      const inner = hour % 3 === 0 ? 9 : 10.5;
      ticks += '<path d="M' + (Math.sin(angle) * inner).toFixed(2) + ' ' + (-30 - Math.cos(angle) * inner).toFixed(2) + ' L' + (Math.sin(angle) * 12).toFixed(2) + ' ' + (-30 - Math.cos(angle) * 12).toFixed(2) + '" stroke="#6a4a12" stroke-width="' + (hour % 3 === 0 ? 1.6 : 0.9) + '"/>';
    }
    return (isGlowing ? '<circle class="glow-pulse" cx="0" cy="-30" r="40" fill="url(#c10-gold-glow)"/>' : '') +
      '<ellipse cx="0" cy="0" rx="20" ry="3" fill="#000" opacity="0.3"/>' +
      '<circle cx="-13" cy="-3" r="3.6" fill="#b8862b"/><circle cx="13" cy="-3" r="3.6" fill="#b8862b"/>' +
      '<path d="M-17 -6 V-34 Q-17 -51 0 -55 Q17 -51 17 -34 V-6 Z" fill="#d9a93a" stroke="#8a6418" stroke-width="1.2"/>' +
      '<path d="M-13 -40 Q-12 -48 -4 -51" stroke="#fff3c0" stroke-width="1.5" fill="none" opacity="0.6" stroke-linecap="round"/>' +
      '<rect x="-19" y="-11" width="38" height="5" rx="2" fill="#b8862b"/>' +
      '<circle cx="0" cy="-30" r="13.5" fill="#f6efd8" stroke="#8a6418" stroke-width="1.3"/>' + ticks +
      '<path d="M-3.5 -63 a6 6 0 1 0 6.5 -5.5 a4.6 4.6 0 1 1 -6.5 5.5 Z" fill="#f2e6a0" stroke="#8a6418" stroke-width="0.6"/>' +
      '<circle cx="-12" cy="-52" r="1.6" fill="#f2e6a0"/><circle cx="12" cy="-52" r="1.6" fill="#f2e6a0"/>' +
      '<path class="c10-hour" d="M0 -30 V-37.5" stroke="#2a1a10" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path class="c10-minute" d="M0 -30 V-41" stroke="#2a1a10" stroke-width="1.3" stroke-linecap="round"/>' +
      '<circle cx="0" cy="-30" r="1.6" fill="#8a6418"/>';
  }

  function drawClock(parent, x, y, scale, isGlowing) {
    const clock = svgGroup('<g class="c10-clock-body">' + clockMarkup(isGlowing) + '</g>', parent, 'c10-clock');
    clock.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + scale + ')');
    return clock;
  }

  // Lumignon la luciole (même dessin qu'aux chapitres 4 à 7). Origine : sous son ventre.
  const LUMIGNON_MARKUP =
    '<g class="c10-hover">' +
    '<circle class="glow-pulse" cx="0" cy="-8" r="15" fill="url(#c10-gold-glow)"/>' +
    '<ellipse class="c10-wing" cx="-4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(-28 -4.5 -12)"/>' +
    '<ellipse class="c10-wing" cx="4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(28 4.5 -12)"/>' +
    '<ellipse cx="0" cy="-6.5" rx="3.2" ry="4.6" fill="#f4e04d"/>' +
    '<path d="M-2.6 -5 H2.6 M-2.4 -3 H2.4" stroke="#c9b23a" stroke-width="0.6"/>' +
    '<circle cx="0" cy="-12.4" r="2.5" fill="#5a4a2a"/>' +
    '<path d="M-1 -14.4 Q-3 -18 -5 -18.6 M1 -14.4 Q3 -18 5 -18.6" stroke="#5a4a2a" stroke-width="0.7" fill="none"/>' +
    '<circle cx="-0.9" cy="-12.8" r="0.55" fill="#fff"/><circle cx="0.9" cy="-12.8" r="0.55" fill="#fff"/>' +
    '</g>';

  function drawLumignon(parent, x, y, scale) {
    const lumignon = svgGroup(LUMIGNON_MARKUP, parent, 'lumignon c10-lumignon');
    lumignon.dataset.scale = scale;
    Game.moveCat(lumignon, x, y, 0);
    return lumignon;
  }

  // Plume-Noire, le corbeau bibliothécaire, avec ses petites lunettes. Origine : sous ses pattes.
  const CROW_MARKUP =
    '<g class="c10-crow-body">' +
    '<path d="M-4 -6 L-18 2 L-6 -2 Z" fill="#14141c"/>' +
    '<ellipse cx="0" cy="-12" rx="10" ry="12" fill="#1d1d28"/>' +
    '<path d="M-8 -16 Q-12 -6 -4 -2" stroke="#3a3a50" stroke-width="2" fill="none"/>' +
    '<circle cx="4" cy="-26" r="7.5" fill="#1d1d28"/>' +
    '<path d="M10 -27 L19 -24 L10 -22 Z" fill="#9a9488"/>' +
    '<circle cx="6" cy="-27" r="2.2" fill="#fff"/><circle class="c10-crow-eye" cx="6.4" cy="-27" r="1.1" fill="#111"/>' +
    '<circle cx="6" cy="-27" r="3.4" fill="none" stroke="#d9b45a" stroke-width="0.8"/>' +
    '<path d="M-2 0 v3 M3 0 v3" stroke="#9a9488" stroke-width="1.4"/>' +
    '</g>';

  function drawCrow(parent, x, y, scale) {
    const crow = svgGroup(CROW_MARKUP, parent, 'c10-crow');
    crow.dataset.scale = scale;
    Game.moveCat(crow, x, y, 0);
    return crow;
  }

  // Des « Z » qui montent au-dessus du Baron quand il ronfle (affichés par la classe c10-snoring du lit).
  function snoreMarkup(x, y) {
    return '<g class="c10-zzz">' +
      '<text x="' + x + '" y="' + y + '" font-size="16" font-family="Georgia" font-weight="bold" fill="#e8e2ff">Z</text>' +
      '<text x="' + (x + 12) + '" y="' + (y - 14) + '" font-size="20" font-family="Georgia" font-weight="bold" fill="#e8e2ff">Z</text>' +
      '<text x="' + (x + 26) + '" y="' + (y - 32) + '" font-size="25" font-family="Georgia" font-weight="bold" fill="#e8e2ff">Z</text>' +
      '</g>';
  }

  // Le son d'un ronflement : deux notes très graves.
  function playSnore() {
    Game.playTone(98, 260);
    setTimeout(() => Game.playTone(87, 320), 220);
  }

  // Le parquet qui grince.
  function playCreak() {
    Game.playTone(740, 70);
    setTimeout(() => Game.playTone(620, 90), 60);
    setTimeout(() => Game.playTone(810, 60), 140);
  }

  /* ------------------------------------------------------------------
     Salle 1 : les rideaux (astuce, facile)
     ------------------------------------------------------------------ */

  // Les rayons de lune descendent tous avec la même pente (BEAM_SLOPE) : la fenêtre de gauche éclaire
  // la table de chevet, celle du milieu le visage du Baron, celle de droite le pied du lit.
  // Le petit trou de mite du rideau de droite montre cette pente dès le départ.
  const BEAM_SLOPE = 0.3;
  const CURTAIN_WINDOWS = [
    { x: 18, target: 'clock' },
    { x: 134, target: 'baron' },
    { x: 238, target: 'feet' },
  ];
  const CURTAIN_TOP = 12;
  const CURTAIN_WIDTH = 34;
  const CURTAIN_HEIGHT = 74;

  const curtainsRoom = {
    id: 'c10-rideaux',
    goal: 'Il fait trop noir pour trouver l’horloge. Ouvre un rideau pour qu’un rayon de lune éclaire la table de chevet, et surtout pas le Baron.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Regarde le petit trou dans le rideau de droite : le filet de lune qui en sort descend en biais. Tous les rayons de lune penchent pareil.',
      'Un rayon part vers la droite en descendant : la fenêtre à ouvrir est à gauche de la table de chevet. Touche le rideau de gauche.',
    ],
    victory: 'Un rayon d’argent glisse jusqu’à la table de chevet : l’horloge magique est là, arrêtée sur minuit. Le Baron, lui, ronfle toujours. Pépite lève le pouce.',
    build(api) {
      const svg = api.scene;
      drawBedroom(svg, { floorY: 300 });
      const bed = drawBed(svg, 205, 290, 150);
      svgGroup(nightstandMarkup(92, 296), svg);
      const clock = drawClock(svg, 92, 238, 0.85, false);
      clock.style.opacity = '0.25';
      svgGroup(candleMarkup(112, 238, 10, false), svg);
      const zzz = svgGroup(snoreMarkup(226, 160), bed.group);

      // les fenêtres et leurs rideaux fermés
      const windowLayer = svgGroup('', svg);
      const beamLayer = svgGroup('', svg);
      const curtains = [];
      for (const item of CURTAIN_WINDOWS) {
        svgGroup(windowMarkup(item.x, CURTAIN_TOP, CURTAIN_WIDTH, CURTAIN_HEIGHT, false), windowLayer);
        const curtain = svgGroup(curtainMarkup(item.x, CURTAIN_TOP, CURTAIN_WIDTH, CURTAIN_HEIGHT, 0) +
          '<rect x="' + (item.x - 10) + '" y="' + (CURTAIN_TOP - 8) + '" width="' + (CURTAIN_WIDTH + 20) + '" height="' + (CURTAIN_HEIGHT + 22) + '" fill="transparent"/>', windowLayer);
        curtains.push({ item, element: curtain, isOpen: false });
      }
      // le trou de mite du rideau de droite et son filet de lune, qui tombe sur la tenture du lit
      const holeX = CURTAIN_WINDOWS[2].x + 9;
      const holeY = CURTAIN_TOP + 40;
      const spotY = 150;
      svgGroup('<path d="M' + (holeX - 1) + ' ' + holeY + ' L' + (holeX + 1) + ' ' + holeY + ' L' + (holeX + 1 + (spotY - holeY) * BEAM_SLOPE) + ' ' + spotY + ' L' + (holeX - 1 + (spotY - holeY) * BEAM_SLOPE) + ' ' + spotY + ' Z" fill="#fff6d5" opacity="0.55"/>' +
        '<circle cx="' + holeX + '" cy="' + holeY + '" r="2" fill="#fff6d5"/>' +
        '<ellipse cx="' + (holeX + (spotY - holeY) * BEAM_SLOPE) + '" cy="' + spotY + '" rx="4" ry="2.4" fill="url(#c10-pool)"/>', svg, 'c10-moth-beam');

      const cat = Game.drawCat(svg, 48, 350, 0.9);
      const mouse = Game.drawMouse(svg, 84, 352, 1);
      const lumignon = drawLumignon(svg, 24, 270, 1);
      lumignon.style.opacity = '0.5';

      let isBusy = false;

      // Un rayon qui part de la fenêtre et descend en biais jusqu'à la hauteur targetY.
      function beamMarkup(item, targetY) {
        const shift = (targetY - CURTAIN_TOP) * BEAM_SLOPE;
        const left = item.x + 4;
        const right = item.x + CURTAIN_WIDTH - 4;
        return '<path d="M' + left + ' ' + CURTAIN_TOP + ' L' + right + ' ' + CURTAIN_TOP + ' L' + (right + shift) + ' ' + targetY + ' L' + (left + shift) + ' ' + targetY + ' Z" fill="url(#c10-beam)"/>' +
          '<ellipse cx="' + ((left + right) / 2 + shift) + '" cy="' + targetY + '" rx="22" ry="9" fill="url(#c10-pool)"/>';
      }

      function closeAll() {
        for (const curtain of curtains) {
          curtain.isOpen = false;
          curtain.element.innerHTML = curtainMarkup(curtain.item.x, CURTAIN_TOP, CURTAIN_WIDTH, CURTAIN_HEIGHT, 0) +
            '<rect x="' + (curtain.item.x - 10) + '" y="' + (CURTAIN_TOP - 8) + '" width="' + (CURTAIN_WIDTH + 20) + '" height="' + (CURTAIN_HEIGHT + 22) + '" fill="transparent"/>';
        }
        beamLayer.replaceChildren();
      }

      function open(curtain) {
        if (isBusy || curtain.isOpen || api.isSolved()) return;
        curtain.isOpen = true;
        curtain.element.innerHTML = curtainMarkup(curtain.item.x, CURTAIN_TOP, CURTAIN_WIDTH, CURTAIN_HEIGHT, 1) +
          '<rect x="' + (curtain.item.x - 10) + '" y="' + (CURTAIN_TOP - 8) + '" width="' + (CURTAIN_WIDTH + 20) + '" height="' + (CURTAIN_HEIGHT + 22) + '" fill="transparent"/>';
        Game.playSound('select');
        const target = curtain.item.target;
        if (target === 'clock') {
          svgGroup(beamMarkup(curtain.item, 216), beamLayer);
          isBusy = true;
          api.later(() => {
            clock.style.transition = 'opacity 0.8s';
            clock.style.opacity = '1';
            Game.emote(svg, 92, 180, '✨');
            lumignon.style.opacity = '1';
            Game.moveCat(lumignon, 70, 200, 900);
          }, 500);
          api.later(() => api.solve(), 1900);
          return;
        }
        if (target === 'feet') {
          // Le pied du lit dans la lune : les orteils du Baron gigotent sous la couverture, sans plus.
          svgGroup(beamMarkup(curtain.item, 262), beamLayer);
          api.later(() => Game.emote(svg, 266, 236, '🦶'), 400);
          return;
        }
        // La lune sur le visage du Baron : il grogne, se retourne, et Pépite referme tout en vitesse.
        svgGroup(beamMarkup(curtain.item, 186), beamLayer);
        isBusy = true;
        api.later(() => {
          startle(bed, 1600, api);
          zzz.style.opacity = '0';
          Game.playSound('wrong');
          Game.emote(svg, 205, 150, '😠');
          Game.moveCat(mouse, 150, 300, 500);
        }, 400);
        api.later(() => {
          closeAll();
          Game.moveCat(mouse, 84, 352, 600);
        }, 2000);
        api.later(() => {
          zzz.style.opacity = '';
          isBusy = false;
        }, 3600);
      }

      for (const curtain of curtains) {
        tap(curtain.element, () => open(curtain));
      }
      tap(clock, () => {
        Game.wiggle(clock, true);
        Game.emote(svg, 92, 180, '❓');
      });
      tap(cat, () => {
        Game.wiggle(cat, true);
        Game.emote(svg, 48, 290, '🌙');
      });

      return {
        showHint(level) {
          if (level === 2) curtains[0].element.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : les ronflements (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  // Le Baron respire en cycles : il inspire en silence (le ventre gonfle), puis ronfle (des Z montent).
  // Parfois un ronflement s'arrête net (« snort ») ou il retient sa respiration longtemps : il faut regarder.
  // Les pas ne s'entendent pas sur les tapis ; sur le parquet, seulement couverts par un ronflement.
  // Renvoie la prochaine phase de respiration, tirée avec le hasard reproductible de la salle.
  function nextBreath(random, isHard) {
    const roll = random();
    if (roll < 0.14) return { isSnoring: true, seconds: isHard ? 0.35 : 0.45 };
    if (roll < 0.26) return { isSnoring: false, seconds: 2.6 + random() };
    if (roll < 0.63) return { isSnoring: true, seconds: (isHard ? 0.6 : 0.8) + random() * 0.9 };
    return { isSnoring: false, seconds: 1.1 + random() * 0.9 };
  }

  // Le moteur des pas feutrés, partagé avec le boss : Scotty avance tant qu'on appuie, le bruit sur le parquet
  // fait monter le réveil, sauf pendant un ronflement (avec un tout petit répit juste après).
  // settings : random, isHard, isOnRug(x), onBreath(isSnoring), onNoise(), speed, noisePerSecond.
  function createSneak(settings) {
    let breath = { isSnoring: false, seconds: 1.4 };
    let breathLeft = breath.seconds;
    let sinceSnore = 99;
    let wake = 0;
    return {
      // Avance le temps de elapsed secondes. Renvoie le déplacement de Scotty pendant ce temps.
      step(elapsed, isWalking, x) {
        breathLeft -= elapsed;
        if (breathLeft <= 0) {
          if (breath.isSnoring) sinceSnore = 0;
          // Deux ronflements ne se suivent jamais : on intercale toujours une inspiration.
          breath = breath.isSnoring ? { isSnoring: false, seconds: 1 + settings.random() * 0.8 } : nextBreath(settings.random, settings.isHard);
          breathLeft = breath.seconds;
          settings.onBreath(breath.isSnoring);
        }
        sinceSnore += elapsed;
        const isCovered = breath.isSnoring || sinceSnore < 0.18;
        let moved = 0;
        if (isWalking) {
          moved = settings.speed * elapsed;
          if (!settings.isOnRug(x) && !isCovered) {
            wake += settings.noisePerSecond * elapsed;
            settings.onNoise();
          }
        }
        wake = Math.max(0, wake - 0.06 * elapsed);
        return moved;
      },
      wake: () => wake,
      resetWake() {
        wake = 0;
      },
      isSnoring: () => breath.isSnoring,
    };
  }

  // Les tapis du trajet (en x), où l'on peut marcher sans bruit.
  const SNORE_RUGS = [
    { from: 0, to: 46 },
    { from: 112, to: 146 },
    { from: 206, to: 232 },
  ];
  const SNORE_START = 26;
  const SNORE_END = 262;

  const snoreRoom = {
    id: 'c10-ronflements',
    goal: 'Traverse la chambre jusqu’à la table de chevet. Sur le parquet, n’avance que quand les ronflements du Baron couvrent tes pas.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Garde le doigt sur le bouton pendant que les Z montent au-dessus du Baron, lâche dès qu’ils disparaissent. Sur les tapis, tu peux marcher quand tu veux.',
      'Regarde son ventre : quand il gonfle, le Baron inspire en silence, et le ronflement vient juste après. Méfie-toi : certains ronflements s’arrêtent net.',
    ],
    victory: 'Pas un craquement : Scotty arrive au pied de la table de chevet comme une ombre. Le Baron ronfle de plus belle. « Tu marches mieux que Lumignon ne vole », souffle Pépite.',
    build(api) {
      const svg = api.scene;
      drawBedroom(svg, { floorY: 270, windows: [{ x: 18, y: 26, width: 40, height: 70 }], portraitX: 250, portraitY: 50 });
      svgGroup(curtainMarkup(18, 26, 40, 70, 1), svg);
      const bed = drawBed(svg, 150, 262, 140);
      svgGroup(snoreMarkup(172, 130), bed.group);
      svgGroup(nightstandMarkup(270, 300) + candleMarkup(282, 242, 12, true), svg);
      drawClock(svg, 262, 242, 0.75, true);
      // les tapis du trajet, au premier plan
      let rugs = '';
      for (const rug of SNORE_RUGS) {
        const middle = (rug.from + rug.to) / 2;
        const half = (rug.to - rug.from) / 2 + 6;
        rugs += '<ellipse cx="' + middle + '" cy="336" rx="' + half + '" ry="12" fill="#7a2a3a" stroke="#d9b45a" stroke-width="2"/>' +
          '<ellipse cx="' + middle + '" cy="336" rx="' + (half - 7) + '" ry="7" fill="none" stroke="#d9b45a" stroke-width="1" stroke-dasharray="3 2"/>';
      }
      svgGroup(rugs + '<path d="M' + SNORE_END + ' 346 v-18" stroke="#f2c14e" stroke-width="2"/><path d="M' + SNORE_END + ' 328 l10 4 l-10 4 Z" fill="#f2c14e"/>', svg);
      const noiseMark = svgGroup('<text x="0" y="0" font-size="16" text-anchor="middle" fill="#ffb0a0">♪</text>', svg, 'c10-noise');
      noiseMark.style.opacity = '0';
      Game.drawMouse(svg, 12, 352, 0.9);
      const cat = Game.drawCat(svg, SNORE_START, 346, 0.62);
      drawLumignon(svg, 60, 236, 0.9);

      const hold = createHoldButton(api.panel, 'Maintiens pour avancer');
      const bar = createWakeBar(api.panel);

      let x = SNORE_START;
      let pauseLeft = 0;
      let isDone = false;
      let noiseShownUntil = 0;
      let clockTime = 0;

      const sneak = createSneak({
        random: api.random,
        isHard: false,
        speed: 34,
        noisePerSecond: 2.4,
        isOnRug(position) {
          for (const rug of SNORE_RUGS) {
            if (position >= rug.from && position <= rug.to) return true;
          }
          return false;
        },
        onBreath(isSnoring) {
          setSnoring(bed, isSnoring);
          if (isSnoring) playSnore();
        },
        onNoise() {
          noiseShownUntil = clockTime + 0.3;
        },
      });

      api.onFrame(elapsed => {
        clockTime += elapsed;
        if (isDone) return;
        if (pauseLeft > 0) {
          pauseLeft -= elapsed;
          sneak.step(elapsed, false, x);
          return;
        }
        const moved = sneak.step(elapsed, hold.isHolding(), x);
        x = Math.min(SNORE_END, x + moved);
        Game.moveCat(cat, x, 346, 0);
        const isNoisy = clockTime < noiseShownUntil;
        noiseMark.style.opacity = isNoisy ? '1' : '0';
        noiseMark.setAttribute('transform', 'translate(' + x + ' ' + (300 - (clockTime * 30) % 12) + ')');
        bar.show(sneak.wake());
        if (sneak.wake() >= 1) {
          // Trop de bruit : le Baron se redresse, Scotty file se cacher au point de départ.
          pauseLeft = 2.6;
          hold.release();
          startle(bed, 2000, api);
          Game.playSound('wrong');
          Game.emote(svg, 150, 120, '❗');
          x = SNORE_START;
          Game.moveCat(cat, x, 346, 600);
          sneak.resetWake();
          return;
        }
        if (x >= SNORE_END) {
          isDone = true;
          hold.release();
          Game.emote(svg, SNORE_END, 290, '✨');
          api.later(() => api.solve(), 900);
        }
      });

      return {
        showHint(level) {
          if (level === 2) bed.belly.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : le parquet qui grince (logique, moyen)
     ------------------------------------------------------------------ */

  // Grille de 5 lattes sur 6, vue de dessus. X = latte qui grince. Sur chaque latte où passe Scotty,
  // Pépite entend combien de lattes voisines (par un côté) grincent. Départ : en bas au milieu ; il faut atteindre
  // la rangée du haut. Vérifié par ordinateur (scratchpad c10/parquet.mjs) : on y arrive sans jamais deviner,
  // en appliquant seulement « le nombre est atteint, les autres voisines sont sûres » et « il reste juste assez
  // de voisines inconnues, elles grincent toutes ». Un joueur qui marche au hasard (deux grincements permis)
  // n'y arrive jamais sur 2000 essais.
  const FLOOR_GRID = [
    '..XXX',
    '.X...',
    '..XX.',
    '..X..',
    '.X.XX',
    '....X',
  ];
  const FLOOR_COLUMNS = 5;
  const FLOOR_ROWS = 6;
  const FLOOR_CELL_W = 50;
  const FLOOR_CELL_H = 40;
  const FLOOR_LEFT = 25;
  const FLOOR_TOP = 82;
  const FLOOR_START = 5 * FLOOR_COLUMNS + 2;

  function isCreaky(cell) {
    const row = Math.floor(cell / FLOOR_COLUMNS);
    const column = cell % FLOOR_COLUMNS;
    return FLOOR_GRID[row][column] === 'X';
  }

  function countCreakyNeighbors(cell) {
    let count = 0;
    for (const other of Game.neighborCells(cell, FLOOR_COLUMNS, FLOOR_ROWS)) {
      if (isCreaky(other)) count += 1;
    }
    return count;
  }

  const floorRoom = {
    id: 'c10-parquet',
    goal: 'Le parquet grince par endroits. Rejoins la table de chevet, en haut, sans faire de bruit. Sur chaque latte où tu passes, Pépite entend combien de lattes voisines grincent.',
    type: 'logique',
    difficulty: 2,
    hints: [
      'Le chiffre compte les lattes qui touchent celle-ci par un côté (pas en diagonale). Un 0 : toutes ses voisines sont sûres. Commence par les cases où le compte est déjà complet.',
      'Si une latte dit 3 et qu’il ne lui reste que trois voisines inconnues, elles grincent toutes. Le chemin longe le bord gauche.',
    ],
    victory: 'Latte après latte, sans un craquement : Scotty saute sur le tapis de la table de chevet. Pépite essuie son front : « J’ai cru que mon cœur allait grincer. »',
    build(api) {
      const svg = api.scene;
      // vue de dessus : le plancher, le pied du lit en haut, la porte en bas
      svgGroup(ROOM_DEFS +
        '<rect x="-300" y="-600" width="900" height="1200" fill="url(#c10-planks)"/>' +
        '<rect x="-300" y="-600" width="900" height="1200" fill="#090614" opacity="0.45"/>' +
        '<rect x="70" y="-40" width="160" height="96" rx="6" fill="url(#c10-quilt)" stroke="#3a2010" stroke-width="3"/>' +
        '<rect x="62" y="46" width="176" height="14" rx="3" fill="#6a3e20" stroke="#3a2010" stroke-width="1.5"/>' +
        '<circle cx="62" cy="53" r="8" fill="#b8862b"/><circle cx="238" cy="53" r="8" fill="#b8862b"/>' +
        '<rect x="0" y="34" width="56" height="40" rx="4" fill="#7a2a3a" stroke="#d9b45a" stroke-width="2"/>' +
        '<rect x="4" y="38" width="48" height="32" rx="3" fill="none" stroke="#d9b45a" stroke-width="1" stroke-dasharray="3 2"/>' +
        '<rect x="248" y="20" width="44" height="44" fill="#5e3820" stroke="#3a2010" stroke-width="2"/>' +
        '<circle cx="270" cy="42" r="10" fill="#d9a93a" stroke="#8a6418"/><circle cx="270" cy="42" r="6.5" fill="#f6efd8"/>' +
        '<path d="M270 42 v-5 M270 42 v-4" stroke="#2a1a10" stroke-width="1.2"/>' +
        '<rect x="100" y="328" width="100" height="40" fill="#1a1020"/><rect x="104" y="328" width="92" height="6" fill="#3a2418"/>', svg);
      const cells = [];
      const cellLayer = svgGroup('', svg);
      for (let cell = 0; cell < FLOOR_COLUMNS * FLOOR_ROWS; cell += 1) {
        const column = cell % FLOOR_COLUMNS;
        const row = Math.floor(cell / FLOOR_COLUMNS);
        const x = FLOOR_LEFT + column * FLOOR_CELL_W;
        const y = FLOOR_TOP + row * FLOOR_CELL_H;
        const group = svgGroup(
          '<rect class="c10-plank" x="' + (x + 1.5) + '" y="' + (y + 1.5) + '" width="' + (FLOOR_CELL_W - 3) + '" height="' + (FLOOR_CELL_H - 3) + '" rx="3"/>' +
          '<path d="M' + (x + 6) + ' ' + (y + 14) + ' q12 3 24 0 M' + (x + 16) + ' ' + (y + 28) + ' q10 2 22 0" stroke="#3a2010" stroke-width="0.8" fill="none" opacity="0.6"/>' +
          '<text class="c10-plank-count" x="' + (x + 13) + '" y="' + (y + 21) + '" text-anchor="middle" font-size="18" font-family="Georgia" font-weight="bold"></text>', cellLayer, 'c10-cell');
        cells.push({ group, text: group.querySelector('text'), x: x + FLOOR_CELL_W / 2, y: y + FLOOR_CELL_H / 2 });
      }
      const cat = Game.drawCat(svg, 0, 0, 0.4);
      cat.style.pointerEvents = 'none';
      Game.drawMouse(svg, 218, 352, 0.9);
      const lumignon = drawLumignon(svg, 80, 330, 0.9);
      lumignon.style.pointerEvents = 'none';

      const gauge = createWakeGauge(api.panel, 2);
      const note = Game.el('div', 'panel-note', 'Touche une latte voisine d’une latte déjà sûre pour y aller.');
      api.panel.appendChild(note);

      let visited = [];
      let marked = [];
      let current = FLOOR_START;
      let isBusy = false;

      function placeCat(cell, durationMs) {
        // Scotty se pose dans le coin bas droit de la latte, pour laisser voir le chiffre en haut à gauche.
        Game.moveCat(cat, cells[cell].x + 8, cells[cell].y + 17, durationMs);
      }

      function render() {
        cells.forEach((item, cell) => {
          const isVisited = visited.includes(cell);
          const isMarked = marked.includes(cell);
          item.group.classList.toggle('visited', isVisited);
          item.group.classList.toggle('creaky', isMarked);
          item.text.textContent = isVisited ? String(countCreakyNeighbors(cell)) : (isMarked ? '!' : '');
        });
      }

      function restart() {
        visited = [FLOOR_START];
        marked = [];
        current = FLOOR_START;
        gauge.reset();
        placeCat(current, 0);
        render();
      }

      function isReachable(cell) {
        for (const other of Game.neighborCells(cell, FLOOR_COLUMNS, FLOOR_ROWS)) {
          if (visited.includes(other)) return true;
        }
        return false;
      }

      function step(cell) {
        if (isBusy || api.isSolved()) return;
        if (visited.includes(cell)) {
          current = cell;
          placeCat(cell, 250);
          return;
        }
        if (marked.includes(cell) || !isReachable(cell)) {
          Game.wiggle(cells[cell].group, true);
          return;
        }
        if (isCreaky(cell)) {
          // Crrrric ! Scotty fait un bond en arrière ; la latte reste marquée.
          playCreak();
          marked.push(cell);
          render();
          replayClass(cells[cell].group, 'c10-creak');
          Game.emote(svg, cells[cell].x, cells[cell].y - 4, '💥');
          api.shakeScene();
          const isAwake = gauge.add();
          if (isAwake) {
            // Deuxième grincement : le Baron grogne, Scotty retourne à la porte et tout est à refaire.
            isBusy = true;
            Game.playSound('wrong');
            Game.emote(svg, 150, 20, '😠');
            api.later(() => {
              restart();
              isBusy = false;
            }, 2600);
          }
          return;
        }
        Game.playSound('select');
        visited.push(cell);
        current = cell;
        placeCat(cell, 250);
        render();
        if (Math.floor(cell / FLOOR_COLUMNS) === 0) {
          isBusy = true;
          api.later(() => {
            Game.moveCat(cat, 28, 66, 500);
            Game.emote(svg, 28, 20, '✨');
          }, 350);
          api.later(() => api.solve(), 1300);
        }
      }

      cells.forEach((item, cell) => tap(item.group, () => step(cell)));
      restart();

      // La prochaine latte sûre qu'un joueur peut prouver, pour l'indice 2.
      function provenSafeCell() {
        for (const cell of visited) {
          const neighbors = Game.neighborCells(cell, FLOOR_COLUMNS, FLOOR_ROWS);
          const known = [];
          const unknown = [];
          for (const other of neighbors) {
            if (visited.includes(other)) continue;
            if (marked.includes(other)) known.push(other);
            else unknown.push(other);
          }
          if (unknown.length === 0) continue;
          const count = countCreakyNeighbors(cell);
          if (known.length === count) return unknown[0];
        }
        return null;
      }

      return {
        showHint(level) {
          if (level !== 2) return;
          const cell = provenSafeCell();
          if (cell !== null) cells[cell].group.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : le solitaire des boutons (logique, difficile)
     ------------------------------------------------------------------ */

  // Croix de 5 x 5 trous sans les coins. Un bouton saute par-dessus un voisin (pas en diagonale) dans un trou
  // libre juste derrière ; le bouton sauté tombe dans la boîte. Il doit rester un seul bouton, sur l'écusson du milieu.
  // Vérifié par ordinateur (scratchpad c10/solitaire.mjs) : une seule suite de sauts gagne ; en jouant au hasard,
  // on gagne 1 fois sur 3000.
  const PEG_START = [2, 3, 6, 9, 10, 16, 17, 18, 21];
  const PEG_CENTER = 12;
  const PEG_CELL = 42;
  const PEG_LEFT = 45;
  const PEG_TOP = 92;

  function isPegHole(cell) {
    const x = cell % 5;
    const y = Math.floor(cell / 5);
    const isCorner = (x === 0 || x === 4) && (y === 0 || y === 4);
    return !isCorner;
  }

  // Le bouton sauté quand on va de from à to, ou -1 si ce n'est pas un saut de deux cases en ligne droite.
  function jumpedCell(from, to) {
    const fromX = from % 5;
    const fromY = Math.floor(from / 5);
    const toX = to % 5;
    const toY = Math.floor(to / 5);
    const isRowJump = fromY === toY && Math.abs(fromX - toX) === 2;
    const isColumnJump = fromX === toX && Math.abs(fromY - toY) === 2;
    if (!isRowJump && !isColumnJump) return -1;
    return (fromY + toY) / 2 * 5 + (fromX + toX) / 2;
  }

  function canMove(pegs) {
    for (const from of pegs) {
      for (const to of [from - 10, from + 10, from - 2, from + 2]) {
        if (to < 0 || to > 24 || !isPegHole(to) || pegs.includes(to)) continue;
        const middle = jumpedCell(from, to);
        if (middle >= 0 && pegs.includes(middle)) return true;
      }
    }
    return false;
  }

  const solitaireRoom = {
    id: 'c10-solitaire',
    goal: 'Le tiroir de la table de chevet a une serrure à boutons. Fais sauter les boutons dorés les uns par-dessus les autres : il ne doit en rester qu’un, sur l’écusson du milieu.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Un bouton saute par-dessus son voisin (pas en diagonale) et atterrit dans le trou libre juste derrière ; le bouton sauté s’en va. Pense à la fin : le dernier saut doit arriver au milieu.',
      'Les boutons isolés, loin des autres, sont les plus dangereux : va les chercher tôt. Le premier saut part du bouton tout en bas.',
    ],
    victory: 'Le dernier bouton se pose sur l’écusson : clic ! Le tiroir glisse tout seul. Dedans, une petite boîte à musique en nacre, et un mot du Baron : « Ma berceuse. NE PAS PERDRE. »',
    build(api) {
      const svg = api.scene;
      drawBedroom(svg, { floorY: 330 });
      // le devant de la table de chevet, en gros plan : la serrure à boutons est sur le tiroir
      svgGroup(
        '<rect x="14" y="56" width="272" height="274" rx="8" fill="#5e3820" stroke="#2a170c" stroke-width="3"/>' +
        '<rect x="26" y="68" width="248" height="250" rx="6" fill="#4a2a16" stroke="#7a4a28" stroke-width="2"/>' +
        '<path d="M150 50 q-30 -26 -60 -8 M150 50 q30 -26 60 -8" stroke="#b8862b" stroke-width="3" fill="none"/>' +
        '<circle cx="150" cy="50" r="7" fill="#d9b45a"/>', svg);
      // le coussin de velours en croix
      let cushion = '';
      for (let cell = 0; cell < 25; cell += 1) {
        if (!isPegHole(cell)) continue;
        const x = PEG_LEFT + (cell % 5) * PEG_CELL;
        const y = PEG_TOP + Math.floor(cell / 5) * PEG_CELL;
        cushion += '<rect x="' + (x - 1) + '" y="' + (y - 1) + '" width="' + (PEG_CELL + 2) + '" height="' + (PEG_CELL + 2) + '" fill="url(#c10-velvet)"/>';
      }
      svgGroup(cushion, svg);
      // la boîte à boutons, où tombent les boutons sautés
      const box = svgGroup('<rect x="236" y="284" width="44" height="26" rx="4" fill="#3a5a8a" stroke="#1e3050" stroke-width="1.5"/>' +
        '<ellipse cx="258" cy="284" rx="22" ry="5" fill="#2a4068"/><text x="258" y="302" text-anchor="middle" font-size="8" fill="#d9e4f4" font-family="Georgia">boutons</text>', svg);
      const holes = {};
      const holeLayer = svgGroup('', svg);
      for (let cell = 0; cell < 25; cell += 1) {
        if (!isPegHole(cell)) continue;
        const cx = PEG_LEFT + (cell % 5) * PEG_CELL + PEG_CELL / 2;
        const cy = PEG_TOP + Math.floor(cell / 5) * PEG_CELL + PEG_CELL / 2;
        const crest = cell === PEG_CENTER
          ? '<path d="M' + cx + ' ' + (cy - 11) + ' l9 4 v6 q0 7 -9 11 q-9 -4 -9 -11 v-6 Z" fill="none" stroke="#d9b45a" stroke-width="1.6"/>'
          : '';
        const hole = svgGroup('<circle cx="' + cx + '" cy="' + cy + '" r="8" fill="#2a0612" stroke="#3a0a18" stroke-width="1"/>' + crest +
          '<rect x="' + (cx - PEG_CELL / 2) + '" y="' + (cy - PEG_CELL / 2) + '" width="' + PEG_CELL + '" height="' + PEG_CELL + '" fill="transparent"/>', holeLayer, 'c10-hole');
        holes[cell] = { element: hole, cx, cy };
      }
      const pegLayer = svgGroup('', svg);
      const cat = Game.drawCat(svg, 34, 352, 0.62);
      Game.drawMouse(svg, 200, 352, 0.9);

      const row = Game.el('div', 'row');
      const undoButton = Game.el('button', 'button secondary small', 'Annuler');
      const restartButton = Game.el('button', 'button secondary small', 'Recommencer');
      row.append(undoButton, restartButton);
      api.panel.appendChild(row);

      let pegs = PEG_START.slice();
      let history = [];
      let selected = null;
      let isBusy = false;
      const pegElements = {};

      // Un bouton de veste doré à quatre trous.
      function pegMarkup(cx, cy) {
        return '<circle cx="' + cx + '" cy="' + (cy + 2) + '" r="14" fill="#000" opacity="0.35"/>' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="14" fill="#d9a93a" stroke="#8a6418" stroke-width="1.5"/>' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="none" stroke="#f2d27a" stroke-width="1.2"/>' +
          '<circle cx="' + (cx - 3) + '" cy="' + (cy - 3) + '" r="1.6" fill="#6a4a12"/><circle cx="' + (cx + 3) + '" cy="' + (cy - 3) + '" r="1.6" fill="#6a4a12"/>' +
          '<circle cx="' + (cx - 3) + '" cy="' + (cy + 3) + '" r="1.6" fill="#6a4a12"/><circle cx="' + (cx + 3) + '" cy="' + (cy + 3) + '" r="1.6" fill="#6a4a12"/>' +
          '<path d="M' + (cx - 9) + ' ' + (cy - 6) + ' a11 11 0 0 1 6 -5" stroke="#fff6c0" stroke-width="1.5" fill="none" opacity="0.7" stroke-linecap="round"/>';
      }

      function render() {
        pegLayer.replaceChildren();
        for (const cell of pegs) {
          const element = svgGroup(pegMarkup(holes[cell].cx, holes[cell].cy), pegLayer, 'c10-peg');
          if (cell === selected) element.classList.add('selected');
          tap(element, () => choose(cell));
          pegElements[cell] = element;
        }
        undoButton.disabled = history.length === 0;
      }

      function choose(cell) {
        if (isBusy || api.isSolved()) return;
        if (pegs.includes(cell)) {
          selected = selected === cell ? null : cell;
          Game.playSound('select');
          render();
          return;
        }
        if (selected === null) {
          Game.wiggle(holes[cell].element, true);
          return;
        }
        const middle = jumpedCell(selected, cell);
        if (middle < 0 || !pegs.includes(middle)) {
          Game.wiggle(pegElements[selected]);
          return;
        }
        history.push(pegs.slice());
        const flying = svgGroup(pegMarkup(holes[middle].cx, holes[middle].cy), svg, 'c10-flying');
        Game.place(flying, 0, 0, 0);
        api.later(() => Game.place(flying, 258 - holes[middle].cx, 288 - holes[middle].cy, 500), 20);
        api.later(() => {
          flying.remove();
          replayClass(box, 'c10-bump');
        }, 560);
        const next = [];
        for (const peg of pegs) {
          if (peg !== selected && peg !== middle) next.push(peg);
        }
        next.push(cell);
        pegs = next;
        selected = null;
        Game.playTone(660, 90);
        render();
        checkEnd();
      }

      function checkEnd() {
        if (pegs.length === 1 && pegs[0] === PEG_CENTER) {
          isBusy = true;
          Game.emote(svg, 150, 160, '✨');
          api.later(() => api.solve(), 1000);
          return;
        }
        if (!canMove(pegs)) {
          // Plus aucun saut possible : les boutons tremblent, Scotty se gratte le chapeau.
          api.later(() => {
            for (const element of pegLayer.children) replayClass(element, 'c10-tremble');
            Game.playSound('wrong');
            Game.emote(svg, 34, 296, '🤔');
            replayClass(undoButton, 'c10-pulse');
          }, 400);
        }
      }

      undoButton.addEventListener('click', () => {
        if (isBusy || history.length === 0) return;
        pegs = history.pop();
        selected = null;
        Game.playSound('select');
        render();
      });
      restartButton.addEventListener('click', () => {
        if (isBusy) return;
        pegs = PEG_START.slice();
        history = [];
        selected = null;
        render();
      });
      for (const cell of Object.keys(holes)) {
        tap(holes[cell].element, () => choose(Number(cell)));
      }
      tap(cat, () => {
        Game.wiggle(cat, true);
        Game.emote(svg, 34, 296, '🧥');
      });
      render();

      // La bonne suite de sauts (de la même vérification), pour montrer le prochain bouton à jouer.
      const SOLUTION = [[21, 11], [10, 12], [17, 7], [6, 8], [3, 13], [18, 8], [9, 7], [2, 12]];

      return {
        showHint(level) {
          if (level !== 2) return;
          const done = PEG_START.length - pegs.length;
          const isOnTrack = history.length === done && done < SOLUTION.length && pegs.includes(SOLUTION[done][0]) && sameAsSolution(done);
          if (isOnTrack) {
            pegElements[SOLUTION[done][0]].classList.add('hinted');
            holes[SOLUTION[done][1]].element.classList.add('hinted');
            return '';
          }
          return 'Tu t’es éloigné du bon chemin : « Recommencer », puis redemande l’indice.';
        },
      };

      // Les boutons restants sont-ils ceux de la bonne solution après done sauts ?
      function sameAsSolution(done) {
        let expected = PEG_START.slice();
        for (let index = 0; index < done; index += 1) {
          const from = SOLUTION[index][0];
          const to = SOLUTION[index][1];
          const middle = jumpedCell(from, to);
          const next = [];
          for (const peg of expected) {
            if (peg !== from && peg !== middle) next.push(peg);
          }
          next.push(to);
          expected = next;
        }
        if (expected.length !== pegs.length) return false;
        for (const peg of expected) {
          if (!pegs.includes(peg)) return false;
        }
        return true;
      }
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : la boîte à musique (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  // « Au clair de la lune », trois fois, de plus en plus vite. Chaque note : sa colonne (0 do, 1 ré, 2 mi)
  // et sa durée en temps. Les notes descendent du rêve du Baron vers le peigne de la boîte à musique ;
  // on touche la bonne colonne quand la note arrive sur le peigne.
  const LULLABY_PHRASE = [[0, 1], [0, 1], [0, 1], [1, 1], [2, 2], [1, 2], [0, 1], [2, 1], [1, 1], [1, 1], [0, 3]];
  const LULLABY_BEATS = [0.52, 0.44, 0.37];
  const LULLABY_FREQUENCIES = [523.25, 587.33, 659.25];
  const LULLABY_LANES = [96, 150, 204];
  const LULLABY_COMB_Y = 262;
  const LULLABY_TRAVEL = 2.1;
  const LULLABY_WINDOW = 0.2;
  const LULLABY_MISTAKES = 5;

  // La partition complète : l'heure d'arrivée de chaque note sur le peigne, en secondes.
  function buildLullaby() {
    const notes = [];
    let time = LULLABY_TRAVEL + 0.6;
    for (const beat of LULLABY_BEATS) {
      for (const pair of LULLABY_PHRASE) {
        notes.push({ lane: pair[0], time });
        time += pair[1] * beat;
      }
      time += beat;
    }
    return notes;
  }

  const musicRoom = {
    id: 'c10-boite-musique',
    goal: 'Le Baron s’agite. Joue sa berceuse sur la boîte à musique : touche chaque note quand elle arrive sur le peigne doré.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Touche la colonne de la note (ou son bouton) juste quand elle passe sur le peigne. Une note ratée ou une fausse note réveille un peu le Baron : à la sixième, la berceuse recommence.',
      'C’est « Au clair de la lune », trois fois, de plus en plus vite. Si tu la chantes dans ta tête, le rythme vient tout seul.',
    ],
    victory: 'La dernière note s’envole. Le Baron pousse un long soupir de bébé, serre son oreiller et se met à ronfler tout doucement. Pépite referme la boîte à musique sur la pointe des pattes.',
    build(api) {
      const svg = api.scene;
      drawBedroom(svg, { floorY: 330 });
      // le rêve du Baron en haut : un nuage d'où tombent les notes
      const bed = drawBed(svg, 250, 210, 120);
      bed.group.setAttribute('opacity', '0.9');
      svgGroup('<g opacity="0.5" fill="#8a8fc0"><ellipse cx="150" cy="20" rx="84" ry="16"/><circle cx="110" cy="10" r="18"/><circle cx="150" cy="4" r="22"/><circle cx="190" cy="12" r="16"/></g>', svg);
      // les trois rainures de la partition et le peigne
      let lanes = '';
      for (const x of LULLABY_LANES) {
        lanes += '<rect x="' + (x - 20) + '" y="30" width="40" height="' + (LULLABY_COMB_Y - 30) + '" rx="8" fill="#0b0818" opacity="0.45"/>';
      }
      svgGroup(lanes, svg);
      // la boîte à musique ouverte, au premier plan
      svgGroup(
        '<rect x="58" y="270" width="184" height="62" rx="6" fill="#e8dcc8" stroke="#8a7a5a" stroke-width="2"/>' +
        '<rect x="66" y="278" width="168" height="46" rx="4" fill="#3a1a2a"/>' +
        '<rect x="74" y="292" width="152" height="18" rx="9" fill="#c9a24a" stroke="#7a5a1a" stroke-width="1"/>' +
        '<path d="M80 296 h140 M80 306 h140" stroke="#8a6418" stroke-width="0.8" stroke-dasharray="2 5"/>' +
        '<path d="M50 270 L58 232 H242 L250 270 Z" fill="#d8ccb8" stroke="#8a7a5a" stroke-width="2"/>' +
        '<ellipse cx="150" cy="250" rx="22" ry="7" fill="#f2c4d4" opacity="0.7"/>', svg);
      const comb = svgGroup('<rect x="70" y="' + (LULLABY_COMB_Y - 5) + '" width="160" height="10" rx="3" fill="#f2c14e" stroke="#8a6418"/>', svg);
      const laneTargets = LULLABY_LANES.map(function (x, lane) {
        const target = svgGroup('<rect x="' + (x - 24) + '" y="30" width="48" height="' + (LULLABY_COMB_Y - 10) + '" fill="transparent"/>' +
          '<circle class="c10-tooth" cx="' + x + '" cy="' + LULLABY_COMB_Y + '" r="12" fill="#fff3c0" stroke="#8a6418" stroke-width="1.5"/>', svg, 'c10-lane');
        target.addEventListener('pointerdown', event => {
          event.preventDefault();
          press(lane);
        });
        target.classList.add('tap');
        return target;
      });
      const noteLayer = svgGroup('', svg);
      Game.drawCat(svg, 30, 352, 0.62);
      Game.drawMouse(svg, 272, 352, 0.9);

      const status = Game.el('div', 'duel-status');
      const buttonRow = Game.el('div', 'row c10-note-row');
      const names = ['Do', 'Ré', 'Mi'];
      const buttons = names.map(function (name, lane) {
        const button = Game.el('button', 'c10-note-button lane-' + lane, name);
        button.addEventListener('pointerdown', event => {
          event.preventDefault();
          press(lane);
        });
        buttonRow.appendChild(button);
        return button;
      });
      api.panel.append(status, buttonRow);
      const gauge = createWakeGauge(api.panel, LULLABY_MISTAKES + 1);

      const notes = buildLullaby();
      let time = 0;
      let nextIndex = 0;
      let played = 0;
      let isPlaying = true;
      let isDone = false;

      function renderStatus() {
        status.textContent = 'Notes : ' + played + ' / ' + notes.length;
      }

      function startTune() {
        for (const item of notes) {
          item.state = 'waiting';
          if (item.element) item.element.remove();
          item.element = null;
        }
        time = 0;
        nextIndex = 0;
        played = 0;
        gauge.reset();
        isPlaying = true;
        renderStatus();
      }

      function mistake() {
        const isAwake = gauge.add();
        api.shakeScene();
        if (isAwake) {
          // Trop de fausses notes : le Baron grogne, la berceuse s'arrête et reprend du début.
          isPlaying = false;
          startle(bed, 1800, api);
          Game.playSound('wrong');
          Game.emote(svg, 250, 90, '😠');
          api.later(startTune, 2800);
        }
      }

      function press(lane) {
        if (!isPlaying || isDone) return;
        replayClass(laneTargets[lane], 'c10-struck');
        let best = null;
        for (const item of notes) {
          if (item.state !== 'falling' || item.lane !== lane) continue;
          if (Math.abs(item.time - time) <= LULLABY_WINDOW) {
            best = item;
            break;
          }
        }
        if (best === null) {
          Game.playTone(196, 120);
          Game.emote(svg, LULLABY_LANES[lane], LULLABY_COMB_Y - 20, '💢');
          mistake();
          return;
        }
        best.state = 'played';
        best.element.remove();
        best.element = null;
        Game.playTone(LULLABY_FREQUENCIES[lane], 260);
        played += 1;
        renderStatus();
        replayClass(comb, 'c10-bump');
        if (played === notes.length) finish();
      }

      function finish() {
        isDone = true;
        Game.emote(svg, 250, 90, '💤');
        api.later(() => api.solve(), 1200);
      }

      api.onFrame(elapsed => {
        if (!isPlaying || isDone) return;
        time += elapsed;
        // de nouvelles notes apparaissent en haut, LULLABY_TRAVEL secondes avant d'arriver sur le peigne
        while (nextIndex < notes.length && notes[nextIndex].time - LULLABY_TRAVEL <= time) {
          const item = notes[nextIndex];
          item.state = 'falling';
          item.element = svgGroup('<circle cx="0" cy="0" r="11" fill="#f2c14e" stroke="#fff6c0" stroke-width="2"/><text x="0" y="5" text-anchor="middle" font-size="14" fill="#5a3a10">♪</text>', noteLayer, 'c10-note');
          nextIndex += 1;
        }
        for (const item of notes) {
          if (item.state !== 'falling') continue;
          const progress = 1 - (item.time - time) / LULLABY_TRAVEL;
          const y = 30 + progress * (LULLABY_COMB_Y - 30);
          item.element.setAttribute('transform', 'translate(' + LULLABY_LANES[item.lane] + ' ' + y.toFixed(1) + ')');
          if (time - item.time > LULLABY_WINDOW) {
            item.state = 'missed';
            item.element.remove();
            item.element = null;
            Game.playTone(150, 140);
            mistake();
            if (!isPlaying) return;
          }
        }
      });
      startTune();

      return {
        showHint(level) {
          if (level === 2) comb.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : l'oreiller (téléphone, moyen)
     ------------------------------------------------------------------ */

  // Sous l'oreiller du Baron, un ruban rouge : au bout, l'échelle de corde du baldaquin. Il faut la tirer
  // tout doucement : au-dessus de la vitesse permise (qui baisse à mesure que l'échelle sort), la tête du Baron
  // tressaute, l'échelle repart en arrière et le réveil monte. Trois à-coups : il se retourne dessus.
  const PILLOW_LENGTH = 104;
  const PILLOW_TOP = 236;
  const PILLOW_JOLTS = 3;

  function pillowSpeedLimit(pulled) {
    return 30 - pulled * 0.1;
  }

  const pillowRoom = {
    id: 'c10-oreiller',
    goal: 'L’échelle de corde du baldaquin est coincée sous l’oreiller du Baron. Tire-la tout doucement, sans lui secouer la tête.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'Penche doucement le téléphone vers toi pour faire glisser le ruban. Sans capteur, tire le ruban vers le bas du doigt, très lentement : la jauge « Doucement » ne doit jamais rougir.',
      'Plus l’échelle sort, plus elle est lourde : ralentis encore vers la fin. Un à-coup la fait repartir en arrière.',
    ],
    victory: 'L’échelle de corde glisse hors de l’oreiller sans un froissement. Le Baron mâchouille sa moustache et sourit aux anges. En haut du baldaquin, quelque chose brille : le nid de Plume-Noire.',
    build(api) {
      const svg = api.scene;
      drawBedroom(svg, { floorY: 340 });
      // gros plan sur l'oreiller et la tête du Baron
      svgGroup(
        '<rect x="-300" y="190" width="900" height="200" fill="url(#c10-quilt)"/>' +
        '<rect x="-300" y="186" width="900" height="10" fill="#efe8f4"/>' +
        '<ellipse cx="150" cy="190" rx="132" ry="52" fill="#f4eef8" stroke="#bfb4cc" stroke-width="2"/>' +
        '<path d="M40 176 q30 -20 60 -4 M196 166 q34 -10 60 8" stroke="#d8cfe2" stroke-width="2" fill="none"/>', svg);
      const ladder = svgGroup('', svg);
      const headHolder = svgGroup('<g class="c10-head-move">' + BARON_HEAD_MARKUP + '</g>', svg, 'c10-baron');
      headHolder.setAttribute('transform', 'translate(120 168) scale(2.6)');
      const headBox = svgGroup('', svg);
      headBox.appendChild(headHolder);
      const zzz = svgGroup(snoreMarkup(196, 70), svg, 'c10-snoring');
      const handle = svgGroup('', svg, 'c10-ribbon');
      Game.drawCat(svg, 46, 352, 0.7);
      Game.drawMouse(svg, 96, 354, 0.9);

      const speedBox = Game.el('div', 'c10-wake');
      speedBox.appendChild(Game.el('span', 'c10-wake-label', 'Doucement'));
      const speedBar = Game.el('div', 'progress c10-speed-bar');
      const speedFill = Game.el('div', 'progress-fill');
      speedBar.appendChild(speedFill);
      speedBox.appendChild(speedBar);
      const note = Game.el('div', 'panel-note', 'Penche le téléphone vers toi, tout doucement. Sur ordinateur : tire le ruban vers le bas du doigt.');
      api.panel.append(speedBox);
      const gauge = createWakeGauge(api.panel, PILLOW_JOLTS);
      api.panel.appendChild(note);
      Game.addSensorButton(api.panel, api.toast);

      let pulled = 0;
      let lastPulled = 0;
      let speed = 0;
      let overTime = 0;
      let tilt = 0;
      let drag = null;
      let pauseLeft = 0;
      let isDone = false;

      // Le ruban qui sort de sous l'oreiller, l'échelle qui suit, et la poignée (le nœud) à attraper.
      function render() {
        const y = PILLOW_TOP + pulled;
        let rungs = '<path d="M196 ' + (PILLOW_TOP - 8) + ' V' + y + ' M214 ' + (PILLOW_TOP - 8) + ' V' + y + '" stroke="#a8844a" stroke-width="2.4"/>';
        for (let rungY = PILLOW_TOP; rungY < y - 6; rungY += 14) {
          rungs += '<rect x="194" y="' + rungY + '" width="22" height="3.5" rx="1.5" fill="#8a5a34"/>';
        }
        ladder.innerHTML = rungs;
        handle.innerHTML = '<path d="M205 ' + y + ' q-10 10 -4 22 M205 ' + y + ' q10 10 4 22" stroke="#c0392b" stroke-width="4" fill="none" stroke-linecap="round"/>' +
          '<circle cx="205" cy="' + y + '" r="6" fill="#d64541"/>' +
          '<rect x="181" y="' + (y - 22) + '" width="48" height="52" fill="transparent"/>';
        speedFill.style.width = clamp(speed / pillowSpeedLimit(pulled) * 100, 0, 100).toFixed(0) + '%';
        speedBar.classList.toggle('too-fast', speed > pillowSpeedLimit(pulled) * 0.85);
      }

      function jolt() {
        drag = null;
        pulled = Math.max(0, pulled - 26);
        lastPulled = pulled;
        speed = 0;
        overTime = 0;
        replayClass(headBox, 'c10-jolt');
        Game.playSound('wrong');
        Game.emote(svg, 120, 90, '😣');
        const isAwake = gauge.add();
        if (isAwake) {
          // Troisième à-coup : le Baron se retourne et retombe sur le ruban. Tout est à refaire.
          pauseLeft = 3;
          zzz.classList.remove('c10-snoring');
          api.later(() => {
            pulled = 0;
            lastPulled = 0;
            gauge.reset();
            zzz.classList.add('c10-snoring');
            render();
          }, 2400);
        } else {
          pauseLeft = 0.8;
        }
      }

      handle.addEventListener('pointerdown', event => {
        if (isDone || pauseLeft > 0) return;
        event.preventDefault();
        Game.capturePointer(handle, event);
        const point = Game.toSvgPoint(svg, event);
        drag = { startY: point.y, startPulled: pulled };
      });
      handle.addEventListener('pointermove', event => {
        if (drag === null) return;
        const point = Game.toSvgPoint(svg, event);
        // On ne repousse pas l'échelle sous l'oreiller : on ne fait que tirer.
        pulled = clamp(Math.max(pulled, drag.startPulled + point.y - drag.startY), 0, PILLOW_LENGTH);
      });
      function release() {
        drag = null;
      }
      handle.addEventListener('pointerup', release);
      handle.addEventListener('pointercancel', release);
      api.onTilt((tiltX, tiltY) => {
        tilt = tiltY;
      });

      api.onFrame(elapsed => {
        if (isDone) return;
        if (pauseLeft > 0) {
          pauseLeft -= elapsed;
          speed = 0;
          render();
          return;
        }
        if (tilt > 0.05 && drag === null) pulled = Math.min(PILLOW_LENGTH, pulled + tilt * 42 * elapsed);
        const instant = elapsed > 0 ? (pulled - lastPulled) / elapsed : 0;
        lastPulled = pulled;
        speed = speed * 0.8 + instant * 0.2;
        if (speed > pillowSpeedLimit(pulled)) overTime += elapsed;
        else overTime = 0;
        render();
        if (overTime > 0.1) {
          jolt();
          return;
        }
        if (pulled >= PILLOW_LENGTH) {
          isDone = true;
          drag = null;
          Game.emote(svg, 205, PILLOW_TOP + PILLOW_LENGTH - 30, '✨');
          api.later(() => api.solve(), 1000);
        }
      });
      render();

      return {
        showHint(level) {
          if (level === 2) handle.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : le nid de Plume-Noire (astuce, difficile)
     ------------------------------------------------------------------ */

  Game.addItems('chateau', {
    'cle-nid': {
      name: 'Clé du nid',
      icon: '<svg viewBox="0 0 40 40"><circle cx="11" cy="20" r="7" fill="none" stroke="#d9a93a" stroke-width="3.5"/><path d="M18 20 H36 M30 20 v6 M35 20 v5" stroke="#d9a93a" stroke-width="3.5" stroke-linecap="round"/></svg>',
    },
  });

  // Les clés du nid : forme de la tête (anneau), nombre de dents, couleur du ruban.
  // La bonne : tête en trèfle (trace dans la poussière de la table), deux dents (forme du trou de serrure de
  // l'horloge), ruban bleu (le bout coupé resté au crochet). Chaque leurre ne diffère que d'une ou deux choses.
  const NEST_KEYS = [
    { bow: 'trefoil', teeth: 2, ribbon: '#3a7fd0' },
    { bow: 'trefoil', teeth: 2, ribbon: '#d64541' },
    { bow: 'trefoil', teeth: 3, ribbon: '#3a7fd0' },
    { bow: 'heart', teeth: 2, ribbon: '#3a7fd0' },
    { bow: 'trefoil', teeth: 1, ribbon: '#3a7fd0' },
    { bow: 'ring', teeth: 2, ribbon: '#3a7fd0' },
    { bow: 'trefoil', teeth: 2, ribbon: '#4fae5a' },
    { bow: 'heart', teeth: 3, ribbon: '#d64541' },
  ];
  const NEST_SPOTS = [
    { x: 62, y: 176 }, { x: 128, y: 166 }, { x: 196, y: 172 }, { x: 250, y: 190 },
    { x: 52, y: 240 }, { x: 118, y: 238 }, { x: 184, y: 246 }, { x: 246, y: 254 },
  ];
  const NEST_WRONG_TRIES = 2;

  // Une clé couchée, tête à gauche (origine : milieu de la clé). La tête mesure environ 16 de large.
  function keyMarkup(key, length) {
    const half = length / 2;
    const bowX = -half + 8;
    let bow = '';
    if (key.bow === 'trefoil') {
      bow = '<circle cx="' + (bowX - 4) + '" cy="-5" r="5" fill="none" stroke="#d9a93a" stroke-width="3"/>' +
        '<circle cx="' + (bowX - 4) + '" cy="5" r="5" fill="none" stroke="#d9a93a" stroke-width="3"/>' +
        '<circle cx="' + (bowX - 10) + '" cy="0" r="5" fill="none" stroke="#d9a93a" stroke-width="3"/>';
    } else if (key.bow === 'heart') {
      bow = '<path d="M' + (bowX + 1) + ' 0 L' + (bowX - 9) + ' -9 Q' + (bowX - 15) + ' -9 ' + (bowX - 14) + ' -3 Q' + (bowX - 13) + ' 2 ' + (bowX + 1) + ' 0 Z M' + (bowX + 1) + ' 0 L' + (bowX - 9) + ' 9 Q' + (bowX - 15) + ' 9 ' + (bowX - 14) + ' 3 Q' + (bowX - 13) + ' -2 ' + (bowX + 1) + ' 0 Z" fill="none" stroke="#d9a93a" stroke-width="3" stroke-linejoin="round"/>';
    } else {
      bow = '<circle cx="' + (bowX - 6) + '" cy="0" r="8" fill="none" stroke="#d9a93a" stroke-width="3.2"/>';
    }
    let teeth = '';
    for (let index = 0; index < key.teeth; index += 1) {
      teeth += '<rect x="' + (half - 6 - index * 7) + '" y="0" width="4.5" height="' + (index % 2 === 0 ? 9 : 6) + '" fill="#d9a93a"/>';
    }
    return '<path d="M' + bowX + ' 0 H' + half + '" stroke="#d9a93a" stroke-width="3.6" stroke-linecap="round"/>' + bow + teeth +
      '<path d="M' + (bowX + 2) + ' 0 q6 -10 12 -2 q-4 6 -12 2 Z" fill="' + key.ribbon + '"/>' +
      '<path d="M' + bowX + ' -1 H' + (half - 2) + '" stroke="#fff3c0" stroke-width="0.8" opacity="0.7"/>';
  }

  // Une touffe de paille qui cache un objet du nid.
  function strawMarkup(x, y) {
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="30" ry="17" fill="#b08a4a"/>' +
      '<path d="M' + (x - 26) + ' ' + (y + 4) + ' l18 -14 M' + (x - 14) + ' ' + (y + 10) + ' l24 -20 M' + (x - 2) + ' ' + (y + 12) + ' l26 -18 M' + (x - 24) + ' ' + (y - 6) + ' l40 10 M' + (x + 6) + ' ' + (y - 12) + ' l18 22" stroke="#7a5a2a" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M' + (x - 20) + ' ' + (y - 2) + ' l30 6 M' + (x - 8) + ' ' + (y - 10) + ' l10 20" stroke="#d8b46a" stroke-width="1.6" stroke-linecap="round"/>';
  }

  const nestRoom = {
    id: 'c10-nid',
    goal: 'Plume-Noire a caché la clé de l’horloge dans son nid, sur le baldaquin, parmi d’autres clés volées. Retrouve la bonne et essaie-la dans l’horloge.',
    type: 'astuce',
    difficulty: 3,
    hints: [
      'Avant de grimper, observe la table de chevet : une trace dans la poussière, la forme du trou de serrure, et ce qui pend au petit crochet. Chacun dit quelque chose de la clé.',
      'La tête de la clé est en trèfle (la trace dans la poussière), elle a deux dents (le trou de serrure) et un ruban bleu (le bout coupé au crochet).',
    ],
    victory: 'Clic ! La clé tourne dans l’horloge. Là-haut, Plume-Noire ouvre un œil, ricane… et s’envole par la fenêtre en laissant tomber une plume noire. Pépite la ramasse : « Un souvenir. »',
    build(api) {
      const svg = api.scene;
      drawBedroom(svg, { floorY: 312, portraitX: 18, portraitY: 60 });
      const roomView = svgGroup('', svg);
      const nestView = svgGroup('', svg);
      nestView.style.display = 'none';

      // --- la chambre : le baldaquin et son nid en haut à droite, la table de chevet en gros plan à gauche
      svgGroup(
        '<rect x="150" y="10" width="160" height="300" fill="#1a1230"/>' +
        '<rect x="146" y="40" width="10" height="272" fill="#4a2a16"/><rect x="300" y="40" width="10" height="272" fill="#4a2a16"/>' +
        '<rect x="138" y="30" width="180" height="20" fill="#6e1228"/>' + valanceMarkup(138, 50, 180) +
        '<path d="M150 60 Q176 140 160 230 L148 240 Z" fill="url(#c10-velvet)"/>' +
        '<ellipse cx="228" cy="236" rx="50" ry="13" fill="#efe8f4" stroke="#bfb4cc"/>' +
        '<path d="M164 312 L176 256 H280 L292 312 Z" fill="url(#c10-quilt)"/>' +
        '<g transform="translate(228 232) scale(0.9)">' + BARON_HEAD_MARKUP + '</g>' + snoreMarkup(262, 196), roomView, 'c10-snoring');
      const nestSmall = svgGroup(
        '<ellipse cx="216" cy="26" rx="40" ry="14" fill="#6a4a24"/>' +
        '<path d="M180 24 q36 -14 72 0 M184 30 q34 8 66 -2 M190 20 l50 12 M194 32 l44 -14" stroke="#a8844a" stroke-width="2.2" fill="none"/>' +
        '<circle cx="204" cy="18" r="2.5" fill="#f2d27a"/><circle cx="226" cy="20" r="2" fill="#dfe4ee"/><circle cx="216" cy="16" r="2.4" fill="#f2d27a"/>' +
        '<rect x="170" y="-4" width="92" height="44" fill="transparent"/>', roomView);
      const crowSmall = drawCrow(roomView, 270, 30, 0.9);
      crowSmall.classList.add('c10-dozing');
      // la table de chevet vue d'un peu au-dessus : la trace de la clé dans la poussière, sous le bougeoir
      svgGroup(
        '<path d="M6 226 L22 196 H138 L152 226 Z" fill="#7a4a28" stroke="#3a2010" stroke-width="1.5"/>' +
        '<rect x="6" y="226" width="146" height="10" fill="#5e3820"/>' +
        '<rect x="14" y="236" width="130" height="64" fill="#5e3820" stroke="#3a2010" stroke-width="1.5"/>' +
        '<rect x="22" y="244" width="114" height="22" rx="2" fill="none" stroke="#3a2010" stroke-width="1.5"/>' +
        '<path d="M18 300 l-4 12 M140 300 l4 12" stroke="#3a2010" stroke-width="5" stroke-linecap="round"/>' +
        // la trace en trèfle dans la poussière ; la tige file sous le pied du bougeoir
        '<g fill="none" stroke="#e8e0d0" stroke-width="2.6" stroke-dasharray="2.5 1.5">' +
        '<circle cx="96" cy="204" r="5.5"/><circle cx="96" cy="216" r="5.5"/><circle cx="88" cy="210" r="5.5"/>' +
        '<path d="M102 210 H112"/></g>' +
        '<ellipse cx="124" cy="212" rx="16" ry="6" fill="#b8862b"/><path d="M120 211 v-36 h8 v36" fill="#efe6cf"/>' +
        '<circle class="glow-pulse" cx="124" cy="166" r="24" fill="url(#c10-candle-glow)"/>' +
        '<g class="flicker"><ellipse cx="124" cy="168" rx="2.3" ry="4.5" fill="#f2c14e"/></g>' +
        // le petit crochet, avec le bout de ruban bleu coupé net
        '<path d="M140 238 h8 v8" stroke="#d9b45a" stroke-width="2.4" fill="none"/>' +
        '<path d="M144 244 h8 l-1 22 l-3 -4 l-3 5 l-2 -5 Z" fill="#3a7fd0" stroke="#1e4a80" stroke-width="0.8"/>', roomView);
      // l'horloge en gros, avec son trou de serrure à deux dents sous le cadran
      const clock = drawClock(roomView, 54, 224, 1.7, false);
      svgGroup('<circle cx="0" cy="-14.5" r="2.2" fill="#2a1a10"/><path d="M-0.8 -13 h1.6 v5 h1.6 v-1.6 h1.6 v3.4 h-4.8 Z" fill="#2a1a10"/>', clock.querySelector('.c10-clock-body'));
      const cat = Game.drawCat(roomView, 210, 352, 0.82);
      const mouse = Game.drawMouse(roomView, 252, 354, 0.9);

      // --- le nid, en gros plan
      svgGroup(
        '<rect x="-300" y="-600" width="900" height="1200" fill="#120c24"/>' +
        '<rect x="-300" y="80" width="900" height="30" fill="#6e1228"/>' + valanceMarkup(-300, 110, 900) +
        '<ellipse cx="150" cy="214" rx="146" ry="92" fill="#4a3018"/>' +
        '<ellipse cx="150" cy="210" rx="128" ry="74" fill="#6a4a24"/>' +
        '<path d="M10 200 q140 -70 280 0 M20 250 q130 50 260 0 M30 170 l240 90 M40 270 l220 -110 M8 214 q142 40 284 -10" stroke="#8a6a3a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M60 140 l40 20 M220 140 l-30 26 M150 290 l10 -30" stroke="#a8844a" stroke-width="2.4" stroke-linecap="round"/>', nestView);
      // des objets brillants sans intérêt, pour faire nid de pie (enfin, de corbeau)
      const trinkets = svgGroup(
        '<g transform="translate(150 206)"><ellipse cx="0" cy="0" rx="5" ry="7" fill="#dfe4ee"/><path d="M0 7 V24" stroke="#dfe4ee" stroke-width="2.4"/></g>' +
        '<g transform="translate(92 206)"><circle cx="0" cy="0" r="6" fill="none" stroke="#f2d27a" stroke-width="2.4"/><circle cx="0" cy="-6" r="2.4" fill="#e8609c"/></g>' +
        '<g transform="translate(214 214)"><path d="M-5 6 L-4 -6 Q0 -9 4 -6 L5 6 Z" fill="#c8ccd6"/></g>' +
        '<g transform="translate(270 222)"><circle cx="0" cy="0" r="6" fill="#d9a93a"/><text x="0" y="3" font-size="7" text-anchor="middle" fill="#6a4a12">B</text></g>', nestView);
      const keyLayer = svgGroup('', nestView);
      const strawLayer = svgGroup('', nestView);
      const crow = drawCrow(nestView, 272, 108, 1.4);
      crow.classList.add('c10-dozing');
      Game.drawMouse(nestView, 40, 340, 1);
      Game.drawCat(nestView, 80, 352, 0.8);

      const gauge = createWakeGauge(api.panel, NEST_WRONG_TRIES);
      const viewButton = Game.el('button', 'button small', 'Grimper au nid');
      api.panel.appendChild(viewButton);

      let isNestShown = false;
      let order = Game.shuffle(api.random, Game.range(NEST_KEYS.length));
      let keyElements = [];
      let held = null;
      let isBusy = false;

      function showNest(isShown) {
        isNestShown = isShown;
        nestView.style.display = isShown ? '' : 'none';
        roomView.style.display = isShown ? 'none' : '';
        viewButton.textContent = isShown ? 'Redescendre' : 'Grimper au nid';
      }

      // Pose les clés à leurs places (dans l'ordre mélangé), chacune sous sa touffe de paille.
      function fillNest() {
        keyLayer.replaceChildren();
        strawLayer.replaceChildren();
        keyElements = [];
        order.forEach((keyIndex, spotIndex) => {
          const spot = NEST_SPOTS[spotIndex];
          const key = svgGroup('<g transform="translate(' + spot.x + ' ' + spot.y + ') rotate(' + ((spotIndex * 37) % 30 - 15) + ')">' + keyMarkup(NEST_KEYS[keyIndex], 52) +
            '<rect x="-30" y="-16" width="60" height="32" fill="transparent"/></g>', keyLayer, 'c10-key');
          tap(key, () => takeKey(keyIndex));
          keyElements[keyIndex] = key;
          const straw = svgGroup(strawMarkup(spot.x, spot.y), strawLayer, 'c10-straw');
          tap(straw, () => {
            if (isBusy) return;
            straw.classList.add('moved');
            Game.playTone(300 + spotIndex * 30, 60);
            api.later(() => straw.remove(), 400);
          });
        });
      }

      function takeKey(keyIndex) {
        if (isBusy) return;
        if (held !== null) keyElements[held].style.display = '';
        held = keyIndex;
        keyElements[keyIndex].style.display = 'none';
        api.bag.remove('cle-nid');
        api.bag.add('cle-nid');
      }

      function tryKey() {
        if (isBusy || api.isSolved()) return;
        if (held === null || api.bag.selected() !== 'cle-nid') {
          Game.wiggle(clock, true);
          Game.emote(svg, 54, 150, '🔑');
          return;
        }
        if (held === 0) {
          isBusy = true;
          api.bag.remove('cle-nid');
          Game.playTone(880, 140);
          Game.emote(svg, 54, 150, '✨');
          Game.moveCat(crowSmall, 380, -80, 1400);
          api.later(() => api.solve(), 1500);
          return;
        }
        // La clé ne rentre pas : Plume-Noire s'ébroue, vient la reprendre et la remet dans le nid.
        Game.wiggle(clock);
        Game.playSound('wrong');
        replayClass(crowSmall, 'c10-ruffled');
        crowSmall.classList.remove('c10-dozing');
        Game.emote(svg, 270, 0, '😏');
        keyElements[held].style.display = '';
        held = null;
        api.bag.remove('cle-nid');
        const isAngry = gauge.add();
        if (isAngry) {
          // Deuxième mauvaise clé : il range tout son nid, remélange les clés et les recouvre de paille.
          isBusy = true;
          const label = sceneLabel(svg, 200, 80, 'Croâ ! On range…');
          Game.moveCat(crowSmall, 216, 18, 500);
          replayClass(nestSmall, 'c10-tremble');
          api.later(() => {
            label.remove();
            order = Game.shuffle(api.random, Game.range(NEST_KEYS.length));
            fillNest();
            gauge.reset();
            Game.moveCat(crowSmall, 270, 30, 500);
            crowSmall.classList.add('c10-dozing');
            isBusy = false;
          }, 4200);
        } else {
          api.later(() => crowSmall.classList.add('c10-dozing'), 1500);
        }
      }

      viewButton.addEventListener('click', () => {
        if (isBusy) return;
        showNest(!isNestShown);
      });
      tap(nestSmall, () => {
        if (isBusy) return;
        showNest(true);
      });
      tap(clock, tryKey);
      tap(crow, () => {
        replayClass(crow, 'c10-ruffled');
        Game.emote(svg, 272, 50, '💤');
      });
      tap(cat, () => {
        Game.wiggle(cat, true);
        Game.emote(svg, 210, 290, '🔍');
      });
      tap(mouse, () => Game.wiggle(mouse, true));
      fillNest();

      return {
        showHint(level) {
          if (level !== 2) return;
          if (held === 0) clock.classList.add('hinted');
          else if (isNestShown) keyElements[0].classList.add('hinted');
          else nestSmall.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : les aiguilles (logique, difficile)
     ------------------------------------------------------------------ */

  // La montre du Baron pend au montant du lit, le cadran tourné vers le mur : on ne la voit que dans le miroir
  // de l'armoire. Elle dit 4 h 50. Dans le miroir, les aiguilles sont retournées : on croit lire 7 h 10.
  // Une seule réponse ; une erreur fait sonner l'horloge (le Baron bouge) et remet les aiguilles sur minuit.
  const WATCH_HOUR = 4;
  const WATCH_MINUTE = 50;
  const HANDS_WRONG_TRIES = 2;

  // Un cadran de montre vu de face, centré en (0, 0), de rayon r. Les angles sont en degrés depuis midi.
  function watchFaceMarkup(r, hourAngle, minuteAngle) {
    let ticks = '';
    for (let index = 0; index < 12; index += 1) {
      const angle = index * Math.PI / 6;
      const inner = index % 3 === 0 ? r * 0.72 : r * 0.82;
      ticks += '<path d="M' + (Math.sin(angle) * inner).toFixed(2) + ' ' + (-Math.cos(angle) * inner).toFixed(2) + ' L' + (Math.sin(angle) * r * 0.92).toFixed(2) + ' ' + (-Math.cos(angle) * r * 0.92).toFixed(2) +
        '" stroke="#3a2a10" stroke-width="' + (index % 3 === 0 ? 2.2 : 1.2) + '"/>';
    }
    return '<circle cx="0" cy="0" r="' + (r + 4) + '" fill="#d9a93a" stroke="#8a6418" stroke-width="1.5"/>' +
      '<circle cx="0" cy="0" r="' + r + '" fill="#f6efd8"/>' + ticks +
      '<text x="0" y="' + (-r * 0.42) + '" text-anchor="middle" font-size="' + (r * 0.28) + '" font-family="Georgia" fill="#3a2a10">XII</text>' +
      '<text x="0" y="' + (r * 0.5) + '" text-anchor="middle" font-size="' + (r * 0.17) + '" font-family="Georgia" font-style="italic" fill="#6a4a12">Ronchon</text>' +
      '<path d="M0 0 V' + (-r * 0.5) + '" stroke="#2a1a10" stroke-width="' + (r * 0.1) + '" stroke-linecap="round" transform="rotate(' + hourAngle + ')"/>' +
      '<path d="M0 0 V' + (-r * 0.8) + '" stroke="#2a1a10" stroke-width="' + (r * 0.055) + '" stroke-linecap="round" transform="rotate(' + minuteAngle + ')"/>' +
      '<circle cx="0" cy="0" r="' + (r * 0.07) + '" fill="#8a6418"/>';
  }

  const handsRoom = {
    id: 'c10-aiguilles',
    goal: 'Pour que le soleil se lève, l’horloge doit marquer l’heure juste. La montre du Baron la connaît, mais elle est tournée vers le mur. Règle l’horloge et fais-la sonner.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'On ne voit la montre que dans le miroir de l’armoire. Et dans un miroir, tout est à l’envers de gauche à droite : regarde comme « Ronchon » est écrit.',
      'Une aiguille qui semble pointer vers la droite dans le miroir pointe en vrai vers la gauche. La grande aiguille du miroir montre le 2 : en vrai, elle montre le 10, c’est-à-dire 50 minutes.',
    ],
    victory: 'Dong… dong… L’horloge marque enfin l’heure juste, et sa petite lune se met à tourner. Derrière les rideaux, le ciel pâlit à peine. Pépite chuchote : « Plus qu’à la remonter. »',
    build(api) {
      const svg = api.scene;
      drawBedroom(svg, { floorY: 300 });
      // l'armoire à miroir, à gauche
      svgGroup(
        '<rect x="4" y="30" width="124" height="270" rx="4" fill="#5e3820" stroke="#2a170c" stroke-width="2"/>' +
        '<path d="M0 30 L66 14 L132 30 Z" fill="#6a4426" stroke="#2a170c" stroke-width="1.5"/>' +
        '<rect x="16" y="44" width="100" height="186" rx="40" fill="#b8862b"/>' +
        '<rect x="22" y="50" width="88" height="174" rx="36" fill="#3a4a6a"/>' +
        '<path d="M30 70 l30 -14 M34 90 l50 -24" stroke="#fff" stroke-width="3" opacity="0.12" stroke-linecap="round"/>' +
        '<rect x="16" y="242" width="100" height="48" rx="3" fill="none" stroke="#2a170c" stroke-width="1.5"/>' +
        '<circle cx="66" cy="266" r="3" fill="#d9b45a"/>', svg);
      // dans le miroir : le montant du lit (reflété), la chaîne et le cadran de la montre, inversés gauche-droite
      const mirror = svgGroup(
        '<g transform="translate(132 0) scale(-1 1)">' +
        '<rect x="40" y="52" width="10" height="172" fill="#3a2410" opacity="0.8"/>' +
        '<path d="M50 96 q14 4 18 22" stroke="#c9a24a" stroke-width="1.5" fill="none"/>' +
        '<g transform="translate(66 146)">' + watchFaceMarkup(26, (WATCH_HOUR + WATCH_MINUTE / 60) * 30, WATCH_MINUTE * 6) + '</g>' +
        '</g>', svg);
      // la montre elle-même, vue de dos, au montant du lit à droite
      svgGroup(
        '<rect x="244" y="20" width="12" height="280" fill="#4a2a16"/><circle cx="250" cy="20" r="9" fill="#b8862b"/>' +
        '<path d="M244 96 q-14 4 -16 22" stroke="#c9a24a" stroke-width="1.5" fill="none"/>' +
        '<circle cx="226" cy="140" r="22" fill="#d9a93a" stroke="#8a6418" stroke-width="1.5"/>' +
        '<circle cx="226" cy="140" r="16" fill="none" stroke="#b8862b" stroke-width="1.2"/>' +
        '<text x="226" y="147" text-anchor="middle" font-size="18" font-family="Georgia" fill="#8a6418">R</text>' +
        '<rect x="222" y="113" width="8" height="6" rx="2" fill="#b8862b"/>', svg);
      // la table de chevet et l'horloge magique, en grand, au milieu
      svgGroup(nightstandMarkup(176, 330), svg);
      const dialX = 176;
      const dialY = 222;
      const dial = svgGroup('', svg);
      const cat = Game.drawCat(svg, 270, 352, 0.7);
      Game.drawMouse(svg, 232, 354, 0.9);

      const handRow = Game.el('div', 'row');
      const hourLess = Game.el('button', 'button secondary small', '◀ petite');
      const hourMore = Game.el('button', 'button secondary small', 'petite ▶');
      const minuteLess = Game.el('button', 'button secondary small', '◀ grande');
      const minuteMore = Game.el('button', 'button secondary small', 'grande ▶');
      handRow.append(hourLess, hourMore, minuteLess, minuteMore);
      const ringButton = Game.el('button', 'button', 'Faire sonner');
      api.panel.append(handRow, ringButton);
      const gauge = createWakeGauge(api.panel, HANDS_WRONG_TRIES);

      let hour = 12;
      let minute = 0;
      let isBusy = false;

      // L'horloge magique en gros : boîtier doré, lune, cadran de rayon 46.
      function renderDial() {
        dial.innerHTML =
          '<path d="M' + (dialX - 58) + ' ' + (dialY + 50) + ' V' + (dialY - 20) + ' Q' + (dialX - 58) + ' ' + (dialY - 72) + ' ' + dialX + ' ' + (dialY - 80) +
          ' Q' + (dialX + 58) + ' ' + (dialY - 72) + ' ' + (dialX + 58) + ' ' + (dialY - 20) + ' V' + (dialY + 50) + ' Z" fill="#d9a93a" stroke="#8a6418" stroke-width="2"/>' +
          '<path d="M' + (dialX - 8) + ' ' + (dialY - 92) + ' a12 12 0 1 0 13 -11 a9 9 0 1 1 -13 11 Z" fill="#f2e6a0" stroke="#8a6418"/>' +
          '<rect x="' + (dialX - 62) + '" y="' + (dialY + 44) + '" width="124" height="10" rx="3" fill="#b8862b"/>' +
          '<g transform="translate(' + dialX + ' ' + dialY + ')">' + watchFaceMarkup(44, (hour % 12 + minute / 60) * 30, minute * 6) + '</g>';
      }

      function changeHour(step) {
        if (isBusy) return;
        hour = (hour + step + 11) % 12 + 1;
        Game.playTone(620, 40);
        renderDial();
      }

      function changeMinute(step) {
        if (isBusy) return;
        minute = (minute + step + 60) % 60;
        Game.playTone(760, 40);
        renderDial();
      }

      function ring() {
        if (isBusy || api.isSolved()) return;
        isBusy = true;
        const isRight = hour % 12 === WATCH_HOUR && minute === WATCH_MINUTE;
        if (isRight) {
          for (let index = 0; index < 4; index += 1) {
            api.later(() => Game.playTone(523, 500), index * 450);
          }
          Game.emote(svg, dialX, dialY - 100, '✨');
          api.later(() => api.solve(), 1900);
          return;
        }
        // Mauvaise heure : l'horloge sonne faux, le Baron sursaute, les aiguilles repartent sur minuit.
        Game.playTone(147, 600);
        api.later(() => Game.playTone(139, 700), 500);
        replayClass(dial, 'c10-tremble');
        Game.emote(svg, dialX, dialY - 100, '🔔');
        const isAwake = gauge.add();
        api.later(() => {
          hour = 12;
          minute = 0;
          renderDial();
        }, 1200);
        if (isAwake) {
          // Deuxième erreur : le Baron grogne longtemps, on attend qu'il se rendorme.
          Game.playSound('wrong');
          const label = sceneLabel(svg, 150, 30, 'Hmmpf… qui sonne ?');
          api.later(() => {
            label.remove();
            gauge.reset();
            isBusy = false;
          }, 6500);
        } else {
          api.later(() => {
            isBusy = false;
          }, 1600);
        }
      }

      hourLess.addEventListener('click', () => changeHour(-1));
      hourMore.addEventListener('click', () => changeHour(1));
      minuteLess.addEventListener('click', () => changeMinute(-5));
      minuteMore.addEventListener('click', () => changeMinute(5));
      ringButton.addEventListener('click', ring);
      tap(mirror, () => {
        replayClass(mirror, 'c10-bump');
        Game.emote(svg, 66, 100, '🪞');
      });
      tap(cat, () => {
        Game.wiggle(cat, true);
        Game.emote(svg, 270, 290, '🤔');
      });
      renderDial();

      return {
        showHint(level) {
          if (level !== 2) return;
          if (minute !== WATCH_MINUTE) {
            (minute < WATCH_MINUTE ? minuteMore : minuteLess).classList.add('hinted');
          } else if (hour % 12 !== WATCH_HOUR) {
            hourMore.classList.add('hinted');
          } else {
            ringButton.classList.add('hinted');
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : le dernier ressort (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  // Le ressort de l'horloge est une spirale de deux tours et demi. On le remonte en suivant le sillon du doigt,
  // du bout extérieur jusqu'au centre, sans en sortir. Trop vite : le ressort saute et se détend d'un bon morceau.
  // Trop lent, doigt levé ou hors du sillon : il se détend tout doucement (on le voit reculer).
  const SPRING_CENTER_X = 150;
  const SPRING_CENTER_Y = 196;
  const SPRING_OUTER = 100;
  const SPRING_INNER = 22;
  const SPRING_TURNS = 2.5;
  const SPRING_TOLERANCE = 20;
  const SPRING_MAX_SPEED = 150;

  // Les points de la spirale, environ tous les 3 de distance, du bout extérieur vers le centre.
  function buildSpringPoints() {
    const points = [];
    const steps = 900;
    for (let index = 0; index <= steps; index += 1) {
      const progress = index / steps;
      const angle = progress * SPRING_TURNS * 2 * Math.PI;
      const radius = SPRING_OUTER - (SPRING_OUTER - SPRING_INNER) * progress;
      points.push({ x: SPRING_CENTER_X + Math.sin(angle) * radius, y: SPRING_CENTER_Y - Math.cos(angle) * radius });
    }
    return points;
  }

  function pointsToPath(points, count) {
    let path = '';
    for (let index = 0; index < count; index += 1) {
      path += (index === 0 ? 'M' : ' L') + points[index].x.toFixed(1) + ' ' + points[index].y.toFixed(1);
    }
    return path;
  }

  const springRoom = {
    id: 'c10-ressort',
    goal: 'Remonte le grand ressort de l’horloge : suis le sillon de la spirale du doigt, du bout doré jusqu’au centre, d’un geste régulier.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Pose le doigt sur l’étincelle dorée au bout de la spirale, puis glisse le long du sillon sans lever le doigt. Ni trop vite (le ressort saute), ni en t’arrêtant (il se détend).',
      'Garde le même rythme du début à la fin, comme si tu dessinais un escargot lentement. Si le ressort recule, repose le doigt sur l’étincelle.',
    ],
    victory: 'Crrrr… clac ! Le ressort est remonté jusqu’au bout. L’horloge se met à faire tic-tac, et sa petite lune commence à descendre derrière les collines dorées du cadran.',
    build(api) {
      const svg = api.scene;
      drawBedroom(svg, { floorY: 330 });
      // l'horloge ouverte par derrière : la platine de laiton, des rouages, le ressort au milieu
      let gears = '';
      for (const gear of [{ x: 42, y: 92, r: 24 }, { x: 258, y: 300, r: 20 }, { x: 262, y: 84, r: 16 }, { x: 40, y: 300, r: 18 }]) {
        gears += '<circle cx="' + gear.x + '" cy="' + gear.y + '" r="' + gear.r + '" fill="#b8862b" stroke="#6a4a12" stroke-width="5" stroke-dasharray="4 3"/>' +
          '<circle cx="' + gear.x + '" cy="' + gear.y + '" r="' + (gear.r * 0.35) + '" fill="#6a4a12"/>';
      }
      svgGroup('<rect x="12" y="62" width="276" height="270" rx="26" fill="#c9a24a" stroke="#7a5a1a" stroke-width="3"/>' +
        '<rect x="22" y="72" width="256" height="250" rx="20" fill="#a8822e"/>' + gears +
        '<circle cx="' + SPRING_CENTER_X + '" cy="' + SPRING_CENTER_Y + '" r="' + (SPRING_OUTER + 14) + '" fill="#8a6418" opacity="0.5"/>', svg);
      const points = buildSpringPoints();
      svgGroup('<path d="' + pointsToPath(points, points.length) + '" stroke="#3a2410" stroke-width="16" fill="none" stroke-linecap="round"/>' +
        '<path d="' + pointsToPath(points, points.length) + '" stroke="#5a3a1a" stroke-width="10" fill="none" stroke-linecap="round"/>' +
        '<circle cx="' + SPRING_CENTER_X + '" cy="' + SPRING_CENTER_Y + '" r="12" fill="#d9a93a" stroke="#6a4a12" stroke-width="2"/>' +
        '<rect x="' + (SPRING_CENTER_X - 3) + '" y="' + (SPRING_CENTER_Y - 9) + '" width="6" height="18" fill="#6a4a12"/>', svg);
      const wound = Game.svgEl('path', { d: '', stroke: '#f2c14e', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' }, svg);
      const tip = svgGroup('<circle class="glow-pulse" cx="0" cy="0" r="18" fill="url(#c10-gold-glow)"/><circle cx="0" cy="0" r="7" fill="#fff3a0" stroke="#f2c14e" stroke-width="2"/>', svg, 'c10-spring-tip');
      // toute la platine reçoit le doigt ; seul un doigt posé près de l'étincelle compte
      const touchZone = Game.svgEl('rect', { x: 0, y: 50, width: 300, height: 290, fill: 'transparent' }, svg);
      touchZone.classList.add('tap');
      Game.drawCat(svg, 34, 356, 0.6);
      Game.drawMouse(svg, 270, 356, 0.85);

      const status = Game.el('div', 'duel-status');
      const progressBar = Game.el('div', 'progress');
      const progressFill = Game.el('div', 'progress-fill');
      progressBar.appendChild(progressFill);
      api.panel.append(status, progressBar);

      let tipIndex = 0;
      let isTracing = false;
      let speed = 0;
      let lastAdvanceTime = 0;
      let unwind = 0;
      let pauseLeft = 0;
      let isDone = false;
      // Longueur du sillon depuis le bout extérieur jusqu'à chaque point (les tours du dehors sont plus longs).
      const arcLength = [0];
      for (let index = 1; index < points.length; index += 1) {
        arcLength.push(arcLength[index - 1] + Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y));
      }
      function stepLengthAt(index) {
        const at = clamp(Math.floor(index), 0, points.length - 2);
        return arcLength[at + 1] - arcLength[at];
      }

      function render() {
        const index = Math.floor(tipIndex);
        wound.setAttribute('d', index > 0 ? pointsToPath(points, index + 1) : '');
        tip.setAttribute('transform', 'translate(' + points[index].x.toFixed(1) + ' ' + points[index].y.toFixed(1) + ')');
        const percent = Math.round(tipIndex / (points.length - 1) * 100);
        progressFill.style.width = percent + '%';
        status.textContent = 'Ressort remonté : ' + percent + ' %';
      }

      // Le point de la spirale le plus proche du doigt, un peu en arrière ou en avant de l'étincelle, s'il est dans le sillon.
      function nearestIndex(point) {
        let best = -1;
        let bestDistance = SPRING_TOLERANCE;
        const from = Math.max(0, Math.floor(tipIndex) - 6);
        const to = Math.min(points.length - 1, Math.floor(tipIndex) + 40);
        for (let index = from; index <= to; index += 1) {
          const distance = Math.hypot(points[index].x - point.x, points[index].y - point.y);
          if (distance < bestDistance) {
            bestDistance = distance;
            best = index;
          }
        }
        return best;
      }

      function snap() {
        // Trop vite : le ressort saute et se détend d'un bon morceau.
        isTracing = false;
        tipIndex = Math.max(0, tipIndex - 80);
        speed = 0;
        pauseLeft = 0.8;
        Game.playSound('wrong');
        api.shakeScene();
        Game.emote(svg, points[Math.floor(tipIndex)].x, points[Math.floor(tipIndex)].y - 16, '💥');
      }

      touchZone.addEventListener('pointerdown', event => {
        if (isDone || pauseLeft > 0) return;
        event.preventDefault();
        Game.capturePointer(touchZone, event);
        const point = Game.toSvgPoint(svg, event);
        const tipPoint = points[Math.floor(tipIndex)];
        if (Math.hypot(tipPoint.x - point.x, tipPoint.y - point.y) < SPRING_TOLERANCE + 6) {
          isTracing = true;
          speed = 0;
          lastAdvanceTime = performance.now();
        } else {
          replayClass(tip, 'c10-bump');
        }
      });
      touchZone.addEventListener('pointermove', event => {
        if (!isTracing) return;
        const index = nearestIndex(Game.toSvgPoint(svg, event));
        if (index < 0) {
          // sorti du sillon : on lâche, le ressort se détend
          isTracing = false;
          Game.playSound('nope');
          return;
        }
        if (index <= tipIndex) return;
        // La vitesse se mesure entre deux avancées du doigt, en temps réel (pas au rythme des images).
        const now = performance.now();
        const seconds = Math.max(0.016, (now - lastAdvanceTime) / 1000);
        speed = speed * 0.7 + (arcLength[index] - arcLength[Math.floor(tipIndex)]) / seconds * 0.3;
        lastAdvanceTime = now;
        tipIndex = index;
        if (speed > SPRING_MAX_SPEED) {
          snap();
          render();
        }
      });
      function release() {
        isTracing = false;
      }
      touchZone.addEventListener('pointerup', release);
      touchZone.addEventListener('pointercancel', release);

      api.onFrame(elapsed => {
        if (isDone) return;
        if (pauseLeft > 0) pauseLeft -= elapsed;
        // Doigt levé, sorti du sillon, ou immobile plus d'une demi-seconde : le ressort se détend.
        const isStopped = performance.now() - lastAdvanceTime > 600;
        const isUnwinding = !isTracing || isStopped;
        if (isUnwinding && tipIndex > 0) {
          tipIndex = Math.max(0, tipIndex - 27 * elapsed / stepLengthAt(tipIndex));
          unwind += elapsed;
          if (unwind > 0.25) {
            unwind = 0;
            Game.playTone(240, 30);
          }
        }
        render();
        if (tipIndex >= points.length - 1) {
          isDone = true;
          isTracing = false;
          Game.emote(svg, SPRING_CENTER_X, SPRING_CENTER_Y - 30, '✨');
          for (let index = 0; index < 4; index += 1) {
            api.later(() => Game.playTone(index % 2 === 0 ? 1200 : 900, 50), 200 + index * 300);
          }
          api.later(() => api.solve(), 1400);
        }
      });
      render();

      return {
        showHint(level) {
          if (level === 2) tip.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : l'aube (boss, difficile). Le Baron somnambule garde son horloge en dormant.
     ------------------------------------------------------------------ */

  // Le Baron debout, en chemise de nuit et pantoufles, les bras tendus devant lui, les yeux fermés.
  // Origine : sous ses pieds. Il tient l'horloge (.c10-held-clock) contre son ventre.
  const BARON_WALK_MARKUP =
    '<g class="c10-walker-body">' +
    '<ellipse cx="0" cy="1" rx="28" ry="4" fill="#000" opacity="0.3"/>' +
    '<ellipse cx="-11" cy="-3" rx="10" ry="5" fill="#b8342f"/><ellipse cx="11" cy="-3" rx="10" ry="5" fill="#b8342f"/>' +
    '<circle cx="-18" cy="-5" r="3" fill="#f1e6d0"/><circle cx="18" cy="-5" r="3" fill="#f1e6d0"/>' +
    '<path d="M-20 -66 Q-30 -30 -26 -6 H26 Q30 -30 20 -66 Z" fill="#e6e2f2" stroke="#8a86a8" stroke-width="1"/>' +
    '<path d="M-12 -64 Q-18 -30 -14 -6 M0 -66 V-6 M12 -64 Q18 -30 14 -6" stroke="#8aa0d0" stroke-width="2.4" fill="none" opacity="0.7"/>' +
    '<ellipse cx="0" cy="-38" rx="24" ry="20" fill="#e6e2f2" stroke="#8a86a8" stroke-width="1"/>' +
    '<path d="M-8 -50 Q0 -46 8 -50" stroke="#8aa0d0" stroke-width="2" fill="none"/>' +
    '<g class="c10-held-clock" transform="translate(0 -36) scale(0.62)">' + clockMarkup(false) + '</g>' +
    '<path d="M-20 -64 Q-28 -58 -14 -52" stroke="#e6e2f2" stroke-width="9" fill="none" stroke-linecap="round"/>' +
    '<path d="M20 -64 Q28 -58 14 -52" stroke="#e6e2f2" stroke-width="9" fill="none" stroke-linecap="round"/>' +
    '<circle cx="-12" cy="-52" r="4.5" fill="#f2c7a5"/><circle cx="12" cy="-52" r="4.5" fill="#f2c7a5"/>' +
    '<g transform="translate(0 -86)">' + BARON_HEAD_MARKUP + '</g>' +
    snoreMarkup(18, -116) +
    '</g>';

  function drawWalker(parent, x, y) {
    const walker = svgGroup(BARON_WALK_MARKUP, parent, 'c10-walker');
    walker.dataset.scale = 1;
    Game.moveCat(walker, x, y, 0);
    return walker;
  }

  // Manche 1 : l'oreiller qui cache l'horloge. Chaque tour : nombre d'échanges et durée d'un échange.
  const DAWN_PILLOW_ROUNDS = [
    { swaps: 6, swapMs: 460 },
    { swaps: 9, swapMs: 360 },
    { swaps: 12, swapMs: 290 },
  ];
  const DAWN_PILLOW_XS = [86, 150, 214];
  const DAWN_PILLOW_Y = 318;
  // Manche 2 : à chaque nuage devant la lune, le Baron change une chose de place dans la chambre.
  const DAWN_CHANGES = ['teddy', 'slippers', 'portrait'];
  // Manche 3 : rejoindre le Baron pendant ses ronflements, sur un parquet sans tapis.
  const DAWN_WALK_START = 24;
  const DAWN_GAUGE = 4;

  const dawnRoom = {
    id: 'c10-aube',
    goal: 'Le Baron s’est levé en dormant et serre l’horloge contre lui. Reprends-la sans le réveiller, avant le lever du soleil.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Trois manches. Les oreillers : suis des yeux celui qui cache l’horloge. Le nuage : retiens bien la chambre avant qu’il fasse noir, puis touche ce qui a changé. Les ronflements : n’avance que pendant les Z.',
      'Pendant le mélange, ne regarde qu’un seul oreiller. Dans le noir, ce qui change : le nounours, puis les pantoufles, puis le portrait. À la fin, le Baron marche : avance seulement quand il ronfle, et méfie-toi des ronflements qui s’arrêtent net.',
    ],
    victory: 'Scotty glisse le nounours entre les bras du Baron et reprend l’horloge. Elle sonne : le soleil se lève sur Bourg-Moustache ! Le Baron, toujours endormi, retourne se coucher en serrant son nounours, avec un sourire de bébé.',
    build(api) {
      const svg = api.scene;
      const backdrop = drawBedroom(svg, { floorY: 300, windows: [{ x: 214, y: 30, width: 60, height: 84 }] });
      svgGroup(curtainMarkup(214, 30, 60, 84, 1), svg);
      const dawnSky = svgGroup('<rect x="214" y="30" width="60" height="84" fill="url(#c10-dawn)"/>' +
        '<circle cx="244" cy="100" r="16" fill="#ffe27a"/><path d="M214 114 V96 l12 -6 l12 6 V90 l10 -8 l10 8 v8 h10 V114 Z" fill="#5a4a6a"/>' +
        '<path d="M244 30 V114 M214 72 H274" stroke="#3a2418" stroke-width="2.5"/>', svg);
      dawnSky.style.opacity = '0';
      const bed = drawBed(svg, 92, 296, 120);
      // le Baron n'est plus dans son lit : on cache sa tête et on aplatit la couverture
      bed.head.style.display = 'none';
      bed.belly.style.display = 'none';
      // le fauteuil du nounours
      svgGroup('<rect x="246" y="250" width="40" height="8" fill="#6a3e20"/><rect x="250" y="210" width="32" height="42" rx="4" fill="#7a2a3a"/>' +
        '<path d="M252 258 v40 M280 258 v40" stroke="#3a2010" stroke-width="4"/>', svg);
      // les objets de la chambre que le Baron déplace en dormant (manche 2)
      const props = {
        teddy: svgGroup('', svg),
        slippers: svgGroup('', svg),
        portrait: svgGroup('', svg),
        candle: svgGroup('', svg),
        book: svgGroup('', svg),
        vase: svgGroup('', svg),
      };
      const darkness = Game.svgEl('rect', { x: -300, y: -600, width: 900, height: 1200, fill: '#05040c', opacity: 0, class: 'c10-darkness' }, svg);
      const pillowLayer = svgGroup('', svg);
      const walker = drawWalker(svg, 150, 268);
      const cat = Game.drawCat(svg, DAWN_WALK_START, 346, 0.62);
      Game.drawMouse(svg, 292, 354, 0.8);
      const lumignon = drawLumignon(svg, 200, 190, 0.9);
      darkness.parentNode.appendChild(darkness);

      const status = Game.el('div', 'duel-status');
      api.panel.appendChild(status);
      const hold = createHoldButton(api.panel, 'Maintiens pour avancer');
      hold.element.style.display = 'none';
      const gauge = createWakeGauge(api.panel, DAWN_GAUGE);

      let phase = '';
      let isBusy = true;
      let pillowRound = 0;
      let pillows = [];
      let clockPillow = 0;
      let changeRound = 0;
      let state = {};
      let changed = '';
      let walkX = DAWN_WALK_START;
      let baronX = 200;
      let baronDirection = 1;
      let sneak = null;
      let pauseLeft = 0;

      // --- les objets de la manche 2, dessinés selon leur état
      function renderProps() {
        props.teddy.innerHTML = state.teddy === 'fallen'
          ? '<g transform="translate(262 296) rotate(-80)">' + teddyMarkup() + '</g><rect x="236" y="266" width="44" height="34" fill="transparent"/>'
          : '<g transform="translate(266 252)">' + teddyMarkup() + '</g><rect x="248" y="214" width="36" height="40" fill="transparent"/>';
        const slipperX = state.slippers === 'moved' ? 250 : 232;
        props.slippers.innerHTML = '<ellipse cx="' + slipperX + '" cy="338" rx="9" ry="5" fill="#b8342f"/><ellipse cx="' + (slipperX + 20) + '" cy="340" rx="9" ry="5" fill="#b8342f"/>' +
          '<circle cx="' + (slipperX - 6) + '" cy="336" r="3" fill="#f1e6d0"/><circle cx="' + (slipperX + 14) + '" cy="338" r="3" fill="#f1e6d0"/>' +
          '<rect x="' + (slipperX - 14) + '" y="326" width="48" height="26" fill="transparent"/>';
        const tilt = state.portrait === 'tilted' ? 9 : 0;
        props.portrait.innerHTML = '<g transform="rotate(' + tilt + ' 176 48)">' + portraitMarkup(158, 26) + '</g><rect x="152" y="20" width="48" height="56" fill="transparent"/>';
        props.candle.innerHTML = nightstandMarkup(186, 300) + candleMarkup(186, 242, 12, true) + '<rect x="170" y="216" width="32" height="30" fill="transparent"/>';
        props.book.innerHTML = '<path d="M112 340 l26 -4 l4 8 l-26 4 Z" fill="#2f4a6b"/><path d="M112 340 l26 -4" stroke="#efe2c4" stroke-width="2"/><rect x="104" y="328" width="44" height="24" fill="transparent"/>';
        props.vase.innerHTML = '<path d="M196 222 q-6 -10 0 -18 h8 q6 8 0 18 Z" fill="#3a7fd0"/><path d="M200 204 v-14" stroke="#4fae5a" stroke-width="2"/><circle cx="200" cy="188" r="5" fill="#e8609c"/>';
      }

      function teddyMarkup() {
        return '<circle cx="-8" cy="-30" r="5" fill="#a8783a"/><circle cx="8" cy="-30" r="5" fill="#a8783a"/>' +
          '<ellipse cx="0" cy="-10" rx="11" ry="12" fill="#a8783a"/><circle cx="0" cy="-26" r="9" fill="#b8884a"/>' +
          '<ellipse cx="0" cy="-23" rx="4" ry="3" fill="#e8d0a0"/><circle cx="-3" cy="-28" r="1.3" fill="#111"/><circle cx="3" cy="-28" r="1.3" fill="#111"/>' +
          '<path d="M-6 -16 l12 0" stroke="#c0392b" stroke-width="3"/>';
      }

      function setStatus(text) {
        status.textContent = text;
      }

      // Jauge pleine : le Baron grogne, s'arrête, puis on recommence la manche en cours.
      function addMistake(onRestart) {
        Game.playSound('wrong');
        api.shakeScene();
        Game.emote(svg, Number(walker.dataset.x || 150), 150, '😠');
        const isAwake = gauge.add();
        if (isAwake) {
          isBusy = true;
          hold.release();
          const label = sceneLabel(svg, 150, 60, 'Hmmpf… zzz…');
          api.later(() => {
            label.remove();
            gauge.reset();
            onRestart();
          }, 3000);
        }
        return isAwake;
      }

      function moveWalker(x, durationMs) {
        walker.dataset.x = x;
        Game.moveCat(walker, x, 268, durationMs);
      }

      /* --- Manche 1 : les oreillers */

      function startPillows() {
        phase = 'pillows';
        pillowRound = 0;
        hold.element.style.display = 'none';
        moveWalker(150, 0);
        walker.querySelector('.c10-held-clock').style.display = '';
        playPillowRound();
      }

      function pillowMarkup() {
        return '<ellipse cx="0" cy="4" rx="27" ry="6" fill="#000" opacity="0.3"/>' +
          '<path d="M-28 0 Q-30 -22 -20 -24 Q0 -30 20 -24 Q30 -22 28 0 Q0 6 -28 0 Z" fill="#efe8f4" stroke="#bfb4cc" stroke-width="1.5"/>' +
          '<path d="M-14 -14 q14 -6 28 0" stroke="#d8cfe2" stroke-width="1.5" fill="none"/>' +
          '<rect x="-32" y="-32" width="64" height="40" fill="transparent"/>';
      }

      function playPillowRound() {
        isBusy = true;
        setStatus('Manche 1 sur 3 : les oreillers ' + '●'.repeat(pillowRound) + '○'.repeat(DAWN_PILLOW_ROUNDS.length - pillowRound));
        pillowLayer.replaceChildren();
        pillows = DAWN_PILLOW_XS.map(function (x, slot) {
          const element = svgGroup(pillowMarkup(), pillowLayer, 'c10-pillow');
          const pillow = { element, slot };
          Game.place(element, x, DAWN_PILLOW_Y, 0);
          tap(element, () => pickPillow(pillow));
          return pillow;
        });
        clockPillow = Game.randomInt(api.random, 0, 2);
        // l'horloge brille sous son oreiller, le temps de bien la voir
        const glow = svgGroup('<g transform="translate(' + DAWN_PILLOW_XS[clockPillow] + ' ' + (DAWN_PILLOW_Y - 2) + ') scale(0.7)">' + clockMarkup(true) + '</g>', pillowLayer, 'c10-flying');
        pillows[clockPillow].element.style.opacity = '0.25';
        api.later(() => {
          glow.remove();
          pillows[clockPillow].element.style.opacity = '';
        }, 1600);
        const round = DAWN_PILLOW_ROUNDS[pillowRound];
        for (let index = 0; index < round.swaps; index += 1) {
          api.later(() => swapPillows(round.swapMs), 1900 + index * (round.swapMs + 60));
        }
        api.later(() => {
          isBusy = false;
        }, 1900 + round.swaps * (round.swapMs + 60) + 100);
      }

      function swapPillows(durationMs) {
        const first = Game.randomInt(api.random, 0, 2);
        const second = (first + 1 + Game.randomInt(api.random, 0, 1)) % 3;
        for (const pillow of pillows) {
          if (pillow.slot === first) pillow.slot = second;
          else if (pillow.slot === second) pillow.slot = first;
        }
        for (const pillow of pillows) {
          pillow.element.style.transition = 'transform ' + durationMs + 'ms ease-in-out';
          pillow.element.style.transform = 'translate(' + DAWN_PILLOW_XS[pillow.slot] + 'px, ' + DAWN_PILLOW_Y + 'px)';
        }
        Game.playTone(330, 40);
      }

      function pickPillow(pillow) {
        if (isBusy || phase !== 'pillows') return;
        const index = pillows.indexOf(pillow);
        pillow.element.style.transform = 'translate(' + DAWN_PILLOW_XS[pillow.slot] + 'px, ' + (DAWN_PILLOW_Y - 30) + 'px)';
        if (index === clockPillow) {
          isBusy = true;
          Game.playSound('pick');
          svgGroup('<g transform="translate(' + DAWN_PILLOW_XS[pillow.slot] + ' ' + DAWN_PILLOW_Y + ') scale(0.7)">' + clockMarkup(true) + '</g>', pillowLayer, 'c10-flying');
          pillowRound += 1;
          api.later(() => {
            if (pillowRound >= DAWN_PILLOW_ROUNDS.length) startChanges();
            else playPillowRound();
          }, 1300);
          return;
        }
        isBusy = true;
        const isAwake = addMistake(startPillows);
        if (!isAwake) api.later(playPillowRound, 1500);
      }

      /* --- Manche 2 : ce qui a changé dans le noir */

      function startChanges() {
        phase = 'changes';
        pillowLayer.replaceChildren();
        changeRound = 0;
        state = {};
        renderProps();
        moveWalker(110, 1200);
        playChangeRound();
      }

      function playChangeRound() {
        isBusy = true;
        setStatus('Manche 2 sur 3 : le nuage ' + '●'.repeat(changeRound) + '○'.repeat(DAWN_CHANGES.length - changeRound));
        // On laisse regarder la chambre, puis un nuage passe devant la lune.
        api.later(() => {
          darkness.style.transition = 'opacity 0.4s';
          darkness.setAttribute('opacity', '0.92');
        }, 2600);
        api.later(() => {
          changed = DAWN_CHANGES[changeRound];
          if (changed === 'teddy') state.teddy = 'fallen';
          if (changed === 'slippers') state.slippers = 'moved';
          if (changed === 'portrait') state.portrait = 'tilted';
          renderProps();
          moveWalker(changeRound % 2 === 0 ? 210 : 110, 0);
        }, 3200);
        api.later(() => {
          darkness.setAttribute('opacity', '0');
          isBusy = false;
        }, 4000);
      }

      function pickProp(name) {
        if (isBusy || phase !== 'changes') return;
        if (name === changed) {
          isBusy = true;
          Game.playSound('pick');
          Game.emote(svg, 150, 120, '👀');
          changeRound += 1;
          api.later(() => {
            if (changeRound >= DAWN_CHANGES.length) startWalk();
            else playChangeRound();
          }, 1000);
          return;
        }
        isBusy = true;
        const isAwake = addMistake(startChanges);
        if (!isAwake) {
          // On remet la chambre comme avant le nuage, et le même changement se rejoue dans le noir.
          if (changed === 'teddy') state.teddy = '';
          if (changed === 'slippers') state.slippers = '';
          if (changed === 'portrait') state.portrait = '';
          api.later(() => {
            renderProps();
            playChangeRound();
          }, 1000);
        }
      }

      for (const name of Object.keys(props)) {
        tap(props[name], () => pickProp(name));
      }

      /* --- Manche 3 : les ronflements */

      function startWalk() {
        phase = 'walk';
        isBusy = false;
        walkX = DAWN_WALK_START;
        baronX = 200;
        baronDirection = 1;
        moveWalker(baronX, 600);
        Game.moveCat(cat, walkX, 346, 300);
        hold.element.style.display = '';
        setStatus('Manche 3 sur 3 : les ronflements');
        sneak = createSneak({
          random: api.random,
          isHard: true,
          speed: 40,
          noisePerSecond: 2.6,
          isOnRug: () => false,
          onBreath(isSnoring) {
            walker.classList.toggle('c10-snoring', isSnoring);
            if (isSnoring) playSnore();
          },
          onNoise() {},
        });
      }

      function finish() {
        phase = 'done';
        isBusy = true;
        hold.release();
        hold.element.style.display = 'none';
        // L'horloge passe à Scotty, le nounours dans les bras du Baron.
        const arms = walker.querySelector('.c10-held-clock');
        arms.innerHTML = '<g transform="translate(0 40) scale(1.5)">' + teddyMarkup() + '</g>';
        props.teddy.style.display = 'none';
        const clock = drawClock(svg, walkX + 10, 330, 0.9, true);
        Game.playSound('pick');
        setStatus('L’horloge est à toi !');
        for (let index = 0; index < 6; index += 1) {
          api.later(() => Game.playTone(index % 2 === 0 ? 1046 : 784, 300), 600 + index * 380);
        }
        api.later(() => {
          dawnSky.style.transition = 'opacity 2.5s';
          dawnSky.style.opacity = '1';
          backdrop.style.transition = 'filter 2.5s';
          backdrop.style.filter = 'brightness(1.5) sepia(0.3)';
          moveWalker(92, 2200);
          Game.emote(svg, 244, 60, '☀️');
        }, 900);
        api.later(() => {
          clock.classList.add('c10-bump');
          Game.emote(svg, walkX, 280, '✨');
        }, 2800);
        api.later(() => api.solve(), 4200);
      }

      api.onFrame(elapsed => {
        if (phase !== 'walk' || sneak === null) return;
        // le Baron somnambule marche de long en large
        baronX += baronDirection * 11 * elapsed;
        if (baronX > 236) baronDirection = -1;
        if (baronX < 150) baronDirection = 1;
        walker.dataset.x = baronX;
        Game.moveCat(walker, baronX, 268, 0);
        if (isBusy) {
          sneak.step(elapsed, false, walkX);
          return;
        }
        const moved = sneak.step(elapsed, hold.isHolding(), walkX);
        walkX += moved;
        Game.moveCat(cat, walkX, 346, 0);
        if (sneak.wake() >= 1) {
          // Un pas de trop : le Baron se tourne vers le bruit, Scotty recule d'un bond.
          sneak.resetWake();
          hold.release();
          walkX = Math.max(DAWN_WALK_START, walkX - 70);
          Game.moveCat(cat, walkX, 346, 300);
          addMistake(startWalk);
          return;
        }
        if (Math.abs(walkX - baronX) < 14) finish();
      });

      tap(lumignon, () => Game.wiggle(lumignon, true));
      renderProps();
      // On commence par une seconde de calme, le temps de voir le Baron somnambule.
      api.later(startPillows, 900);

      return {
        showHint(level) {
          if (level !== 2) return;
          if (phase === 'pillows' && !isBusy) pillows[clockPillow].element.classList.add('hinted');
          if (phase === 'changes' && !isBusy) props[changed].classList.add('hinted');
          if (phase === 'walk') hold.element.classList.add('hinted');
        },
      };
    },
  };

  Game.addRooms('chateau', 'c10', [
    curtainsRoom,
    snoreRoom,
    floorRoom,
    solitaireRoom,
    musicRoom,
    pillowRoom,
    nestRoom,
    handsRoom,
    springRoom,
    dawnRoom,
  ]);
})();
