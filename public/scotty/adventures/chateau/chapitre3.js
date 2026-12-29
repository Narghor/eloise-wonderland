'use strict';

/* Aventure 1, chapitre 3 : la bibliothèque.
   Même format de salle que chapitre1.js. Nouveautés : le noir (une lueur suit le doigt),
   les cavaliers d'échecs, et les bustes menteurs (un seul ment ; un mauvais livre verrouille les livres et change les phrases).
   Plume-Noire, le corbeau bibliothécaire du Baron, est le boss. */

(function () {
  const svgGroup = Game.svgGroup;

  function tap(element, handler) {
    element.classList.add('tap');
    element.addEventListener('click', handler);
    return element;
  }

  /* ---------- Décor partagé ---------- */

  const BOOK_COLORS = ['#7a2e2a', '#2f4a6b', '#3d5a3a', '#6b4a2a', '#5a3a5e', '#8a6a2a'];

  // Un rang de livres décoratifs sur une planche (la planche à la hauteur y).
  // De temps en temps, un livre penché, une fiole ou un sablier entre les livres.
  function bookRowMarkup(random, fromX, toX, y) {
    let markup = '<rect x="' + (fromX - 6) + '" y="' + y + '" width="' + (toX - fromX + 12) + '" height="6" fill="#5a3a22"/>' +
      '<rect x="' + (fromX - 6) + '" y="' + y + '" width="' + (toX - fromX + 12) + '" height="1.5" fill="#8a5c34"/>' +
      '<rect x="' + (fromX - 6) + '" y="' + (y + 6) + '" width="' + (toX - fromX + 12) + '" height="4" fill="#120b06" opacity="0.45"/>';
    let x = fromX;
    while (x < toX - 6) {
      const roll = random();
      if (roll < 0.035) {
        // Une petite fiole verte.
        markup += '<path d="M' + (x + 3) + ' ' + (y - 14) + ' h4 v4 l3 5 v5 h-10 v-5 l3 -5 Z" fill="#4f8a5a" opacity="0.85"/>' +
          '<rect x="' + (x + 3) + '" y="' + (y - 16) + '" width="4" height="2" fill="#8a6a3a"/>' +
          '<rect x="' + (x + 1) + '" y="' + (y - 7) + '" width="2" height="4" fill="#cfe8c0" opacity="0.6"/>';
        x += 13;
        continue;
      }
      if (roll < 0.065) {
        // Un sablier.
        markup += '<path d="M' + (x + 1) + ' ' + (y - 16) + ' h10 M' + (x + 1) + ' ' + y + ' h10" stroke="#8a6a3a" stroke-width="2"/>' +
          '<path d="M' + (x + 2) + ' ' + (y - 15) + ' h8 l-4 7 l4 7 h-8 l4 -7 Z" fill="#e8dcc0" opacity="0.7"/>' +
          '<path d="M' + (x + 4) + ' ' + (y - 2) + ' h4 l-2 -3 Z" fill="#d9b45a"/>';
        x += 14;
        continue;
      }
      const width = 6 + Math.floor(random() * 7);
      const height = 22 + Math.floor(random() * 12);
      const color = BOOK_COLORS[Math.floor(random() * BOOK_COLORS.length)];
      if (roll > 0.93) {
        // Un livre penché contre son voisin.
        markup += '<g transform="rotate(-14 ' + x + ' ' + y + ')"><rect x="' + x + '" y="' + (y - height) + '" width="' + (width - 1) + '" height="' + height + '" fill="' + color + '"/>' +
          '<rect x="' + x + '" y="' + (y - height + 4) + '" width="' + (width - 1) + '" height="2" fill="#d9b45a" opacity="0.45"/></g>';
        x += width + 5;
        continue;
      }
      markup += '<rect x="' + x + '" y="' + (y - height) + '" width="' + (width - 1) + '" height="' + height + '" fill="' + color + '"/>' +
        '<rect x="' + x + '" y="' + (y - height + 4) + '" width="' + (width - 1) + '" height="2" fill="#d9b45a" opacity="0.45"/>' +
        '<rect x="' + x + '" y="' + (y - 7) + '" width="' + (width - 1) + '" height="1.5" fill="#d9b45a" opacity="0.3"/>' +
        '<rect x="' + x + '" y="' + (y - height) + '" width="1.2" height="' + height + '" fill="#fff" opacity="0.12"/>' +
        '<rect x="' + (x + width - 2) + '" y="' + (y - height) + '" width="1" height="' + height + '" fill="#000" opacity="0.35"/>';
      x += width;
    }
    return markup;
  }

  // Galerie haute (visible sur les grands écrans) : rayonnages, fenêtre gothique au clair de lune, balustrade.
  function libraryUpperMarkup(random) {
    let markup = '';
    // Rayonnages du haut, à gauche et à droite de la fenêtre.
    for (const shelfY of [-14, -70, -126, -182, -238]) {
      markup += bookRowMarkup(random, -290, 92, shelfY);
      markup += bookRowMarkup(random, 208, 590, shelfY);
    }
    // Fenêtre gothique avec la lune et des étoiles.
    markup +=
      '<path d="M96 -6 V-140 Q150 -214 204 -140 V-6 Z" fill="#3a2414"/>' +
      '<path d="M104 -10 V-138 Q150 -202 196 -138 V-10 Z" fill="#1b2350"/>' +
      '<path d="M104 -10 V-138 Q150 -202 196 -138 V-10 Z" fill="url(#lib-night)"/>' +
      '<circle cx="170" cy="-128" r="15" fill="#f4ecd0"/><circle cx="164" cy="-132" r="3" fill="#ddd2ae"/><circle cx="175" cy="-122" r="2" fill="#ddd2ae"/>' +
      '<circle cx="122" cy="-120" r="1.2" fill="#fff" class="twinkle"/><circle cx="140" cy="-160" r="1" fill="#fff" class="twinkle slow"/>' +
      '<circle cx="186" cy="-90" r="1" fill="#fff" class="twinkle"/><circle cx="118" cy="-70" r="1.1" fill="#fff" class="twinkle slow"/>' +
      '<path d="M150 -192 V-10 M104 -98 H196 M104 -54 H196" stroke="#3a2414" stroke-width="4"/>' +
      '<path d="M104 -138 Q150 -202 196 -138" stroke="#5c3c22" stroke-width="3" fill="none"/>' +
      '<path d="M98 -8 H202" stroke="#6b4226" stroke-width="5"/>';
    // Balustrade de la galerie.
    markup += '<rect x="-300" y="-4" width="900" height="5" fill="#6b4226"/><rect x="-300" y="-4" width="900" height="1.5" fill="#9a6a3c"/>';
    for (let x = -296; x < 600; x += 16) {
      markup += '<path d="M' + x + ' 1 h6 v2 q-2 3 0 6 q2 3 0 6 v3 h-6 v-3 q-2 -3 0 -6 q2 -3 0 -6 Z" fill="#4a2e1a"/>';
    }
    markup += '<rect x="-300" y="18" width="900" height="4" fill="#5a3a22"/>';
    return markup;
  }

  // Mur de bibliothèque : boiseries, galerie haute, rayon de lune, un rang de livres par hauteur de planche, parquet.
  // Le décor a son propre tirage au sort, pour ne pas changer le hasard des énigmes.
  function drawLibrary(svg, random, height, shelfYs) {
    const decorRandom = Game.createRandom(31 + height + shelfYs.length * 7);
    let markup =
      '<defs>' +
      '<linearGradient id="lib-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c120b"/><stop offset="0.6" stop-color="#2a1b10"/><stop offset="1" stop-color="#21150c"/></linearGradient>' +
      '<linearGradient id="lib-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1030"/><stop offset="1" stop-color="#3a3f7a" stop-opacity="0.6"/></linearGradient>' +
      '<linearGradient id="lib-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd8ff" stop-opacity="0.16"/><stop offset="1" stop-color="#cfd8ff" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="lib-warm" cx="0.5" cy="0.3" r="0.6"><stop offset="0" stop-color="#f2b25a" stop-opacity="0.16"/><stop offset="1" stop-color="#f2b25a" stop-opacity="0"/></radialGradient>' +
      '</defs>' +
      '<rect x="-300" y="-600" width="900" height="' + (600 + height) + '" fill="url(#lib-wall)"/>';
    // Panneaux de boiserie, entre des pilastres.
    for (let x = -290; x < 600; x += 74) {
      markup += '<rect x="' + (x + 8) + '" y="30" width="58" height="' + (height - 74) + '" rx="2" fill="none" stroke="#3a2616" stroke-width="2"/>' +
        '<rect x="' + (x + 9) + '" y="31" width="56" height="1" fill="#5c3c22" opacity="0.6"/>' +
        '<rect x="' + (x - 2) + '" y="22" width="8" height="' + (height - 56) + '" fill="#2e1d11"/>' +
        '<rect x="' + (x - 2) + '" y="22" width="2" height="' + (height - 56) + '" fill="#5c3c22" opacity="0.5"/>';
    }
    // Veines du bois dans les panneaux.
    for (let index = 0; index < 26; index += 1) {
      const x = -280 + Math.floor(decorRandom() * 860);
      const y = 40 + Math.floor(decorRandom() * (height - 110));
      markup += '<path d="M' + x + ' ' + y + ' q3 10 0 22 q-3 10 0 20" stroke="#3a2616" stroke-width="1" fill="none" opacity="0.7"/>';
    }
    markup += libraryUpperMarkup(decorRandom);
    for (const y of shelfYs) {
      markup += bookRowMarkup(decorRandom, -150, 450, y);
    }
    // Parquet : lames, joints décalés, plinthe.
    const floorY = height - 34;
    markup += '<rect x="-300" y="' + floorY + '" width="900" height="34" fill="#4a2e1a"/>';
    for (let row = 0; row < 3; row += 1) {
      const y = floorY + 4 + row * 11;
      markup += '<path d="M-300 ' + y + ' H600" stroke="#2e1d11" stroke-width="1"/>';
      for (let x = -300 + row * 23; x < 600; x += 70) {
        markup += '<path d="M' + x + ' ' + y + ' v11" stroke="#2e1d11" stroke-width="1"/>' +
          '<rect x="' + (x + 4) + '" y="' + (y + 2) + '" width="30" height="1" fill="#6b4226" opacity="0.6"/>';
      }
    }
    markup += '<rect x="-300" y="' + (floorY - 6) + '" width="900" height="7" fill="#3b2616"/>' +
      '<rect x="-300" y="' + (floorY - 6) + '" width="900" height="1.5" fill="#6b4226"/>';
    // Rayon de lune qui descend de la fenêtre, avec de la poussière qui danse dedans.
    markup += '<path d="M104 -10 L196 -10 L120 ' + floorY + ' L-30 ' + floorY + ' Z" fill="url(#lib-beam)"/>';
    const motes = [[120, 30], [96, 70], [70, 120], [58, 170], [84, 210], [40, 240], [110, 100], [30, 200]];
    motes.forEach((point, index) => {
      const animation = index % 2 === 0 ? 'firefly' : 'firefly other';
      markup += '<circle class="' + animation + '" cx="' + point[0] + '" cy="' + point[1] + '" r="0.9" fill="#f6efd8" opacity="0.7"/>';
    });
    // Toiles d'araignée dans les coins de la galerie, lustre aux bougies.
    markup +=
      '<path d="M-60 -4 L-24 -4 M-60 -4 L-60 32 M-60 -4 L-30 26 M-48 -4 Q-50 8 -60 10 M-36 -4 Q-42 16 -60 22 M-42 12 Q-44 18 -54 20" stroke="#c9c2b0" stroke-width="0.6" fill="none" opacity="0.5"/>' +
      '<path d="M360 -4 L324 -4 M360 -4 L360 32 M360 -4 L330 26 M348 -4 Q350 8 360 10 M336 -4 Q342 16 360 22" stroke="#c9c2b0" stroke-width="0.6" fill="none" opacity="0.5"/>' +
      '<g class="sway"><path d="M150 -600 V-34" stroke="#2a1d12" stroke-width="2"/>' +
      '<path d="M120 -30 Q150 -16 180 -30" stroke="#8a6a2a" stroke-width="3" fill="none"/>' +
      '<path d="M150 -34 V-20" stroke="#8a6a2a" stroke-width="3"/>' +
      '<rect x="117" y="-40" width="6" height="10" fill="#efe6cf"/><rect x="147" y="-46" width="6" height="12" fill="#efe6cf"/><rect x="177" y="-40" width="6" height="10" fill="#efe6cf"/>' +
      '<g class="flicker"><ellipse cx="120" cy="-44" rx="2" ry="4" fill="#f2c14e"/></g>' +
      '<g class="flicker"><ellipse cx="150" cy="-50" rx="2" ry="4" fill="#f2c14e"/></g>' +
      '<g class="flicker"><ellipse cx="180" cy="-44" rx="2" ry="4" fill="#f2c14e"/></g>' +
      '<circle class="glow-pulse" cx="150" cy="-40" r="46" fill="url(#lib-warm)"/></g>' +
      '<rect x="-300" y="-600" width="900" height="' + (600 + height) + '" fill="url(#lib-warm)" opacity="0.8"/>';
    svgGroup(markup, svg);
  }

  // Le noir : seule une lueur autour du doigt (ou de la souris) éclaire la scène.
  // Les objets restent touchables même dans le noir.
  function addDarkness(api, radius, start) {
    const svg = api.scene;
    const layer = svgGroup(
      '<defs>' +
      '<radialGradient id="light-spot"><stop offset="0.45" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<mask id="darkness-mask" maskUnits="userSpaceOnUse" x="-300" y="-600" width="900" height="1600">' +
      '<rect x="-300" y="-600" width="900" height="1600" fill="#fff"/>' +
      '<circle class="light-spot" cx="' + start.x + '" cy="' + start.y + '" r="' + radius + '" fill="url(#light-spot)"/>' +
      '</mask>' +
      '</defs>' +
      '<rect x="-300" y="-600" width="900" height="1600" fill="#04050a" opacity="0.97" mask="url(#darkness-mask)"/>', svg, 'darkness');
    const spot = layer.querySelector('.light-spot');
    // Au doigt, la lueur est décalée vers le haut : sinon le doigt cache ce qu'il éclaire.
    function follow(event) {
      const point = Game.toSvgPoint(svg, event);
      const fingerOffset = event.pointerType === 'touch' ? radius * 0.9 : 0;
      spot.setAttribute('cx', point.x);
      spot.setAttribute('cy', point.y - fingerOffset);
    }
    svg.addEventListener('pointerdown', follow);
    svg.addEventListener('pointermove', follow);
    return {
      lightUp() {
        layer.classList.add('lit');
      },
      // Taille de la lueur : plus petite quand la lanterne faiblit, 0 quand elle s'éteint.
      setRadius(newRadius) {
        spot.setAttribute('r', newRadius);
      },
    };
  }

  // Plume-Noire, le corbeau, tourné vers la gauche. Origine : sous ses pattes.
  const CROW_MARKUP =
    '<path d="M6 -10 L22 -3 L8 -5 Z" fill="#1a1a22"/>' +
    '<ellipse cx="0" cy="-12" rx="11" ry="8" fill="#22222c"/>' +
    '<path class="crow-wing" d="M-2 -16 Q10 -22 15 -9 Q4 -12 -2 -8 Z" fill="#3a3a48"/>' +
    '<circle cx="-9" cy="-22" r="6" fill="#22222c"/>' +
    '<path d="M-14 -23.5 L-23 -20.5 L-14 -18.5 Z" fill="#d9b45a"/>' +
    '<circle cx="-10.5" cy="-23.5" r="1.7" fill="#f2c14e"/>' +
    '<circle cx="-10.9" cy="-23.5" r="0.8" fill="#111"/>' +
    '<path d="M-3 -4 V0 M3 -4 V0" stroke="#d9b45a" stroke-width="1.2"/>';

  function drawCrow(parent, x, y, scale) {
    const crow = svgGroup(CROW_MARKUP, parent, 'crow');
    crow.dataset.scale = scale;
    Game.moveCat(crow, x, y, 0);
    return crow;
  }

  function deskMarkup(x, y, width) {
    return '<rect x="' + x + '" y="' + y + '" width="' + width + '" height="9" fill="#6b4226"/>' +
      '<rect x="' + (x + 6) + '" y="' + (y + 9) + '" width="8" height="' + (326 - y - 9) + '" fill="#4a2e1a"/>' +
      '<rect x="' + (x + width - 14) + '" y="' + (y + 9) + '" width="8" height="' + (326 - y - 9) + '" fill="#4a2e1a"/>';
  }

  /* ------------------------------------------------------------------
     Salle 1 : dans le noir (astuce, facile) — nouvelle notion : la lueur qui suit le doigt
     ------------------------------------------------------------------ */

  const darkRoom = {
    id: 'c3-noir',
    goal: 'Allume une bougie dans la bibliothèque. Promène ton doigt pour éclairer le noir, et touche un objet pour le prendre.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Promène ton doigt sur l’écran : là où il passe, Scotty y voit un peu.',
      'Les allumettes sont sur le bureau, la bougie sur une étagère à droite. Prends les allumettes, choisis-les dans ton sac, puis touche la bougie.',
    ],
    victory: 'La bougie s’allume : des milliers de livres apparaissent, du sol au plafond. « Un chat cultivé se doit de fréquenter les bibliothèques », déclare Scotty.',
    build(api) {
      const svg = api.scene;
      drawLibrary(svg, api.random, 360, [70, 130, 190]);
      svgGroup(deskMarkup(50, 262, 90), svg);
      const matches = svgGroup(
        '<rect x="80" y="250" width="22" height="12" rx="2" fill="#c0392b"/>' +
        '<rect x="82" y="252" width="18" height="8" fill="#e9d3a8"/>' +
        '<path d="M86 250 v-6 M90 250 v-7" stroke="#e9d3a8" stroke-width="1.5"/>' +
        '<circle cx="86" cy="243" r="1.6" fill="#b8342f"/><circle cx="90" cy="242" r="1.6" fill="#b8342f"/>', svg);
      const candle = svgGroup(
        '<rect x="226" y="134" width="30" height="64" fill="#24180f"/>' +
        '<path d="M231 190 h20 l-3 -5 h-14 Z" fill="#c9a24a"/>' +
        '<rect x="237" y="164" width="8" height="21" fill="#efe6cf"/>' +
        '<path d="M241 164 v-4" stroke="#333" stroke-width="1"/>' +
        '<g class="candle-flame"><ellipse cx="241" cy="154" rx="3" ry="6" fill="#f2c14e"/><ellipse cx="241" cy="156" rx="1.5" ry="3" fill="#fff6d0"/></g>', svg);
      const globe = svgGroup(
        '<circle cx="232" cy="292" r="18" fill="#3f7fa6"/>' +
        '<path d="M222 282 q8 4 6 12 q6 4 12 -2 M236 300 q4 -6 10 -4" stroke="#6aa84f" stroke-width="4" fill="none"/>' +
        '<path d="M232 310 v10 M220 326 h24" stroke="#8a6f2a" stroke-width="3"/>', svg);
      Game.drawCat(svg, 160, 340, 0.85);
      Game.drawMouse(svg, 190, 340, 1);
      const darkness = addDarkness(api, 62, { x: 165, y: 300 });

      tap(matches, () => {
        if (api.bag.has('allumettes')) return;
        api.bag.add('allumettes');
        matches.style.display = 'none';
        Game.emote(svg, 91, 240, '✨');
      });
      // Le château du Baron est entouré au crayon rouge sur le globe : une punaise suffit à le dire.
      tap(globe, () => Game.emote(svg, 232, 270, '📍'));
      tap(candle, () => {
        if (api.bag.selected() !== 'allumettes') {
          Game.wiggle(candle);
          return;
        }
        api.bag.remove('allumettes');
        candle.classList.add('lit');
        darkness.lightUp();
        api.solve();
      });

      return {
        showHint(level) {
          if (level !== 2) return;
          if (api.bag.has('allumettes')) candle.classList.add('hinted');
          else matches.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : le rangement (logique, moyen)
     ------------------------------------------------------------------ */

  // Chaque étagère se lit de gauche à droite : seul le livre le plus à droite se déplace.
  // Minimum : 18 déplacements (vérifié par ordinateur).
  const SORT_START = ['BJBR', 'VRBV', 'VBVJ', 'JRJR', ''];
  const SORT_CAPACITY = 4;
  const SORT_COLORS = {
    R: { fill: '#b8342f', mark: '<circle cx="0" cy="0" r="3.4" fill="#f1e6d0"/>' },
    V: { fill: '#3f7d4f', mark: '<path d="M0 -3.8 L3.6 2.8 H-3.6 Z" fill="#f1e6d0"/>' },
    B: { fill: '#2f5d9a', mark: '<rect x="-3.1" y="-3.1" width="6.2" height="6.2" fill="#f1e6d0"/>' },
    J: { fill: '#c9962a', mark: '<path d="M0 -4 L3.8 0 L0 4 L-3.8 0 Z" fill="#3a2a14"/>' },
  };

  function lastBook(shelf) {
    return shelf[shelf.length - 1];
  }

  function canMoveBook(shelves, from, to) {
    if (from === to || shelves[from] === '') return false;
    if (shelves[to].length >= SORT_CAPACITY) return false;
    return shelves[to] === '' || lastBook(shelves[to]) === lastBook(shelves[from]);
  }

  function moveBook(shelves, from, to) {
    const next = shelves.slice();
    next[to] = shelves[to] + lastBook(shelves[from]);
    next[from] = shelves[from].slice(0, -1);
    return next;
  }

  function isShelfDone(shelf) {
    if (shelf === '') return true;
    if (shelf.length !== SORT_CAPACITY) return false;
    return shelf.split('').every(letter => letter === shelf[0]);
  }

  // Premier déplacement d'une solution la plus courte, ou null si on est bloqué.
  function firstSortMove(shelves) {
    const startKey = shelves.join('|');
    const firstMove = new Map([[startKey, null]]);
    const queue = [shelves];
    for (let index = 0; index < queue.length; index += 1) {
      const state = queue[index];
      const key = state.join('|');
      if (state.every(isShelfDone)) return firstMove.get(key);
      for (let from = 0; from < state.length; from += 1) {
        for (let to = 0; to < state.length; to += 1) {
          if (!canMoveBook(state, from, to)) continue;
          const next = moveBook(state, from, to);
          const nextKey = next.join('|');
          if (firstMove.has(nextKey)) continue;
          firstMove.set(nextKey, firstMove.get(key) || { from, to });
          queue.push(next);
        }
      }
    }
    return null;
  }

  const sortRoom = {
    id: 'c3-rangement',
    goal: 'Range une couleur par étagère. Touche une étagère puis une autre : son livre de droite va sur sa couleur ou une étagère vide.',
    type: 'logique',
    difficulty: 2,
    hints: [
      'Touche une étagère pour prendre son dernier livre (le plus à droite), puis une autre pour l’y poser : sur un livre de la même couleur, ou sur l’étagère vide.',
      'L’étagère vide est précieuse : ne la remplis pas de livres mélangés. Commence par la couleur dont les livres sont le plus près de la droite.',
    ],
    victory: 'Quatre étagères bien rangées, une par couleur. Derrière la dernière, un passage s’ouvre en grinçant. « Le désordre, très peu pour moi », ronronne Scotty.',
    build(api) {
      const svg = api.scene;
      const SHELF_YS = [72, 134, 196, 258, 320];
      const BOOK_WIDTH = 30;
      const FIRST_X = 88;
      drawLibrary(svg, api.random, 360, []);
      let markup = '';
      for (const y of SHELF_YS) {
        markup += '<rect x="70" y="' + y + '" width="160" height="7" fill="#6b4226"/>';
        markup += '<rect x="226" y="' + (y - 52) + '" width="6" height="59" fill="#4a3020"/>';
      }
      svgGroup('<rect x="60" y="332" width="180" height="6" fill="#120b06" opacity="0.5"/>' +
        '<rect x="64" y="14" width="172" height="316" fill="#3b2616"/>' +
        '<rect x="64" y="14" width="6" height="316" fill="#6b4226"/><rect x="64" y="14" width="2" height="316" fill="#9a6a3c"/>' +
        '<rect x="230" y="14" width="6" height="316" fill="#4a3020"/>' +
        '<path d="M56 14 H244 L236 2 H64 Z" fill="#6b4226"/><path d="M64 2 H236" stroke="#9a6a3c" stroke-width="1.5"/>' +
        '<path d="M130 2 Q150 -14 170 2 Z" fill="#6b4226"/><circle cx="150" cy="-3" r="3" fill="#d9b45a"/>' +
        '<rect x="66" y="330" width="10" height="6" fill="#4a3020"/><rect x="224" y="330" width="10" height="6" fill="#4a3020"/>' + markup, svg);
      const shelfGroups = SHELF_YS.map(y => {
        const group = svgGroup('<rect x="66" y="' + (y - 58) + '" width="168" height="62" fill="transparent"/><g class="shelf-books"></g>', svg, 'sort-shelf');
        return group;
      });
      Game.drawCat(svg, 268, 352, 0.75);
      Game.drawMouse(svg, 30, 352, 1);

      let shelves = SORT_START.slice();
      let selected = null;
      let moveCount = 0;
      const history = [];
      // La règle de pose n'est dite qu'au premier coup refusé ; ensuite l'étagère frétille seulement.
      let hasShownShelfRule = false;

      function render() {
        shelfGroups.forEach((group, shelfIndex) => {
          const shelf = shelves[shelfIndex];
          let books = '';
          for (let i = 0; i < shelf.length; i += 1) {
            const color = SORT_COLORS[shelf[i]];
            const isLifted = selected === shelfIndex && i === shelf.length - 1;
            const x = FIRST_X + i * BOOK_WIDTH;
            const top = SHELF_YS[shelfIndex] - 46 - (isLifted ? 10 : 0);
            books += '<g class="sort-book' + (isLifted ? ' lifted' : '') + '">' +
              '<rect x="' + x + '" y="' + top + '" width="' + (BOOK_WIDTH - 3) + '" height="46" rx="2" fill="' + color.fill + '"/>' +
              '<rect x="' + x + '" y="' + (top + 6) + '" width="' + (BOOK_WIDTH - 3) + '" height="2" fill="#000" opacity="0.25"/>' +
              '<rect x="' + x + '" y="' + (top + 38) + '" width="' + (BOOK_WIDTH - 3) + '" height="2" fill="#000" opacity="0.25"/>' +
              '<g transform="translate(' + (x + (BOOK_WIDTH - 3) / 2) + ' ' + (top + 23) + ')">' + color.mark + '</g>' +
              '</g>';
          }
          group.querySelector('.shelf-books').innerHTML = books;
          group.classList.toggle('selected', selected === shelfIndex);
        });
        stats.textContent = 'Déplacements : ' + moveCount + ' · minimum possible : 18';
      }

      function onShelf(shelfIndex) {
        if (api.isSolved()) return;
        api.clearHints();
        if (selected === null) {
          if (shelves[shelfIndex] !== '') selected = shelfIndex;
          render();
          return;
        }
        if (selected === shelfIndex) {
          selected = null;
          render();
          return;
        }
        if (!canMoveBook(shelves, selected, shelfIndex)) {
          Game.wiggle(shelfGroups[shelfIndex]);
          if (!hasShownShelfRule) {
            api.toast('Pas là : seulement sur un livre de la même couleur, ou sur une étagère vide.');
            hasShownShelfRule = true;
          }
          selected = null;
          render();
          return;
        }
        history.push({ shelves, moveCount });
        shelves = moveBook(shelves, selected, shelfIndex);
        moveCount += 1;
        selected = null;
        render();
        if (shelves.every(isShelfDone)) api.solve();
      }

      shelfGroups.forEach((group, shelfIndex) => tap(group, () => onShelf(shelfIndex)));

      const stats = Game.el('div', 'stats');
      const controls = Game.el('div', 'row');
      const undoButton = Game.el('button', 'button secondary small', 'Annuler');
      const restartButton = Game.el('button', 'button secondary small', 'Recommencer');
      undoButton.addEventListener('click', () => {
        if (history.length === 0 || api.isSolved()) return;
        const previous = history.pop();
        shelves = previous.shelves;
        moveCount = previous.moveCount;
        selected = null;
        render();
      });
      restartButton.addEventListener('click', () => {
        if (api.isSolved()) return;
        shelves = SORT_START.slice();
        moveCount = 0;
        selected = null;
        history.length = 0;
        api.clearHints();
        render();
      });
      controls.append(undoButton, restartButton);
      api.panel.append(stats, controls);
      render();

      return {
        showHint(level) {
          if (level !== 2) return '';
          const move = firstSortMove(shelves);
          if (move === null) {
            restartButton.classList.add('hinted');
            return 'D’ici, impossible de tout ranger : recommence ou annule quelques coups.';
          }
          shelfGroups[move.from].classList.add('hinted');
          return 'Le prochain bon coup part de l’étagère qui brille.';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : les vers de livre (mini-jeu, moyen)
     ------------------------------------------------------------------ */

  const WORM_GOAL = 15;
  const MAX_ESCAPES = 5;

  const wormRoom = {
    id: 'c3-vers',
    goal: 'Attrape 15 vers avant que 5 ne s’échappent. Touche chaque ver qui sort d’un trou, jamais Pépite : elle t’en retire 3.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Touche les vers dès qu’ils sortent des livres. Si Pépite pointe son museau, n’y touche surtout pas : ça fait perdre 3 vers.',
      'Ne regarde pas un trou en particulier : garde les yeux au milieu de l’étagère pour tout voir d’un coup.',
    ],
    victory: 'Quinze vers mis en bocal ! Les livres du Baron respirent. Pépite, vexée d’avoir été prise pour un ver, boude… trois secondes.',
    build(api) {
      const svg = api.scene;
      const HOLE_XS = [80, 150, 220];
      const HOLE_YS = [110, 190, 270];
      drawLibrary(svg, api.random, 360, [40]);
      svgGroup('<rect x="40" y="60" width="220" height="240" fill="#3b2616"/>', svg);
      const holes = [];
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          const x = HOLE_XS[col];
          const y = HOLE_YS[row];
          const color = BOOK_COLORS[(row * 3 + col) % BOOK_COLORS.length];
          svgGroup(
            '<rect x="' + (x - 28) + '" y="' + (y - 34) + '" width="56" height="62" rx="3" fill="' + color + '"/>' +
            '<rect x="' + (x - 28) + '" y="' + (y - 28) + '" width="56" height="3" fill="#d9b45a" opacity="0.5"/>' +
            '<rect x="' + (x - 38) + '" y="' + (y + 28) + '" width="76" height="6" fill="#6b4226"/>' +
            '<ellipse cx="' + x + '" cy="' + (y + 4) + '" rx="13" ry="9" fill="#120c08"/>', svg);
          const worm = svgGroup(
            '<path d="M' + x + ' ' + (y + 6) + ' q-6 -10 0 -18 q6 -8 0 -16" stroke="#9bc25a" stroke-width="9" fill="none" stroke-linecap="round"/>' +
            '<circle cx="' + (x - 2) + '" cy="' + (y - 30) + '" r="1.6" fill="#111"/><circle cx="' + (x + 3) + '" cy="' + (y - 30) + '" r="1.6" fill="#111"/>' +
            '<path d="M' + (x - 3) + ' ' + (y - 25) + ' q3 2 6 0" stroke="#111" stroke-width="1" fill="none"/>', svg, 'popper');
          const mouseHolder = svgGroup('', svg, 'popper');
          Game.drawMouse(mouseHolder, x + 8, y + 8, 1.6);
          const hit = svgGroup('<ellipse cx="' + x + '" cy="' + (y - 10) + '" rx="26" ry="30" fill="transparent"/>', svg);
          holes.push({ worm, mouse: mouseHolder, hit, occupant: null, token: 0, x, y });
        }
      }
      Game.drawCat(svg, 150, 352, 0.7);

      const status = Game.el('div', 'duel-status');
      api.panel.appendChild(status);

      let caught = 0;
      let escaped = 0;
      let isRunning = false;

      function updateStatus() {
        status.textContent = 'Vers : ' + caught + ' / ' + WORM_GOAL + '   Évadés : ' + escaped + ' / ' + MAX_ESCAPES;
      }

      function hide(hole) {
        hole.occupant = null;
        hole.token += 1;
        hole.worm.classList.remove('up');
        hole.mouse.classList.remove('up');
      }

      function spawn() {
        if (!isRunning || api.isSolved()) return;
        const freeHoles = holes.filter(hole => hole.occupant === null);
        if (freeHoles.length > 0) {
          const hole = freeHoles[Game.randomInt(api.random, 0, freeHoles.length - 1)];
          const isMouse = api.random() < 0.22;
          hole.occupant = isMouse ? 'pepite' : 'ver';
          hole.token += 1;
          const token = hole.token;
          (isMouse ? hole.mouse : hole.worm).classList.add('up');
          const visibleMs = Math.max(620, 1150 - caught * 32);
          api.later(() => {
            if (hole.token !== token) return;
            const wasWorm = hole.occupant === 'ver';
            hide(hole);
            if (wasWorm) onEscape();
          }, visibleMs);
        }
        api.later(spawn, Math.max(380, 720 - caught * 20) + api.random() * 250);
      }

      function onEscape() {
        escaped += 1;
        if (escaped >= MAX_ESCAPES) {
          // Les compteurs retombent à zéro sous les yeux du joueur : la secousse suffit.
          api.shakeScene();
          caught = 0;
          escaped = 0;
        }
        updateStatus();
      }

      holes.forEach(hole => {
        tap(hole.hit, () => {
          if (!isRunning || hole.occupant === null) return;
          if (hole.occupant === 'pepite') {
            caught = Math.max(0, caught - 3);
            api.shakeScene();
            Game.emote(svg, hole.x, hole.y - 44, '😾');
          } else {
            caught += 1;
            Game.playTone(660 + caught * 20, 90);
          }
          hide(hole);
          updateStatus();
          if (caught >= WORM_GOAL) {
            isRunning = false;
            holes.forEach(hide);
            api.solve();
          }
        });
      });

      // Compte à rebours, puis la chasse démarre toute seule.
      const countdown = svgGroup('<text x="150" y="200" text-anchor="middle" font-size="64" fill="#f2c14e" font-family="Georgia" stroke="#24180f" stroke-width="3" paint-order="stroke"></text>', svg);
      const countdownText = countdown.querySelector('text');
      ['3', '2', '1', 'Go !'].forEach((label, index) => {
        api.later(() => {
          countdownText.textContent = label;
        }, 600 + index * 700);
      });
      api.later(() => {
        countdown.remove();
        isRunning = true;
        spawn();
      }, 600 + 4 * 700);
      updateStatus();
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : les cavaliers (logique, difficile) — nouvelle notion : les déplacements des échecs
     ------------------------------------------------------------------ */

  // Plateau 3 × 3 numéroté de 0 à 8. Un cavalier saute en L ; la case du milieu est inatteignable.
  const KNIGHT_JUMPS = {
    0: [5, 7],
    1: [6, 8],
    2: [3, 7],
    3: [2, 8],
    4: [],
    5: [0, 6],
    6: [1, 5],
    7: [0, 2],
    8: [1, 3],
  };
  const KNIGHT_START = ['w', '', 'w', '', '', '', 'b', '', 'b'];

  const KNIGHT_MARKUP =
    '<path d="M-15 19 H15 L12 11 H-12 Z" class="knight-base"/>' +
    '<path d="M-10 11 Q-12 -3 -5 -11 L-3 -20 L3 -13 Q13 -10 14 1 L6 0 L2 4 Q7 7 9 11 Z" class="knight-body"/>' +
    '<circle cx="3" cy="-7" r="1.6" class="knight-eye"/>';

  const knightRoom = {
    id: 'c3-cavaliers',
    goal: 'Amène les cavaliers blancs en bas et les noirs en haut. Touche un cavalier, puis une case où il peut sauter en L.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Un cavalier saute en L : deux cases dans un sens, une sur le côté. Touche un cavalier, puis une case marquée. Les blancs doivent finir en bas, les noirs en haut.',
      'Suis les sauts possibles d’une case à l’autre : les 8 cases du bord forment un grand cercle. Les cavaliers tournent tous dans le même sens autour de ce cercle, sans jamais se doubler.',
    ],
    victory: 'Les cavaliers ont changé de camp. Clic ! Le tiroir secret de la table d’échecs s’ouvre. « Échec et mat, Baron », souffle Scotty.',
    viewBox: '0 0 300 300',
    build(api) {
      const svg = api.scene;
      const CELL = 72;
      const OFFSET_X = 42;
      const OFFSET_Y = 30;
      drawLibrary(svg, api.random, 300, []);
      svgGroup('<rect x="' + (OFFSET_X - 14) + '" y="' + (OFFSET_Y - 14) + '" width="' + (CELL * 3 + 28) + '" height="' + (CELL * 3 + 28) + '" rx="6" fill="#5c3c22"/>', svg);
      const cells = [];
      for (let cell = 0; cell < 9; cell += 1) {
        const x = OFFSET_X + (cell % 3) * CELL;
        const y = OFFSET_Y + Math.floor(cell / 3) * CELL;
        const isLight = (cell % 2) === 0;
        const group = svgGroup(
          '<rect x="' + x + '" y="' + y + '" width="' + CELL + '" height="' + CELL + '" fill="' + (isLight ? '#e8d6b0' : '#8a6440') + '"/>' +
          '<circle class="target-dot" cx="' + (x + CELL / 2) + '" cy="' + (y + CELL / 2) + '" r="9"/>', svg, 'knight-cell');
        cells.push(group);
      }
      svgGroup(
        '<path d="M' + (OFFSET_X + CELL * 1.5 - 9) + ' ' + (OFFSET_Y + CELL * 1.5 + 16) + ' h18 l-3 -5 h-12 Z" fill="#c9a24a"/>' +
        '<rect x="' + (OFFSET_X + CELL * 1.5 - 4) + '" y="' + (OFFSET_Y + CELL * 1.5 - 10) + '" width="8" height="21" fill="#efe6cf"/>' +
        '<ellipse cx="' + (OFFSET_X + CELL * 1.5) + '" cy="' + (OFFSET_Y + CELL * 1.5 - 16) + '" rx="3" ry="6" fill="#f2c14e"/>', svg);

      let board = KNIGHT_START.slice();
      let selected = null;
      let moveCount = 0;
      const pieces = [];

      function cellCenter(cell) {
        return { x: OFFSET_X + (cell % 3) * CELL + CELL / 2, y: OFFSET_Y + Math.floor(cell / 3) * CELL + CELL / 2 + 2 };
      }

      function buildPieces() {
        for (const piece of pieces) {
          piece.element.remove();
        }
        pieces.length = 0;
        board.forEach((color, cell) => {
          if (color === '') return;
          const element = svgGroup(KNIGHT_MARKUP, svg, 'knight ' + (color === 'w' ? 'white' : 'black'));
          element.style.pointerEvents = 'none';
          const center = cellCenter(cell);
          Game.place(element, center.x, center.y, 0, 'scale(1.3)');
          pieces.push({ element, cell });
        });
      }

      function refreshTargets() {
        cells.forEach((group, cell) => {
          const isTarget = selected !== null && KNIGHT_JUMPS[selected].includes(cell) && board[cell] === '';
          group.classList.toggle('target', isTarget);
          group.classList.toggle('selected', cell === selected);
        });
        stats.textContent = 'Sauts : ' + moveCount + ' · minimum possible : 16';
      }

      function isSwapped() {
        return board[0] === 'b' && board[2] === 'b' && board[6] === 'w' && board[8] === 'w';
      }

      function onCell(cell) {
        if (api.isSolved()) return;
        api.clearHints();
        if (board[cell] !== '') {
          selected = selected === cell ? null : cell;
          refreshTargets();
          return;
        }
        if (selected === null) return;
        if (!KNIGHT_JUMPS[selected].includes(cell)) {
          // Les cases où il peut sauter sont déjà marquées d'un point : le cavalier frétille, sans message.
          const selectedPiece = pieces.find(item => item.cell === selected);
          Game.wiggle(selectedPiece.element);
          return;
        }
        board[cell] = board[selected];
        board[selected] = '';
        const piece = pieces.find(item => item.cell === selected);
        piece.cell = cell;
        const center = cellCenter(cell);
        Game.place(piece.element, center.x, center.y, 260, 'scale(1.3)');
        selected = null;
        moveCount += 1;
        refreshTargets();
        if (isSwapped()) api.later(() => api.solve(), 300);
      }

      cells.forEach((group, cell) => tap(group, () => onCell(cell)));

      const stats = Game.el('div', 'stats');
      const restartButton = Game.el('button', 'button secondary small', 'Recommencer');
      restartButton.addEventListener('click', () => {
        if (api.isSolved()) return;
        board = KNIGHT_START.slice();
        selected = null;
        moveCount = 0;
        buildPieces();
        refreshTargets();
      });
      api.panel.append(stats, restartButton);
      buildPieces();
      refreshTargets();
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : le grimoire chatouilleux (astuce, moyen)
     ------------------------------------------------------------------ */

  const featherRoom = {
    id: 'c3-plume',
    goal: 'Ouvre le grimoire qui refuse de s’ouvrir. Touche-le pour l’examiner, et fouille la pièce : des objets se font glisser.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Le grimoire glousse quand Scotty l’effleure. Il te faudrait quelque chose de léger et doux… cherche bien, même sous les meubles.',
      'Déplace le tapis : une plume est cachée dessous. Prends-la, choisis-la dans ton sac, puis frotte-la sur le grimoire en faisant des allers-retours.',
    ],
    victory: 'Le grimoire éclate de rire et s’ouvre en grand. Entre ses pages : une petite clé de bronze. « Le rire, meilleure des serrures », philosophe Scotty.',
    build(api) {
      const svg = api.scene;
      drawLibrary(svg, api.random, 360, [70, 130]);
      svgGroup(
        '<ellipse cx="216" cy="327" rx="34" ry="4" fill="#120b06" opacity="0.5"/>' +
        '<path d="M196 326 L206 214 H226 L236 326 Z" fill="#5c3c22"/>' +
        '<path d="M206 214 H211 L203 326 H196 Z" fill="#7a5030"/>' +
        '<path d="M188 326 h56 v-8 q-28 -8 -56 0 Z" fill="#4a2e1a"/>' +
        '<circle cx="216" cy="262" r="6" fill="none" stroke="#3a2414" stroke-width="2"/><path d="M216 270 v30" stroke="#3a2414" stroke-width="2"/>' +
        '<path d="M176 220 L256 220 L248 200 L184 200 Z" fill="#6b4226"/>' +
        '<path d="M176 220 L256 220 L255 223 L177 223 Z" fill="#3a2414"/><path d="M184 200 H248" stroke="#9a6a3c" stroke-width="1.5"/>', svg);
      const feather = svgGroup(
        '<path d="M70 322 Q96 300 128 312 Q100 314 70 322 Z" fill="#1d1d26"/>' +
        '<path d="M70 322 L128 312" stroke="#55556a" stroke-width="1"/>', svg);
      const rug = svgGroup(
        '<path d="M34 316 l-5 -2 M34 320 l-6 0 M34 324 l-5 2 M166 316 l5 -2 M166 320 l6 0 M166 324 l5 2" stroke="#d9b45a" stroke-width="1.4"/>' +
        '<ellipse cx="100" cy="320" rx="64" ry="16" fill="#8e2f3a"/>' +
        '<ellipse cx="100" cy="318" rx="60" ry="12" fill="#a23a46" opacity="0.5"/>' +
        '<ellipse cx="100" cy="320" rx="52" ry="11" fill="none" stroke="#d9b45a" stroke-width="2" stroke-dasharray="4 3"/>' +
        '<path d="M100 313 l6 7 l-6 7 l-6 -7 Z M76 320 l4 -4 l4 4 l-4 4 Z M116 320 l4 -4 l4 4 l-4 4 Z" fill="#d9b45a" opacity="0.8"/>', svg);
      const book = svgGroup(
        '<rect x="186" y="170" width="60" height="32" rx="4" fill="#6b2a4a"/>' +
        '<rect x="190" y="166" width="52" height="6" fill="#efe2c4"/>' +
        '<rect x="210" y="166" width="10" height="38" fill="#3a2a1a"/>' +
        '<circle cx="200" cy="184" r="3.5" fill="#fff"/><circle cx="232" cy="184" r="3.5" fill="#fff"/>' +
        '<circle class="book-pupil" cx="200" cy="185" r="1.8" fill="#111"/><circle class="book-pupil" cx="232" cy="185" r="1.8" fill="#111"/>' +
        '<path class="book-mouth" d="M206 194 q10 5 20 0" stroke="#111" stroke-width="1.5" fill="none"/>', svg, 'grimoire');
      Game.drawCat(svg, 44, 352, 0.8);
      Game.drawMouse(svg, 270, 352, 1);

      let isRugMoved = false;
      let tickles = 0;
      let lastX = null;
      let lastDirection = 0;
      let isTickling = false;
      // Le grimoire explique qu'il est chatouilleux au premier toucher ; ensuite il glousse seulement.
      let hasDescribedBook = false;

      Game.makeDraggable(svg, rug, {
        onDrop(point, offset) {
          if (Math.abs(offset.x) + Math.abs(offset.y) > 40 && !isRugMoved) {
            isRugMoved = true;
            Game.emote(svg, 99, 302, '❗');
          }
          return true;
        },
        onTap() {
          // Le tapis frétille : il bouge, on peut le tirer.
          Game.wiggle(rug);
        },
      });

      tap(feather, () => {
        if (api.bag.has('plume')) return;
        api.bag.add('plume');
        feather.style.display = 'none';
        // Gardé en texte : un morceau d'histoire (le complice du Baron, c'est le corbeau du boss), une seule fois.
        api.toast('Une plume noire… Pépite frissonne : « Le Baron aurait-il un complice ? »', 4000);
      });

      function giggle() {
        book.classList.remove('giggling');
        void book.getBoundingClientRect();
        book.classList.add('giggling');
      }

      book.addEventListener('pointerdown', event => {
        if (api.bag.selected() !== 'plume') return;
        event.preventDefault();
        Game.capturePointer(book, event);
        isTickling = true;
        lastX = Game.toSvgPoint(svg, event).x;
        lastDirection = 0;
      });
      book.addEventListener('pointermove', event => {
        if (!isTickling || api.isSolved()) return;
        const x = Game.toSvgPoint(svg, event).x;
        const dx = x - lastX;
        if (Math.abs(dx) < 4) return;
        const direction = dx > 0 ? 1 : -1;
        if (lastDirection !== 0 && direction !== lastDirection) {
          tickles += 1;
          giggle();
          if (tickles >= 8) openBook();
        }
        lastDirection = direction;
        lastX = x;
      });
      function stopTickling() {
        isTickling = false;
      }
      book.addEventListener('pointerup', stopTickling);
      book.addEventListener('pointercancel', stopTickling);

      tap(book, () => {
        if (api.isSolved()) return;
        giggle();
        if (api.bag.selected() === 'plume') {
          // Un simple toucher ne suffit pas : la flèche montre le geste, frotter en allers-retours.
          Game.emote(svg, 216, 160, tickles === 0 ? '↔️' : '😆');
          return;
        }
        if (hasDescribedBook) {
          Game.emote(svg, 216, 160, '🤭');
          return;
        }
        // Gardé en texte une fois : « il est chatouilleux » est l'indice de la salle.
        api.toast('Un grimoire sanglé, qui refuse de s’ouvrir. Il glousse quand Scotty l’effleure du bout des moustaches.');
        hasDescribedBook = true;
      });

      function openBook() {
        api.bag.remove('plume');
        book.classList.add('open');
        api.solve();
      }

      return {
        showHint(level) {
          if (level !== 2) return;
          if (!isRugMoved) rug.classList.add('hinted');
          else if (!api.bag.has('plume')) feather.classList.add('hinted');
          else book.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : les bustes menteurs (logique, moyen)
     ------------------------------------------------------------------ */

  // Quatre bustes, douze livres. Un seul buste ment, les trois autres disent la vérité.
  // Chaque buste dit une phrase simple : où est (ou n'est pas) la clé, ou qui ment, qui dit vrai.
  // Les phrases sont tirées au hasard jusqu'à ce qu'une seule situation (qui ment, où est la clé) les respecte
  // toutes, et que chaque autre menteur possible mène à une contradiction : on la trouve de tête,
  // en essayant chaque buste comme menteur.
  // Un mauvais livre se referme d'un coup, les livres restent verrouillés quelques secondes (plus longtemps
  // à chaque erreur) et les bustes changent de discours : avec douze livres, essayer au hasard ne paie pas.
  const BUST_NAMES = ['Grimoire', 'Virgule', 'Index', 'Parchemin'];
  const BUST_COUNT = 4;
  const BOOK_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const BOOK_COUNT = 12;
  // Les phrases sur la clé reviennent deux fois plus souvent que celles sur les bustes.
  const STATEMENT_KINDS = ['key', 'key', 'notkey', 'notkey', 'liar', 'honest'];
  // Livres cités par les phrases d'une même énigme : peu nombreux, pour que les phrases se croisent.
  const NAMED_BOOK_COUNT = 3;
  // Verrouillage après un mauvais livre : 5 s la première fois, puis 10 s, puis 15 s.
  const BUST_LOCK_SECONDS = [5, 10, 15];

  function pickNamedBooks(random) {
    const books = [];
    while (books.length < NAMED_BOOK_COUNT) {
      const book = Game.randomInt(random, 0, BOOK_COUNT - 1);
      if (!books.includes(book)) books.push(book);
    }
    return books;
  }

  function randomOtherBust(random, speaker) {
    let bust = Game.randomInt(random, 0, BUST_COUNT - 1);
    while (bust === speaker) {
      bust = Game.randomInt(random, 0, BUST_COUNT - 1);
    }
    return bust;
  }

  // Une phrase : son genre, le buste dont elle parle (jamais celui qui la dit) et le livre qu'elle cite.
  function randomStatement(random, speaker, namedBooks) {
    return {
      kind: STATEMENT_KINDS[Game.randomInt(random, 0, STATEMENT_KINDS.length - 1)],
      bust: randomOtherBust(random, speaker),
      book: namedBooks[Game.randomInt(random, 0, namedBooks.length - 1)],
    };
  }

  function isStatementTrue(statement, world) {
    if (statement.kind === 'liar') return world.liar === statement.bust;
    if (statement.kind === 'honest') return world.liar !== statement.bust;
    if (statement.kind === 'key') return world.key === statement.book;
    return world.key !== statement.book;
  }

  // Toutes les situations (qui ment, où est la clé) où le menteur dit faux et les trois autres disent vrai.
  function consistentWorlds(statements) {
    const worlds = [];
    for (let liar = 0; liar < BUST_COUNT; liar += 1) {
      for (let key = 0; key < BOOK_COUNT; key += 1) {
        const world = { liar, key };
        let isConsistent = true;
        for (let bust = 0; bust < BUST_COUNT; bust += 1) {
          const shouldBeTrue = bust !== liar;
          if (isStatementTrue(statements[bust], world) !== shouldBeTrue) isConsistent = false;
        }
        if (isConsistent) worlds.push(world);
      }
    }
    return worlds;
  }

  // Trop facile : aucune phrase sur les bustes, ou la clé se lit sans chercher le menteur
  // (en croyant toutes les phrases sur la clé, il ne reste qu'un livre possible).
  function isTooEasy(statements) {
    let bustMentions = 0;
    for (const statement of statements) {
      if (statement.kind === 'liar' || statement.kind === 'honest') bustMentions += 1;
    }
    if (bustMentions === 0) return true;
    let booksLeftForANaiveReader = 0;
    for (let key = 0; key < BOOK_COUNT; key += 1) {
      let isPossible = true;
      for (const statement of statements) {
        const isAboutKey = statement.kind === 'key' || statement.kind === 'notkey';
        if (isAboutKey && !isStatementTrue(statement, { liar: -1, key })) isPossible = false;
      }
      if (isPossible) booksLeftForANaiveReader += 1;
    }
    return booksLeftForANaiveReader === 1;
  }

  function generateBusts(random) {
    while (true) {
      const namedBooks = pickNamedBooks(random);
      const statements = [];
      for (let speaker = 0; speaker < BUST_COUNT; speaker += 1) {
        statements.push(randomStatement(random, speaker, namedBooks));
      }
      const worlds = consistentWorlds(statements);
      if (worlds.length === 1 && !isTooEasy(statements)) {
        return { statements, world: worlds[0] };
      }
    }
  }

  function statementText(statement) {
    let text = '';
    if (statement.kind === 'liar') text = BUST_NAMES[statement.bust] + ' ment.';
    if (statement.kind === 'honest') text = BUST_NAMES[statement.bust] + ' dit la vérité.';
    if (statement.kind === 'key') text = 'La clé est dans le livre ' + BOOK_NUMERALS[statement.book] + '.';
    if (statement.kind === 'notkey') text = 'La clé n’est pas dans le livre ' + BOOK_NUMERALS[statement.book] + '.';
    return '« ' + text + ' »';
  }

  const bustRoom = {
    id: 'c3-bustes',
    goal: 'Touche le livre qui cache la clé. Sur les 4 bustes, un seul ment : trouve lequel, et crois les trois autres.',
    type: 'logique',
    difficulty: 2,
    hints: [
      'Un seul buste ment. Cherche deux phrases qui ne peuvent pas être vraies en même temps : le menteur est forcément l’un de ces deux bustes.',
      'Essaie chaque buste comme menteur : crois les trois autres et vérifie que sa phrase à lui est bien fausse. Un seul choix tient debout. Et si le menteur dit « la clé n’est pas dans le livre V »… elle y est.',
    ],
    victory: 'Scotty ouvre le bon livre : la clé y dort, entre deux pages. Les bustes se figent, vexés d’avoir été percés à jour.',
    build(api) {
      const svg = api.scene;
      const BUST_XS = [45, 115, 185, 255];
      // Deux rangées de six livres : le haut des livres de chaque rangée, et le milieu de chaque livre.
      const BOOK_ROW_TOPS = [174, 252];
      const BOOK_XS = [40, 84, 128, 172, 216, 260];
      const BOOK_HEIGHT = 48;
      drawLibrary(svg, api.random, 360, [60]);
      let decor = '<rect x="-300" y="150" width="900" height="8" fill="#6b4226"/>' +
        '<rect x="-300" y="222" width="900" height="8" fill="#6b4226"/>' +
        '<rect x="-300" y="300" width="900" height="8" fill="#6b4226"/>';
      BUST_XS.forEach((x, bust) => {
        decor += '<rect x="' + (x - 26) + '" y="128" width="52" height="22" fill="#b9b4aa"/>' +
          '<path d="M' + (x - 18) + ' 128 Q' + x + ' 100 ' + (x + 18) + ' 128 Z" fill="#d8d3c8"/>' +
          '<ellipse cx="' + x + '" cy="92" rx="12" ry="14" fill="#e3ded3"/>' +
          '<path d="M' + (x - 5) + ' 90 h3 M' + (x + 2) + ' 90 h3" stroke="#8a857a" stroke-width="1.2"/>' +
          '<text x="' + x + '" y="144" text-anchor="middle" font-size="9" fill="#3a3328" font-family="Georgia">' + BUST_NAMES[bust] + '</text>';
      });
      decor += '<path d="M' + (BUST_XS[0] - 13) + ' 84 q13 -16 26 0" fill="#c9c4b8"/>' +
        '<path d="M' + (BUST_XS[1] - 8) + ' 100 q8 14 16 0" fill="#c9c4b8"/>' +
        '<circle cx="' + (BUST_XS[2] - 4) + '" cy="90" r="3.5" fill="none" stroke="#8a857a"/><circle cx="' + (BUST_XS[2] + 4) + '" cy="90" r="3.5" fill="none" stroke="#8a857a"/>' +
        '<path d="M' + (BUST_XS[3] - 12) + ' 82 h24 l-4 -10 h-16 Z" fill="#c9c4b8"/>';
      // Un bougeoir posé par terre : sa flamme faiblit pendant que les livres sont verrouillés.
      decor += '<path d="M262 326 h20 l-3 -5 h-14 Z" fill="#c9a24a"/>' +
        '<rect x="268" y="301" width="8" height="20" fill="#efe6cf"/>' +
        '<path d="M272 301 v-4" stroke="#333" stroke-width="1"/>';
      svgGroup(decor, svg);
      const candleLight = svgGroup(
        '<g class="flicker"><ellipse cx="272" cy="291" rx="3" ry="6" fill="#f2c14e"/><ellipse cx="272" cy="293" rx="1.5" ry="3" fill="#fff6d0"/></g>' +
        '<circle class="glow-pulse" cx="272" cy="294" r="30" fill="url(#lib-warm)"/>', svg);

      function bookCenterX(index) {
        return BOOK_XS[index % BOOK_XS.length];
      }

      function bookTop(index) {
        return BOOK_ROW_TOPS[Math.floor(index / BOOK_XS.length)];
      }

      const books = [];
      for (let index = 0; index < BOOK_COUNT; index += 1) {
        const x = bookCenterX(index);
        const top = bookTop(index);
        const book = svgGroup(
          '<rect x="' + (x - 17) + '" y="' + top + '" width="34" height="' + BOOK_HEIGHT + '" rx="3" fill="' + BOOK_COLORS[index % BOOK_COLORS.length] + '"/>' +
          '<rect x="' + (x - 17) + '" y="' + (top + 5) + '" width="34" height="3" fill="#d9b45a" opacity="0.6"/>' +
          '<text x="' + x + '" y="' + (top + 32) + '" text-anchor="middle" font-size="12" fill="#f1e6d0" font-family="Georgia">' + BOOK_NUMERALS[index] + '</text>', svg, 'bust-book');
        books.push(book);
      }
      Game.drawCat(svg, 150, 352, 0.7);

      // Règle du mécanisme, gardée en texte : sans elle, l'énigme n'a pas de solution.
      const note = Game.el('div', 'panel-note', 'Un seul buste ment, les trois autres disent la vérité. Un mauvais livre bloque tout quelques secondes, et les phrases changent.');
      const list = Game.el('div', 'clues');
      api.panel.append(note, list);

      let puzzle = generateBusts(api.random);
      let wrongBooks = 0;
      let isLocked = false;

      // Pendant le verrouillage, les bustes réfléchissent à leurs nouveaux mensonges : leurs phrases sont cachées.
      function showStatements() {
        list.replaceChildren();
        puzzle.statements.forEach((statement, bust) => {
          const text = isLocked ? '…' : statementText(statement);
          const line = Game.el('div', 'clue');
          line.append(Game.el('strong', 'bust-name', BUST_NAMES[bust]), Game.el('span', 'clue-text', text));
          list.appendChild(line);
        });
      }

      // Livres assombris et bougie faible : on voit qu'il faut attendre.
      function setLocked(locked) {
        isLocked = locked;
        for (const book of books) {
          book.setAttribute('opacity', locked ? '0.35' : '1');
        }
        candleLight.setAttribute('opacity', locked ? '0.2' : '1');
        showStatements();
      }

      // Le livre s'ouvre un instant… et se referme d'un coup : il est vide.
      function slamBook(index) {
        const x = bookCenterX(index);
        const top = bookTop(index);
        const pages = svgGroup(
          '<path d="M' + x + ' ' + (top + 2) + ' L' + (x - 28) + ' ' + (top - 10) + ' L' + (x - 28) + ' ' + (top + 38) + ' L' + x + ' ' + (top + BOOK_HEIGHT) + ' Z" fill="#efe2c4" stroke="#8d7a5a"/>' +
          '<path d="M' + x + ' ' + (top + 2) + ' L' + (x + 28) + ' ' + (top - 10) + ' L' + (x + 28) + ' ' + (top + 38) + ' L' + x + ' ' + (top + BOOK_HEIGHT) + ' Z" fill="#f4ead2" stroke="#8d7a5a"/>', svg);
        pages.style.pointerEvents = 'none';
        api.later(() => {
          pages.remove();
          api.shakeScene();
          Game.emote(svg, x, top - 6, '💨');
          // Les bustes ricanent tous : aucun ne trahit le menteur.
          for (const bustX of BUST_XS) {
            Game.emote(svg, bustX, 72, '😏');
          }
        }, 260);
      }

      books.forEach((book, index) => {
        tap(book, () => {
          if (api.isSolved()) return;
          if (isLocked) {
            Game.wiggle(book);
            return;
          }
          if (index === puzzle.world.key) {
            api.solve();
            return;
          }
          api.clearHints();
          slamBook(index);
          const lockSeconds = BUST_LOCK_SECONDS[Math.min(wrongBooks, BUST_LOCK_SECONDS.length - 1)];
          wrongBooks += 1;
          // Gardé en texte : que les phrases vont changer ne se voit pas tout de suite.
          api.toast('Vide ! Les bustes ricanent et préparent de nouvelles phrases.');
          puzzle = generateBusts(api.random);
          setLocked(true);
          api.later(() => setLocked(false), lockSeconds * 1000);
        });
      });
      showStatements();

      return {
        showHint(level) {
          if (level !== 2) return '';
          return 'Coup de pouce : ' + BUST_NAMES[puzzle.world.liar] + ' est le menteur.';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : la pile de livres (téléphone, moyen)
     ------------------------------------------------------------------ */

  const STACK_GOAL_SECONDS = 14;

  const stackRoom = {
    id: 'c3-pile',
    goal: 'Garde la pile debout jusqu’à remplir la jauge. Quand elle penche, ramène-la : penche le téléphone ou maintiens ◀ ou ▶.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'Penche le téléphone du côté où tu veux que la pile aille. Sans capteur, maintiens le bouton de gauche ou de droite.',
      'Corrige tôt et par petites touches : quand la pile penche à droite, penche vers la gauche juste un instant. Attention aux coups d’aile du corbeau.',
    ],
    victory: 'Pépite redescend, la clé entre les dents. La pile s’écroule une seconde trop tard : Scotty atterrit sur ses pattes, évidemment.',
    build(api) {
      const svg = api.scene;
      drawLibrary(svg, api.random, 360, [60, 120]);
      svgGroup('<rect x="200" y="150" width="120" height="7" fill="#6b4226"/>' +
        '<path d="M262 142 a4 4 0 1 1 0.1 0 M264 146 h10 v3 M270 146 v4" stroke="#e2b955" stroke-width="2" fill="none"/>', svg);
      const mouse = Game.drawMouse(svg, 230, 150, 1);
      const crow = drawCrow(svg, 40, 100, 1.4);
      let markup = '';
      const bookHeights = [20, 16, 22, 18, 17, 21];
      let top = 326;
      bookHeights.forEach((height, index) => {
        const width = 70 - index * 4 + (index % 2) * 8;
        top -= height;
        markup += '<rect x="' + (150 - width / 2) + '" y="' + top + '" width="' + width + '" height="' + height + '" rx="2" fill="' + BOOK_COLORS[index % BOOK_COLORS.length] + '"/>' +
          '<rect x="' + (150 - width / 2) + '" y="' + (top + height - 4) + '" width="' + width + '" height="2" fill="#efe2c4" opacity="0.7"/>';
      });
      const stack = svgGroup(markup, svg, 'book-stack');
      Game.drawCat(stack, 150, top, 0.8);

      const progress = Game.el('div', 'progress');
      const progressFill = Game.el('div', 'progress-fill');
      progress.appendChild(progressFill);
      const row = Game.el('div', 'row');
      const leftButton = Game.el('button', 'hold-button half', '◀');
      const rightButton = Game.el('button', 'hold-button half', '▶');
      row.append(leftButton, rightButton);
      api.panel.append(progress, row);
      let sensorControl = 0;
      const tilt = api.onTilt(x => {
        sensorControl = x;
      });
      const recalibrate = Game.el('button', 'button secondary small', 'Recalibrer');
      recalibrate.addEventListener('click', () => tilt.recalibrate());
      api.panel.appendChild(recalibrate);
      Game.addSensorButton(api.panel, api.toast);

      let touchControl = 0;
      let angle = 0.04;
      let speed = 0;
      let heldTime = 0;
      let gustTimer = 2.5;
      let isFalling = false;

      function holdButton(button, direction) {
        button.addEventListener('pointerdown', event => {
          event.preventDefault();
          Game.capturePointer(button, event);
          touchControl = direction;
          button.classList.add('pressed');
        });
        function release() {
          touchControl = 0;
          button.classList.remove('pressed');
        }
        button.addEventListener('pointerup', release);
        button.addEventListener('pointercancel', release);
      }
      holdButton(leftButton, -0.75);
      holdButton(rightButton, 0.75);

      function fall() {
        isFalling = true;
        // La pile bascule et la jauge retombe à zéro : la secousse suffit.
        api.shakeScene();
        api.later(() => {
          angle = 0.04;
          speed = 0;
          heldTime = 0;
          gustTimer = 2.5;
          isFalling = false;
        }, 1300);
      }

      api.onFrame(elapsed => {
        if (api.isSolved()) return;
        if (!isFalling) {
          const control = touchControl !== 0 ? touchControl : Math.max(-1, Math.min(1, sensorControl * 1.3));
          gustTimer -= elapsed;
          if (gustTimer <= 0) {
            gustTimer = 2.2 + api.random() * 1.8;
            speed += (api.random() < 0.5 ? -1 : 1) * 0.28;
            crow.classList.remove('flapping');
            void crow.getBoundingClientRect();
            crow.classList.add('flapping');
          }
          const acceleration = 2.2 * Math.sin(angle) + 3 * control - 0.6 * speed;
          speed += acceleration * elapsed;
          angle += speed * elapsed;
          if (Math.abs(angle) > 0.5) {
            fall();
          } else {
            heldTime += elapsed;
            if (heldTime >= STACK_GOAL_SECONDS) {
              Game.moveCat(mouse, 210, 150, 500);
              api.solve();
            }
          }
        } else {
          angle += Math.sign(angle || 1) * elapsed * 1.5;
          angle = Math.max(-1.4, Math.min(1.4, angle));
        }
        stack.style.transform = 'rotate(' + (angle * 180 / Math.PI) + 'deg)';
        progressFill.style.width = Math.min(100, heldTime / STACK_GOAL_SECONDS * 100) + '%';
      });
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : le plan déchiré (logique, moyen) — un taquin
     ------------------------------------------------------------------ */

  const TAQUIN_ART =
    '<rect width="300" height="300" fill="#ead9ad"/>' +
    '<path d="M0 232 Q80 202 150 240 T300 222 V300 H0 Z" fill="#7fb3c9"/>' +
    '<path d="M40 290 Q50 220 110 200 T205 172" stroke="#8a5a34" stroke-width="5" fill="none" stroke-dasharray="10 8"/>' +
    '<circle cx="70" cy="110" r="26" fill="#5f8f4a"/><rect x="66" y="132" width="8" height="20" fill="#6b4226"/>' +
    '<circle cx="120" cy="150" r="17" fill="#6d9e55"/><rect x="117" y="165" width="6" height="14" fill="#6b4226"/>' +
    '<rect x="180" y="60" width="60" height="112" fill="#8f96ad"/>' +
    '<path d="M170 62 L210 8 L250 62 Z" fill="#b8342f"/>' +
    '<rect x="202" y="86" width="16" height="22" rx="8" fill="#2c2f47"/>' +
    '<path d="M198 172 V148 Q210 134 222 148 V172 Z" fill="#5c3c22"/>' +
    '<path d="M196 182 l14 14 M210 182 l-14 14" stroke="#c0392b" stroke-width="5" stroke-linecap="round"/>' +
    '<circle cx="48" cy="48" r="26" fill="none" stroke="#5c3c22" stroke-width="2"/>' +
    '<path d="M48 18 L55 48 L48 78 L41 48 Z" fill="#5c3c22"/>' +
    '<path d="M18 48 L48 42 L78 48 L48 54 Z" fill="#8a6a3a"/>' +
    '<text x="48" y="15" text-anchor="middle" font-size="12" fill="#5c3c22" font-family="Georgia">N</text>' +
    '<text x="245" y="272" text-anchor="middle" font-size="16" fill="#2f4a6b" font-family="Georgia" font-style="italic">La tour</text>' +
    '<rect x="4" y="4" width="292" height="292" fill="none" stroke="#8a6a3a" stroke-width="5"/>';

  const TAQUIN_SOLVED = '012345678';

  function taquinNeighbors(cell) {
    const list = [];
    const row = Math.floor(cell / 3);
    const col = cell % 3;
    if (row > 0) list.push(cell - 3);
    if (row < 2) list.push(cell + 3);
    if (col > 0) list.push(cell - 1);
    if (col < 2) list.push(cell + 1);
    return list;
  }

  // Pièce à déplacer en premier dans une solution la plus courte (8 = la case vide).
  function firstTaquinTile(board) {
    const start = board.join('');
    if (start === TAQUIN_SOLVED) return null;
    const firstTile = new Map([[start, null]]);
    const queue = [start];
    for (let index = 0; index < queue.length; index += 1) {
      const state = queue[index];
      if (state === TAQUIN_SOLVED) return firstTile.get(state);
      const blank = state.indexOf('8');
      for (const cell of taquinNeighbors(blank)) {
        const chars = state.split('');
        const tile = Number(chars[cell]);
        chars[blank] = chars[cell];
        chars[cell] = '8';
        const key = chars.join('');
        if (firstTile.has(key)) continue;
        const first = firstTile.get(state);
        firstTile.set(key, first === null ? tile : first);
        queue.push(key);
      }
    }
    return null;
  }

  const taquinRoom = {
    id: 'c3-taquin',
    goal: 'Remets les pièces de 1 à 8 dans l’ordre, case vide en bas à droite. Touche une pièce voisine du trou pour l’y glisser.',
    type: 'logique',
    difficulty: 2,
    viewBox: '0 0 300 290',
    hints: [
      'Touche une pièce voisine de la case vide pour l’y faire glisser. Les petits numéros donnent l’ordre : 1, 2, 3 en haut.',
      'Place d’abord toute la ligne du haut, puis la colonne de gauche. Il ne reste alors que quatre pièces à faire tourner.',
    ],
    victory: 'Le plan est complet : un chemin mène à la tour de l’alchimiste, en passant… par la serre. Scotty roule le plan sous sa cape.',
    build(api) {
      const svg = api.scene;
      const TILE = 84;
      const OFFSET_X = 24;
      const OFFSET_Y = 14;
      drawLibrary(svg, api.random, 290, []);
      svgGroup('<rect x="' + (OFFSET_X - 8) + '" y="' + (OFFSET_Y - 8) + '" width="' + (TILE * 3 + 16) + '" height="' + (TILE * 3 + 16) + '" rx="6" fill="#5c3c22"/>' +
        '<rect x="' + OFFSET_X + '" y="' + OFFSET_Y + '" width="' + (TILE * 3) + '" height="' + (TILE * 3) + '" fill="#3b2616"/>', svg);

      const tiles = [];
      for (let id = 0; id < 8; id += 1) {
        const col = id % 3;
        const row = Math.floor(id / 3);
        const tile = svgGroup(
          '<svg width="' + TILE + '" height="' + TILE + '" viewBox="' + (col * 100) + ' ' + (row * 100) + ' 100 100">' + TAQUIN_ART + '</svg>' +
          '<rect width="' + TILE + '" height="' + TILE + '" fill="none" stroke="#5c3c22" stroke-width="1.5"/>' +
          '<circle cx="12" cy="12" r="8" fill="#5c3c22" opacity="0.75"/>' +
          '<text x="12" y="16" text-anchor="middle" font-size="11" fill="#f1e6d0" font-family="Georgia">' + (id + 1) + '</text>', svg, 'taquin-tile');
        tiles.push(tile);
      }

      // Mélange : des glissements au hasard depuis le plan complet, donc toujours faisable.
      const board = TAQUIN_SOLVED.split('').map(Number);
      while (board.join('') === TAQUIN_SOLVED) {
        let previousBlank = -1;
        for (let step = 0; step < 90; step += 1) {
          const blank = board.indexOf(8);
          const options = taquinNeighbors(blank).filter(cell => cell !== previousBlank);
          const cell = options[Game.randomInt(api.random, 0, options.length - 1)];
          board[blank] = board[cell];
          board[cell] = 8;
          previousBlank = blank;
        }
      }

      let moveCount = 0;

      function render(durationMs) {
        board.forEach((id, cell) => {
          if (id === 8) return;
          const x = OFFSET_X + (cell % 3) * TILE;
          const y = OFFSET_Y + Math.floor(cell / 3) * TILE;
          Game.place(tiles[id], x, y, durationMs);
        });
        stats.textContent = 'Glissements : ' + moveCount;
      }

      tiles.forEach((tile, id) => {
        tap(tile, () => {
          if (api.isSolved()) return;
          const cell = board.indexOf(id);
          const blank = board.indexOf(8);
          if (!taquinNeighbors(blank).includes(cell)) return;
          api.clearHints();
          board[blank] = id;
          board[cell] = 8;
          moveCount += 1;
          render(150);
          if (board.join('') === TAQUIN_SOLVED) {
            const lastPiece = svgGroup(
              '<svg width="' + TILE + '" height="' + TILE + '" viewBox="200 200 100 100">' + TAQUIN_ART + '</svg>', svg, 'taquin-last');
            Game.place(lastPiece, OFFSET_X + 2 * TILE, OFFSET_Y + 2 * TILE, 0);
            api.solve();
          }
        });
      });

      const stats = Game.el('div', 'stats');
      api.panel.appendChild(stats);
      render(0);

      return {
        showHint(level) {
          if (level !== 2) return '';
          const id = firstTaquinTile(board);
          if (id === null) return '';
          tiles[id].classList.add('hinted');
          return 'La pièce qui brille est le bon prochain glissement.';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : le fichier du corbeau (mini-jeu, difficile) — un mémory
     ------------------------------------------------------------------ */

  const CARD_SHAPES = [
    '<circle r="7" fill="#d64541"/>',
    '<path d="M0 -8 L8 6 H-8 Z" fill="#3f9d5f"/>',
    '<rect x="-6.5" y="-6.5" width="13" height="13" fill="#3f7fd6"/>',
    '<path d="M0 -8.5 L2.5 -2.6 L8.4 -2.6 L3.6 1.2 L5.3 7.2 L0 3.7 L-5.3 7.2 L-3.6 1.2 L-8.4 -2.6 L-2.5 -2.6 Z" fill="#e8b52c"/>',
    '<path d="M0 -8.5 L7 0 L0 8.5 L-7 0 Z" fill="#9b59b6"/>',
    '<path d="M0 7.5 L-7 0 A3.9 3.9 0 0 1 0 -4.8 A3.9 3.9 0 0 1 7 0 Z" fill="#e07a9a"/>',
    '<path d="M3 -8 A8 8 0 1 0 3 8 A6 6 0 1 1 3 -8 Z" fill="#c9c6e0"/>',
    '<path d="M-2.6 -8 H2.6 V-2.6 H8 V2.6 H2.6 V8 H-2.6 V2.6 H-8 V-2.6 H-2.6 Z" fill="#e67e22"/>',
    '<path d="M0 -8.5 Q7.5 1 0 8 Q-7.5 1 0 -8.5 Z" fill="#5ac8e8"/>',
    '<path d="M-4 -7 H4 L8 0 L4 7 H-4 L-8 0 Z" fill="#8ab04a"/>',
  ];
  const MAX_MEMORY_ERRORS = 14;

  const memoryRoom = {
    id: 'c3-memoire',
    goal: 'Retrouve les 10 paires de fiches. Touche deux fiches pour les retourner : à 14 erreurs, le corbeau mélange tout.',
    type: 'minijeu',
    difficulty: 3,
    viewBox: '0 0 300 150',
    hints: [
      'Retourne deux fiches : si elles sont pareilles, elles restent visibles. Au-delà de 14 erreurs, le corbeau mélange tout.',
      'Avance en ordre, ligne par ligne, et retiens les fiches par leur position. Quand tu retournes une fiche déjà vue, joue sa paire tout de suite.',
    ],
    victory: 'Toutes les fiches sont appariées. Le corbeau fronce le bec et s’envole vers le fond de la bibliothèque. Il faudra le suivre.',
    build(api) {
      const svg = api.scene;
      drawLibrary(svg, api.random, 150, []);
      svgGroup('<rect x="70" y="40" width="160" height="110" fill="#6b4226"/>' +
        '<rect x="78" y="48" width="70" height="28" fill="#8a5a34"/><rect x="152" y="48" width="70" height="28" fill="#8a5a34"/>' +
        '<rect x="78" y="82" width="70" height="28" fill="#8a5a34"/><rect x="152" y="82" width="70" height="28" fill="#8a5a34"/>' +
        '<rect x="78" y="116" width="70" height="28" fill="#8a5a34"/><rect x="152" y="116" width="70" height="28" fill="#8a5a34"/>' +
        '<rect x="106" y="60" width="14" height="4" rx="2" fill="#d9b45a"/><rect x="180" y="60" width="14" height="4" rx="2" fill="#d9b45a"/>' +
        '<rect x="106" y="94" width="14" height="4" rx="2" fill="#d9b45a"/><rect x="180" y="94" width="14" height="4" rx="2" fill="#d9b45a"/>' +
        '<rect x="106" y="128" width="14" height="4" rx="2" fill="#d9b45a"/><rect x="180" y="128" width="14" height="4" rx="2" fill="#d9b45a"/>', svg);
      svgGroup('<rect x="66" y="36" width="168" height="5" fill="#8a5a34"/>' +
        '<rect x="92" y="52" width="12" height="6" fill="#efe2c4"/><rect x="166" y="52" width="12" height="6" fill="#efe2c4"/>' +
        '<rect x="92" y="86" width="12" height="6" fill="#efe2c4"/><rect x="166" y="86" width="12" height="6" fill="#efe2c4"/>' +
        '<rect x="92" y="120" width="12" height="6" fill="#efe2c4"/><rect x="166" y="120" width="12" height="6" fill="#efe2c4"/>' +
        '<path d="M88 36 h18 l-2 -4 h-14 Z" fill="#c9a24a"/><rect x="94" y="18" width="6" height="14" fill="#efe6cf"/>' +
        '<g class="flicker"><ellipse cx="97" cy="13" rx="2.4" ry="5" fill="#f2c14e"/></g>' +
        '<circle class="glow-pulse" cx="97" cy="16" r="26" fill="url(#lib-warm)"/>' +
        '<rect x="118" y="28" width="34" height="8" fill="#2f4a6b"/><rect x="121" y="21" width="28" height="7" fill="#7a2e2a"/>' +
        '<rect x="118" y="30" width="34" height="1.5" fill="#d9b45a" opacity="0.5"/>', svg);
      drawCrow(svg, 190, 40, 1.5);
      Game.drawCat(svg, 40, 150, 0.6);

      const status = Game.el('div', 'duel-status');
      const grid = Game.el('div', 'memory-grid');
      api.panel.append(status, grid);

      let cards = [];
      let flipped = [];
      let pairs = 0;
      let errors = 0;
      let isLocked = false;

      function updateStatus() {
        status.textContent = 'Paires : ' + pairs + ' / ' + CARD_SHAPES.length + '   Erreurs : ' + errors + ' / ' + MAX_MEMORY_ERRORS;
      }

      function deal() {
        const values = [];
        for (let shape = 0; shape < CARD_SHAPES.length; shape += 1) {
          values.push(shape, shape);
        }
        const shuffled = Game.shuffle(api.random, values);
        grid.replaceChildren();
        cards = shuffled.map((shape, index) => {
          const button = Game.el('button', 'memory-card');
          button.innerHTML = '<svg viewBox="-10 -10 20 20" aria-hidden="true">' + CARD_SHAPES[shape] + '</svg>';
          button.setAttribute('aria-label', 'Fiche ' + (index + 1));
          button.addEventListener('click', () => flip(index));
          grid.appendChild(button);
          return { shape, button, isMatched: false };
        });
        flipped = [];
        pairs = 0;
        errors = 0;
        isLocked = false;
        updateStatus();
      }

      function flip(index) {
        const card = cards[index];
        if (isLocked || card.isMatched || flipped.includes(index) || api.isSolved()) return;
        card.button.classList.add('flipped');
        flipped.push(index);
        if (flipped.length < 2) return;
        const first = cards[flipped[0]];
        const second = cards[flipped[1]];
        if (first.shape === second.shape) {
          first.isMatched = true;
          second.isMatched = true;
          first.button.classList.add('matched');
          second.button.classList.add('matched');
          flipped = [];
          pairs += 1;
          Game.playTone(880, 120);
          updateStatus();
          if (pairs === CARD_SHAPES.length) api.solve();
          return;
        }
        isLocked = true;
        errors += 1;
        updateStatus();
        api.later(() => {
          first.button.classList.remove('flipped');
          second.button.classList.remove('flipped');
          flipped = [];
          isLocked = false;
          if (errors >= MAX_MEMORY_ERRORS) {
            // Le corbeau s'impatiente et mélange tout : les fiches et les compteurs repartent de zéro.
            Game.emote(svg, 232, 24, '😾');
            api.shakeScene();
            deal();
          }
        }, 850);
      }

      deal();
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : boss, les énigmes de Plume-Noire, dans le noir
     ------------------------------------------------------------------ */

  const RIDDLES = [
    { answer: 'bougie', text: 'Plus je travaille, plus je rapetisse. Je pleure, mais c’est pour t’éclairer.' },
    { answer: 'sablier', text: 'Je n’ai ni aiguilles ni cadran, et pourtant je compte le temps. Retourne-moi : je recommence.' },
    { answer: 'plume', text: 'Je suis née sur un oiseau, j’ai bu de l’encre, et j’écris sans savoir lire.' },
  ];
  const LANTERN_SECONDS = 90;
  const WRONG_ANSWER_COST = 10;
  // Une erreur fait faiblir la lanterne (la lueur rétrécit) ; la deuxième l'éteint et tout recommence.
  // Répondre au hasard ne passe donc plus les trois énigmes.
  const WRONG_ANSWERS_ALLOWED = 1;
  const LIGHT_RADIUS = 50;
  const WEAK_LIGHT_RADIUS = 34;

  const LIBRARY_OBJECTS = {
    horloge: {
      place: 'top',
      label: 'Une horloge. Elle fait tic-tac, mais ce n’est pas la bonne.',
      markup: '<circle cx="50" cy="88" r="15" fill="#c9a24a"/><circle cx="50" cy="88" r="11" fill="#f1e6d0"/><path d="M50 88 V80 M50 88 L56 91" stroke="#333" stroke-width="1.6"/>',
    },
    sablier: {
      place: 'top',
      label: '',
      markup: '<path d="M120 76 H140 M120 104 H140" stroke="#6b4226" stroke-width="3"/><path d="M123 77 L137 77 L130 90 L137 103 L123 103 L130 90 Z" fill="#cfe9f7" fill-opacity="0.4" stroke="#d8ecf7"/><path d="M126 100 L134 100 L130 94 Z" fill="#e2c27a"/>',
    },
    globe: {
      place: 'top',
      label: 'Un globe poussiéreux.',
      markup: '<circle cx="210" cy="88" r="14" fill="#3f7fa6"/><path d="M203 82 q6 3 4 9 q5 3 9 -1" stroke="#6aa84f" stroke-width="3" fill="none"/><path d="M210 102 v6 M202 108 h16" stroke="#8a6f2a" stroke-width="2.5"/>',
    },
    loupe: {
      place: 'top',
      label: 'Une loupe. Pratique pour lire les petits caractères… pas pour cette énigme.',
      markup: '<circle cx="258" cy="92" r="8" fill="#cfe9f7" fill-opacity="0.35" stroke="#c9a24a" stroke-width="3"/><path d="M264 98 L272 107" stroke="#6b4226" stroke-width="4" stroke-linecap="round"/>',
    },
    lampe: {
      place: 'bottom',
      label: 'Une lampe à huile. Elle éclaire, mais elle ne rapetisse pas.',
      markup: '<path d="M38 180 Q50 166 64 180 Z" fill="#c9a24a"/><path d="M64 178 L74 172" stroke="#c9a24a" stroke-width="3"/><path d="M44 186 H58" stroke="#8a6f2a" stroke-width="4"/>',
    },
    bougie: {
      place: 'bottom',
      label: '',
      markup: '<path d="M110 186 h20 l-3 -4 h-14 Z" fill="#c9a24a"/><rect x="116" y="162" width="8" height="20" fill="#efe6cf"/><path d="M120 162 v-4" stroke="#333" stroke-width="1"/>',
    },
    livre: {
      place: 'bottom',
      label: 'Un livre ouvert : « Traité de la sieste ». Le Baron l’a beaucoup annoté.',
      markup: '<path d="M172 184 Q182 176 192 184 Q202 176 212 184 V188 Q202 181 192 188 Q182 181 172 188 Z" fill="#efe2c4" stroke="#8d7a5a"/>',
    },
    encrier: {
      place: 'bottom',
      label: 'Un encrier. L’encre, oui… mais il manque de quoi écrire.',
      markup: '<path d="M246 186 h18 l-2 -12 h-14 Z" fill="#1d2a44"/><rect x="250" y="170" width="10" height="5" fill="#2c3d60"/>',
    },
    plume: {
      place: 'desk',
      label: '',
      markup: '<path d="M80 286 Q110 262 140 270 Q112 276 80 286 Z" fill="#efe6cf"/><path d="M80 286 L140 270" stroke="#a39e96" stroke-width="1"/>',
    },
    parchemin: {
      place: 'desk',
      label: 'Un parchemin vierge.',
      markup: '<rect x="186" y="272" width="44" height="14" rx="3" fill="#efe2c4"/><circle cx="186" cy="279" r="7" fill="#d9c69c"/><circle cx="230" cy="279" r="7" fill="#d9c69c"/>',
    },
  };

  const crowBossRoom = {
    id: 'c3-corbeau',
    goal: 'Résous les 3 énigmes avant que la lanterne s’éteigne. Touche l’objet qui répond : à la 2e erreur, tout recommence.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Promène la lueur sur les étagères et le bureau : chaque réponse est un objet de la pièce. Une mauvaise réponse fait faiblir la lanterne ; à la deuxième, elle s’éteint et tout recommence.',
      'Méfie-toi des objets qui ressemblent à la réponse : la lampe ne rapetisse pas, l’horloge a des aiguilles, et l’encrier n’écrit pas tout seul.',
    ],
    victory: 'Plume-Noire claque du bec, furieux, et s’envole par une lucarne en laissant tomber une clé dorée. Elle ouvre la porte vitrée du fond… celle de la serre.',
    build(api) {
      const svg = api.scene;
      drawLibrary(svg, api.random, 360, []);
      let shelves = '';
      for (const y of [110, 190]) {
        shelves += '<rect x="14" y="' + y + '" width="272" height="7" fill="#6b4226"/>';
      }
      shelves += deskMarkup(60, 290, 190);
      svgGroup(shelves, svg);
      svgGroup('<rect x="134" y="40" width="32" height="12" fill="#b9b4aa"/>', svg);
      const crow = drawCrow(svg, 150, 40, 1.6);

      const objects = {};
      for (const name of Object.keys(LIBRARY_OBJECTS)) {
        objects[name] = svgGroup(LIBRARY_OBJECTS[name].markup, svg, 'library-object');
      }
      Game.drawCat(svg, 150, 352, 0.75);
      Game.drawMouse(svg, 182, 352, 1);
      const darkness = addDarkness(api, LIGHT_RADIUS, { x: 150, y: 300 });

      const round = Game.el('div', 'duel-status');
      const riddle = Game.el('div', 'recipe');
      const oil = Game.el('div', 'progress oil');
      const oilFill = Game.el('div', 'progress-fill');
      oil.appendChild(oilFill);
      api.panel.append(round, riddle, oil);

      let riddleIndex = 0;
      let oilLeft = LANTERN_SECONDS;
      let wrongAnswers = 0;
      let isRelighting = false;

      // Les réactions du corbeau montent devant son bec (il est posé en 150, 40, à l'échelle 1.6).
      function crowEmote(symbol) {
        Game.emote(svg, 108, 24, symbol);
      }

      // Le milieu du haut d'un objet de la pièce (les objets sont dessinés à leur place, sans déplacement).
      function emoteAboveObject(element, symbol) {
        const box = element.getBBox();
        Game.emote(svg, box.x + box.width / 2, box.y - 4, symbol);
      }

      function showRiddle() {
        const mistakesLeft = wrongAnswers < WRONG_ANSWERS_ALLOWED ? 'une erreur permise' : 'plus aucune erreur permise';
        round.textContent = 'Énigme ' + (riddleIndex + 1) + ' sur ' + RIDDLES.length + ' · ' + mistakesLeft;
        riddle.textContent = '« ' + RIDDLES[riddleIndex].text + ' »';
      }

      // La lanterne s'éteint : noir complet un instant, puis on rallume et on reprend à la première énigme.
      function putOutLantern() {
        isRelighting = true;
        darkness.setRadius(0);
        api.toast('La lanterne s’éteint. Plume-Noire ricane : « Reprenons depuis le début ! »', 3500);
        api.shakeScene();
        crowEmote('😏');
        api.later(() => {
          riddleIndex = 0;
          oilLeft = LANTERN_SECONDS;
          wrongAnswers = 0;
          isRelighting = false;
          darkness.setRadius(LIGHT_RADIUS);
          showRiddle();
        }, 1500);
      }

      function burnOil(seconds) {
        oilLeft = Math.max(0, oilLeft - seconds);
        if (oilLeft > 0 || isRelighting) return;
        putOutLantern();
      }

      // Une mauvaise réponse : la première fait faiblir la lanterne, la deuxième l'éteint.
      // label : pourquoi cet objet n'est pas la réponse (vide si ça se voit assez).
      function answerWrong(element, label) {
        wrongAnswers += 1;
        if (wrongAnswers > WRONG_ANSWERS_ALLOWED) {
          putOutLantern();
          return;
        }
        Game.wiggle(element);
        crowEmote('😏');
        if (label !== '') api.toast(label);
        darkness.setRadius(WEAK_LIGHT_RADIUS);
        showRiddle();
        burnOil(WRONG_ANSWER_COST);
      }

      for (const name of Object.keys(objects)) {
        tap(objects[name], () => {
          if (api.isSolved() || isRelighting) return;
          if (name === RIDDLES[riddleIndex].answer) {
            Game.playTone(988, 160);
            riddleIndex += 1;
            if (riddleIndex >= RIDDLES.length) {
              crow.classList.add('flying');
              api.solve();
              return;
            }
            // « Hmpf. Exact » : l'objet scintille, le corbeau grince, l'énigme suivante s'affiche.
            emoteAboveObject(objects[name], '✨');
            crowEmote('😾');
            showRiddle();
            return;
          }
          // Gardé en texte : la raison d'un mauvais objet aide pour la suite (la lampe ne rapetisse pas…).
          answerWrong(objects[name], LIBRARY_OBJECTS[name].label);
        });
      }
      tap(crow, () => {
        if (api.isSolved() || isRelighting) return;
        if (RIDDLES[riddleIndex].answer === 'plume') {
          // Gardé en texte : explique pourquoi le corbeau compte comme une mauvaise réponse.
          answerWrong(crow, '« Mes plumes à moi ne se prêtent pas ! » croasse Plume-Noire.');
        } else {
          crowEmote('❓');
        }
      });

      api.onFrame(elapsed => {
        if (api.isSolved() || isRelighting) return;
        burnOil(elapsed);
        oilFill.style.width = (oilLeft / LANTERN_SECONDS * 100) + '%';
        oil.classList.toggle('low', oilLeft < 20);
      });
      showRiddle();

      return {
        showHint(level) {
          if (level !== 2) return '';
          const places = { top: 'sur l’étagère du haut', bottom: 'sur l’étagère du bas', desk: 'sur le bureau' };
          const answer = RIDDLES[riddleIndex].answer;
          objects[answer].classList.add('hinted');
          return 'La réponse à cette énigme se trouve ' + places[LIBRARY_OBJECTS[answer].place] + '.';
        },
      };
    },
  };

  Game.addRooms('chateau', 'c3', [
    darkRoom,
    sortRoom,
    wormRoom,
    knightRoom,
    featherRoom,
    bustRoom,
    stackRoom,
    taquinRoom,
    memoryRoom,
    crowBossRoom,
  ]);
})();
