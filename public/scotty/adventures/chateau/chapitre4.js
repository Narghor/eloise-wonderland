'use strict';

/* Aventure 1, chapitre 4 : la serre.
   Même format de salle que chapitre1.js. Lumignon, une luciole, rejoint Scotty et Pépite en salle 1.
   Nouveautés : tuyaux à pivoter, nénuphars qui coulent, patience (ne rien toucher), barque à diriger,
   pots à pousser, reflet dans l'eau. Boss : Gourmande, la plante carnivore du Baron. */

(function () {
  const svgGroup = Game.svgGroup;

  function tap(element, handler) {
    element.classList.add('tap');
    element.addEventListener('click', handler);
    return element;
  }

  /* ---------- Décor partagé : la serre la nuit ---------- */

  const C4_DEFS =
    '<defs>' +
    '<linearGradient id="c4-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1626"/><stop offset="0.6" stop-color="#15303a"/><stop offset="1" stop-color="#1f4440"/></linearGradient>' +
    '<radialGradient id="c4-lantern-glow"><stop offset="0" stop-color="#ffd27a" stop-opacity="0.5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="c4-firefly-glow"><stop offset="0" stop-color="#fff7a0" stop-opacity="0.95"/><stop offset="0.4" stop-color="#f4e04d" stop-opacity="0.35"/><stop offset="1" stop-color="#f4e04d" stop-opacity="0"/></radialGradient>' +
    '<radialGradient id="c4-moonbeam"><stop offset="0" stop-color="#e8f2ff" stop-opacity="0.75"/><stop offset="1" stop-color="#e8f2ff" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="c4-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7f8f"/><stop offset="1" stop-color="#123c4a"/></linearGradient>' +
    '<linearGradient id="c4-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5aa653"/><stop offset="1" stop-color="#23602e"/></linearGradient>' +
    '<linearGradient id="c4-leaf-dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f6b3a"/><stop offset="1" stop-color="#143c22"/></linearGradient>' +
    '<linearGradient id="c4-clay" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a65a35"/><stop offset="0.45" stop-color="#cf7a4a"/><stop offset="1" stop-color="#8a4528"/></linearGradient>' +
    '<linearGradient id="c4-copper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a068"/><stop offset="0.5" stop-color="#b8733f"/><stop offset="1" stop-color="#7a4522"/></linearGradient>' +
    '<pattern id="c4-terracotta" width="32" height="16" patternUnits="userSpaceOnUse">' +
    '<rect width="32" height="16" fill="#4a2a1e"/>' +
    '<rect x="1" y="1" width="14" height="6.5" rx="1" fill="#9a5a3c"/><rect x="17" y="1" width="14" height="6.5" rx="1" fill="#8e5236"/>' +
    '<rect x="-7" y="9" width="14" height="6" rx="1" fill="#8a4f34"/><rect x="9" y="9" width="14" height="6" rx="1" fill="#a0623f"/><rect x="25" y="9" width="14" height="6" rx="1" fill="#8a4f34"/>' +
    '<path d="M2 1.8 H14 M18 1.8 H30 M10 9.8 H22" stroke="#c98a62" stroke-width="0.7" opacity="0.6"/>' +
    '</pattern>' +
    '<pattern id="c4-moss-stone" width="40" height="40" patternUnits="userSpaceOnUse">' +
    '<rect width="40" height="40" fill="#3d4a44"/>' +
    '<circle cx="8" cy="10" r="5" fill="#475750"/><circle cx="28" cy="26" r="7" fill="#43524b"/><circle cx="30" cy="6" r="3" fill="#4f6158"/>' +
    '<path d="M0 34 q6 -4 12 0 t12 0" stroke="#4f7a46" stroke-width="2" fill="none" opacity="0.7"/>' +
    '</pattern>' +
    '</defs>';

  // Une feuille en amande, de longueur et largeur données, tournée d'un angle (degrés).
  function leafMarkup(x, y, length, width, angle, fill) {
    return '<g transform="translate(' + x + ' ' + y + ') rotate(' + angle + ')">' +
      '<path d="M0 0 Q' + (length * 0.45) + ' ' + (-width) + ' ' + length + ' 0 Q' + (length * 0.45) + ' ' + width + ' 0 0 Z" fill="' + fill + '"/>' +
      '<path d="M2 0 H' + (length * 0.9) + '" stroke="#ffffff" stroke-width="0.8" opacity="0.18"/>' +
      '</g>';
  }

  // Une touffe de feuilles qui partent d'un même point.
  function bushMarkup(random, x, y, size, fill) {
    let markup = '';
    const count = 6 + Math.floor(random() * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = -170 + (160 / (count - 1)) * i + (random() * 14 - 7);
      markup += leafMarkup(x, y, size * (0.7 + random() * 0.5), size * 0.22, angle, fill);
    }
    return markup;
  }

  function lanternMarkup(x, y) {
    return '<path d="M' + x + ' -600 V' + (y - 12) + '" stroke="#2a2a30" stroke-width="1"/>' +
      '<circle class="glow-pulse" cx="' + x + '" cy="' + y + '" r="46" fill="url(#c4-lantern-glow)"/>' +
      '<path d="M' + (x - 7) + ' ' + (y - 10) + ' h14 l-2 -4 h-10 Z" fill="#2a2a30"/>' +
      '<rect x="' + (x - 6) + '" y="' + (y - 10) + '" width="12" height="16" rx="2" fill="#ffd98a" stroke="#2a2a30" stroke-width="1.5"/>' +
      '<path class="flicker" d="M' + x + ' ' + (y + 2) + ' q-3 -4 0 -8 q3 4 0 8 Z" fill="#fff4c8"/>' +
      '<path d="M' + (x - 7) + ' ' + (y + 6) + ' h14 l-2 3 h-10 Z" fill="#2a2a30"/>';
  }

  // Panier de fleurs suspendu à une chaîne, avec des feuilles qui retombent.
  function basketMarkup(random, x, y) {
    let markup = '<path d="M' + x + ' -600 V' + (y - 14) + ' M' + x + ' ' + (y - 14) + ' L' + (x - 16) + ' ' + y + ' M' + x + ' ' + (y - 14) + ' L' + (x + 16) + ' ' + y + '" stroke="#3a3a40" stroke-width="1"/>';
    for (let i = 0; i < 5; i += 1) {
      const startX = x - 14 + i * 7;
      const length = 18 + random() * 22;
      markup += '<path d="M' + startX + ' ' + (y + 4) + ' q' + (random() * 8 - 4).toFixed(1) + ' ' + (length / 2).toFixed(1) + ' ' + (random() * 6 - 3).toFixed(1) + ' ' + length.toFixed(1) + '" stroke="#3f8a45" stroke-width="1.6" fill="none"/>';
      markup += leafMarkup(startX, y + length * 0.6, 7, 3, 60 + i * 15, '#4f9a4a');
      markup += '<circle cx="' + startX + '" cy="' + (y + 4 + length).toFixed(1) + '" r="2.2" fill="' + (i % 2 === 0 ? '#f2a0c0' : '#ffffff') + '"/>';
    }
    markup += bushMarkup(random, x, y + 2, 16, 'url(#c4-leaf)');
    markup += '<path d="M' + (x - 18) + ' ' + y + ' h36 q-2 14 -18 14 q-16 0 -18 -14 Z" fill="url(#c4-clay)" stroke="#6b3a20" stroke-width="1"/>';
    markup += '<circle cx="' + (x - 6) + '" cy="' + (y - 6) + '" r="3" fill="#e86a8a"/><circle cx="' + (x - 6) + '" cy="' + (y - 6) + '" r="1.2" fill="#ffe08a"/>';
    markup += '<circle cx="' + (x + 7) + '" cy="' + (y - 4) + '" r="2.6" fill="#b48ee0"/><circle cx="' + (x + 7) + '" cy="' + (y - 4) + '" r="1" fill="#ffe08a"/>';
    return markup;
  }

  // La serre : verrière de nuit, reflets, plantes en arrière-plan, lanternes, sol en tomettes.
  function drawGreenhouse(svg, random, options) {
    const floorY = options.floorY;
    const moonX = options.moonX || 60;
    let markup = C4_DEFS;
    markup += '<rect x="-300" y="-600" width="900" height="' + (600 + floorY) + '" fill="url(#c4-night)"/>';
    markup += '<circle cx="' + moonX + '" cy="40" r="30" fill="url(#moon-glow)"/><circle cx="' + moonX + '" cy="40" r="11" fill="#e9eed8" opacity="0.8"/>';
    for (let i = 0; i < 14; i += 1) {
      const twinkle = i % 3 === 0 ? ' class="twinkle"' : '';
      markup += '<circle' + twinkle + ' cx="' + (random() * 300).toFixed(1) + '" cy="' + (random() * floorY * 0.45).toFixed(1) + '" r="' + (0.4 + random() * 0.8).toFixed(2) + '" fill="#fff" opacity="0.6"/>';
    }
    // Montants de la verrière et reflets sur les vitres.
    for (let x = -300; x <= 600; x += 50) {
      markup += '<rect x="' + (x - 2) + '" y="-600" width="4" height="' + (600 + floorY) + '" fill="#cfd9d2" opacity="0.22"/>';
    }
    for (let y = floorY - 70; y > -600; y -= 70) {
      markup += '<rect x="-300" y="' + y + '" width="900" height="3" fill="#cfd9d2" opacity="0.16"/>';
    }
    for (let x = -280; x < 600; x += 100) {
      markup += '<path d="M' + x + ' ' + (floorY - 30) + ' L' + (x + 40) + ' ' + (floorY - 130) + '" stroke="#ffffff" stroke-width="6" opacity="0.05"/>';
      markup += '<path d="M' + (x + 14) + ' ' + (floorY - 30) + ' L' + (x + 34) + ' ' + (floorY - 80) + '" stroke="#ffffff" stroke-width="2" opacity="0.07"/>';
    }
    // Plantes du fond, en sombre.
    for (let x = -150; x < 460; x += 38 + random() * 20) {
      markup += bushMarkup(random, x, floorY, 46 + random() * 30, 'url(#c4-leaf-dark)');
    }
    // Lianes qui tombent du haut.
    for (const vineX of options.vines || []) {
      markup += '<path d="M' + vineX + ' -600 Q' + (vineX + 8) + ' 20 ' + vineX + ' 60" stroke="#2f6b3a" stroke-width="2.5" fill="none"/>';
      for (let y = 0; y < 60; y += 12) {
        markup += leafMarkup(vineX + 1, y, 11, 4, (y / 12) % 2 === 0 ? 30 : 150, '#3f8a45');
      }
    }
    for (const basket of options.baskets || []) {
      markup += basketMarkup(random, basket.x, basket.y);
    }
    for (const lantern of options.lanterns || []) {
      markup += lanternMarkup(lantern.x, lantern.y);
    }
    markup += '<rect x="-300" y="' + floorY + '" width="900" height="' + (420 - floorY) + '" fill="url(#c4-terracotta)"/>';
    markup += '<rect x="-300" y="' + floorY + '" width="900" height="4" fill="#2a1a12" opacity="0.6"/>';
    return svgGroup(markup, svg);
  }

  /* ---------- Lumignon, la luciole ---------- */

  const LUMIGNON_MARKUP =
    '<circle class="glow-pulse" cx="0" cy="-7" r="16" fill="url(#c4-firefly-glow)"/>' +
    '<g class="c4-wings">' +
    '<ellipse cx="-3.6" cy="-10.5" rx="4.4" ry="2.4" fill="#ffffff" opacity="0.6" transform="rotate(-35 -3.6 -10.5)"/>' +
    '<ellipse cx="3.6" cy="-10.5" rx="4.4" ry="2.4" fill="#ffffff" opacity="0.6" transform="rotate(35 3.6 -10.5)"/>' +
    '</g>' +
    '<ellipse cx="0" cy="-5.5" rx="3.2" ry="4.4" fill="#f4e04d"/>' +
    '<ellipse cx="0" cy="-4" rx="2" ry="2.4" fill="#fffbd0"/>' +
    '<circle cx="0" cy="-10.6" r="2.5" fill="#5a4a2a"/>' +
    '<circle cx="-0.9" cy="-11" r="0.6" fill="#fff"/><circle cx="0.9" cy="-11" r="0.6" fill="#fff"/>' +
    '<path d="M-1 -12.6 Q-2.5 -16 -4.2 -16.4 M1 -12.6 Q2.5 -16 4.2 -16.4" stroke="#5a4a2a" stroke-width="0.6" fill="none"/>';

  function drawLumignon(parent, x, y, scale) {
    const firefly = svgGroup(LUMIGNON_MARKUP, parent, 'lumignon');
    firefly.dataset.scale = scale || 1;
    Game.moveCat(firefly, x, y, 0);
    return firefly;
  }

  /* ---------- Pavé de flèches, glissement du doigt, compte à rebours ---------- */

  const ARROWS = {
    haut: { dx: 0, dy: -1, symbol: '▲', className: 'up', label: 'vers le haut' },
    bas: { dx: 0, dy: 1, symbol: '▼', className: 'down', label: 'vers le bas' },
    gauche: { dx: -1, dy: 0, symbol: '◀', className: 'left', label: 'vers la gauche' },
    droite: { dx: 1, dy: 0, symbol: '▶', className: 'right', label: 'vers la droite' },
  };
  const ARROW_NAMES = ['haut', 'bas', 'gauche', 'droite'];

  function addArrowPad(api, onMove) {
    const pad = Game.el('div', 'pad');
    const buttons = {};
    for (const name of ARROW_NAMES) {
      const button = Game.el('button', ARROWS[name].className, ARROWS[name].symbol);
      button.setAttribute('aria-label', 'Aller ' + ARROWS[name].label);
      button.addEventListener('click', () => onMove(name));
      buttons[name] = button;
      pad.appendChild(button);
    }
    api.panel.appendChild(pad);
    let swipeStart = null;
    api.scene.addEventListener('pointerdown', event => {
      swipeStart = { x: event.clientX, y: event.clientY };
    });
    api.scene.addEventListener('pointerup', event => {
      if (swipeStart === null) return;
      const dx = event.clientX - swipeStart.x;
      const dy = event.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        onMove(dx > 0 ? 'droite' : 'gauche');
      } else {
        onMove(dy > 0 ? 'bas' : 'haut');
      }
    });
    const keys = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite' };
    api.listen(document, 'keydown', event => {
      if (keys[event.key]) {
        event.preventDefault();
        onMove(keys[event.key]);
      }
    });
    return buttons;
  }

  function startCountdown(api, x, y, onStart) {
    const countdown = svgGroup('<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="60" fill="#f2c14e" font-family="Georgia" stroke="#10221c" stroke-width="3" paint-order="stroke"></text>', api.scene);
    const text = countdown.querySelector('text');
    const labels = ['3', '2', '1', 'Go !'];
    labels.forEach((label, index) => {
      api.later(() => {
        text.textContent = label;
      }, 500 + index * 650);
    });
    api.later(() => {
      countdown.remove();
      onStart();
    }, 500 + labels.length * 650);
  }

  /* ------------------------------------------------------------------
     Salle 1 : la toile (astuce, facile)
     ------------------------------------------------------------------ */

  const webRoom = {
    id: 'c4-toile',
    goal: 'Délivre la luciole en touchant la toile. Chasse d’abord l’araignée : fouille la serre, certaines choses se font glisser.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Les araignées détestent être mouillées. Et de l’eau, il y en a partout dans cette serre.',
      'Écarte la grande feuille en bas à gauche : la vanne de l’arrosage est cachée derrière. Ouvre-la, puis délivre la luciole.',
    ],
    victory: 'Lumignon s’ébroue, tout pimpant : « Mon héros ! » Il se pose sur le chapeau de Scotty, à côté de Pépite. Ce chapeau devient très fréquenté.',
    build(api) {
      const svg = api.scene;
      drawGreenhouse(svg, api.random, { floorY: 300, vines: [30, 270], lanterns: [{ x: 120, y: 40 }], baskets: [{ x: 200, y: -70 }] });
      // Tuyau d'arrosage le long du montant, avec son arroseur au-dessus de la toile.
      svgGroup(
        '<path d="M28 300 V256 H62 V60 H200" stroke="url(#c4-copper)" stroke-width="5" fill="none" stroke-linejoin="round"/>' +
        '<circle cx="200" cy="60" r="5" fill="#8a5a34"/><rect x="196" y="62" width="8" height="5" fill="#6b4226"/>', svg);
      const spray = svgGroup(
        '<path d="M200 68 Q214 86 226 106 M200 68 Q232 82 252 92 M200 68 Q222 96 236 124 M200 68 Q190 92 196 112" stroke="#9fd8f0" stroke-width="2" stroke-dasharray="3 5" fill="none"/>', svg, 'c4-spray');
      // La toile, tendue entre le montant et une plante.
      let web = '';
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8;
        web += '<path d="M224 116 L' + (224 + Math.cos(angle) * 52).toFixed(1) + ' ' + (116 + Math.sin(angle) * 46).toFixed(1) + '" stroke="#e8eef2" stroke-width="0.7"/>';
      }
      for (let radius = 10; radius <= 46; radius += 9) {
        web += '<ellipse cx="224" cy="116" rx="' + (radius * 1.13).toFixed(1) + '" ry="' + radius + '" fill="none" stroke="#e8eef2" stroke-width="0.6"/>';
      }
      const webGroup = svgGroup('<g class="c4-web-threads" opacity="0.75">' + web + '</g>' +
        '<g class="c4-web-drops"><circle cx="210" cy="128" r="1.6" fill="#bfe8ff"/><circle cx="240" cy="108" r="1.4" fill="#bfe8ff"/><circle cx="230" cy="140" r="1.8" fill="#bfe8ff"/><circle cx="200" cy="104" r="1.3" fill="#bfe8ff"/></g>', svg, 'c4-web');
      const firefly = drawLumignon(svg, 226, 128, 1.3);
      const spider = svgGroup(
        '<path d="M258 72 V82" stroke="#e8eef2" stroke-width="0.6"/>' +
        '<g class="c4-spider-body">' +
        '<path d="M250 86 l-9 -6 M250 90 l-10 0 M250 94 l-9 6 M266 86 l9 -6 M266 90 l10 0 M266 94 l9 6" stroke="#2a1f2e" stroke-width="1.6" fill="none"/>' +
        '<ellipse cx="258" cy="92" rx="9" ry="8" fill="#3a2a40"/>' +
        '<circle cx="258" cy="83" r="5" fill="#4a3650"/>' +
        '<path d="M255 83 q1.5 1 3 0 M259 83 q1.5 1 3 0" stroke="#d9c6e6" stroke-width="0.8" fill="none"/>' +
        '<text class="zzz" x="268" y="76" fill="#c9c6e0" font-size="9" font-family="Georgia">z z</text>' +
        '</g>', svg, 'c4-spider');
      // Flaque où Scotty adore sauter.
      const puddle = svgGroup('<ellipse cx="170" cy="330" rx="46" ry="9" fill="#2f6f86" opacity="0.85"/><ellipse cx="160" cy="328" rx="18" ry="3" fill="#bfe8ff" opacity="0.35"/><ellipse class="ripple" cx="182" cy="331" rx="10" ry="2" fill="none" stroke="#bfe8ff" stroke-width="0.8" opacity="0.6"/>', svg);
      const valve = svgGroup('<rect x="22" y="268" width="12" height="8" fill="#6b4226"/><circle cx="28" cy="262" r="10" fill="#c0392b" stroke="#7a1f1b" stroke-width="1.5"/><path d="M20 262 H36 M28 254 V270" stroke="#7a1f1b" stroke-width="2"/>', svg, 'c4-valve');
      // Pot de fleurs du premier plan.
      svgGroup(
        '<ellipse cx="260" cy="346" rx="22" ry="4" fill="#000" opacity="0.3"/>' +
        '<path d="M242 316 h36 l-5 30 h-26 Z" fill="url(#c4-clay)"/><rect x="240" y="312" width="40" height="7" rx="2" fill="#b86a40"/>' +
        bushMarkup(api.random, 260, 314, 22, 'url(#c4-leaf)') +
        '<circle cx="252" cy="296" r="5" fill="#e86a8a"/><circle cx="252" cy="296" r="2" fill="#ffe08a"/><circle cx="270" cy="300" r="4" fill="#f2a0c0"/><circle cx="270" cy="300" r="1.6" fill="#ffe08a"/>', svg);
      const cat = Game.drawCat(svg, 110, 342, 0.95);
      Game.drawMouse(svg, 140, 344, 1);
      const bigLeaf = svgGroup(
        leafMarkup(-10, 300, 80, 26, -40, 'url(#c4-leaf)') +
        leafMarkup(-4, 304, 70, 22, -75, '#3f8a45') +
        leafMarkup(0, 306, 64, 20, -10, '#4f9a4a'), svg, 'c4-big-leaf');

      let isLeafMoved = false;
      let isSpiderGone = false;
      let isWatering = false;

      Game.makeDraggable(svg, bigLeaf, {
        onDrop(point, offset) {
          if (Math.abs(offset.x) + Math.abs(offset.y) > 30) isLeafMoved = true;
          return true;
        },
        onTap() {
          // La feuille frémit : elle n'est pas fixée, on peut l'écarter en la glissant.
          Game.wiggle(bigLeaf, true);
        },
      });

      tap(valve, () => {
        if (isWatering) return;
        isWatering = true;
        valve.classList.add('turned');
        spray.classList.add('on');
        Game.emote(svg, 200, 50, '💦');
        api.later(() => {
          spider.classList.add('fleeing');
          webGroup.classList.add('wet');
          Game.emote(svg, 258, 70, '❗');
        }, 1100);
        api.later(() => {
          isSpiderGone = true;
          spray.classList.remove('on');
        }, 2600);
      });
      // L'araignée dort profondément : l'épée n'y fait rien, il faudra autre chose.
      tap(spider, () => Game.emote(svg, 268, 70, '💤'));
      tap(puddle, () => {
        Game.moveCat(cat, 170, 334, 300);
        api.later(() => Game.moveCat(cat, 110, 342, 400), 700);
        Game.playTone(780, 120);
        Game.emote(svg, 170, 318, '💦');
      });
      function freeFirefly() {
        if (api.isSolved()) return;
        if (!isSpiderGone) {
          // La toile ne cède pas, et l'araignée au-dessus montre qui la garde.
          Game.wiggle(firefly);
          Game.emote(svg, 258, 70, '❗');
          return;
        }
        webGroup.classList.add('torn');
        Game.moveCat(firefly, 118, 268, 1200);
        api.solve();
      }
      tap(firefly, freeFirefly);
      tap(webGroup, freeFirefly);

      return {
        showHint(level) {
          if (level !== 2) return;
          if (!isLeafMoved && !isWatering) bigLeaf.classList.add('hinted');
          else if (!isWatering) valve.classList.add('hinted');
          else firefly.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : les tuyaux (logique, moyen)
     ------------------------------------------------------------------ */

  // Ouvertures d'un tuyau : haut 1, droite 2, bas 4, gauche 8. Un quart de tour décale d'un cran.
  const NORTH = 1;
  const EAST = 2;
  const SOUTH = 4;
  const WEST = 8;
  const PIPE_SHAPES = { straight: NORTH | SOUTH, corner: NORTH | EAST, tee: NORTH | EAST | SOUTH };
  const PIPE_STEPS = [
    { bit: NORTH, dx: 0, dy: -1, opposite: SOUTH },
    { bit: EAST, dx: 1, dy: 0, opposite: WEST },
    { bit: SOUTH, dx: 0, dy: 1, opposite: NORTH },
    { bit: WEST, dx: -1, dy: 0, opposite: EAST },
  ];

  function rotateOpenings(openings, turns) {
    let result = openings;
    const quarterTurns = ((turns % 4) + 4) % 4;
    for (let i = 0; i < quarterTurns; i += 1) {
      result = ((result << 1) | (result >> 3)) & 15;
    }
    return result;
  }

  // Chemin au hasard de la case en haut à gauche à la case en bas à droite, sans repasser deux fois.
  function randomPipePath(random, size) {
    const last = size * size - 1;
    while (true) {
      const path = [0];
      const visited = new Set([0]);
      let isFound = false;
      function explore(cell) {
        if (cell === last) {
          isFound = true;
          return;
        }
        const steps = Game.shuffle(random, PIPE_STEPS);
        for (const step of steps) {
          const x = (cell % size) + step.dx;
          const y = Math.floor(cell / size) + step.dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          const next = y * size + x;
          if (visited.has(next)) continue;
          visited.add(next);
          path.push(next);
          explore(next);
          if (isFound) return;
          path.pop();
        }
      }
      explore(0);
      if (path.length >= 13) return path;
    }
  }

  function stepBetween(from, to, size) {
    const dx = (to % size) - (from % size);
    const dy = Math.floor(to / size) - Math.floor(from / size);
    return PIPE_STEPS.find(step => step.dx === dx && step.dy === dy).bit;
  }

  // Dessin d'un tuyau centré sur 0,0, avant rotation. L'eau (.pipe-water) n'apparaît que s'il est mouillé.
  function pipeMarkup(shape) {
    const openings = PIPE_SHAPES[shape];
    const arms = {
      [NORTH]: { x: -5.5, y: -24, width: 11, height: 24, waterX: -2.5, waterY: -24, waterWidth: 5, waterHeight: 24 },
      [EAST]: { x: 0, y: -5.5, width: 24, height: 11, waterX: 0, waterY: -2.5, waterWidth: 24, waterHeight: 5 },
      [SOUTH]: { x: -5.5, y: 0, width: 11, height: 24, waterX: -2.5, waterY: 0, waterWidth: 5, waterHeight: 24 },
      [WEST]: { x: -24, y: -5.5, width: 24, height: 11, waterX: -24, waterY: -2.5, waterWidth: 24, waterHeight: 5 },
    };
    let copper = '';
    let water = '';
    for (const step of PIPE_STEPS) {
      if ((openings & step.bit) === 0) continue;
      const arm = arms[step.bit];
      copper += '<rect x="' + arm.x + '" y="' + arm.y + '" width="' + arm.width + '" height="' + arm.height + '" fill="url(#c4-copper)"/>';
      water += '<rect x="' + arm.waterX + '" y="' + arm.waterY + '" width="' + arm.waterWidth + '" height="' + arm.waterHeight + '" fill="#6fd0f0"/>';
    }
    return copper + '<circle r="8" fill="#b8733f" stroke="#7a4522" stroke-width="1.5"/><circle r="3" fill="#7a4522"/>' +
      '<g class="pipe-water">' + water + '<circle r="4.5" fill="#6fd0f0"/></g>';
  }

  function pipeTileMarkup(shape, x, y) {
    return '<rect x="' + (x - 21) + '" y="' + (y - 21) + '" width="42" height="42" rx="5" fill="#33413a" stroke="#1f2a24" stroke-width="1"/>' +
      '<rect x="' + (x - 19) + '" y="' + (y - 19) + '" width="38" height="3" rx="1.5" fill="#ffffff" opacity="0.06"/>' +
      '<g class="pipe-turn" style="transform-origin: ' + x + 'px ' + y + 'px"><g transform="translate(' + x + ' ' + y + ')">' + pipeMarkup(shape) + '</g></g>';
  }

  const pipeRoom = {
    id: 'c4-tuyaux',
    goal: 'Amène l’eau de la tête de lion à la fontaine. Touche un tuyau pour le tourner : l’eau bleue montre jusqu’où elle arrive.',
    type: 'logique',
    difficulty: 2,
    hints: [
      'Touche un tuyau pour le faire pivoter. L’eau sort de la gueule du lion, en haut à gauche, et doit atteindre la fontaine, en bas à droite.',
      'Avance depuis la source, tuyau par tuyau : l’eau bleue montre jusqu’où elle arrive déjà. Le tuyau qui brille n’est pas encore bien tourné.',
    ],
    victory: 'L’eau jaillit dans la fontaine. Scotty y plonge les deux pattes avant, aux anges : « Le bonheur tient à peu de choses. »',
    build(api) {
      const svg = api.scene;
      const SIZE = 5;
      const CELL = 46;
      const OFFSET_X = 35;
      const OFFSET_Y = 58;
      drawGreenhouse(svg, api.random, { floorY: 312, lanterns: [{ x: 250, y: 22 }], baskets: [{ x: 90, y: -40 }, { x: 200, y: -110 }] });
      const sourceY = OFFSET_Y + CELL / 2;
      svgGroup(
        '<rect x="' + (OFFSET_X - 8) + '" y="' + (OFFSET_Y - 8) + '" width="' + (SIZE * CELL + 16) + '" height="' + (SIZE * CELL + 16) + '" rx="8" fill="url(#c4-moss-stone)" stroke="#26302b" stroke-width="2"/>' +
        // Tête de lion qui crache l'eau, à gauche de la première case.
        '<circle cx="14" cy="' + sourceY + '" r="18" fill="#7a7f75" stroke="#4a4f45" stroke-width="2"/>' +
        '<circle cx="14" cy="' + sourceY + '" r="12" fill="#a5aa9f"/>' +
        '<path d="M2 ' + (sourceY - 12) + ' q-6 12 0 24 M26 ' + (sourceY - 12) + ' q6 12 0 24" stroke="#5a5f55" stroke-width="2" fill="none"/>' +
        '<circle cx="10" cy="' + (sourceY - 4) + '" r="1.8" fill="#3a3a3a"/><circle cx="18" cy="' + (sourceY - 4) + '" r="1.8" fill="#3a3a3a"/>' +
        '<ellipse cx="14" cy="' + (sourceY + 5) + '" rx="5" ry="3" fill="#2a2a2a"/>' +
        '<rect x="20" y="' + (sourceY - 5.5) + '" width="15" height="11" fill="#6fd0f0"/>', svg);
      // Fontaine à sec, en bas à droite.
      const fountainY = OFFSET_Y + (SIZE - 1) * CELL + CELL / 2;
      const fountainX = OFFSET_X + SIZE * CELL + 4;
      const fountain = svgGroup(
        '<rect x="' + (OFFSET_X + SIZE * CELL) + '" y="' + (fountainY - 5.5) + '" width="10" height="11" fill="url(#c4-copper)"/>' +
        '<ellipse cx="' + (fountainX - 18) + '" cy="' + (fountainY + 52) + '" rx="34" ry="5" fill="#000" opacity="0.3"/>' +
        '<path d="M' + (fountainX - 46) + ' ' + (fountainY + 22) + ' h56 l-6 28 h-44 Z" fill="#9aa196" stroke="#5a5f55" stroke-width="1.5"/>' +
        '<path d="M' + (fountainX - 9) + ' ' + (fountainY + 5) + ' V' + (fountainY + 22) + '" stroke="#9aa196" stroke-width="6"/>' +
        '<ellipse class="fountain-water" cx="' + (fountainX - 18) + '" cy="' + (fountainY + 24) + '" rx="26" ry="4" fill="#6fd0f0"/>' +
        '<path class="fountain-jet" d="M' + (fountainX - 18) + ' ' + (fountainY + 20) + ' q-10 -26 -16 -4 M' + (fountainX - 18) + ' ' + (fountainY + 20) + ' q10 -26 16 -4" stroke="#9fe0f8" stroke-width="2.5" fill="none"/>', svg, 'c4-fountain');
      const cat = Game.drawCat(svg, 56, 344, 0.8);
      drawLumignon(svg, 96, 322, 1);

      // Plateau : un chemin garanti, des tuyaux au hasard ailleurs, puis tout est tourné au hasard.
      const path = randomPipePath(api.random, SIZE);
      const needed = new Map();
      path.forEach((cell, index) => {
        const before = index === 0 ? WEST : stepBetween(cell, path[index - 1], SIZE);
        const after = index === path.length - 1 ? EAST : stepBetween(cell, path[index + 1], SIZE);
        needed.set(cell, before | after);
      });
      const tiles = [];
      for (let cell = 0; cell < SIZE * SIZE; cell += 1) {
        let shape;
        if (needed.has(cell)) {
          const openings = needed.get(cell);
          const isStraight = openings === (NORTH | SOUTH) || openings === (EAST | WEST);
          shape = isStraight ? 'straight' : 'corner';
        } else {
          const roll = api.random();
          if (roll < 0.35) shape = 'straight';
          else if (roll < 0.8) shape = 'corner';
          else shape = 'tee';
        }
        const x = OFFSET_X + (cell % SIZE) * CELL + CELL / 2;
        const y = OFFSET_Y + Math.floor(cell / SIZE) * CELL + CELL / 2;
        const group = svgGroup(pipeTileMarkup(shape, x, y), svg, 'pipe-tile');
        tiles.push({ shape, turns: Game.randomInt(api.random, 0, 3), group, turn: group.querySelector('.pipe-turn') });
      }

      function openingsOf(cell) {
        return rotateOpenings(PIPE_SHAPES[tiles[cell].shape], tiles[cell].turns);
      }

      // Cases que l'eau atteint en partant de la source.
      function wetCells() {
        const wet = new Set();
        if ((openingsOf(0) & WEST) === 0) return wet;
        const queue = [0];
        wet.add(0);
        for (let index = 0; index < queue.length; index += 1) {
          const cell = queue[index];
          for (const step of PIPE_STEPS) {
            if ((openingsOf(cell) & step.bit) === 0) continue;
            const x = (cell % SIZE) + step.dx;
            const y = Math.floor(cell / SIZE) + step.dy;
            if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
            const next = y * SIZE + x;
            if (wet.has(next) || (openingsOf(next) & step.opposite) === 0) continue;
            wet.add(next);
            queue.push(next);
          }
        }
        return wet;
      }

      function isFlowing(wet) {
        const last = SIZE * SIZE - 1;
        return wet.has(last) && (openingsOf(last) & EAST) !== 0;
      }

      while (isFlowing(wetCells())) {
        tiles[path[1]].turns += 1;
      }

      function render() {
        const wet = wetCells();
        tiles.forEach((tile, cell) => {
          tile.turn.style.transform = 'rotate(' + (tile.turns * 90) + 'deg)';
          tile.group.classList.toggle('wet', wet.has(cell));
        });
        return wet;
      }

      for (const tile of tiles) {
        tap(tile.group, () => {
          if (api.isSolved()) return;
          api.clearHints();
          tile.turns += 1;
          Game.playTone(420, 50);
          const wet = render();
          if (isFlowing(wet)) {
            fountain.classList.add('flowing');
            Game.moveCat(cat, 236, 340, 900);
            api.solve();
          }
        });
      }
      render();

      return {
        showHint(level) {
          if (level !== 2) return;
          for (const cell of path) {
            if (openingsOf(cell) !== needed.get(cell)) {
              tiles[cell].group.classList.add('hinted');
              return;
            }
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : les gouttes (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  const DROPS_GOAL = 20;
  const MAX_MISSED_DROPS = 6;

  const dropsRoom = {
    id: 'c4-gouttes',
    goal: 'Attrape 20 gouttes bleues avant d’en rater 6. Glisse le doigt pour déplacer Scotty ; les vertes t’en retirent 3.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Déplace Scotty en glissant le doigt (ou la souris, ou les flèches du clavier). Six gouttes d’eau ratées, et on recommence.',
      'Une goutte verte fait perdre trois gouttes : écarte-toi franchement. Reste plutôt vers le milieu pour aller vite des deux côtés.',
    ],
    victory: 'Vingt gouttes plus tard, Scotty a le ventre tout rond et les moustaches qui dégoulinent. « Une pluie d’intérieur, quelle merveilleuse invention. »',
    build(api) {
      const svg = api.scene;
      const CATCH_Y = 300;
      const FLOOR_Y = 338;
      drawGreenhouse(svg, api.random, { floorY: 318, lanterns: [{ x: 40, y: 120 }, { x: 260, y: 120 }] });
      // Verrière fêlée, d'où tombe la pluie.
      svgGroup(
        '<path d="M-300 50 H600" stroke="#cfd9d2" stroke-width="4" opacity="0.5"/>' +
        '<path d="M60 50 l8 -14 l-4 -10 M150 50 l-6 -12 l7 -9 l-3 -8 M232 50 l5 -16 l-6 -8" stroke="#e8f2ff" stroke-width="1" fill="none" opacity="0.6"/>' +
        '<path d="M30 52 q4 6 0 10 M110 52 q4 6 0 10 M190 52 q4 6 0 10 M270 52 q4 6 0 10" stroke="#9fd8f0" stroke-width="2" fill="none" opacity="0.7"/>', svg);
      for (const x of [26, 274]) {
        svgGroup('<ellipse cx="' + x + '" cy="346" rx="20" ry="4" fill="#000" opacity="0.3"/><path d="M' + (x - 16) + ' 318 h32 l-5 28 h-22 Z" fill="url(#c4-clay)"/><rect x="' + (x - 18) + '" y="314" width="36" height="6" rx="2" fill="#b86a40"/>' + bushMarkup(api.random, x, 316, 24, 'url(#c4-leaf)'), svg);
      }
      const dropsLayer = svgGroup('', svg);
      const cat = Game.drawCat(svg, 150, 346, 0.95);
      const status = Game.el('div', 'duel-status');
      api.panel.appendChild(status);

      let catX = 150;
      let targetX = 150;
      let caught = 0;
      let missed = 0;
      let isRunning = false;
      let spawnTimer = 0;
      const drops = [];

      function updateStatus() {
        status.textContent = 'Gouttes : ' + caught + ' / ' + DROPS_GOAL + '   Ratées : ' + missed + ' / ' + MAX_MISSED_DROPS;
      }

      // À la souris, Scotty suit le pointeur ; au doigt, seulement quand le doigt touche l'écran.
      function followPointer(event) {
        const isHoveringFinger = event.type === 'pointermove' && event.pointerType !== 'mouse' && event.buttons === 0;
        if (isHoveringFinger) return;
        targetX = Math.max(24, Math.min(276, Game.toSvgPoint(svg, event).x));
      }
      svg.addEventListener('pointerdown', followPointer);
      svg.addEventListener('pointermove', followPointer);
      api.listen(document, 'keydown', event => {
        if (event.key === 'ArrowLeft') targetX = Math.max(24, targetX - 40);
        if (event.key === 'ArrowRight') targetX = Math.min(276, targetX + 40);
      });

      function spawnDrop() {
        const isFertilizer = api.random() < 0.2;
        const x = 24 + api.random() * 252;
        const element = svgGroup(
          '<path d="M0 -9 Q6 0 0 4 Q-6 0 0 -9 Z" fill="' + (isFertilizer ? '#7fc23a' : '#7fd4f4') + '" stroke="' + (isFertilizer ? '#3d6a18' : '#2f7f9f') + '" stroke-width="0.8"/>' +
          '<ellipse cx="-1.6" cy="-2" rx="1" ry="2" fill="#fff" opacity="0.7"/>', dropsLayer, isFertilizer ? 'c4-drop fertilizer' : 'c4-drop');
        drops.push({ x, y: 52, isFertilizer, element, speed: 110 + caught * 5 + api.random() * 30 });
      }

      function splash(x, color) {
        const ring = svgGroup('<ellipse cx="' + x + '" cy="' + FLOOR_Y + '" rx="4" ry="1.5" fill="none" stroke="' + color + '" stroke-width="1.2" class="c4-splash"/>', dropsLayer);
        api.later(() => ring.remove(), 500);
      }

      api.onFrame(elapsed => {
        const step = 420 * elapsed;
        catX += Math.max(-step, Math.min(step, targetX - catX));
        Game.moveCat(cat, catX, 346, 0);
        if (!isRunning || api.isSolved()) return;
        spawnTimer -= elapsed;
        if (spawnTimer <= 0) {
          spawnDrop();
          spawnTimer = Math.max(0.42, 0.95 - caught * 0.025) + api.random() * 0.25;
        }
        for (let index = drops.length - 1; index >= 0; index -= 1) {
          const drop = drops[index];
          const previousY = drop.y;
          drop.y += drop.speed * elapsed;
          drop.element.setAttribute('transform', 'translate(' + drop.x.toFixed(1) + ' ' + drop.y.toFixed(1) + ')');
          const isAtMouth = previousY < CATCH_Y && drop.y >= CATCH_Y && Math.abs(drop.x - catX) < 24;
          if (isAtMouth) {
            drops.splice(index, 1);
            drop.element.remove();
            if (drop.isFertilizer) {
              caught = Math.max(0, caught - 3);
              api.shakeScene();
              Game.emote(svg, catX, 290, '🤢');
            } else {
              caught += 1;
              Game.playTone(880 + caught * 15, 70);
            }
            updateStatus();
            if (caught >= DROPS_GOAL) {
              isRunning = false;
              for (const other of drops) {
                other.element.remove();
              }
              drops.length = 0;
              api.solve();
              return;
            }
            continue;
          }
          if (drop.y >= FLOOR_Y) {
            drops.splice(index, 1);
            drop.element.remove();
            splash(drop.x, drop.isFertilizer ? '#7fc23a' : '#bfe8ff');
            if (!drop.isFertilizer) {
              missed += 1;
              if (missed >= MAX_MISSED_DROPS) {
                api.shakeScene();
                api.toast('Six gouttes perdues ! Scotty s’essuie les moustaches et recommence.');
                caught = 0;
                missed = 0;
              }
              updateStatus();
            }
          }
        }
      });

      updateStatus();
      startCountdown(api, 150, 190, () => {
        isRunning = true;
      });
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : les nénuphars qui coulent (logique, difficile) : nouvelle notion
     ------------------------------------------------------------------ */

  // S : départ de Scotty, o : nénuphar. Une seule façon de tous les faire couler (vérifié par ordinateur).
  const LILY_MAP = [
    '.o.o.o',
    'oo.o..',
    'o.o...',
    '.ooo..',
    '..o.o.',
    'S..o..',
  ];
  const LILY_SIZE = 6;

  // Le nénuphar le plus proche dans une direction, ou -1.
  function nextLily(pads, from, step) {
    let x = from % LILY_SIZE;
    let y = Math.floor(from / LILY_SIZE);
    while (true) {
      x += step.dx;
      y += step.dy;
      if (x < 0 || y < 0 || x >= LILY_SIZE || y >= LILY_SIZE) return -1;
      const cell = y * LILY_SIZE + x;
      if (pads.has(cell)) return cell;
    }
  }

  // Nénuphars atteignables depuis « from », sans compter celui où l'on se tient.
  function lilyTargets(pads, from) {
    const others = new Set(pads);
    others.delete(from);
    const targets = [];
    for (const name of ARROW_NAMES) {
      const cell = nextLily(others, from, ARROWS[name]);
      if (cell >= 0) targets.push(cell);
    }
    return targets;
  }

  // Prochain saut d'une solution complète depuis cette position, ou -1 si c'est perdu.
  function solveLilies(pads, from) {
    if (pads.size === 1) return from;
    for (const target of lilyTargets(pads, from)) {
      const rest = new Set(pads);
      rest.delete(from);
      if (solveLilies(rest, target) >= 0) return target;
    }
    return -1;
  }

  const lilyRoom = {
    id: 'c4-nenuphars',
    goal: 'Fais couler tous les nénuphars. Saute sur le plus proche en haut, en bas, à gauche ou à droite : celui que tu quittes coule.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 330',
    hints: [
      'Scotty saute en ligne droite jusqu’au premier nénuphar dans cette direction, aussi loin soit-il. Celui qu’il quitte coule aussitôt. Il faut tous les faire couler.',
      'Repère les nénuphars qu’on ne peut atteindre que par un seul chemin : ils doivent être visités au bon moment, ou gardés pour la toute fin. Le nénuphar qui brille est le bon prochain saut.',
    ],
    victory: 'Le dernier nénuphar coule sous ses bottes et Scotty bondit sur la berge, sec comme un biscuit. Enfin, presque : il a fait exprès de tremper sa queue.',
    build(api) {
      const svg = api.scene;
      const CELL = 44;
      const OFFSET_X = 18;
      const OFFSET_Y = 34;
      drawGreenhouse(svg, api.random, { floorY: 30, lanterns: [] });
      svgGroup(
        '<rect x="-300" y="22" width="900" height="420" fill="url(#c4-water)"/>' +
        '<path d="M-300 26 Q-150 18 0 26 T300 26 T600 26" stroke="#3d8a6a" stroke-width="10" fill="none"/>' +
        '<g class="ripple"><path d="M20 120 q20 -6 40 0 M200 90 q24 -6 48 0 M120 250 q20 -6 40 0" stroke="#bfe8ff" stroke-width="1" fill="none" opacity="0.4"/></g>' +
        '<g class="ripple slow"><path d="M60 200 q24 -6 48 0 M230 220 q20 -6 40 0 M150 40 q20 -6 40 0" stroke="#bfe8ff" stroke-width="1" fill="none" opacity="0.35"/></g>' +
        '<ellipse cx="150" cy="170" rx="80" ry="46" fill="url(#c4-moonbeam)" opacity="0.25"/>' +
        '<rect x="-300" y="300" width="900" height="60" fill="#3d6a3a"/>' +
        '<path d="M-300 300 Q-150 292 0 300 T300 300 T600 300" stroke="#5a8f4a" stroke-width="6" fill="none"/>', svg);
      // Roseaux et quenouilles sur les bords.
      let reeds = '';
      for (const x of [6, 12, 286, 292, 280]) {
        reeds += '<path d="M' + x + ' 306 Q' + (x + 3) + ' 240 ' + (x - 2) + ' 200" stroke="#4f8a45" stroke-width="2" fill="none"/>' +
          '<rect x="' + (x - 3.5) + '" y="196" width="5" height="16" rx="2.5" fill="#6b4226"/>';
      }
      svgGroup(reeds, svg);

      const startPads = new Set();
      let start = 0;
      for (let row = 0; row < LILY_SIZE; row += 1) {
        for (let col = 0; col < LILY_SIZE; col += 1) {
          const character = LILY_MAP[row][col];
          if (character === 'o' || character === 'S') startPads.add(row * LILY_SIZE + col);
          if (character === 'S') start = row * LILY_SIZE + col;
        }
      }
      function cellCenter(cell) {
        return { x: OFFSET_X + (cell % LILY_SIZE) * CELL + CELL / 2, y: OFFSET_Y + Math.floor(cell / LILY_SIZE) * CELL + CELL / 2 };
      }
      const padElements = new Map();
      for (const cell of startPads) {
        const center = cellCenter(cell);
        const hasFlower = api.random() < 0.35;
        const angle = Math.floor(api.random() * 360);
        const element = svgGroup(
          '<g transform="translate(' + center.x + ' ' + center.y + ')">' +
          '<ellipse cx="1" cy="3" rx="18" ry="11" fill="#0a2a30" opacity="0.45"/>' +
          '<g class="lily-pad"><g transform="rotate(' + angle + ')"><path d="M0 0 L18 -4 A18 18 0 1 0 18 4 Z" fill="#4f9a4a" stroke="#2f6b3a" stroke-width="1.2"/>' +
          '<path d="M0 0 L-12 -6 M0 0 L-12 6 M0 0 L-4 -13 M0 0 L-4 13" stroke="#3f8a45" stroke-width="1"/></g>' +
          (hasFlower ? '<circle cx="-6" cy="-5" r="4.5" fill="#f6c8dc"/><circle cx="-6" cy="-5" r="2" fill="#ffe08a"/>' : '') +
          '</g></g>', svg, 'lily');
        padElements.set(cell, element);
      }
      const cat = Game.drawCat(svg, 0, 0, 0.5);
      drawLumignon(svg, 270, 326, 1);

      let pads = new Set(startPads);
      let current = start;
      let isJumping = false;
      let wrongJumps = 0;
      const history = [];

      function placeCat(durationMs) {
        const center = cellCenter(current);
        Game.moveCat(cat, center.x, center.y + 8, durationMs);
      }

      function refresh() {
        for (const [cell, element] of padElements) {
          element.classList.toggle('sunk', !pads.has(cell));
        }
        stats.textContent = 'Nénuphars restants : ' + (pads.size - 1);
      }

      function jumpTo(cell) {
        if (isJumping || api.isSolved() || cell === current) return;
        if (!lilyTargets(pads, current).includes(cell)) {
          // Le nénuphar hors de portée frétille ; la règle du saut n'est rappelée qu'aux deux premières fois.
          Game.wiggle(padElements.get(cell));
          wrongJumps += 1;
          if (wrongJumps <= 2) api.toast('Scotty ne saute qu’en ligne droite, jusqu’au premier nénuphar dans cette direction.');
          return;
        }
        api.clearHints();
        history.push({ pads: new Set(pads), current });
        pads.delete(current);
        current = cell;
        isJumping = true;
        placeCat(320);
        Game.playTone(520, 60);
        refresh();
        api.later(() => {
          isJumping = false;
          if (pads.size === 1) {
            Game.moveCat(cat, 150, 320, 700);
            padElements.get(current).classList.add('sunk');
            api.solve();
            return;
          }
          if (lilyTargets(pads, current).length === 0) {
            const stuckAt = cellCenter(current);
            Game.emote(svg, stuckAt.x, stuckAt.y - 14, '❓');
            api.toast('Plus aucun nénuphar à portée ! Annule ou recommence.');
          }
        }, 360);
      }

      for (const [cell, element] of padElements) {
        tap(element, () => jumpTo(cell));
      }

      const stats = Game.el('div', 'stats');
      const controls = Game.el('div', 'row');
      const undoButton = Game.el('button', 'button secondary small', 'Annuler');
      const restartButton = Game.el('button', 'button secondary small', 'Recommencer');
      undoButton.addEventListener('click', () => {
        if (isJumping || history.length === 0 || api.isSolved()) return;
        const previous = history.pop();
        pads = previous.pads;
        current = previous.current;
        placeCat(0);
        refresh();
      });
      restartButton.addEventListener('click', () => {
        if (isJumping || api.isSolved()) return;
        pads = new Set(startPads);
        current = start;
        history.length = 0;
        api.clearHints();
        placeCat(0);
        refresh();
      });
      controls.append(undoButton, restartButton);
      api.panel.append(stats, controls);
      placeCat(0);
      refresh();

      return {
        showHint(level) {
          if (level !== 2) return '';
          const next = solveLilies(pads, current);
          if (next < 0 || next === current) {
            restartButton.classList.add('hinted');
            return 'D’ici, impossible de tout faire couler : annule ou recommence.';
          }
          padElements.get(next).classList.add('hinted');
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : le papillon timide (astuce, moyen) : ne rien toucher
     ------------------------------------------------------------------ */

  const CALM_SECONDS_NEEDED = 8;

  const butterflyRoom = {
    id: 'c4-papillon',
    goal: 'Fais poser le papillon sur le nez de Scotty. Il est très timide : à toi de trouver comment l’apprivoiser.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Ce papillon est très timide : plus on s’agite, plus il s’éloigne.',
      'Ne touche plus à rien, ni l’écran ni le clavier, pendant une dizaine de secondes. Il s’approche tout seul.',
    ],
    victory: 'Le papillon se pose sur le bout du nez de Scotty, qui louche de bonheur et ne bouge plus d’un poil. C’est le plus beau jour de sa vie de chat.',
    build(api) {
      const svg = api.scene;
      drawGreenhouse(svg, api.random, { floorY: 290, vines: [40, 250], lanterns: [{ x: 150, y: 30 }], baskets: [{ x: 80, y: -60 }, { x: 226, y: -20 }] });
      // Massif de fleurs.
      let flowers = '<path d="M-300 300 Q0 270 600 300 V420 H-300 Z" fill="#2e5a34"/>';
      const colors = ['#e86a8a', '#f2c14e', '#b48ee0', '#f2a0c0', '#ffffff', '#6ab0e8'];
      for (let i = 0; i < 26; i += 1) {
        const x = -40 + api.random() * 380;
        const y = 290 + api.random() * 40;
        const color = colors[i % colors.length];
        flowers += '<path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + ' v10" stroke="#3f8a45" stroke-width="1.4"/>';
        for (let petal = 0; petal < 5; petal += 1) {
          const angle = (Math.PI * 2 * petal) / 5;
          flowers += '<circle cx="' + (x + Math.cos(angle) * 3.4).toFixed(1) + '" cy="' + (y + Math.sin(angle) * 3.4).toFixed(1) + '" r="2.6" fill="' + color + '"/>';
        }
        flowers += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="1.8" fill="#ffe08a"/>';
      }
      const flowerBed = svgGroup(flowers, svg);
      const cat = Game.drawCat(svg, 150, 340, 1.25);
      Game.drawMouse(svg, 214, 342, 1);
      drawLumignon(svg, 84, 300, 1);
      const butterfly = svgGroup(
        '<g class="c4-butterfly-wings">' +
        '<path d="M0 0 Q-16 -20 -20 -6 Q-22 6 0 2 Z" fill="#3f7fd6" stroke="#1d3a6b" stroke-width="0.8"/>' +
        '<path d="M0 0 Q16 -20 20 -6 Q22 6 0 2 Z" fill="#3f7fd6" stroke="#1d3a6b" stroke-width="0.8"/>' +
        '<path d="M0 2 Q-12 8 -10 16 Q-4 14 0 4 Z" fill="#5aa0f0" stroke="#1d3a6b" stroke-width="0.8"/>' +
        '<path d="M0 2 Q12 8 10 16 Q4 14 0 4 Z" fill="#5aa0f0" stroke="#1d3a6b" stroke-width="0.8"/>' +
        '<circle cx="-12" cy="-8" r="2.4" fill="#ffe08a"/><circle cx="12" cy="-8" r="2.4" fill="#ffe08a"/>' +
        '</g>' +
        '<ellipse cx="0" cy="3" rx="1.6" ry="7" fill="#1d1d26"/>' +
        '<path d="M-0.6 -3 Q-3 -9 -5 -10 M0.6 -3 Q3 -9 5 -10" stroke="#1d1d26" stroke-width="0.6" fill="none"/>', svg, 'c4-butterfly');

      let calmTime = 0;
      let time = 0;
      let isLanding = false;
      let startleCount = 0;
      // Position du papillon, pour faire monter une icône au-dessus de lui quand il sursaute.
      let butterflyX = 150;
      let butterflyY = 130;
      const nose = { x: 150, y: 340 - 30 * 1.25 };

      // Le papillon sursaute là où il est, puis repart au large : le geste du joueur l'a effrayé.
      function startle() {
        if (api.isSolved() || isLanding) return;
        if (calmTime > 1.5 && startleCount < 3) {
          Game.emote(svg, butterflyX, butterflyY - 16, '❗');
        }
        startleCount += 1;
        calmTime = 0;
      }
      api.listen(document, 'pointerdown', startle);
      api.listen(document, 'keydown', startle);
      tap(flowerBed, () => api.toast('Des fleurs qui sentent le miel. Le papillon les adore… quand personne ne bouge.'));
      // Le papillon esquive le doigt.
      tap(butterfly, () => Game.wiggle(butterfly, true));

      api.onFrame(elapsed => {
        if (api.isSolved()) return;
        time += elapsed;
        if (isLanding) return;
        calmTime += elapsed;
        // Plus tout est calme, plus le papillon tourne près de Scotty.
        const calm = Math.min(1, calmTime / CALM_SECONDS_NEEDED);
        const radiusX = 120 - calm * 100;
        const radiusY = 70 - calm * 56;
        const centerY = 130 + calm * (nose.y - 150);
        const x = 150 + Math.sin(time * 1.3) * radiusX;
        const y = centerY + Math.sin(time * 2.1) * radiusY;
        butterflyX = x;
        butterflyY = y;
        butterfly.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
        if (calmTime >= CALM_SECONDS_NEEDED) {
          isLanding = true;
          butterfly.style.transition = 'transform 1.2s ease-in-out';
          butterfly.setAttribute('transform', 'translate(' + nose.x + ' ' + (nose.y - 4) + ')');
          butterfly.classList.add('landed');
          api.later(() => api.solve(), 1400);
        }
      });
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : la barque (téléphone, moyen)
     ------------------------------------------------------------------ */

  const CANAL_LANES = [90, 150, 210];
  const CANAL_ROWS = 20;
  const CANAL_ROW_GAP = 90;
  const CANAL_SPEED = 95;

  const boatRoom = {
    id: 'c4-barque',
    goal: 'Mène la barque au bout du canal, avec moins de 3 chocs. Penche le téléphone, ou garde le doigt là où elle doit aller.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'Penche le téléphone pour diriger la barque. Sans capteur, garde le doigt (ou la souris) appuyé là où tu veux aller.',
      'Regarde loin devant, pas la barque : place-toi dans le passage libre avant que l’obstacle n’arrive.',
    ],
    victory: 'La barque accoste en douceur. Scotty, trempé jusqu’aux moustaches, déclare que c’était la plus belle croisière de sa vie.',
    build(api) {
      const svg = api.scene;
      const BOAT_Y = 290;
      svgGroup(C4_DEFS + '<rect x="-300" y="-600" width="900" height="1000" fill="url(#c4-water)"/>', svg);
      const waterLines = svgGroup('', svg);
      let lines = '';
      for (let y = -640; y < 400; y += 40) {
        lines += '<path d="M70 ' + y + ' q10 -4 20 0 M140 ' + (y + 18) + ' q12 -4 24 0 M200 ' + (y + 8) + ' q10 -4 20 0" stroke="#bfe8ff" stroke-width="1" fill="none" opacity="0.35"/>';
      }
      waterLines.innerHTML = lines;
      // Berges : herbe, bordure de pierre, fleurs et touffes qui défilent.
      svgGroup(
        '<rect x="-300" y="-600" width="355" height="1000" fill="#2e5a34"/><rect x="245" y="-600" width="355" height="1000" fill="#2e5a34"/>' +
        '<rect x="50" y="-600" width="8" height="1000" fill="#7a6a4a"/><rect x="242" y="-600" width="8" height="1000" fill="#7a6a4a"/>' +
        '<rect x="56" y="-600" width="4" height="1000" fill="#000" opacity="0.25"/><rect x="240" y="-600" width="4" height="1000" fill="#000" opacity="0.25"/>', svg);
      const bankDetails = svgGroup('', svg);
      let details = '';
      for (let y = -720; y < 420; y += 60) {
        details += '<circle cx="28" cy="' + y + '" r="4" fill="#e86a8a"/><circle cx="28" cy="' + y + '" r="1.6" fill="#ffe08a"/>' +
          '<path d="M12 ' + (y + 30) + ' q4 -14 8 0 q4 -12 8 0" stroke="#5a9a4a" stroke-width="2" fill="none"/>' +
          '<circle cx="272" cy="' + (y + 20) + '" r="4" fill="#f2c14e"/><circle cx="272" cy="' + (y + 20) + '" r="1.6" fill="#fff"/>' +
          '<path d="M262 ' + (y + 50) + ' q4 -14 8 0 q4 -12 8 0" stroke="#5a9a4a" stroke-width="2" fill="none"/>';
      }
      bankDetails.innerHTML = details;
      const rowsLayer = svgGroup('', svg);

      // Rangées d'obstacles : toujours au moins une voie libre.
      const rows = [];
      for (let index = 0; index < CANAL_ROWS; index += 1) {
        const blockedCount = api.random() < 0.45 ? 2 : 1;
        const lanes = Game.shuffle(api.random, [0, 1, 2]);
        const blocked = lanes.slice(0, blockedCount);
        const free = lanes.slice(blockedCount).sort();
        let markup = '';
        for (const lane of blocked) {
          const x = CANAL_LANES[lane];
          const kind = Game.randomInt(api.random, 0, 2);
          if (kind === 0) {
            markup += '<ellipse cx="' + x + '" cy="4" rx="22" ry="6" fill="#0a2a30" opacity="0.4"/><path d="M' + (x - 20) + ' 2 Q' + (x - 16) + ' -14 ' + x + ' -14 Q' + (x + 18) + ' -12 ' + (x + 20) + ' 2 Z" fill="#7d8478" stroke="#4a5048" stroke-width="1.2"/><path d="M' + (x - 8) + ' -8 q6 -4 12 0" stroke="#a5ab9f" stroke-width="1.4" fill="none"/>';
          } else if (kind === 1) {
            markup += '<rect x="' + (x - 22) + '" y="-6" width="44" height="12" rx="6" fill="#7a4a2a" stroke="#4a2a14" stroke-width="1.2"/><circle cx="' + (x + 18) + '" cy="0" r="5" fill="#a0703f"/><circle cx="' + (x + 18) + '" cy="0" r="2" fill="#7a4a2a"/>';
          } else {
            markup += '<path d="M' + x + ' 0 L' + (x + 20) + ' -4 A20 14 0 1 0 ' + (x + 20) + ' 4 Z" fill="#4f9a4a" stroke="#2f6b3a" stroke-width="1.2"/><circle cx="' + (x - 6) + '" cy="-3" r="5" fill="#f6c8dc"/><circle cx="' + (x - 6) + '" cy="-3" r="2" fill="#ffe08a"/>';
          }
        }
        const element = svgGroup(markup, rowsLayer, 'canal-row');
        element.dataset.free = free.join(',');
        element.dataset.at = 360 + index * CANAL_ROW_GAP;
        rows.push({ at: 360 + index * CANAL_ROW_GAP, blocked, element, isPassed: false });
      }
      const canalLength = rows[rows.length - 1].at + 160;
      const dock = svgGroup('<rect x="60" y="-16" width="180" height="22" fill="url(#wood)" stroke="#4a2e1a" stroke-width="1.5"/><path d="M80 -16 V6 M110 -16 V6 M140 -16 V6 M170 -16 V6 M200 -16 V6" stroke="#4a2e1a" stroke-width="1"/>', rowsLayer);

      const boat = svgGroup(
        '<ellipse cx="0" cy="6" rx="24" ry="7" fill="#0a2a30" opacity="0.45"/>' +
        '<path d="M-22 -6 Q-20 10 0 12 Q20 10 22 -6 Z" fill="#8a5a34" stroke="#4a2e1a" stroke-width="1.5"/>' +
        '<path d="M-22 -6 H22" stroke="#c9a24a" stroke-width="2.5"/>' +
        '<path d="M14 -4 L30 14" stroke="#6b4226" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="31" cy="15" rx="3" ry="5" fill="#6b4226" transform="rotate(-40 31 15)"/>', svg, 'c4-boat');
      Game.drawCat(boat, 0, 0, 0.55);
      drawLumignon(boat, -16, -24, 0.8);

      const hearts = Game.el('div', 'duel-status');
      const progress = Game.el('div', 'progress');
      const progressFill = Game.el('div', 'progress-fill');
      progress.appendChild(progressFill);
      api.panel.append(hearts, progress);
      let sensorX = 0;
      const tilt = api.onTilt(x => {
        sensorX = x;
      });
      const recalibrate = Game.el('button', 'button secondary small', 'Recalibrer');
      recalibrate.addEventListener('click', () => tilt.recalibrate());
      api.panel.appendChild(recalibrate);
      Game.addSensorButton(api.panel, api.toast);

      let pointerTarget = null;
      let boatX = 150;
      let traveled = 0;
      let lives = 3;
      let invulnerable = 0;
      let isStarted = false;

      function updateHearts() {
        let text = '';
        for (let i = 0; i < 3; i += 1) {
          text += i < lives ? '♥' : '♡';
        }
        hearts.textContent = 'Coque : ' + text;
      }

      function aimAt(event) {
        pointerTarget = Math.max(70, Math.min(230, Game.toSvgPoint(svg, event).x));
      }
      svg.addEventListener('pointerdown', event => {
        Game.capturePointer(svg, event);
        aimAt(event);
      });
      svg.addEventListener('pointermove', event => {
        if (pointerTarget !== null) aimAt(event);
      });
      svg.addEventListener('pointerup', () => {
        pointerTarget = null;
      });
      svg.addEventListener('pointercancel', () => {
        pointerTarget = null;
      });

      function restart() {
        api.toast('La barque prend l’eau ! Scotty écope, et on repart du début.');
        traveled = 0;
        lives = 3;
        invulnerable = 1.5;
        for (const row of rows) {
          row.isPassed = false;
        }
      }

      api.onFrame(elapsed => {
        if (api.isSolved()) return;
        if (pointerTarget !== null) {
          const step = 190 * elapsed;
          boatX += Math.max(-step, Math.min(step, pointerTarget - boatX));
        } else {
          boatX += Math.max(-1, Math.min(1, sensorX * 1.4)) * 190 * elapsed;
        }
        boatX = Math.max(72, Math.min(228, boatX));
        if (isStarted) traveled += CANAL_SPEED * elapsed;
        invulnerable = Math.max(0, invulnerable - elapsed);
        boat.setAttribute('transform', 'translate(' + boatX.toFixed(1) + ' ' + BOAT_Y + ')');
        boat.classList.toggle('blinking', invulnerable > 0);
        waterLines.setAttribute('transform', 'translate(0 ' + (traveled % 40).toFixed(1) + ')');
        bankDetails.setAttribute('transform', 'translate(0 ' + (traveled % 60).toFixed(1) + ')');
        for (const row of rows) {
          const y = BOAT_Y - (row.at - traveled);
          const isVisible = y > -620 && y < 420;
          row.element.style.display = isVisible ? '' : 'none';
          if (isVisible) row.element.setAttribute('transform', 'translate(0 ' + y.toFixed(1) + ')');
          if (row.isPassed || Math.abs(y - BOAT_Y) > 12) continue;
          row.isPassed = true;
          let isHit = false;
          for (const lane of row.blocked) {
            if (Math.abs(boatX - CANAL_LANES[lane]) < 34) isHit = true;
          }
          if (isHit && invulnerable === 0) {
            lives -= 1;
            invulnerable = 1;
            api.shakeScene();
            Game.playTone(160, 200);
            if (lives <= 0) restart();
            updateHearts();
          }
        }
        dock.setAttribute('transform', 'translate(0 ' + (BOAT_Y - (canalLength - traveled) - 30).toFixed(1) + ')');
        progressFill.style.width = Math.min(100, traveled / canalLength * 100) + '%';
        if (traveled >= canalLength) api.solve();
      });

      updateHearts();
      startCountdown(api, 150, 170, () => {
        isStarted = true;
      });
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : les belles-de-nuit (logique, difficile) : pousser des pots
     ------------------------------------------------------------------ */

  // # jardinière, P pot, o rayon de lune, S Scotty. Minimum : 49 pas (vérifié par ordinateur).
  const POT_MAP = [
    '.o..#..',
    '..#.P..',
    '.S..P..',
    '..o.#..',
    '#.#.#P.',
    '....#.o',
    '.#.....',
  ];
  const POT_SIZE = 7;

  function parsePotMap() {
    const walls = [];
    const pots = [];
    const goals = [];
    let start = 0;
    for (let row = 0; row < POT_SIZE; row += 1) {
      for (let col = 0; col < POT_SIZE; col += 1) {
        const cell = row * POT_SIZE + col;
        const character = POT_MAP[row][col];
        walls.push(character === '#');
        if (character === 'P') pots.push(cell);
        if (character === 'o') goals.push(cell);
        if (character === 'S') start = cell;
      }
    }
    return { walls, pots, goals, start };
  }

  // Un pas de Scotty : null si c'est bloqué, sinon la nouvelle position et les pots.
  function stepPots(walls, player, pots, name) {
    const step = ARROWS[name];
    const x = (player % POT_SIZE) + step.dx;
    const y = Math.floor(player / POT_SIZE) + step.dy;
    if (x < 0 || y < 0 || x >= POT_SIZE || y >= POT_SIZE) return null;
    const cell = y * POT_SIZE + x;
    if (walls[cell]) return null;
    const potIndex = pots.indexOf(cell);
    if (potIndex < 0) return { player: cell, pots };
    const pushX = x + step.dx;
    const pushY = y + step.dy;
    if (pushX < 0 || pushY < 0 || pushX >= POT_SIZE || pushY >= POT_SIZE) return null;
    const pushCell = pushY * POT_SIZE + pushX;
    if (walls[pushCell] || pots.includes(pushCell)) return null;
    const nextPots = pots.slice();
    nextPots[potIndex] = pushCell;
    return { player: cell, pots: nextPots };
  }

  function potKey(player, pots) {
    return player + '|' + pots.slice().sort((a, b) => a - b).join(',');
  }

  // Premier pas d'une solution la plus courte, ou null si c'est perdu.
  function firstPotStep(level, player, pots) {
    const startKey = potKey(player, pots);
    const firstStep = new Map([[startKey, null]]);
    const queue = [{ player, pots }];
    for (let index = 0; index < queue.length; index += 1) {
      const state = queue[index];
      const key = potKey(state.player, state.pots);
      if (state.pots.every(pot => level.goals.includes(pot))) return firstStep.get(key);
      for (const name of ARROW_NAMES) {
        const next = stepPots(level.walls, state.player, state.pots, name);
        if (next === null) continue;
        const nextKey = potKey(next.player, next.pots);
        if (firstStep.has(nextKey)) continue;
        firstStep.set(nextKey, firstStep.get(key) || name);
        queue.push(next);
      }
    }
    return null;
  }

  const potRoom = {
    id: 'c4-pots',
    goal: 'Mets les trois pots sur les rayons de lune. Avec les flèches ou en glissant, Scotty peut pousser un pot, jamais le tirer.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 310',
    hints: [
      'Scotty pousse un pot en marchant dessus, mais il ne peut pas le tirer. Un pot coincé dans un coin, ou collé à une jardinière sans rayon de lune devant, ne bougera plus.',
      'Avant chaque poussée, demande-toi où Scotty devra se placer pour la suivante. La flèche qui brille indique le bon prochain pas.',
    ],
    victory: 'Sous la lune, les trois belles-de-nuit s’ouvrent d’un coup. Pépite a les larmes aux yeux. Scotty prétend qu’il a juste une poussière dans l’œil.',
    build(api) {
      const svg = api.scene;
      const CELL = 38;
      const OFFSET_X = 17;
      const OFFSET_Y = 24;
      const level = parsePotMap();
      drawGreenhouse(svg, api.random, { floorY: 20, lanterns: [] });
      let markup = '<rect x="' + (OFFSET_X - 6) + '" y="' + (OFFSET_Y - 6) + '" width="' + (POT_SIZE * CELL + 12) + '" height="' + (POT_SIZE * CELL + 12) + '" rx="6" fill="#2a1a12"/>';
      markup += '<rect x="' + OFFSET_X + '" y="' + OFFSET_Y + '" width="' + (POT_SIZE * CELL) + '" height="' + (POT_SIZE * CELL) + '" fill="url(#c4-terracotta)"/>';
      for (let cell = 0; cell < POT_SIZE * POT_SIZE; cell += 1) {
        const x = OFFSET_X + (cell % POT_SIZE) * CELL;
        const y = OFFSET_Y + Math.floor(cell / POT_SIZE) * CELL;
        if (level.goals.includes(cell)) {
          markup += '<circle class="glow-pulse" cx="' + (x + CELL / 2) + '" cy="' + (y + CELL / 2) + '" r="24" fill="url(#c4-moonbeam)"/>' +
            '<circle cx="' + (x + CELL / 2) + '" cy="' + (y + CELL / 2) + '" r="13" fill="none" stroke="#e8f2ff" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.8"/>';
        }
        if (level.walls[cell]) {
          markup += '<rect x="' + (x + 1) + '" y="' + (y + 8) + '" width="' + (CELL - 2) + '" height="' + (CELL - 9) + '" rx="3" fill="url(#c4-moss-stone)" stroke="#26302b" stroke-width="1.2"/>' +
            bushMarkup(api.random, x + CELL / 2, y + 12, 17, 'url(#c4-leaf)');
        }
      }
      svgGroup(markup, svg);
      const potElements = level.pots.map(() => svgGroup(
        '<ellipse cx="0" cy="12" rx="12" ry="3" fill="#000" opacity="0.35"/>' +
        '<path d="M-11 -6 h22 l-4 18 h-14 Z" fill="url(#c4-clay)"/><rect x="-13" y="-9" width="26" height="5" rx="2" fill="#b86a40"/>' +
        '<path d="M0 -9 q-4 -6 -1 -12 M0 -9 q5 -5 3 -11" stroke="#3f8a45" stroke-width="1.6" fill="none"/>' +
        '<g class="c4-bloom"><circle cx="-2" cy="-20" r="6" fill="#f2f0ff"/><circle cx="-2" cy="-20" r="3.4" fill="#d9a0f0"/><circle cx="4" cy="-17" r="4" fill="#f2f0ff"/><circle cx="4" cy="-17" r="2" fill="#d9a0f0"/></g>', svg, 'c4-pot'));
      const cat = Game.drawCat(svg, 0, 0, 0.45);

      let player = level.start;
      let pots = level.pots.slice();
      let moveCount = 0;
      const history = [];

      function cellCenter(cell) {
        return { x: OFFSET_X + (cell % POT_SIZE) * CELL + CELL / 2, y: OFFSET_Y + Math.floor(cell / POT_SIZE) * CELL + CELL / 2 };
      }

      function render(durationMs) {
        const playerCenter = cellCenter(player);
        Game.moveCat(cat, playerCenter.x, playerCenter.y + 14, durationMs);
        pots.forEach((cell, index) => {
          const center = cellCenter(cell);
          Game.place(potElements[index], center.x, center.y + 2, durationMs);
          potElements[index].classList.toggle('bloomed', level.goals.includes(cell));
        });
        stats.textContent = 'Pas : ' + moveCount + ' · minimum possible : 49';
      }

      function move(name) {
        if (api.isSolved()) return;
        const next = stepPots(level.walls, player, pots, name);
        if (next === null) return;
        api.clearHints();
        history.push({ player, pots, moveCount });
        player = next.player;
        pots = next.pots;
        moveCount += 1;
        render(120);
        if (pots.every(pot => level.goals.includes(pot))) {
          api.later(() => api.solve(), 300);
        }
      }

      const padButtons = addArrowPad(api, move);
      const stats = Game.el('div', 'stats');
      const controls = Game.el('div', 'row');
      const undoButton = Game.el('button', 'button secondary small', 'Annuler');
      const restartButton = Game.el('button', 'button secondary small', 'Recommencer');
      undoButton.addEventListener('click', () => {
        if (history.length === 0 || api.isSolved()) return;
        const previous = history.pop();
        player = previous.player;
        pots = previous.pots;
        moveCount = previous.moveCount;
        render(0);
      });
      restartButton.addEventListener('click', () => {
        if (api.isSolved()) return;
        player = level.start;
        pots = level.pots.slice();
        moveCount = 0;
        history.length = 0;
        api.clearHints();
        render(0);
      });
      controls.append(undoButton, restartButton);
      api.panel.append(stats, controls);
      render(0);

      return {
        showHint(hintLevel) {
          if (hintLevel !== 2) return '';
          const name = firstPotStep(level, player, pots);
          if (name === null) {
            restartButton.classList.add('hinted');
            return 'D’ici, un pot est coincé pour de bon : annule ou recommence.';
          }
          padButtons[name].classList.add('hinted');
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : le tri des graines (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  const SEEDS_GOAL = 20;
  const MAX_SEED_ERRORS = 3;

  const SEED_KINDS = {
    tournesol: '<ellipse cx="0" cy="0" rx="6" ry="8" fill="#2a2a2a"/><path d="M-2 -7 V7 M2 -7 V7" stroke="#e8e2d0" stroke-width="1.2"/>',
    haricot: '<path d="M-8 -3 Q-8 -8 -2 -7 Q2 -6 4 -8 Q9 -9 9 -2 Q9 7 0 7 Q-8 7 -8 -3 Z" fill="#c0392b" stroke="#7a1f1b" stroke-width="1"/><ellipse cx="-3" cy="-1" rx="2" ry="1.2" fill="#fff" opacity="0.4"/>',
    gland: '<path d="M-6 -2 Q-6 10 0 11 Q6 10 6 -2 Z" fill="#c98a4a" stroke="#7a4a1e" stroke-width="1"/><path d="M-8 -2 Q0 -11 8 -2 Z" fill="#6b4a2a" stroke="#4a2e14" stroke-width="1"/><path d="M0 -8 V-11" stroke="#4a2e14" stroke-width="1.4"/>',
  };

  const seedRoom = {
    id: 'c4-graines',
    goal: 'Trie 20 graines : tournesol noir à gauche, haricot rouge à droite. Glisse ou touche le bon côté ; un gland, laisse-le tomber.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Glisse vers la gauche ou la droite, touche un côté de la scène, ou utilise les flèches, pour envoyer la graine dans le bon pot.',
      'Tournesol : noire et rayée. Haricot : rouge, en forme de rein. Gland : coiffé d’un petit chapeau, ne fais rien du tout. Trois erreurs, et on recommence.',
    ],
    victory: 'Vingt graines bien rangées ! Le jardinier du Baron serait jaloux, s’il n’était pas en train de ronfler dans sa cabane.',
    build(api) {
      const svg = api.scene;
      const TOP_Y = 92;
      const BOTTOM_Y = 262;
      drawGreenhouse(svg, api.random, { floorY: 300, vines: [20], lanterns: [{ x: 230, y: 30 }] });
      svgGroup(
        // Établi du jardinier, sac de graines et goulotte.
        '<rect x="-300" y="282" width="900" height="12" fill="url(#wood)"/><rect x="-300" y="294" width="900" height="8" fill="#4a2e1a"/>' +
        '<path d="M124 30 Q118 70 128 82 H172 Q182 70 176 30 Q150 20 124 30 Z" fill="#c9b07a" stroke="#8a7040" stroke-width="1.5"/>' +
        '<path d="M130 34 Q150 28 170 34" stroke="#8a7040" stroke-width="2" fill="none"/>' +
        '<text x="150" y="62" text-anchor="middle" font-size="10" fill="#6b5028" font-family="Georgia">GRAINES</text>' +
        '<path d="M140 84 V250 M160 84 V250" stroke="#8f96ad" stroke-width="2" opacity="0.5"/>' +
        // Pots étiquetés.
        '<ellipse cx="50" cy="282" rx="32" ry="5" fill="#000" opacity="0.3"/><path d="M22 236 h56 l-7 46 h-42 Z" fill="url(#c4-clay)"/><rect x="18" y="230" width="64" height="9" rx="2" fill="#b86a40"/>' +
        '<g transform="translate(50 258)"><circle r="11" fill="#f2c14e"/><circle r="5" fill="#6b4a2a"/></g>' +
        '<ellipse cx="250" cy="282" rx="32" ry="5" fill="#000" opacity="0.3"/><path d="M222 236 h56 l-7 46 h-42 Z" fill="url(#c4-clay)"/><rect x="218" y="230" width="64" height="9" rx="2" fill="#b86a40"/>' +
        '<g transform="translate(250 258)"><path d="M-4 10 Q-12 -4 -2 -12 M2 10 Q12 -6 4 -12" stroke="#3f8a45" stroke-width="2.4" fill="none"/><path d="M-6 -6 q-6 2 -6 8 M6 -4 q6 2 6 8" stroke="#5aa653" stroke-width="2" fill="none"/></g>' +
        // Corbeille à glands, au milieu.
        '<path d="M128 266 h44 l-4 20 h-36 Z" fill="#7a6a4a" stroke="#4a3e28" stroke-width="1.2"/><path d="M132 272 h36 M134 278 h32" stroke="#4a3e28" stroke-width="0.8"/>', svg);
      Game.drawCat(svg, 100, 346, 0.8);
      Game.drawMouse(svg, 200, 346, 1);
      drawLumignon(svg, 150, 330, 1);
      const seedLayer = svgGroup('', svg);

      const status = Game.el('div', 'duel-status');
      const row = Game.el('div', 'row');
      const leftButton = Game.el('button', 'hold-button half', '◀');
      const rightButton = Game.el('button', 'hold-button half', '▶');
      row.append(leftButton, rightButton);
      api.panel.append(status, row);

      let sorted = 0;
      let errors = 0;
      let seed = null;
      let isRunning = false;

      function updateStatus() {
        status.textContent = 'Graines triées : ' + sorted + ' / ' + SEEDS_GOAL + '   Erreurs : ' + errors + ' / ' + MAX_SEED_ERRORS;
      }

      function newSeed() {
        const roll = api.random();
        let kind = 'haricot';
        if (roll < 0.42) kind = 'tournesol';
        else if (roll > 0.82) kind = 'gland';
        const element = svgGroup('<g transform="scale(1.4)">' + SEED_KINDS[kind] + '</g>', seedLayer, 'c4-seed');
        element.dataset.kind = kind;
        element.style.transform = 'translate(150px, ' + TOP_Y + 'px)';
        seed = { kind, y: TOP_Y, element, fallSeconds: Math.max(1.05, 2.3 - sorted * 0.065) };
      }

      // Une croix monte là où la graine est arrivée (x : 50 pot de gauche, 250 pot de droite, 150 corbeille).
      function mistake(x) {
        errors += 1;
        api.shakeScene();
        Game.emote(svg, x, 250, '❌');
        if (errors >= MAX_SEED_ERRORS) {
          api.toast('Trois erreurs ! Le sac se renverse, on recommence le tri.');
          sorted = 0;
          errors = 0;
        }
        updateStatus();
      }

      function send(side) {
        if (!isRunning || seed === null || api.isSolved()) return;
        const current = seed;
        seed = null;
        const targetX = side === 'gauche' ? 50 : 250;
        current.element.style.transition = 'transform 0.25s ease-in';
        current.element.style.transform = 'translate(' + targetX + 'px, 240px)';
        api.later(() => current.element.remove(), 260);
        const isRight = (side === 'gauche' && current.kind === 'tournesol') || (side === 'droite' && current.kind === 'haricot');
        if (isRight) {
          sorted += 1;
          Game.playTone(700 + sorted * 12, 70);
          updateStatus();
          if (sorted >= SEEDS_GOAL) {
            isRunning = false;
            api.solve();
            return;
          }
        } else {
          // Mauvais pot, ou un gland qu'il fallait laisser tomber dans la corbeille.
          mistake(targetX);
        }
        api.later(newSeed, 220);
      }

      leftButton.addEventListener('click', () => send('gauche'));
      rightButton.addEventListener('click', () => send('droite'));
      api.listen(document, 'keydown', event => {
        if (event.key === 'ArrowLeft') send('gauche');
        if (event.key === 'ArrowRight') send('droite');
      });
      let pressStart = null;
      svg.addEventListener('pointerdown', event => {
        pressStart = { x: event.clientX, svgX: Game.toSvgPoint(svg, event).x };
      });
      svg.addEventListener('pointerup', event => {
        if (pressStart === null) return;
        const dx = event.clientX - pressStart.x;
        let side;
        if (Math.abs(dx) > 24) side = dx < 0 ? 'gauche' : 'droite';
        else side = pressStart.svgX < 150 ? 'gauche' : 'droite';
        pressStart = null;
        send(side);
      });

      api.onFrame(elapsed => {
        if (!isRunning || seed === null || api.isSolved()) return;
        seed.y += (BOTTOM_Y - TOP_Y) / seed.fallSeconds * elapsed;
        seed.element.style.transform = 'translate(150px, ' + seed.y.toFixed(1) + 'px)';
        if (seed.y < BOTTOM_Y) return;
        const fallen = seed;
        seed = null;
        fallen.element.remove();
        if (fallen.kind === 'gland') {
          Game.playTone(330, 60);
        } else {
          // Une graine à trier est tombée dans la corbeille aux glands.
          mistake(150);
        }
        api.later(newSeed, 200);
      });

      updateStatus();
      startCountdown(api, 150, 190, () => {
        isRunning = true;
        newSeed();
      });
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : le reflet (astuce, difficile)
     ------------------------------------------------------------------ */

  // Le code est gravé sous le pont : on ne le voit que dans le reflet, donc retourné de haut en bas.
  // En chiffres « de calculatrice », un 2 retourné ressemble à un 5, et inversement.
  const REFLECTION_CODE = '2585';
  const SEGMENTS = {
    a: 'M2 0 H10', b: 'M12 2 V9', c: 'M12 11 V18', d: 'M2 20 H10', e: 'M0 11 V18', f: 'M0 2 V9', g: 'M2 10 H10',
  };
  const DIGIT_SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 5: 'afgcd', 8: 'abcdefg' };

  function digitMarkup(digit, x, y) {
    let path = '';
    for (const segment of DIGIT_SEGMENTS[digit]) {
      path += SEGMENTS[segment] + ' ';
    }
    return '<path transform="translate(' + x + ' ' + y + ')" d="' + path + '" stroke="#f1e6d0" stroke-width="2.6" stroke-linecap="round" fill="none"/>';
  }

  const reflectionRoom = {
    id: 'c4-reflet',
    goal: 'Trouve le code à 4 chiffres et entre-le sur le cadenas, puis touche « Ouvrir ». Il est gravé quelque part dans la serre.',
    type: 'astuce',
    difficulty: 3,
    hints: [
      'Le code est gravé sous le pont, là où personne ne peut regarder… sauf la mare. Encore faut-il que l’eau soit calme.',
      'Coupe la fontaine avec la vanne, puis lis le reflet. Mais dans l’eau, tout est retourné de haut en bas : un 2 retourné ressemble à un 5.',
    ],
    victory: 'La grille s’ouvre en grinçant. En partant, Scotty rallume la fontaine, par principe : une fontaine éteinte, ça lui brise le cœur.',
    build(api) {
      const svg = api.scene;
      const WATER_Y = 214;
      drawGreenhouse(svg, api.random, { floorY: 214, vines: [270], lanterns: [{ x: 40, y: 40 }] });
      svgGroup(
        '<defs><filter id="c4-ripple-filter" x="-10%" y="-10%" width="120%" height="120%">' +
        '<feTurbulence type="turbulence" baseFrequency="0.015 0.2" numOctaves="2" seed="4" result="noise"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="noise" scale="14" xChannelSelector="R" yChannelSelector="G"/>' +
        '</filter></defs>', svg);
      // Grille fermée au fond, à droite.
      svgGroup(
        '<rect x="232" y="120" width="56" height="94" fill="#0b1626" opacity="0.6"/>' +
        '<path d="M236 214 V124 M248 214 V120 M260 214 V118 M272 214 V120 M284 214 V124 M232 140 H288 M232 190 H288" stroke="#3a3f4a" stroke-width="3"/>' +
        '<path d="M232 124 Q260 104 288 124" stroke="#3a3f4a" stroke-width="3" fill="none"/>' +
        '<rect x="252" y="160" width="16" height="14" rx="2" fill="#c9a24a" stroke="#7a5a1a"/><path d="M256 160 v-5 a4 4 0 0 1 8 0 v5" stroke="#c9a24a" stroke-width="2" fill="none"/>', svg);
      svgGroup('<rect x="-300" y="' + WATER_Y + '" width="900" height="200" fill="url(#c4-water)"/>', svg);
      // Le reflet : le pont, retourné autour de la ligne d'eau. Le code n'existe que là.
      const bridgeMarkup =
        '<path d="M20 ' + WATER_Y + ' V150 Q120 98 220 150 V' + WATER_Y + ' H190 V170 Q120 128 50 170 V' + WATER_Y + ' Z" fill="#7d8478" stroke="#4a5048" stroke-width="1.5"/>' +
        '<path d="M20 150 Q120 98 220 150" stroke="#a5ab9f" stroke-width="3" fill="none"/>' +
        '<path d="M40 140 v10 M70 126 v10 M100 118 v10 M140 118 v10 M170 126 v10 M200 140 v10" stroke="#5a6058" stroke-width="1"/>' +
        '<path d="M24 ' + (WATER_Y - 4) + ' q4 -10 8 0 M206 ' + (WATER_Y - 4) + ' q4 -10 8 0" stroke="#4f8a45" stroke-width="2" fill="none"/>';
      let underside = '';
      REFLECTION_CODE.split('').forEach((digit, index) => {
        underside += digitMarkup(Number(digit), 88 + index * 18, 142);
      });
      const reflection = svgGroup(
        '<g transform="translate(0 ' + (WATER_Y * 2) + ') scale(1 -1)">' + bridgeMarkup + underside + '</g>', svg, 'c4-reflection rippling');
      reflection.setAttribute('filter', 'url(#c4-ripple-filter)');
      svgGroup('<rect x="-300" y="' + WATER_Y + '" width="900" height="200" fill="#123c4a" opacity="0.3"/>', svg);
      // Le pont vu de face : on n'en voit jamais le dessous.
      svgGroup(bridgeMarkup, svg);
      // Fontaine au milieu de la mare.
      const fountain = svgGroup(
        '<ellipse cx="258" cy="282" rx="34" ry="7" fill="#000" opacity="0.25"/>' +
        '<path d="M234 262 h48 l-6 18 h-36 Z" fill="#9aa196" stroke="#5a5f55" stroke-width="1.5"/>' +
        '<rect x="254" y="236" width="8" height="28" fill="#9aa196"/>' +
        '<g class="c4-jet"><path d="M258 236 q-18 -34 -30 0 M258 236 q18 -34 30 0 M258 236 V196" stroke="#9fe0f8" stroke-width="3" fill="none"/>' +
        '<ellipse class="ripple" cx="258" cy="262" rx="40" ry="6" fill="none" stroke="#bfe8ff" stroke-width="1"/>' +
        '<ellipse class="ripple slow" cx="258" cy="262" rx="60" ry="9" fill="none" stroke="#bfe8ff" stroke-width="0.8"/></g>', svg, 'c4-fountain-pond');
      const valve = svgGroup('<rect x="78" y="296" width="8" height="12" fill="#6b4226"/><circle cx="82" cy="292" r="9" fill="#c0392b" stroke="#7a1f1b" stroke-width="1.5"/><path d="M75 292 H89 M82 285 V299" stroke="#7a1f1b" stroke-width="2"/>', svg);
      svgGroup('<rect x="-300" y="300" width="900" height="120" fill="url(#c4-terracotta)"/><path d="M-300 300 H600" stroke="#2a1a12" stroke-width="3"/>', svg);
      const cat = Game.drawCat(svg, 190, 350, 0.95);
      drawLumignon(svg, 226, 324, 1);
      Game.drawMouse(svg, 120, 352, 1);
      const bridgeTap = svgGroup('<rect x="20" y="100" width="200" height="114" fill="transparent"/>', svg);
      const waterTap = svgGroup('<rect x="-300" y="216" width="900" height="80" fill="transparent"/>', svg);
      // La vanne passe au-dessus de la zone de l'eau, sinon on ne pourrait pas la toucher.
      svg.appendChild(valve);

      let isFountainOff = false;
      let wrongTries = 0;

      tap(valve, () => {
        if (isFountainOff) return;
        isFountainOff = true;
        fountain.classList.add('off');
        // Scotty adore les fontaines : petit pincement au cœur.
        Game.emote(svg, 190, 306, '💔');
        api.later(() => {
          reflection.removeAttribute('filter');
          reflection.classList.remove('rippling');
        }, 1600);
      });
      tap(bridgeTap, () => api.toast('Un vieux pont de pierre. Le jardinier a gravé quelque chose dessous, paraît-il.'));
      tap(waterTap, event => {
        if (isFountainOff) {
          // L'eau est calme comme un miroir : un reflet brille là où on touche.
          const point = Game.toSvgPoint(svg, event);
          Game.emote(svg, point.x, point.y, '✨');
          return;
        }
        // Scotty trempe une patte : plic ! Et encore plus de vaguelettes.
        Game.moveCat(cat, 170, 336, 250);
        api.later(() => Game.moveCat(cat, 190, 350, 300), 500);
        Game.emote(svg, 166, 296, '💦');
      });

      Game.createWheelLock(api.panel, 4, code => {
        if (code === REFLECTION_CODE) {
          api.solve();
          return true;
        }
        // Le cadenas tremble déjà à chaque erreur ; à partir de la deuxième, Pépite glisse un indice.
        wrongTries += 1;
        if (wrongTries >= 2) api.toast('Toujours fermé. Pépite fronce le museau : « Dans un reflet, tout est à l’envers, non ? »');
        return false;
      });

      return {
        showHint(level) {
          if (level === 2 && !isFountainOff) valve.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : boss, Gourmande la plante carnivore
     ------------------------------------------------------------------ */

  const HEADS = [
    { label: 'rouge', color: '#d64541', dark: '#8a1f1b', x: 82, y: 150, food: 'fraise' },
    { label: 'violette', color: '#9b59b6', dark: '#5a2a70', x: 150, y: 112, food: 'mouche' },
    { label: 'verte', color: '#5aa653', dark: '#23602e', x: 218, y: 150, food: 'champignon' },
  ];
  const FOODS = [
    { id: 'fraise', label: 'Fraise', icon: '<path d="M0 -8 Q9 -6 7 3 Q4 10 0 11 Q-4 10 -7 3 Q-9 -6 0 -8 Z" fill="#e04848"/><path d="M-4 -8 L0 -5 L4 -8 L0 -11 Z" fill="#3f8a45"/><circle cx="-2" cy="0" r="0.8" fill="#ffe08a"/><circle cx="2" cy="4" r="0.8" fill="#ffe08a"/><circle cx="3" cy="-2" r="0.8" fill="#ffe08a"/>' },
    { id: 'mouche', label: 'Mouche', icon: '<ellipse cx="-5" cy="-5" rx="5" ry="3" fill="#cfe9f7" opacity="0.8"/><ellipse cx="5" cy="-5" rx="5" ry="3" fill="#cfe9f7" opacity="0.8"/><ellipse cx="0" cy="1" rx="4" ry="6" fill="#2a2a30"/><circle cx="-2" cy="-4" r="1.6" fill="#c0392b"/><circle cx="2" cy="-4" r="1.6" fill="#c0392b"/>' },
    { id: 'champignon', label: 'Champignon', icon: '<path d="M-10 0 Q-10 -11 0 -11 Q10 -11 10 0 Z" fill="#a0703f"/><circle cx="-4" cy="-5" r="1.6" fill="#f1e6d0"/><circle cx="4" cy="-7" r="1.4" fill="#f1e6d0"/><rect x="-3.5" y="0" width="7" height="9" rx="2" fill="#efe6cf"/>' },
  ];
  const FEEDS_PER_HEAD = 2;
  const LULLABY_SECONDS = 5;

  const gourmandeRoom = {
    id: 'c4-gourmande',
    goal: 'Endors Gourmande en trois étapes : calme-la, nourris ses têtes, laisse-la dormir. La note sous la scène dit quoi faire.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'D’abord, calme-la : elle adore l’eau. Ensuite, lis son régime et nourris chaque tête quand elle s’ouvre. Enfin… laisse-la s’endormir.',
      'Tourne les tuyaux pour l’arroser. Rouge : le sucré. Violette : ce qui vole. Verte : ce qui pousse dans l’ombre. Et pour finir, ne touche plus à rien.',
    ],
    victory: 'Gourmande ronfle, le ventre plein, ses trois têtes serrées l’une contre l’autre comme des chatons. Scotty passe sur la pointe des bottes, chapeau bas.',
    build(api) {
      const svg = api.scene;
      drawGreenhouse(svg, api.random, { floorY: 300, vines: [20, 280], lanterns: [{ x: 40, y: 50 }, { x: 260, y: 50 }] });
      // Escalier qui descend vers les cachots, derrière Gourmande.
      svgGroup(
        '<path d="M120 300 V230 Q150 210 180 230 V300 Z" fill="#0a0c12"/>' +
        '<path d="M126 300 h48 M130 290 h40 M134 280 h32 M138 270 h24" stroke="#2a2a35" stroke-width="2"/>' +
        '<path d="M116 300 V228 Q150 204 184 228 V300" stroke="#5a5f55" stroke-width="5" fill="none"/>', svg);
      // Gourmande : pot géant, tiges et trois têtes.
      let stems = '';
      for (const head of HEADS) {
        const middleX = (150 + head.x) / 2;
        stems += '<path d="M150 262 Q' + middleX + ' ' + (head.y + 70) + ' ' + head.x + ' ' + (head.y + 22) + '" stroke="#3f8a45" stroke-width="9" fill="none" stroke-linecap="round"/>' +
          '<path d="M150 262 Q' + middleX + ' ' + (head.y + 70) + ' ' + head.x + ' ' + (head.y + 22) + '" stroke="#5aa653" stroke-width="3" fill="none" opacity="0.6"/>';
      }
      svgGroup(stems +
        leafMarkup(150, 262, 44, 13, -150, 'url(#c4-leaf)') + leafMarkup(150, 262, 44, 13, -30, 'url(#c4-leaf)') +
        '<ellipse cx="150" cy="338" rx="62" ry="9" fill="#000" opacity="0.35"/>' +
        '<path d="M98 268 h104 l-12 70 h-80 Z" fill="url(#c4-clay)" stroke="#6b3a20" stroke-width="2"/>' +
        '<rect x="92" y="258" width="116" height="14" rx="4" fill="#b86a40" stroke="#6b3a20" stroke-width="2"/>' +
        '<text x="150" y="306" text-anchor="middle" font-size="12" fill="#f1d9b0" font-family="Georgia" font-style="italic">Gourmande</text>', svg);
      const heads = HEADS.map(head => {
        const group = svgGroup(
          '<g transform="translate(' + head.x + ' ' + head.y + ')">' +
          '<g class="jaw-bottom"><path d="M-22 4 Q0 30 22 4 Z" fill="' + head.color + '" stroke="' + head.dark + '" stroke-width="1.5"/>' +
          '<path d="M-18 6 l3 5 l3 -5 l3 5 l3 -5 l3 5 l3 -5 l3 5 l3 -5 l3 5 l3 -5" stroke="#f6f0e0" stroke-width="1.4" fill="none"/></g>' +
          '<path d="M-14 6 Q0 18 14 6" fill="#5a1a2a"/>' +
          '<g class="jaw-top"><path d="M-22 4 Q0 -28 22 4 Z" fill="' + head.color + '" stroke="' + head.dark + '" stroke-width="1.5"/>' +
          '<path d="M-18 2 l3 -5 l3 5 l3 -5 l3 5 l3 -5 l3 5 l3 -5 l3 5 l3 -5 l3 5" stroke="#f6f0e0" stroke-width="1.4" fill="none"/>' +
          '<circle cx="-8" cy="-8" r="4.5" fill="#fff"/><circle cx="8" cy="-8" r="4.5" fill="#fff"/>' +
          '<circle class="pupil" cx="-8" cy="-7" r="2.2" fill="#111"/><circle class="pupil" cx="8" cy="-7" r="2.2" fill="#111"/>' +
          '<path class="eyelid" d="M-13 -8 Q-8 -3 -3 -8 M3 -8 Q8 -3 13 -8" stroke="' + head.dark + '" stroke-width="2.2" fill="none"/></g>' +
          '<g class="feed-dots"></g>' +
          '</g>', svg, 'gourmande-head snapping');
        return { food: head.food, x: head.x, y: head.y, group, fed: 0, dots: group.querySelector('.feed-dots') };
      });
      // L'arrosage : robinet à gauche, trois tuyaux à tourner, arroseur au-dessus de Gourmande.
      svgGroup(
        '<rect x="-300" y="54" width="331" height="9" fill="url(#c4-copper)"/>' +
        '<circle cx="12" cy="58" r="8" fill="#c0392b" stroke="#7a1f1b" stroke-width="1.5"/>' +
        '<rect x="73" y="54" width="18" height="9" fill="url(#c4-copper)"/><rect x="133" y="54" width="18" height="9" fill="url(#c4-copper)"/>' +
        '<rect x="193" y="54" width="73" height="9" fill="url(#c4-copper)"/><rect x="262" y="54" width="9" height="30" fill="url(#c4-copper)"/>' +
        '<path d="M258 84 h17 l-3 6 h-11 Z" fill="#8a5a34"/>', svg);
      const sprinkler = svgGroup('<path d="M266 92 Q240 120 210 140 M266 92 Q200 110 160 112 M266 92 Q140 130 90 150 M266 92 Q250 140 230 170" stroke="#9fd8f0" stroke-width="2" stroke-dasharray="3 5" fill="none"/>', svg, 'c4-spray');
      const PIPE_XS = [52, 112, 172];
      const START_TURNS = [0, 1, 2];
      const pipeTiles = PIPE_XS.map((x, index) => {
        const group = svgGroup(pipeTileMarkup('straight', x, 58), svg, 'pipe-tile');
        return { turns: START_TURNS[index], group, turn: group.querySelector('.pipe-turn') };
      });
      const cat = Game.drawCat(svg, 40, 350, 0.85);
      Game.drawMouse(svg, 262, 352, 1);
      drawLumignon(svg, 286, 300, 1);

      const phaseNote = Game.el('div', 'panel-note');
      const menu = Game.el('div', 'recipe', 'Régime de Gourmande : la tête rouge raffole du sucré, la violette de ce qui vole, la verte de ce qui pousse dans l’ombre.');
      const foodRow = Game.el('div', 'row');
      for (const food of FOODS) {
        const button = Game.el('button', 'button secondary small c4-food');
        button.innerHTML = '<svg viewBox="-12 -12 24 24" aria-hidden="true">' + food.icon + '</svg>' + food.label;
        button.dataset.food = food.id;
        button.addEventListener('click', () => feed(food.id, button));
        foodRow.appendChild(button);
      }
      api.panel.append(phaseNote, menu, foodRow);
      menu.style.display = 'none';
      foodRow.style.display = 'none';

      let phase = 'eau';
      let openHead = null;
      let calmTime = 0;
      let mouthTimer = 0.8;

      function isPipeRight(tile) {
        return rotateOpenings(PIPE_SHAPES.straight, tile.turns) === (EAST | WEST);
      }

      function renderPipes() {
        for (const tile of pipeTiles) {
          tile.turn.style.transform = 'rotate(' + (tile.turns * 90) + 'deg)';
          tile.group.classList.toggle('wet', phase !== 'eau');
        }
      }

      function renderDots() {
        for (const head of heads) {
          let markup = '';
          for (let i = 0; i < FEEDS_PER_HEAD; i += 1) {
            markup += '<circle cx="' + (-5 + i * 10) + '" cy="38" r="3.5" fill="' + (i < head.fed ? '#f2c14e' : '#2a2a35') + '" stroke="#f2c14e" stroke-width="1"/>';
          }
          head.dots.innerHTML = markup;
        }
      }

      function setPhase(name) {
        phase = name;
        svg.dataset.phase = name;
        if (name === 'eau') phaseNote.textContent = 'Étape 1 sur 3 : calme Gourmande. Tourne les trois tuyaux du haut pour que l’eau arrive jusqu’à l’arroseur.';
        if (name === 'repas') {
          phaseNote.textContent = 'Étape 2 sur 3 : quand une tête ouvre la gueule, touche son plat préféré. Chaque tête mange 2 fois ; un mauvais plat lui retire un repas.';
          menu.style.display = '';
          foodRow.style.display = '';
          renderDots();
        }
        if (name === 'berceuse') {
          phaseNote.textContent = 'Étape 3 sur 3 : Gourmande bâille. Ne touche plus à rien jusqu’à ce qu’elle s’endorme.';
          menu.style.display = 'none';
          foodRow.style.display = 'none';
          calmTime = 0;
        }
      }

      for (const tile of pipeTiles) {
        tap(tile.group, () => {
          if (phase !== 'eau') return;
          tile.turns += 1;
          Game.playTone(420, 50);
          renderPipes();
          if (pipeTiles.every(isPipeRight)) {
            sprinkler.classList.add('on');
            // Sous la pluie fine, Gourmande se calme : ses têtes arrêtent de claquer, un cœur monte au-dessus de chacune.
            for (const head of heads) {
              head.group.classList.remove('snapping');
              Game.emote(svg, head.x, head.y - 26, '❤️');
            }
            api.later(() => {
              setPhase('repas');
              renderPipes();
            }, 1400);
          }
        });
      }

      for (const head of heads) {
        tap(head.group, () => {
          if (phase === 'eau') {
            // CLAC ! Scotty retire sa patte de justesse.
            api.shakeScene();
            Game.emote(svg, head.x, head.y - 26, '❗');
          }
        });
      }

      function closeMouth() {
        if (openHead !== null) openHead.group.classList.remove('open');
        openHead = null;
        mouthTimer = 0.7;
      }

      function feed(foodId, button) {
        if (phase !== 'repas' || api.isSolved()) return;
        if (openHead === null) {
          // Aucune bouche ouverte : le bouton frétille, rien n'est donné.
          Game.wiggle(button);
          return;
        }
        const head = openHead;
        if (head.food !== foodId) {
          // Pouah ! La tête recrache tout et perd un repas (un point doré s'éteint).
          head.fed = Math.max(0, head.fed - 1);
          api.shakeScene();
          Game.emote(svg, head.x, head.y - 26, '🤢');
          renderDots();
          return;
        }
        head.fed = Math.min(FEEDS_PER_HEAD, head.fed + 1);
        Game.playTone(600 + head.fed * 120, 90);
        closeMouth();
        renderDots();
        const isFull = heads.every(item => item.fed >= FEEDS_PER_HEAD);
        if (isFull) setPhase('berceuse');
      }

      api.listen(document, 'pointerdown', () => {
        if (phase !== 'berceuse' || api.isSolved()) return;
        // Gourmande rouvre les yeux (les paupières se relèvent) et un « ! » monte au-dessus de la tête du milieu.
        if (calmTime > 0.6) Game.emote(svg, 150, 86, '❗');
        calmTime = 0;
      });

      api.onFrame(elapsed => {
        if (api.isSolved()) return;
        if (phase === 'repas') {
          mouthTimer -= elapsed;
          if (mouthTimer > 0) return;
          if (openHead !== null) {
            closeMouth();
            return;
          }
          const hungry = heads.filter(item => item.fed < FEEDS_PER_HEAD);
          openHead = hungry[Game.randomInt(api.random, 0, hungry.length - 1)];
          openHead.group.classList.add('open');
          svg.dataset.open = openHead.food;
          mouthTimer = 1.7;
        }
        if (phase === 'berceuse') {
          calmTime += elapsed;
          for (const head of heads) {
            head.group.classList.toggle('sleepy', calmTime > 1);
          }
          if (calmTime >= LULLABY_SECONDS) {
            for (const head of heads) {
              head.group.classList.add('asleep');
              svgGroup('<text class="zzz" x="14" y="-18" fill="#e8f2ff" font-size="11" font-family="Georgia">z z z</text>', head.group.firstChild);
            }
            Game.moveCat(cat, 218, 348, 1600);
            api.solve();
          }
        }
      });

      renderPipes();
      setPhase('eau');

      return {
        showHint(level) {
          if (level !== 2) return '';
          if (phase === 'eau') {
            const wrong = pipeTiles.find(tile => !isPipeRight(tile));
            if (wrong) wrong.group.classList.add('hinted');
            return '';
          }
          if (phase === 'repas') return 'Rouge : fraise. Violette : mouche. Verte : champignon.';
          return 'Ne touche plus à rien pendant cinq secondes.';
        },
      };
    },
  };

  Game.addRooms('chateau', 'c4', [
    webRoom,
    pipeRoom,
    dropsRoom,
    lilyRoom,
    butterflyRoom,
    boatRoom,
    potRoom,
    seedRoom,
    reflectionRoom,
    gourmandeRoom,
  ]);
})();
