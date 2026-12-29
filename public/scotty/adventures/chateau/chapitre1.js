'use strict';

/* Aventure 1, chapitre 1 : les remparts.
   Une salle = un objet { id, goal, type, difficulty, hints, victory, build(api) }.
   - id : ne jamais le changer une fois publié (la sauvegarde s'appuie dessus).
   - type : astuce, logique, capteur ou boss. difficulty : de 1 à 3.
   - build(api) dessine la salle dans api.scene (SVG de 300 x 360 par défaut, voir viewBox)
     et peut renvoyer { showHint(niveau) } pour une aide concrète.
   L'ordre des salles alterne exprès faciles et difficiles. */

(function () {
  const svgGroup = Game.svgGroup;

  function tap(element, handler) {
    element.classList.add('tap');
    element.addEventListener('click', handler);
    return element;
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  // Nuage déplaçable posé sur la lune. onUncover est appelé quand la lune est dégagée.
  function addCloud(api, x, y, onUncover) {
    const holder = svgGroup('', api.scene);
    holder.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    const cloud = svgGroup(Game.CLOUD_MARKUP, holder, 'cloud');
    let isUncovered = false;
    let isStuck = false;
    const drag = Game.makeDraggable(api.scene, cloud, {
      canDrag: () => !isStuck,
      onDrop(point, offset) {
        if (!isUncovered && Math.hypot(offset.x, offset.y) > 45) {
          isUncovered = true;
          onUncover();
        }
        return true;
      },
      // Un simple toucher pousse un peu le nuage, qui revient : on voit qu'il est léger et qu'il se déplace.
      onTap() {
        const current = drag.offset();
        drag.setOffset(current.x + 12, current.y - 3, 180);
        api.later(() => drag.setOffset(current.x, current.y, 300), 200);
      },
    });
    // Le nuage revient cacher la lune et reste bloqué, assombri, pendant stuckMs (une salle s'en sert comme punition).
    cloud.coverMoonAgain = function (stuckMs) {
      isUncovered = false;
      isStuck = true;
      cloud.classList.add('stuck');
      drag.setOffset(0, 0, 900);
      api.later(() => {
        isStuck = false;
        cloud.classList.remove('stuck');
      }, stuckMs);
    };
    return cloud;
  }


  /* ---------- Décor des remparts (réutilisé par plusieurs salles) ---------- */

  // Torche murale : support, flamme qui vacille, halo chaud. (x, y) = haut du manche.
  function torchMarkup(x, y) {
    return '<circle class="glow-pulse" cx="' + x + '" cy="' + (y - 12) + '" r="36" fill="url(#fire-glow)"/>' +
      '<path d="M' + (x - 6) + ' ' + (y + 8) + ' H' + (x + 6) + ' L' + (x + 3) + ' ' + (y + 14) + ' H' + (x - 3) + ' Z" fill="#3b3f57"/>' +
      '<rect x="' + (x - 2.5) + '" y="' + (y - 6) + '" width="5" height="16" rx="1.5" fill="#6b4226"/>' +
      '<g class="flicker">' +
      '<path d="M' + x + ' ' + (y - 26) + ' Q' + (x + 8) + ' ' + (y - 13) + ' ' + x + ' ' + (y - 5) + ' Q' + (x - 8) + ' ' + (y - 13) + ' ' + x + ' ' + (y - 26) + ' Z" fill="#f28c28"/>' +
      '<path d="M' + x + ' ' + (y - 18) + ' Q' + (x + 4) + ' ' + (y - 11) + ' ' + x + ' ' + (y - 6) + ' Q' + (x - 4) + ' ' + (y - 11) + ' ' + x + ' ' + (y - 18) + ' Z" fill="#ffe08a"/>' +
      '</g>';
  }

  // Armoiries du Baron : une lune endormie en bonnet de nuit.
  function crestMarkup(x, y) {
    return '<path d="M' + (x + 3) + ' ' + (y - 9) + ' A9 9 0 1 0 ' + (x + 3) + ' ' + (y + 9) + ' A7 7 0 1 1 ' + (x + 3) + ' ' + (y - 9) + ' Z" fill="#f2d27a"/>' +
      '<path d="M' + (x - 7) + ' ' + (y - 6) + ' Q' + (x + 1) + ' ' + (y - 17) + ' ' + (x + 10) + ' ' + (y - 13) + ' L' + (x + 1) + ' ' + (y - 4) + ' Z" fill="#d64541"/>' +
      '<circle cx="' + (x + 10) + '" cy="' + (y - 13) + '" r="1.8" fill="#fff"/>' +
      '<path d="M' + (x - 6) + ' ' + (y + 1) + ' q2 1.6 4 0" stroke="#7a5a1a" stroke-width="1" fill="none"/>';
  }

  // Bannière violette du Baron qui pend du mur et se balance doucement.
  function bannerMarkup(x, top, length) {
    const bottom = top + length;
    return '<rect x="' + (x - 19) + '" y="' + (top - 5) + '" width="38" height="5" rx="2" fill="#6b4226"/>' +
      '<g class="sway">' +
      '<path d="M' + (x - 15) + ' ' + top + ' H' + (x + 15) + ' V' + bottom + ' L' + x + ' ' + (bottom - 12) + ' L' + (x - 15) + ' ' + bottom + ' Z" fill="#4a2a5e"/>' +
      '<path d="M' + (x - 15) + ' ' + top + ' H' + (x - 9) + ' V' + (bottom - 4) + ' L' + (x - 15) + ' ' + bottom + ' Z" fill="#000" opacity="0.18"/>' +
      '<path d="M' + (x - 12) + ' ' + (top + 2) + ' V' + (bottom - 4) + ' M' + (x + 12) + ' ' + (top + 2) + ' V' + (bottom - 4) + '" stroke="#c9a24a" stroke-width="1" opacity="0.7"/>' +
      crestMarkup(x, bottom - 30) +
      '</g>';
  }

  // Fanion sur un mât, qui claque au vent.
  function flagMarkup(x, y) {
    return '<path d="M' + x + ' ' + y + ' V' + (y - 34) + '" stroke="#4a4f6b" stroke-width="2"/>' +
      '<circle cx="' + x + '" cy="' + (y - 35) + '" r="2" fill="#c9a24a"/>' +
      '<path class="wave" d="M' + (x + 1) + ' ' + (y - 33) + ' L' + (x + 26) + ' ' + (y - 27) + ' L' + (x + 1) + ' ' + (y - 20) + ' Z" fill="#6b3a7e"/>';
  }

  // Lierre qui descend le long d'un mur.
  function ivyMarkup(x, top, length) {
    let vine = 'M' + x + ' ' + top;
    let leaves = '';
    let side = 1;
    for (let y = top + 16; y <= top + length; y += 16) {
      vine += ' Q' + (x + side * 6) + ' ' + (y - 8) + ' ' + x + ' ' + y;
      leaves += '<ellipse cx="' + (x + side * 5) + '" cy="' + (y - 9) + '" rx="4.6" ry="2.8" fill="#3f6b3a" transform="rotate(' + (side * 35) + ' ' + (x + side * 5) + ' ' + (y - 9) + ')"/>';
      leaves += '<ellipse cx="' + (x - side * 4) + '" cy="' + (y - 2) + '" rx="3.8" ry="2.4" fill="#527f46" transform="rotate(' + (-side * 30) + ' ' + (x - side * 4) + ' ' + (y - 2) + ')"/>';
      side = -side;
    }
    return '<path d="' + vine + '" stroke="#2f4a2a" stroke-width="1.8" fill="none"/>' + leaves;
  }

  // Touffes d'herbe au pied des murs.
  function tuftsMarkup(y, xs) {
    let markup = '';
    for (const x of xs) {
      markup += '<path d="M' + x + ' ' + y + ' q-2 -6 -5 -9 M' + x + ' ' + y + ' q0 -8 1 -12 M' + x + ' ' + y + ' q3 -6 6 -8" stroke="#4f7f45" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    }
    return markup;
  }

  // Quelques lucioles qui flottent.
  function firefliesMarkup(points) {
    let markup = '';
    points.forEach((point, index) => {
      const className = index % 2 === 0 ? 'firefly' : 'firefly other';
      markup += '<g class="' + className + '"><circle cx="' + point[0] + '" cy="' + point[1] + '" r="4" fill="#f4e86a" opacity="0.25"/><circle cx="' + point[0] + '" cy="' + point[1] + '" r="1.5" fill="#fff7a0"/></g>';
    });
    return markup;
  }

  // Collines lointaines et les petites fenêtres du village de Bourg-Moustache.
  function hillsMarkup(y) {
    return '<path d="M-300 ' + y + ' Q-200 ' + (y - 40) + ' -100 ' + (y - 10) + ' T100 ' + (y - 24) + ' T300 ' + (y - 6) + ' T600 ' + (y - 30) + ' V' + (y + 200) + ' H-300 Z" fill="#1d2045"/>' +
      '<path d="M-300 ' + (y + 14) + ' Q-150 ' + (y - 14) + ' 0 ' + (y + 8) + ' T300 ' + (y + 2) + ' T600 ' + (y + 10) + ' V' + (y + 200) + ' H-300 Z" fill="#161936"/>' +
      '<rect x="-40" y="' + (y - 14) + '" width="3" height="3" fill="#f2c14e" opacity="0.8"/>' +
      '<rect x="-30" y="' + (y - 12) + '" width="3" height="3" fill="#f2c14e" opacity="0.6"/>' +
      '<rect x="330" y="' + (y - 20) + '" width="3" height="3" fill="#f2c14e" opacity="0.7"/>';
  }

  /* ------------------------------------------------------------------
     Salle 1 : le pont-levis (astuce, facile)
     ------------------------------------------------------------------ */

  const drawbridgeRoom = {
    id: 'c1-pont-levis',
    goal: 'Fais descendre le pont-levis pour entrer. Touche les objets du décor pour trouver ce qui l’actionne.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Le mécanisme se trouve forcément de ce côté-ci des douves.',
      'Écarte le buisson, puis actionne le levier caché derrière.',
    ],
    victory: 'Le pont-levis s’abaisse dans un long grincement. « Après vous, mon cher », se dit Scotty à lui-même, avec une révérence.',
    build(api) {
      const svg = api.scene;
      Game.drawSky(svg, { moonX: 52, moonY: 50, seed: 3 });
      svgGroup(hillsMarkup(236), svg);
      let crenels = '';
      for (let x = 30; x < 236; x += 20) {
        crenels += '<rect x="' + x + '" y="62" width="12" height="12" fill="url(#stones)"/>';
      }
      svgGroup(`
        <rect x="30" y="74" width="210" height="200" fill="url(#stones)"/>
        ${crenels}
        <rect x="236" y="28" width="58" height="246" fill="url(#stones)"/>
        <rect x="232" y="16" width="12" height="14" fill="url(#stones)"/>
        <rect x="258" y="16" width="12" height="14" fill="url(#stones)"/>
        <rect x="284" y="16" width="12" height="14" fill="url(#stones)"/>
        <rect x="30" y="74" width="210" height="6" fill="#000" opacity="0.25"/>
        <rect x="236" y="28" width="58" height="246" fill="#000" opacity="0.12"/>
        <rect x="30" y="230" width="264" height="44" fill="#1d3a2a" opacity="0.35"/>
        <circle class="glow-pulse" cx="264" cy="71" r="20" fill="url(#fire-glow)"/>
        <rect x="257" y="60" width="14" height="22" rx="7" fill="url(#warm-window)"/>
        <path d="M264 60 V82 M257 71 H271" stroke="#3b3f57" stroke-width="1.5"/>
        <rect x="252" y="128" width="8" height="18" rx="4" fill="#0b0c18"/>
        <path d="M115 272 V215 A35 35 0 0 1 185 215 V272 Z" fill="#0b0c18"/>
        <path d="M108 272 V215 A42 42 0 0 1 192 215 V272" fill="none" stroke="#5e6584" stroke-width="9" stroke-dasharray="9 2"/>
        <path d="M108 272 V215 A42 42 0 0 1 192 215 V272" fill="none" stroke="#1b1c2b" stroke-width="1" transform="translate(0 4)" opacity="0.6"/>
        ${flagMarkup(265, 16)}
        ${ivyMarkup(44, 80, 150)}
        ${ivyMarkup(226, 150, 96)}
        ${torchMarkup(92, 208)}
        ${torchMarkup(208, 208)}
      `, svg);
      const moat = svgGroup(`
        <rect x="-300" y="270" width="900" height="48" fill="url(#water)"/>
        <rect x="-300" y="270" width="900" height="5" fill="#000" opacity="0.3"/>
        <g class="ripple"><path d="M20 285 h30 M205 290 h35" stroke="#4a6fa8" stroke-width="2" stroke-linecap="round" opacity="0.6"/></g>
        <g class="ripple slow"><path d="M90 300 h40 M250 306 h25" stroke="#4a6fa8" stroke-width="2" stroke-linecap="round" opacity="0.6"/></g>
        <g class="ripple slow"><ellipse cx="150" cy="284" rx="22" ry="2.5" fill="#f2c14e" opacity="0.25"/><ellipse cx="150" cy="292" rx="14" ry="2" fill="#f2c14e" opacity="0.18"/></g>
        <g class="ripple"><ellipse cx="96" cy="286" rx="8" ry="1.6" fill="#f2c14e" opacity="0.22"/><ellipse cx="208" cy="288" rx="8" ry="1.6" fill="#f2c14e" opacity="0.22"/></g>
      `, svg);
      svgGroup(`
        <rect x="-300" y="316" width="900" height="44" fill="url(#grass)"/>
        <path d="M-300 318 Q-200 312 -100 318 T100 317 T300 318 T600 316" stroke="#4f7f45" stroke-width="2" fill="none"/>
        ${tuftsMarkup(334, [118, 140, 236, 262, 284, 12])}
        ${tuftsMarkup(350, [128, 222, 250, 296])}
        <circle cx="244" cy="333" r="2.4" fill="#e8d36a"/><circle cx="244" cy="333" r="0.9" fill="#c9852a"/>
        <circle cx="270" cy="345" r="2.4" fill="#d98ad9"/><circle cx="270" cy="345" r="0.9" fill="#fff"/>
        <circle cx="132" cy="347" r="2.2" fill="#e8e3f2"/><circle cx="132" cy="347" r="0.8" fill="#e8c35a"/>
      `, svg);

      const bridge = svgGroup(`
        <rect x="110" y="178" width="80" height="94" fill="url(#wood)"/>
        <path d="M126 178 V272 M142 178 V272 M158 178 V272 M174 178 V272" stroke="#00000050" stroke-width="1.5"/>
        <rect x="110" y="178" width="80" height="94" fill="none" stroke="#3b2414" stroke-width="2"/>
        <rect x="110" y="196" width="80" height="6" fill="#2a2a3a"/>
        <rect x="110" y="250" width="80" height="6" fill="#2a2a3a"/>
        <circle cx="116" cy="199" r="1.6" fill="#8a8fa8"/><circle cx="184" cy="199" r="1.6" fill="#8a8fa8"/>
        <circle cx="116" cy="253" r="1.6" fill="#8a8fa8"/><circle cx="184" cy="253" r="1.6" fill="#8a8fa8"/>
      `, svg, 'bridge');

      const lever = svgGroup(`
        <rect x="54" y="306" width="8" height="26" rx="2" fill="#5a5f78"/>
        <g class="lever-handle">
          <path d="M58 312 L47 295" stroke="#8a8fa8" stroke-width="4" stroke-linecap="round"/>
          <circle cx="47" cy="295" r="5" fill="#d64541"/>
        </g>
      `, svg);
      const bush = svgGroup(`
        <ellipse cx="60" cy="342" rx="44" ry="6" fill="#000" opacity="0.3"/>
        <circle cx="35" cy="318" r="20" fill="#1f4029"/>
        <circle cx="62" cy="306" r="24" fill="#2a5536"/>
        <circle cx="86" cy="320" r="18" fill="#1f4029"/>
        <circle cx="55" cy="326" r="18" fill="#2e5a3a"/>
        <circle cx="54" cy="298" r="11" fill="#376b45"/>
        <circle cx="74" cy="294" r="8" fill="#3f7a4e"/>
        <circle cx="30" cy="310" r="7" fill="#2f6040"/>
        <circle cx="92" cy="314" r="6" fill="#2f6040"/>
        <path d="M44 300 q4 -3 8 0 M64 316 q4 -3 8 0 M38 324 q4 -3 8 0 M80 330 q4 -3 8 0" stroke="#4f8f5e" stroke-width="1.4" fill="none"/>
        <circle cx="48" cy="316" r="2" fill="#c0392b"/><circle cx="52" cy="320" r="2" fill="#c0392b"/><circle cx="78" cy="306" r="2" fill="#c0392b"/>
      `, svg, 'bush');

      svgGroup(firefliesMarkup([[40, 280], [96, 296], [20, 330], [120, 312]]), svg);
      const cat = Game.drawCat(svg, 175, 348, 0.85);
      let isBushMoved = false;
      let isLowered = false;

      tap(moat, () => Game.emote(svg, 150, 284, '💦'));
      tap(bridge, () => {
        if (!isLowered) Game.wiggle(bridge);
      });
      // Le buisson s'écarte et un « ! » montre le levier qu'il cachait.
      tap(bush, () => {
        if (isBushMoved) return;
        isBushMoved = true;
        bush.classList.add('moved');
        Game.emote(svg, 50, 284, '❗');
      });
      tap(lever, () => {
        if (isLowered) return;
        isLowered = true;
        lever.querySelector('.lever-handle').classList.add('pulled');
        bridge.classList.add('lowered');
        api.later(() => Game.moveCat(cat, 150, 300, 800), 1400);
        api.later(() => {
          Game.moveCat(cat, 150, 268, 600);
          cat.style.opacity = '0';
          cat.style.transition += ', opacity 600ms';
          api.solve();
        }, 2250);
      });

      return {
        showHint(level) {
          if (level === 2) (isBushMoved ? lever : bush).classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : la herse (astuce, facile)
     ------------------------------------------------------------------ */

  const portcullisRoom = {
    id: 'c1-herse',
    goal: 'Soulève la herse pour passer. Touche les objets du décor, et fais glisser ceux qui bougent.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'La herse est reliée par une corde au seau qui pend à droite.',
      'Remplis le seau avec les trois pierres. La tortue, elle, n’est pas une pierre.',
    ],
    victory: 'La herse remonte dans un cliquetis. Scotty passe dessous sans même baisser son chapeau.',
    build(api) {
      const svg = api.scene;
      Game.svgEl('defs', {}, svg).innerHTML = '<clipPath id="arch-clip"><path d="M60 310 V150 A90 90 0 0 1 240 150 V310 Z"/></clipPath>';
      svgGroup(`
        <rect x="-300" y="-600" width="900" height="960" fill="url(#stones)"/>
        <path d="M60 310 V150 A90 90 0 0 1 240 150 V310 Z" fill="url(#sky)"/>
        <g clip-path="url(#arch-clip)">
          <circle cx="200" cy="120" r="30" fill="url(#moon-glow)"/>
          <circle cx="200" cy="120" r="12" fill="#f5eed2"/>
          <circle cx="90" cy="110" r="1" fill="#fff"/><circle cx="130" cy="84" r="1.3" fill="#fff" class="twinkle"/><circle cx="168" cy="150" r="0.9" fill="#fff"/>
          <circle cx="110" cy="160" r="1.1" fill="#fff" class="twinkle slow"/><circle cx="226" cy="170" r="1" fill="#fff"/><circle cx="150" cy="110" r="0.8" fill="#fff"/>
          ${hillsMarkup(236)}
          <path d="M70 250 l8 -30 l8 30 Z M84 252 l10 -40 l10 40 Z M196 250 l9 -34 l9 34 Z M214 252 l7 -26 l7 26 Z" fill="#14172e"/>
          <rect x="60" y="250" width="180" height="60" fill="#1f2a24"/>
          <path d="M60 252 Q150 244 240 252" stroke="#2f4a35" stroke-width="3" fill="none"/>
        </g>
        <path d="M52 310 V150 A98 98 0 0 1 248 150 V310" fill="none" stroke="#5e6584" stroke-width="11" stroke-dasharray="11 2.5"/>
        <path d="M44 310 V150 A106 106 0 0 1 256 150 V310" fill="none" stroke="#1b1c2b" stroke-width="1.5" opacity="0.7"/>
        ${bannerMarkup(24, -170, 170)}
        ${bannerMarkup(278, -170, 150)}
        ${torchMarkup(26, 214)}
        ${ivyMarkup(38, 150, 130)}
        <rect x="-300" y="306" width="900" height="54" fill="url(#cobbles)"/>
        <rect x="-300" y="306" width="900" height="4" fill="#000" opacity="0.35"/>
        <path d="M-300 304 H52 M248 304 H600" stroke="#2f4a35" stroke-width="3" opacity="0.6"/>
        ${tuftsMarkup(308, [8, 46, 252, 290])}
      `, svg);

      let bars = '';
      for (let x = 72; x <= 228; x += 19.5) {
        bars += '<rect x="' + (x - 3) + '" y="40" width="6" height="270" fill="#3b3f57"/>' +
          '<path d="M' + (x - 4) + ' 310 L' + x + ' 322 L' + (x + 4) + ' 310 Z" fill="#3b3f57"/>';
      }
      const portcullisClip = svgGroup('', svg);
      portcullisClip.setAttribute('clip-path', 'url(#arch-clip)');
      const portcullis = svgGroup(bars +
        '<rect x="60" y="120" width="180" height="6" fill="#4a4f6b"/>' +
        '<rect x="60" y="190" width="180" height="6" fill="#4a4f6b"/>' +
        '<rect x="60" y="258" width="180" height="6" fill="#4a4f6b"/>', portcullisClip, 'portcullis');

      svgGroup(`
        <path d="M150 52 V40 H265" stroke="#b9a37a" stroke-width="2.5" fill="none"/>
        <circle cx="150" cy="40" r="8" fill="#6c7389"/><circle cx="150" cy="40" r="3" fill="#2b2f44"/>
        <circle cx="265" cy="40" r="8" fill="#6c7389"/><circle cx="265" cy="40" r="3" fill="#2b2f44"/>
      `, svg);
      const rope = Game.svgEl('line', { x1: 265, y1: 40, x2: 265, y2: 150, stroke: '#b9a37a', 'stroke-width': 2.5 }, svg);
      const bucket = svgGroup(`
        <path d="M-14 0 Q0 -14 14 0" stroke="#8a8fa8" stroke-width="2" fill="none"/>
        <path d="M-17 0 H17 L13 28 H-13 Z" fill="url(#wood)"/>
        <path d="M-16 7 H16 M-14 21 H14" stroke="#2a2a3a" stroke-width="3"/>
        <g class="bucket-stones"></g>
      `, svg);

      const turtle = svgGroup(`
        <g class="turtle-head" style="display:none"><circle cx="-20" cy="-4" r="6" fill="#6f8f4e"/><circle cx="-22" cy="-6" r="1.2" fill="#111"/></g>
        <path d="M-17 0 Q-16 -20 0 -20 Q16 -20 17 0 Z" fill="#7d6a43"/>
        <path d="M-9 -2 L-5 -14 L5 -14 L9 -2 Z" fill="none" stroke="#5a4a2b" stroke-width="1.5"/>
      `, svg);
      turtle.setAttribute('transform', 'translate(140 340)');

      const stoneSpots = [{ x: 38, y: 336 }, { x: 92, y: 346 }, { x: 200, y: 342 }];
      let stonesInBucket = 0;
      let bucketY = 150;
      const cat = Game.drawCat(svg, 252, 350, 0.8);
      Game.place(bucket, 265, bucketY, 0);

      for (const spot of stoneSpots) {
        const holder = svgGroup('', svg);
        holder.setAttribute('transform', 'translate(' + spot.x + ' ' + spot.y + ')');
        const stone = svgGroup('<ellipse cx="0" cy="0" rx="16" ry="11" fill="#7c8098"/><ellipse cx="-4" cy="-4" rx="6" ry="3" fill="#9a9fb7"/>', holder);
        // Toucher une pierre ne la soulève pas : elle frétille, il faut la faire glisser.
        Game.makeDraggable(svg, stone, {
          onDrop(point) {
            const isInBucket = Math.abs(point.x - 265) < 28 && point.y > bucketY - 24 && point.y < bucketY + 36;
            if (!isInBucket) return false;
            holder.remove();
            addStoneToBucket();
            return true;
          },
          onTap() {
            Game.wiggle(stone);
          },
        });
      }

      // La tortue sort la tête, fâchée : ce n'est pas une pierre.
      tap(turtle, () => {
        turtle.querySelector('.turtle-head').style.display = 'inline';
        Game.emote(svg, 124, 324, '😾');
      });
      tap(portcullis, () => Game.wiggle(portcullis));

      function addStoneToBucket() {
        stonesInBucket += 1;
        bucketY += 30;
        Game.place(bucket, 265, bucketY, 400);
        rope.setAttribute('y2', bucketY);
        svgGroup('<ellipse cx="' + (stonesInBucket * 8 - 16) + '" cy="4" rx="7" ry="4" fill="#7c8098"/>', bucket.querySelector('.bucket-stones'));
        Game.place(portcullis, 0, -50 * stonesInBucket, 600);
        if (stonesInBucket === 3) {
          api.later(() => Game.place(portcullis, 0, -200, 700), 500);
          api.later(() => Game.moveCat(cat, 150, 300, 900), 1000);
          api.later(api.solve, 1600);
        }
      }

      return {
        showHint(level) {
          if (level === 2) bucket.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : le parchemin du garde (logique, moyen)
     ------------------------------------------------------------------ */

  const guardNoteRoom = {
    id: 'c1-parchemin',
    goal: 'Trouve le code à 3 chiffres : chaque ligne juge un essai du garde. Règle les roues avec ▲ et ▼, puis touche « Ouvrir ».',
    type: 'logique',
    // Version douce, à trois chiffres : au début du jeu, une énigme se résout de tête. La version à quatre
    // chiffres, qui demande un calepin, attend dans scotty-atelier/salles-difficiles.js.
    difficulty: 1,
    viewBox: '0 0 300 150',
    hints: [
      'Chaque ligne est un essai raté du garde, avec ce qu’il valait. « Bien placé » : bon chiffre au bon endroit. « Mal placé » : le chiffre est dans le code, mais ailleurs. Un seul code respecte toutes les lignes.',
      'Cherche d’abord les chiffres qui ne sont pas dans le code.',
    ],
    victory: 'Le cadenas s’ouvre. Le garde marmonne « encore cinq minutes… » sans ouvrir un œil.',
    build(api) {
      const svg = api.scene;
      svgGroup(`
        <rect x="-300" y="-600" width="900" height="750" fill="url(#stones)"/>
        <rect x="-300" y="-600" width="900" height="750" fill="#000" opacity="0.15"/>
        <rect x="18" y="-110" width="44" height="56" rx="22" fill="#141831"/>
        <circle cx="46" cy="-92" r="7" fill="#f5eed2" opacity="0.8"/>
        <path d="M29 -110 V-54 M40 -110 V-54 M51 -110 V-54 M18 -82 H62" stroke="#3b3f57" stroke-width="3"/>
        <rect x="14" y="-56" width="52" height="6" fill="#5e6584"/>
        <path d="M30 -50 L-10 140 H120 L60 -50 Z" fill="#c9d3ff" opacity="0.05"/>
        ${bannerMarkup(150, -150, 140)}
        ${torchMarkup(206, 72)}
        <rect x="-300" y="128" width="900" height="22" fill="url(#cobbles)"/>
        <rect x="-300" y="128" width="900" height="3" fill="#000" opacity="0.35"/>
        <rect x="74" y="10" width="40" height="4" fill="#6b4226"/>
        <path d="M80 14 v10 M90 14 v14 M100 14 v8" stroke="#8a8fa8" stroke-width="1"/>
        <circle cx="80" cy="27" r="3" fill="none" stroke="#c9a24a" stroke-width="1.5"/>
        <circle cx="90" cy="31" r="3" fill="none" stroke="#8a8fa8" stroke-width="1.5"/>
        <circle cx="100" cy="25" r="3" fill="none" stroke="#c9a24a" stroke-width="1.5"/>
        <ellipse cx="115" cy="129" rx="90" ry="4" fill="#000" opacity="0.3"/>
        <circle class="glow-pulse" cx="59.5" cy="84" r="24" fill="url(#fire-glow)"/>
        <path d="M110 88 Q112 62 132 60 Q150 60 152 84 Z" fill="#6c7389"/>
        <path d="M104 92 Q131 74 158 92 L160 112 H102 Z" fill="#7d3b3b"/>
        <rect x="104" y="80" width="54" height="5" rx="2" fill="#8a8fa8"/>
        <rect x="30" y="104" width="170" height="8" fill="url(#wood)"/>
        <rect x="40" y="112" width="6" height="18" fill="#5c3c22"/>
        <rect x="184" y="112" width="6" height="18" fill="#5c3c22"/>
        <rect x="165" y="96" width="24" height="8" rx="1" fill="#e9dcb8" transform="rotate(-6 177 100)"/>
        <text class="zzz" x="150" y="52" fill="#c9c6e0" font-size="12" font-family="Georgia">z z Z</text>
        <rect x="56" y="88" width="7" height="16" fill="#efe6cf"/>
        <g class="flicker"><path d="M59.5 78 C63 84 63 87 59.5 89 C56 87 56 84 59.5 78Z" fill="#f2b84b"/></g>
        <path d="M52 104 h15 l-2 -3 h-11 Z" fill="#c9a24a"/>
        <rect x="70" y="98" width="14" height="6" rx="1" fill="#7a2e2a"/><rect x="72" y="94" width="12" height="4" rx="1" fill="#2f4a6b"/>
      `, svg);
      const guard = svgGroup('<rect x="100" y="56" width="62" height="56" fill="transparent"/>', svg);
      const door = svgGroup(`
        <path d="M216 130 V62 A35 35 0 0 1 286 62 V130" fill="none" stroke="#5e6584" stroke-width="7" stroke-dasharray="8 2"/>
        <path d="M222 130 V62 A29 29 0 0 1 280 62 V130 Z" fill="url(#wood)"/>
        <path d="M241 130 V40 M261 130 V40" stroke="#00000050" stroke-width="1.5"/>
        <path d="M222 76 H246 M222 112 H246" stroke="#2a2a3a" stroke-width="4" stroke-linecap="round"/>
        <rect x="242" y="86" width="18" height="14" rx="3" fill="#c9a24a"/>
        <path d="M246 86 v-5 a5 5 0 0 1 10 0 v5" stroke="#c9a24a" stroke-width="3" fill="none"/>
      `, svg);

      // Le garde parle en dormant : sa réplique est un indice, elle reste écrite.
      tap(guard, () => {
        Game.emote(svg, 131, 54, '💤');
        api.toast('« Zzz… trois chiffres… zzz… tous différents… »');
      });
      tap(door, () => Game.wiggle(door));

      const lock = Game.logic.lock.render(api.panel, { digitCount: 3, isHardPick: false, isPruned: true }, api.random, {
        onSolved() {
          door.style.transition = 'opacity 0.8s';
          door.style.opacity = '0.15';
          api.solve();
        },
        onWrong() {
          // Rien à ajouter : le cadenas tremble déjà avec le son d'erreur (Game.createWheelLock).
        },
      });

      return {
        showHint(level) {
          if (level === 2 && lock.revealNextDigit()) {
            return 'Et cadeau : un chiffre du code est maintenant bloqué en doré.';
          }
          return '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : le labyrinthe à bille (téléphone, moyen)
     ------------------------------------------------------------------ */

  // # mur, . sol, x trou piège, S départ, O serrure
  const MARBLE_MAZE = [
    '###########',
    '#S#.x...#.#',
    '#.###.#.#x#',
    '#...#.#...#',
    '###.#.###.#',
    '#.#...#.#.#',
    '#x#####.#.#',
    '#.....x.#.#',
    '#.###.#.#.#',
    '#.#.#.#.#.#',
    '#.#.#.###.#',
    '#Ox.#.....#',
    '###########',
  ];

  const marbleRoom = {
    id: 'c1-labyrinthe',
    goal: 'Amène la bille au trou doré sans tomber dans un trou noir. Penche le téléphone, ou appuie du côté où elle doit rouler.',
    type: 'capteur',
    difficulty: 3,
    hints: [
      'Penche doucement le téléphone : la bille roule vers le bas de la pente. Gare aux trous sombres !',
      'Sans capteur, maintiens le doigt sur le plateau, du côté où la bille doit rouler. Le bouton « Recalibrer » remet le téléphone à plat.',
    ],
    victory: 'Clic ! La bille tombe dans la serrure et la grille du jardin s’entrouvre.',
    build(api) {
      const svg = api.scene;
      const CELL = 24;
      const OFFSET_X = 18;
      const OFFSET_Y = 24;
      const RADIUS = 7;
      let start = { x: 0, y: 0 };

      Game.svgEl('defs', {}, svg).innerHTML =
        '<radialGradient id="marble" cx="35%" cy="35%"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#b8bed6"/><stop offset="1" stop-color="#6d7490"/></radialGradient>';
      // Le plateau est posé contre le mur du jardin : grille en fer forgé et lierre au-dessus.
      let markup = '<rect x="-300" y="-600" width="900" height="960" fill="url(#stones)"/>' +
        '<rect x="-300" y="-600" width="900" height="960" fill="#000" opacity="0.25"/>' +
        '<path d="M60 -10 V-150 Q150 -210 240 -150 V-10" fill="#141831"/>' +
        '<circle cx="190" cy="-140" r="10" fill="#f5eed2" opacity="0.85"/>' +
        '<path d="M60 -10 V-150 Q150 -210 240 -150 V-10 M90 -10 V-170 M120 -10 V-182 M150 -10 V-186 M180 -10 V-182 M210 -10 V-170 M60 -60 H240" stroke="#2b2f44" stroke-width="4" fill="none"/>' +
        '<path d="M150 -186 q-10 -10 0 -18 q10 8 0 18 M120 -182 q-8 -8 0 -14 M180 -182 q8 -8 0 -14" stroke="#2b2f44" stroke-width="3" fill="none"/>' +
        ivyMarkup(64, -150, 130) + ivyMarkup(236, -160, 140) +
        '<rect x="4" y="6" width="300" height="360" rx="14" fill="#000" opacity="0.4"/>' +
        '<rect width="300" height="360" rx="14" fill="url(#wood)" stroke="#3b2414" stroke-width="3"/>' +
        '<rect x="15" y="21" width="270" height="318" fill="#3b2414"/>' +
        '<rect x="18" y="24" width="264" height="312" fill="#ddd0ae"/>';
      for (const corner of [[9, 11], [291, 11], [9, 349], [291, 349]]) {
        markup += '<circle cx="' + corner[0] + '" cy="' + corner[1] + '" r="4.5" fill="#c9a24a"/><path d="M' + (corner[0] - 2.5) + ' ' + corner[1] + ' h5" stroke="#8a6f2a" stroke-width="1.2"/>';
      }
      for (let row = 0; row < MARBLE_MAZE.length; row += 1) {
        for (let col = 0; col < MARBLE_MAZE[row].length; col += 1) {
          const character = MARBLE_MAZE[row][col];
          const x = OFFSET_X + col * CELL;
          const y = OFFSET_Y + row * CELL;
          const half = CELL / 2;
          if (character === '#') {
            markup += '<rect x="' + x + '" y="' + (y + 3) + '" width="' + CELL + '" height="' + CELL + '" fill="#000" opacity="0.18"/>' +
              '<rect x="' + x + '" y="' + y + '" width="' + CELL + '" height="' + CELL + '" fill="#6b4a2f"/><rect x="' + x + '" y="' + y + '" width="' + CELL + '" height="3" fill="#8a6440"/>';
          } else if (character === 'x') {
            markup += '<circle cx="' + (x + half) + '" cy="' + (y + half) + '" r="9.5" fill="#8a7a5a"/><circle cx="' + (x + half) + '" cy="' + (y + half + 0.8) + '" r="8.5" fill="#1a120a"/>';
          } else if (character === 'O') {
            markup += '<circle cx="' + (x + half) + '" cy="' + (y + half) + '" r="10.5" fill="#c9a24a"/><circle cx="' + (x + half) + '" cy="' + (y + half) + '" r="7.5" fill="#0b0b10"/>';
          } else if (character === 'S') {
            start = { x: x + half, y: y + half };
          }
        }
      }
      svgGroup(markup, svg);
      const ballElement = Game.svgEl('circle', { r: RADIUS, fill: 'url(#marble)' }, svg);

      const ball = { x: start.x, y: start.y, vx: 0, vy: 0, scale: 1 };
      let tilt = { x: 0, y: 0 };
      let pointerTilt = null;
      let isFalling = false;

      function cellAt(x, y) {
        const col = Math.floor((x - OFFSET_X) / CELL);
        const row = Math.floor((y - OFFSET_Y) / CELL);
        if (row < 0 || row >= MARBLE_MAZE.length || col < 0 || col >= MARBLE_MAZE[0].length) {
          return { col, row, character: '#' };
        }
        return { col, row, character: MARBLE_MAZE[row][col] };
      }

      function touchesWall(x, y) {
        const minCol = Math.floor((x - RADIUS - OFFSET_X) / CELL);
        const maxCol = Math.floor((x + RADIUS - OFFSET_X) / CELL);
        const minRow = Math.floor((y - RADIUS - OFFSET_Y) / CELL);
        const maxRow = Math.floor((y + RADIUS - OFFSET_Y) / CELL);
        for (let row = minRow; row <= maxRow; row += 1) {
          for (let col = minCol; col <= maxCol; col += 1) {
            const isWall = row < 0 || row >= MARBLE_MAZE.length || col < 0 || col >= MARBLE_MAZE[0].length || MARBLE_MAZE[row][col] === '#';
            if (!isWall) continue;
            const left = OFFSET_X + col * CELL;
            const top = OFFSET_Y + row * CELL;
            const closestX = Math.max(left, Math.min(x, left + CELL));
            const closestY = Math.max(top, Math.min(y, top + CELL));
            if ((x - closestX) ** 2 + (y - closestY) ** 2 < RADIUS * RADIUS) return true;
          }
        }
        return false;
      }

      function render() {
        ballElement.setAttribute('cx', ball.x);
        ballElement.setAttribute('cy', ball.y);
        ballElement.setAttribute('r', RADIUS * ball.scale);
      }

      function dropInto(cell, isGoal) {
        isFalling = true;
        ball.x = OFFSET_X + cell.col * CELL + CELL / 2;
        ball.y = OFFSET_Y + cell.row * CELL + CELL / 2;
        ball.scale = 0.5;
        render();
        if (isGoal) {
          api.solve();
          return;
        }
        // La bille rapetisse dans le trou puis repart du début : le tremblement suffit à dire « raté ».
        api.shakeScene();
        api.later(() => {
          Object.assign(ball, { x: start.x, y: start.y, vx: 0, vy: 0, scale: 1 });
          isFalling = false;
          render();
        }, 900);
      }

      api.onFrame(elapsed => {
        if (isFalling || api.isSolved()) return;
        const currentTilt = pointerTilt || tilt;
        ball.vx += currentTilt.x * 560 * elapsed;
        ball.vy += currentTilt.y * 560 * elapsed;
        const friction = Math.pow(0.3, elapsed);
        ball.vx *= friction;
        ball.vy *= friction;
        const speed = Math.hypot(ball.vx, ball.vy);
        if (speed > 240) {
          ball.vx *= 240 / speed;
          ball.vy *= 240 / speed;
        }
        const steps = Math.max(1, Math.ceil(speed * elapsed / 3));
        for (let step = 0; step < steps; step += 1) {
          const nextX = ball.x + ball.vx * elapsed / steps;
          if (touchesWall(nextX, ball.y)) {
            ball.vx *= -0.3;
          } else {
            ball.x = nextX;
          }
          const nextY = ball.y + ball.vy * elapsed / steps;
          if (touchesWall(ball.x, nextY)) {
            ball.vy *= -0.3;
          } else {
            ball.y = nextY;
          }
        }
        const cell = cellAt(ball.x, ball.y);
        const centerX = OFFSET_X + cell.col * CELL + CELL / 2;
        const centerY = OFFSET_Y + cell.row * CELL + CELL / 2;
        const isNearCenter = Math.hypot(ball.x - centerX, ball.y - centerY) < 8;
        if (isNearCenter && cell.character === 'x') {
          dropInto(cell, false);
        } else if (isNearCenter && cell.character === 'O') {
          dropInto(cell, true);
        }
        render();
      });

      const tiltControl = api.onTilt((x, y) => {
        tilt = { x, y };
      });

      // Sans capteur : le doigt posé sur le plateau penche le plateau de son côté.
      function tiltTowardPointer(event) {
        const point = Game.toSvgPoint(svg, event);
        pointerTilt = {
          x: Math.max(-1, Math.min(1, (point.x - 150) / 110)),
          y: Math.max(-1, Math.min(1, (point.y - 180) / 140)),
        };
      }
      svg.addEventListener('pointerdown', event => {
        Game.capturePointer(svg, event);
        tiltTowardPointer(event);
      });
      svg.addEventListener('pointermove', event => {
        if (pointerTilt) tiltTowardPointer(event);
      });
      svg.addEventListener('pointerup', () => {
        pointerTilt = null;
      });
      svg.addEventListener('pointercancel', () => {
        pointerTilt = null;
      });

      Game.addSensorButton(api.panel, api.toast);
      const recalibrate = Game.el('button', 'button secondary small', 'Recalibrer');
      recalibrate.addEventListener('click', () => {
        tiltControl.recalibrate();
        tilt = { x: 0, y: 0 };
        api.toast('Tiens le téléphone comme tu veux : cette position compte comme « à plat ».');
      });
      api.panel.appendChild(recalibrate);
      render();
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : le nuage et les trois portes (astuce, facile)
     ------------------------------------------------------------------ */

  const cloudRoom = {
    id: 'c1-nuage',
    goal: 'Une seule des cinq portes mène plus loin, et un indice dans la scène la désigne. Touche ou fais glisser le décor.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Il fait bien trop sombre ici. Où est passée la lune ?',
      'Fais glisser le nuage qui cache la lune, puis suis les traces au sol.',
    ],
    victory: 'La porte s’ouvre sur le jardin. Ces traces ? Celles du chat du Baron, qui connaît tous les passages secrets.',
    build(api) {
      const svg = api.scene;
      Game.drawSky(svg, { moonX: 150, moonY: 62, seed: 11 });
      svgGroup(hillsMarkup(150), svg);
      let crenels = '';
      for (let x = -290; x < 600; x += 24) {
        crenels += '<rect x="' + x + '" y="138" width="14" height="13" fill="url(#stones)"/>';
      }
      svgGroup(`
        <rect x="-300" y="150" width="900" height="150" fill="url(#stones)"/>
        ${crenels}
        <rect x="-300" y="150" width="900" height="5" fill="#000" opacity="0.3"/>
        <rect x="-300" y="270" width="900" height="30" fill="#1d3a2a" opacity="0.3"/>
        ${ivyMarkup(105, 156, 120)}
        ${ivyMarkup(196, 156, 90)}
        <rect x="-300" y="300" width="900" height="60" fill="url(#cobbles)"/>
        <rect x="-300" y="300" width="900" height="4" fill="#000" opacity="0.35"/>
        ${tuftsMarkup(302, [20, 84, 128, 172, 216, 260])}
      `, svg);

      // Cinq portes : au hasard, on tombe rarement sur la bonne, et une mauvaise porte fait revenir le nuage.
      const doorCenters = [30, 90, 150, 210, 270];
      const RIGHT_DOOR = 1;
      const doors = [];
      for (const x of doorCenters) {
        const door = svgGroup(
          '<path d="M' + (x - 20) + ' 300 V240 A20 20 0 0 1 ' + (x + 20) + ' 240 V300 Z" fill="#0b0c18"/>' +
          '<path d="M' + (x - 24) + ' 300 V240 A24 24 0 0 1 ' + (x + 24) + ' 240 V300" fill="none" stroke="#5e6584" stroke-width="5" stroke-dasharray="7 2"/>' +
          '<path class="door-leaf" d="M' + (x - 20) + ' 300 V240 A20 20 0 0 1 ' + (x + 20) + ' 240 V300 Z" fill="url(#wood)" stroke="#3b2414" stroke-width="1.5"/>' +
          '<path d="M' + (x - 20) + ' 256 H' + (x - 4) + ' M' + (x - 20) + ' 286 H' + (x - 4) + '" stroke="#2a2a3a" stroke-width="3" stroke-linecap="round"/>' +
          '<circle cx="' + (x + 11) + '" cy="272" r="2.2" fill="#c9a24a"/>', svg);
        doors.push(door);
      }

      let paws = '';
      const pawSpots = [[172, 352], [156, 344], [140, 336], [124, 328], [108, 320], [94, 311]];
      for (const spot of pawSpots) {
        paws += '<g transform="translate(' + spot[0] + ' ' + spot[1] + ') rotate(-30)"><ellipse cx="0" cy="0" rx="3" ry="2.5" fill="#cfd3ea"/><circle cx="-3" cy="-3.5" r="1.1" fill="#cfd3ea"/><circle cx="0" cy="-4.5" r="1.1" fill="#cfd3ea"/><circle cx="3" cy="-3.5" r="1.1" fill="#cfd3ea"/></g>';
      }
      const pawPrints = svgGroup(paws, svg, 'paw-prints');
      const cat = Game.drawCat(svg, 215, 352, 0.8);
      const darkness = Game.svgEl('rect', { x: -300, y: 118, width: 900, height: 242, fill: '#04050b', class: 'darkness-layer', 'pointer-events': 'none' }, svg);
      let isLit = false;

      const cloud = addCloud(api, 150, 64, () => {
        isLit = true;
        darkness.classList.add('faded');
        pawPrints.classList.add('visible');
        Game.emote(svg, 134, 318, '🐾');
      });

      // Une mauvaise porte tremble, puis le nuage revient cacher la lune et les traces s'effacent.
      function onWrongDoor(door) {
        door.classList.remove('shake');
        void door.getBoundingClientRect();
        door.classList.add('shake');
        api.shakeScene();
        isLit = false;
        api.later(() => {
          cloud.coverMoonAgain(5000);
          darkness.classList.remove('faded');
          pawPrints.classList.remove('visible');
        }, 500);
      }

      doors.forEach((door, index) => {
        tap(door, () => {
          // Dans le noir, une porte frétille sans s'ouvrir et sans punition : il faut d'abord la lune.
          if (!isLit) {
            Game.wiggle(door);
            return;
          }
          if (index === RIGHT_DOOR) {
            door.querySelector('.door-leaf').classList.add('open');
            Game.moveCat(cat, doorCenters[RIGHT_DOOR], 300, 1000);
            api.solve();
          } else {
            onWrongDoor(door);
          }
        });
      });

      return {
        showHint(level) {
          if (level === 2 && !isLit) cloud.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : les pavés qui grincent (logique, moyen)
     ------------------------------------------------------------------ */

  const pavingRoom = {
    id: 'c1-paves',
    goal: 'Marche sur tous les pavés, chacun une seule fois. Touche un pavé voisin du pavé allumé (pas en diagonale) pour y aller.',
    type: 'logique',
    difficulty: 2,
    viewBox: '0 0 300 120',
    hints: [
      'Un pavé ne grince qu’au deuxième passage. Passe sur tous, sans jamais revenir sur l’un d’eux. Toucher le pavé précédent annule le dernier pas.',
      'Un pavé qui n’a qu’un seul voisin est forcément le dernier du chemin.',
    ],
    victory: 'Pas un grincement de trop : le garde ronfle toujours derrière sa fenêtre.',
    build(api) {
      const svg = api.scene;
      Game.drawSky(svg, { height: 120, starCount: 16, seed: 5, moonX: 240, moonY: -90 });
      svgGroup(hillsMarkup(0), svg);
      let crenels = '';
      for (let x = -290; x < 600; x += 24) {
        crenels += '<rect x="' + x + '" y="19" width="14" height="12" fill="url(#stones)"/>';
      }
      svgGroup(`
        <rect x="-300" y="30" width="900" height="90" fill="url(#stones)"/>
        ${crenels}
        <rect x="-300" y="30" width="900" height="4" fill="#000" opacity="0.3"/>
        ${flagMarkup(40, 19)}
        ${ivyMarkup(230, 34, 70)}
        ${torchMarkup(96, 70)}
        ${torchMarkup(204, 70)}
        <circle class="glow-pulse" cx="150" cy="64" r="34" fill="url(#fire-glow)"/>
        <rect x="128" y="44" width="44" height="40" rx="4" fill="url(#warm-window)"/>
        <circle cx="150" cy="70" r="10" fill="#e2b48c"/>
        <path d="M140 66 Q150 52 160 66" fill="#5b3a2a"/>
        <path d="M145 70 h3 M152 70 h3" stroke="#3a2a14" stroke-width="1.5"/>
        <text class="zzz" x="170" y="46" fill="#c9c6e0" font-size="11" font-family="Georgia">z Z</text>
        <rect x="124" y="84" width="52" height="5" fill="#5e6584"/>
      `, svg);

      const tiles = Game.logic.tiles.render(api.panel, { width: 4, height: 4, length: 15 }, api.random, {
        onSolved: api.solve,
        onChange: api.clearHints,
        // Impasse : le tremblement dit « raté », le message dit comment s'en sortir.
        onStuck() {
          api.shakeScene();
          api.toast('Plus aucun pavé accessible. Annule ou recommence.');
        },
      });

      return {
        showHint(level) {
          if (level !== 2) return '';
          const message = tiles.highlightNextStep();
          return 'Le pavé qui brille est le prochain. ' + message;
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : le chien de garde (astuce, difficile)
     ------------------------------------------------------------------ */

  const dogRoom = {
    id: 'c1-chien',
    goal: 'Passe la porte gardée par le chien. Touche un objet pour le mettre au sac, puis choisis-le et touche où t’en servir.',
    type: 'astuce',
    difficulty: 3,
    hints: [
      'Ce chien a très faim… et sa niche a une porte.',
      'Décroche une saucisse avec la canne à pêche, pose-la dans la niche, puis referme la porte de la niche.',
    ],
    victory: 'Le chien dévore sa saucisse dans sa niche, ravi. « Bon appétit, mon brave », murmure Scotty en passant la porte.',
    build(api) {
      const svg = api.scene;
      svgGroup(`
        <rect x="-300" y="-600" width="900" height="900" fill="url(#stones)"/>
        ${bannerMarkup(40, -170, 180)}
        ${bannerMarkup(262, -170, 180)}
        ${ivyMarkup(206, 30, 150)}
        ${torchMarkup(198, 210)}
        <rect x="-300" y="270" width="900" height="30" fill="#1d3a2a" opacity="0.3"/>
        <rect x="-300" y="300" width="900" height="60" fill="url(#cobbles)"/>
        <rect x="-300" y="300" width="900" height="4" fill="#000" opacity="0.35"/>
        ${tuftsMarkup(302, [10, 122, 210, 292])}
        <circle class="glow-pulse" cx="160" cy="86" r="44" fill="url(#fire-glow)"/>
        <rect x="132" y="58" width="56" height="54" rx="4" fill="#4a4f6b"/>
        <rect x="137" y="63" width="46" height="46" rx="3" fill="url(#warm-window)"/>
        <path d="M160 63 V109 M137 86 H183" stroke="#4a4f6b" stroke-width="3"/>
        <rect x="126" y="110" width="68" height="7" fill="#5e6584"/>
        <path d="M128 104 q4 -10 10 -6 q4 -8 9 -2" stroke="#4f7f45" stroke-width="2" fill="none"/>
        <circle cx="137" cy="99" r="3" fill="#d64541"/><circle cx="146" cy="96" r="3" fill="#e8a33c"/><circle cx="182" cy="100" r="3" fill="#d64541"/>
        <path d="M174 104 q4 -10 10 -6" stroke="#4f7f45" stroke-width="2" fill="none"/>
        <ellipse cx="196" cy="330" rx="13" ry="3" fill="#000" opacity="0.3"/>
        <path d="M184 322 H208 L205 330 H187 Z" fill="#8a3b2e"/>
        <text x="190" y="329" font-size="6" fill="#f2d7a0" font-family="Georgia">REX</text>
        <path d="M150 336 h12 M148 334 a2 2 0 1 0 0 4 M164 334 a2 2 0 1 1 0 4" stroke="#efe6cf" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      `, svg);

      const sausages = svgGroup(`
        <path d="M142 117 Q148 128 156 120 Q164 132 172 121 Q178 130 184 118" stroke="#d9c8a0" stroke-width="1.5" fill="none"/>
        <rect x="140" y="120" width="16" height="7" rx="3.5" fill="#b5523b" transform="rotate(50 148 123)"/>
        <rect x="156" y="124" width="16" height="7" rx="3.5" fill="#b5523b" transform="rotate(-20 164 127)"/>
        <rect x="172" y="121" width="14" height="7" rx="3.5" fill="#b5523b" transform="rotate(40 179 124)"/>
      `, svg);

      const door = svgGroup(`
        <path d="M220 300 V226 A32.5 32.5 0 0 1 285 226 V300 Z" fill="url(#wood)"/>
        <path d="M236 300 V200 M252 300 V194 M268 300 V200" stroke="#00000050" stroke-width="1.5"/>
        <circle cx="274" cy="262" r="3" fill="#c9a24a"/>
      `, svg);

      const kennel = svgGroup(`
        <ellipse cx="65" cy="318" rx="52" ry="5" fill="#000" opacity="0.35"/>
        <rect x="24" y="246" width="82" height="70" fill="url(#wood)" stroke="#3b2414" stroke-width="1.5"/>
        <path d="M14 248 L65 206 L116 248 Z" fill="#8a3b2e" stroke="#5a2218" stroke-width="1.5"/>
        <path d="M24 226 L65 214 L106 226 M34 238 L65 228 L96 238" stroke="#5a2218" stroke-width="1" opacity="0.7"/>
        <path d="M48 316 V286 A17 17 0 0 1 82 286 V316 Z" fill="#0b0c18"/>
        <path class="kennel-flap" d="M48 316 V286 A17 17 0 0 1 82 286 V316 Z" fill="#6a4527" stroke="#3b2414" stroke-width="2"/>
        <text x="50" y="240" fill="#f2d7a0" font-size="10" font-family="Georgia">REX</text>
      `, svg, 'kennel');

      const rod = svgGroup(`
        <path d="M118 302 L132 200" stroke="#a8753f" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="121" cy="284" r="5" fill="#555c78"/>
        <path d="M132 200 Q138 230 130 250" stroke="#ddd" stroke-width="1" fill="none"/>
      `, svg);

      const dog = svgGroup(`
        <ellipse cx="0" cy="0" rx="34" ry="14" fill="#9b6a3c"/>
        <ellipse cx="14" cy="-4" rx="12" ry="7" fill="#b07d4b"/>
        <path d="M30 2 Q46 -2 42 -12" stroke="#9b6a3c" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="-28" cy="-6" r="13" fill="#9b6a3c"/>
        <path d="M-36 -14 Q-46 -2 -38 6 Q-34 -4 -32 -12 Z" fill="#6e4626"/>
        <ellipse cx="-39" cy="-2" rx="5" ry="4" fill="#b07d4b"/>
        <circle cx="-43" cy="-3" r="2" fill="#2a1a10"/>
        <path class="dog-eye" d="M-30 -9 q3 2 6 0" stroke="#2a1a10" stroke-width="1.6" fill="none"/>
        <text class="zzz" x="-30" y="-24" fill="#c9c6e0" font-size="11" font-family="Georgia">z Z</text>
      `, svg);
      Game.place(dog, 252, 312, 0);

      const cat = Game.drawCat(svg, 170, 350, 0.85);
      const kennelFlap = kennel.querySelector('.kennel-flap');
      let isKennelClosed = false;
      let dogPlace = 'door';
      kennelFlap.style.display = 'none';

      function setKennelClosed(isClosed) {
        isKennelClosed = isClosed;
        kennelFlap.style.display = isClosed ? 'inline' : 'none';
      }

      function dogBackToDoor() {
        dogPlace = 'door';
        dog.style.opacity = '1';
        Game.place(dog, 252, 312, 900);
      }

      // Prendre un objet se voit : il quitte la salle et arrive dans le sac (avec son son).
      tap(rod, () => {
        rod.remove();
        api.bag.add('canne');
      });

      // Trois saucisses au crochet, pas plus : chaque saucisse gâchée disparaît. Quand il n'y en a plus, le crochet
      // reste vide quelques secondes avant d'être regarni. Sans ça, on gagnerait en touchant tout au hasard.
      const sausageShapes = sausages.querySelectorAll('rect');
      const REFILL_MS = 6000;
      let sausagesLeft = sausageShapes.length;

      function showSausagesLeft() {
        sausageShapes.forEach((shape, index) => {
          shape.style.transition = 'opacity 0.4s';
          shape.style.opacity = index < sausagesLeft ? '1' : '0';
        });
      }

      // Une saucisse perdue (mangée devant la porte, ou partie avec le chien par la niche ouverte).
      function onSausageWasted() {
        if (sausagesLeft > 0) return;
        api.later(() => {
          sausagesLeft = sausageShapes.length;
          showSausagesLeft();
          Game.emote(svg, 164, 108, '✨');
        }, REFILL_MS);
      }

      // Sans la canne, trop haut ; avec une saucisse déjà dans le sac, pas de deuxième ; crochet vide :
      // les saucisses frétillent.
      tap(sausages, () => {
        if (api.bag.selected() !== 'canne') {
          Game.wiggle(sausages);
        } else if (api.bag.has('saucisse') || sausagesLeft === 0) {
          Game.wiggle(sausages);
        } else {
          sausagesLeft -= 1;
          showSausagesLeft();
          api.bag.add('saucisse');
          api.bag.clearSelection();
        }
      });

      // Point au-dessus de la tête du chien couché devant la porte.
      const DOG_HEAD = { x: 224, y: 290 };

      tap(dog, () => {
        if (api.bag.selected() === 'saucisse') {
          // Erreur : la saucisse est mangée sur place et le chien ne bouge pas.
          api.bag.remove('saucisse');
          Game.emote(svg, DOG_HEAD.x, DOG_HEAD.y, '😋');
          api.shakeScene();
          onSausageWasted();
        } else {
          Game.emote(svg, DOG_HEAD.x, DOG_HEAD.y, '💤');
        }
      });

      tap(kennel, () => {
        if (api.bag.selected() === 'saucisse') {
          if (isKennelClosed) {
            Game.wiggle(kennel);
            return;
          }
          api.bag.remove('saucisse');
          dogPlace = 'kennel';
          Game.emote(svg, DOG_HEAD.x, DOG_HEAD.y, '❗');
          Game.place(dog, 65, 300, 1100, 'scale(0.6)');
          api.later(() => {
            dog.style.transition += ', opacity 300ms';
            dog.style.opacity = '0';
          }, 1000);
          return;
        }
        if (api.bag.selected()) {
          Game.wiggle(kennel);
          return;
        }
        setKennelClosed(!isKennelClosed);
        // Chien enfermé avec sa saucisse : un cœur au-dessus du toit de la niche.
        if (isKennelClosed && dogPlace === 'kennel') {
          Game.emote(svg, 65, 202, '❤️');
        }
        // Niche rouverte pendant que le chien mange dedans : il ressort et se recouche devant la porte,
        // la saucisse est perdue. Ouvrir et fermer la niche au hasard ne paie donc pas.
        if (!isKennelClosed && dogPlace === 'kennel') {
          api.shakeScene();
          dogBackToDoor();
          Game.emote(svg, DOG_HEAD.x, DOG_HEAD.y, '😋');
          onSausageWasted();
        }
      });

      tap(door, () => {
        if (dogPlace === 'door') {
          api.shakeScene();
          Game.emote(svg, DOG_HEAD.x, DOG_HEAD.y, '💢');
        } else if (!isKennelClosed) {
          // Erreur qui fait recommencer (saucisse perdue) : le message dit pourquoi le chien est revenu.
          api.shakeScene();
          api.toast('La niche était ouverte : le chien ressort et se recouche devant la porte !');
          dogBackToDoor();
          onSausageWasted();
        } else {
          Game.moveCat(cat, 252, 300, 900);
          api.solve();
        }
      });

      return {
        showHint(level) {
          if (level !== 2) return;
          if (!api.bag.has('canne') && !api.bag.has('saucisse') && dogPlace === 'door') {
            rod.classList.add('hinted');
          } else if (dogPlace === 'door') {
            kennel.classList.add('hinted');
          } else if (!isKennelClosed) {
            kennel.classList.add('hinted');
          } else {
            door.classList.add('hinted');
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : la gouttière (téléphone, facile)
     ------------------------------------------------------------------ */

  const gutterRoom = {
    id: 'c1-gouttiere',
    goal: 'Fais tomber la clé de la gouttière, puis touche-la. Secoue le téléphone, ou tapote très vite la gouttière plusieurs fois.',
    type: 'capteur',
    difficulty: 1,
    hints: [
      'Scotty ne peut pas grimper si haut. Mais il pourrait faire trembler la gouttière…',
      'Secoue le téléphone. Sans capteur : tapote très vite la gouttière, plusieurs fois.',
    ],
    victory: 'La clé tombe dans un tintement. Elle ouvre l’escalier du chemin de ronde.',
    build(api) {
      const svg = api.scene;
      Game.drawSky(svg, { moonX: 250, moonY: -120, seed: 9 });
      svgGroup(`
        <rect x="-300" y="0" width="900" height="360" fill="url(#stones)"/>
        <rect x="160" y="-130" width="34" height="80" fill="url(#stones)"/>
        <rect x="156" y="-136" width="42" height="8" fill="#4b5270"/>
        <circle class="smoke" cx="176" cy="-146" r="7" fill="#8a8fa8" opacity="0.4"/>
        <circle class="smoke" cx="180" cy="-150" r="5" fill="#8a8fa8" opacity="0.4" style="animation-delay: -2s"/>
        <path d="M-300 -60 H600 V20 L300 30 L0 44 L-300 54 Z" fill="#3a3550"/>
        <path d="M-300 -40 L600 -60 M-300 -20 L600 -40 M-300 0 L600 -20 M-300 20 L600 0 M-300 40 L600 14" stroke="#2a2640" stroke-width="2"/>
        <path d="M-300 -50 L600 -70" stroke="#4a4466" stroke-width="1"/>
        <rect x="-300" y="0" width="900" height="70" fill="#000" opacity="0.2"/>
        ${ivyMarkup(26, 60, 220)}
        <rect x="96" y="120" width="44" height="56" rx="22" fill="#4a4f6b"/>
        <rect x="100" y="124" width="36" height="52" rx="18" fill="#141831"/>
        <path d="M118 124 V176 M100 150 H136" stroke="#4a4f6b" stroke-width="3"/>
        <rect x="94" y="174" width="48" height="6" fill="#5e6584"/>
        <rect x="-300" y="320" width="900" height="40" fill="url(#cobbles)"/>
        <rect x="-300" y="320" width="900" height="4" fill="#000" opacity="0.35"/>
        <ellipse cx="214" cy="336" rx="26" ry="4" fill="#26457a" opacity="0.7"/>
        <ellipse class="ripple" cx="214" cy="336" rx="10" ry="1.4" fill="#6d8fd0" opacity="0.6"/>
        ${tuftsMarkup(322, [14, 60, 150, 290])}
        ${torchMarkup(166, 230)}
        <path d="M230 320 V226 A31 31 0 0 1 292 226 V320" fill="none" stroke="#5e6584" stroke-width="6" stroke-dasharray="7 2"/>
        <rect x="236" y="220" width="50" height="100" rx="3" fill="url(#wood)" stroke="#3b2414" stroke-width="1.5"/>
        <circle cx="276" cy="272" r="3" fill="#c9a24a"/>
      `, svg);

      const keyHolder = svgGroup('', svg);
      keyHolder.setAttribute('transform', 'translate(120 46)');
      const key = svgGroup(`
        <circle cx="-8" cy="0" r="5" fill="none" stroke="#e2b955" stroke-width="3"/>
        <rect x="-3" y="-1.5" width="16" height="3" fill="#e2b955"/>
        <rect x="9" y="1" width="3" height="5" fill="#e2b955"/>
      `, keyHolder);
      const gutter = svgGroup(`
        <rect x="30" y="40" width="190" height="14" rx="3" fill="#6c7389"/>
        <rect x="30" y="40" width="190" height="3" fill="#8f96ad"/>
        <rect x="206" y="52" width="14" height="270" fill="#6c7389"/>
        <rect x="206" y="52" width="3" height="270" fill="#8f96ad"/>
        <circle class="glint" cx="126" cy="42" r="2.5" fill="#fff6c8"/>
      `, svg, 'gutter');
      const cat = Game.drawCat(svg, 80, 350, 0.85);

      let hasFallen = false;
      let tapTimes = [];

      function dropKey() {
        if (hasFallen) return;
        hasFallen = true;
        gutter.querySelector('.glint').remove();
        Game.place(key, 0, 280, 700, 'rotate(200deg)');
      }

      api.onShake(() => {
        api.shakeScene();
        dropKey();
      });

      tap(gutter, () => {
        gutter.classList.remove('wobble');
        void gutter.getBoundingClientRect();
        gutter.classList.add('wobble');
        const now = Date.now();
        tapTimes = tapTimes.filter(time => now - time < 2500);
        tapTimes.push(now);
        // Chaque toucher fait déjà trembler la gouttière (classe wobble) : pas besoin de message.
        if (tapTimes.length >= 6) {
          dropKey();
        }
      });

      tap(key, () => {
        if (!hasFallen) {
          Game.wiggle(key);
          return;
        }
        Game.moveCat(cat, 112, 350, 600);
        api.later(() => {
          keyHolder.remove();
          api.solve();
        }, 600);
      });

      Game.addSensorButton(api.panel, api.toast);

      return {
        showHint(level) {
          if (level === 2 && !hasFallen) gutter.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : les blasons (logique, difficile)
     ------------------------------------------------------------------ */

  const SYMBOLS = {
    lion: '<circle r="10" fill="#9a5a22"/><circle cx="0" cy="1" r="6.5" fill="#e2ac4a"/><circle cx="-2.4" cy="0" r="1" fill="#2a1a10"/><circle cx="2.4" cy="0" r="1" fill="#2a1a10"/><path d="M-1.5 3 h3 l-1.5 1.5 Z" fill="#2a1a10"/>',
    tour: '<path d="M-8 11 V-5 H-10 V-12 H-6 V-9 H-2 V-12 H2 V-9 H6 V-12 H10 V-5 H8 V11 Z" fill="#4a4f6b"/><path d="M-3 11 V5 A3 3 0 0 1 3 5 V11 Z" fill="#1b1c2a"/>',
    lune: '<path d="M3 -11 A11 11 0 1 0 3 11 A8.5 8.5 0 1 1 3 -11 Z" fill="#e9dca8" stroke="#8d7a3c" stroke-width="1"/>',
    etoile: '<path d="M0 -12 L3.2 -4 L11.4 -3.7 L5.1 1.6 L7.1 9.7 L0 5.2 L-7.1 9.7 L-5.1 1.6 L-11.4 -3.7 L-3.2 -4 Z" fill="#f2c14e" stroke="#8d6a1c" stroke-width="1"/>',
    couronne: '<path d="M-11 7 L-11 -6 L-5.5 0 L0 -9 L5.5 0 L11 -6 L11 7 Z" fill="#f2c14e" stroke="#8d6a1c" stroke-width="1"/><circle cx="0" cy="2" r="1.8" fill="#d64541"/>',
    cle: '<circle cx="0" cy="-6" r="5" fill="none" stroke="#7a7f99" stroke-width="3"/><rect x="-1.5" y="-1" width="3" height="13" fill="#7a7f99"/><rect x="1" y="6" width="5" height="2.5" fill="#7a7f99"/><rect x="1" y="10" width="4" height="2" fill="#7a7f99"/>',
  };
  const SYMBOL_CYCLE = ['lion', 'tour', 'lune', 'etoile', 'cle', 'couronne'];
  const SHIELD_SOLUTION = ['couronne', 'lune', 'lion', 'etoile', 'tour', 'cle'];

  const shieldsRoom = {
    id: 'c1-blasons',
    goal: 'Range les six symboles dans l’ordre qui respecte les six phrases du parchemin. Touche un blason pour changer son symbole.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 180',
    hints: [
      'Touche un blason pour changer son symbole. Les six symboles sont tous différents, et un seul ordre respecte les six phrases.',
      'La couronne et la lune sont forcément tout à gauche. Ensuite, l’étoile et la tour forment un bloc qui ne peut pas toucher la clé du mauvais côté…',
    ],
    victory: 'Les blasons s’illuminent l’un après l’autre et la grande porte pivote sans un bruit.',
    build(api) {
      const svg = api.scene;
      svgGroup(`
        <rect x="-300" y="-600" width="900" height="780" fill="url(#stones)"/>
        ${bannerMarkup(60, -190, 160)}
        ${bannerMarkup(240, -190, 160)}
        ${torchMarkup(150, -40)}
        <path d="M10 180 V70 A140 68 0 0 1 290 70 V180" fill="none" stroke="#5e6584" stroke-width="10" stroke-dasharray="12 2.5"/>
        <path d="M18 180 V70 A132 60 0 0 1 282 70 V180 Z" fill="#0b0c18"/>
      `, svg);
      const door = svgGroup(`
        <path d="M18 180 V70 A132 60 0 0 1 282 70 V180 Z" fill="url(#wood)"/>
        <path d="M70 180 V24 M150 180 V10 M230 180 V24" stroke="#00000040" stroke-width="2"/>
        <path d="M18 180 V70 A132 60 0 0 1 282 70 V180" fill="none" stroke="#3b2414" stroke-width="2.5"/>
        <rect x="18" y="140" width="264" height="7" fill="#2a2a3a"/>
        <path d="M22 50 H120 M180 50 H278" stroke="#2a2a3a" stroke-width="6" stroke-linecap="round"/>
        <circle cx="40" cy="50" r="2" fill="#8a8fa8"/><circle cx="80" cy="50" r="2" fill="#8a8fa8"/><circle cx="220" cy="50" r="2" fill="#8a8fa8"/><circle cx="260" cy="50" r="2" fill="#8a8fa8"/>
        <circle cx="150" cy="30" r="12" fill="#2a2a3a"/><circle cx="150" cy="30" r="9" fill="none" stroke="#c9a24a" stroke-width="2"/>
      `, svg);

      const centers = [30, 78, 126, 174, 222, 270];
      const current = [null, null, null, null, null, null];
      const shields = [];
      for (let index = 0; index < 6; index += 1) {
        const shield = svgGroup(
          '<path d="M-21 -25 H21 V2 Q21 22 0 31 Q-21 22 -21 2 Z" fill="#cdb77d" stroke="#6d5a2c" stroke-width="2.5"/>' +
          '<g class="symbol"></g>', svg);
        shield.setAttribute('transform', 'translate(' + centers[index] + ' 94) scale(0.92)');
        shields.push(shield);
        tap(shield, () => {
          if (api.isSolved()) return;
          const position = current[index] === null ? 0 : (SYMBOL_CYCLE.indexOf(current[index]) + 1) % SYMBOL_CYCLE.length;
          current[index] = SYMBOL_CYCLE[position];
          shield.querySelector('.symbol').innerHTML = SYMBOLS[current[index]];
          api.clearHints();
          checkOrder();
        });
      }

      function checkOrder() {
        for (let index = 0; index < 6; index += 1) {
          if (current[index] !== SHIELD_SOLUTION[index]) return;
        }
        for (const shield of shields) {
          shield.classList.add('glow');
        }
        door.style.transition = 'opacity 1s 0.6s';
        door.style.opacity = '0.4';
        api.solve();
      }

      const parchment = Game.el('div', 'parchment');
      parchment.innerHTML =
        '<ol>' +
        '<li>La couronne est plus à gauche que la lune.</li>' +
        '<li>La lune est plus à gauche que le lion.</li>' +
        '<li>La lune est plus à gauche que la clé.</li>' +
        '<li>La tour est juste à droite de l’étoile.</li>' +
        '<li>La clé n’est pas à côté de l’étoile.</li>' +
        '<li>La clé n’est pas à côté du lion.</li>' +
        '</ol>';
      api.panel.appendChild(parchment);
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : boss, le hibou veilleur
     ------------------------------------------------------------------ */

  const owlRoom = {
    id: 'c1-hibou',
    goal: 'Traverse le chemin de ronde sans que le hibou te voie. Maintiens le bouton pour avancer, lâche-le dès qu’il s’ébouriffe.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Avance quand le hibou regarde ailleurs, et arrête-toi dès qu’il ébouriffe ses plumes.',
      'Un hibou s’endort quand le coq chante… et ce coq-là ne se réveille qu’au clair de lune.',
    ],
    victory: 'Persuadé que le jour se lève, le hibou s’endort sur son perchoir. Scotty salue la girouette d’un coup de chapeau : « Merci, l’ami ! »',
    build(api) {
      const svg = api.scene;
      Game.drawSky(svg, { moonX: 135, moonY: 52, seed: 21 });
      svgGroup(hillsMarkup(250), svg);
      let crenels = '';
      for (let x = -286; x < 600; x += 26) {
        crenels += '<rect x="' + x + '" y="286" width="16" height="14" fill="url(#stones)"/>';
      }
      svgGroup(`
        <rect x="8" y="70" width="70" height="230" fill="url(#stones)"/>
        <rect x="4" y="58" width="14" height="14" fill="url(#stones)"/>
        <rect x="36" y="58" width="14" height="14" fill="url(#stones)"/>
        <rect x="66" y="58" width="14" height="14" fill="url(#stones)"/>
        <path d="M43 58 V22" stroke="#4a4f6b" stroke-width="2.5"/>
        <path d="M30 30 H56 M52 26 L58 30 L52 34" stroke="#4a4f6b" stroke-width="2" fill="none"/>
        <rect x="-300" y="300" width="900" height="60" fill="url(#stones)"/>
        ${crenels}
        <rect x="8" y="70" width="70" height="230" fill="#000" opacity="0.15"/>
        <circle class="glow-pulse" cx="43" cy="130" r="18" fill="url(#fire-glow)"/>
        <rect x="36" y="118" width="14" height="22" rx="7" fill="url(#warm-window)"/>
        <path d="M43 118 V140" stroke="#3b3f57" stroke-width="1.5"/>
        ${ivyMarkup(70, 150, 140)}
        <rect x="-300" y="300" width="900" height="4" fill="#000" opacity="0.3"/>
        <rect x="280" y="226" width="14" height="60" rx="7" fill="#05060c"/>
        <rect x="236" y="168" width="8" height="122" fill="#5c3c22"/>
        <path d="M230 172 H250" stroke="#5c3c22" stroke-width="4"/>
        ${torchMarkup(160, 286)}
      `, svg);

      const rooster = svgGroup(`
        <path d="M-10 4 Q-12 -6 -4 -8 Q-4 -15 2 -14 Q8 -13 6 -6 Q14 -10 14 0 Q12 8 0 8 Q-8 8 -10 4 Z" fill="#1b1c2a"/>
        <path d="M2 -14 l2 -4 l2 4" fill="#1b1c2a"/>
      `, svg, 'rooster');
      rooster.setAttribute('transform', 'translate(43 18)');

      const owl = svgGroup(`
        <g class="owl-body">
          <ellipse cx="0" cy="8" rx="19" ry="25" fill="#7a6650"/>
          <ellipse cx="0" cy="14" rx="12" ry="16" fill="#b9a586"/>
          <path d="M-7 30 v5 M7 30 v5" stroke="#d9a441" stroke-width="2.5"/>
        </g>
        <circle cx="0" cy="-18" r="16" fill="#7a6650"/>
        <path d="M-14 -28 L-10 -40 L-4 -31 Z M14 -28 L10 -40 L4 -31 Z" fill="#7a6650"/>
        <g class="face-front">
          <circle cx="-6.5" cy="-19" r="6.5" fill="#fff3c4"/><circle cx="6.5" cy="-19" r="6.5" fill="#fff3c4"/>
          <circle cx="-6.5" cy="-19" r="3" fill="#111"/><circle cx="6.5" cy="-19" r="3" fill="#111"/>
          <path d="M-2.5 -13 L0 -8 L2.5 -13 Z" fill="#d9a441"/>
        </g>
        <g class="face-back">
          <path d="M-10 -22 Q0 -30 10 -22 M-8 -14 Q0 -20 8 -14" stroke="#5e4d3b" stroke-width="2" fill="none"/>
        </g>
        <g class="face-sleep">
          <path d="M-11 -19 q4.5 3 9 0 M2 -19 q4.5 3 9 0" stroke="#111" stroke-width="1.8" fill="none"/>
          <path d="M-2.5 -13 L0 -8 L2.5 -13 Z" fill="#d9a441"/>
        </g>
        <text class="alert-mark" x="20" y="-34" fill="#f2c14e" font-size="22" font-weight="bold" font-family="Georgia">!</text>
        <text class="zzz" x="16" y="-36" fill="#c9c6e0" font-size="13" font-family="Georgia">z Z</text>
      `, svg, 'owl away');
      owl.setAttribute('transform', 'translate(240 150)');

      const cat = Game.drawCat(svg, 26, 299, 0.75);
      const START_X = 26;
      const END_X = 268;
      let owlState = 'away';
      let watchingSince = 0;
      let phase = 1;
      let progress = 0;
      let isHolding = false;
      let caughtUntil = 0;
      let isMoonlit = false;

      function setOwl(state) {
        owlState = state;
        owl.setAttribute('class', 'owl ' + state);
        if (state === 'watching') watchingSince = performance.now();
      }

      // Cycle du hibou : il regarde ailleurs, s'ébouriffe (alerte), puis regarde vers Game.
      function nextOwlStep() {
        if (phase !== 1) return;
        if (owlState === 'away') {
          api.later(() => {
            if (phase === 1) {
              setOwl('alert');
              nextOwlStep();
            }
          }, 2000 + api.random() * 2200);
        } else if (owlState === 'alert') {
          api.later(() => {
            if (phase === 1) {
              setOwl('watching');
              nextOwlStep();
            }
          }, 900);
        } else if (owlState === 'watching') {
          api.later(() => {
            if (phase === 1) {
              setOwl('away');
              nextOwlStep();
            }
          }, 1500 + api.random() * 900);
        }
      }
      nextOwlStep();

      function placeCat(durationMs) {
        Game.moveCat(cat, START_X + progress * (END_X - START_X), 299, durationMs);
      }

      // Repéré : un « ! » au-dessus de Scotty, là où il s'est fait voir, puis il recule.
      function getCaught() {
        const caughtX = START_X + progress * (END_X - START_X);
        Game.emote(svg, caughtX, 250, '❗');
        caughtUntil = performance.now() + 1200;
        progress = phase === 1 ? 0 : 0.4;
        placeCat(500);
        api.shakeScene();
      }

      api.onFrame(elapsed => {
        if (api.isSolved() || !isHolding) return;
        const now = performance.now();
        if (now < caughtUntil) return;
        if (owlState === 'watching' && now - watchingSince > 150) {
          getCaught();
          return;
        }
        progress = Math.min(1, progress + elapsed * 0.085);
        placeCat(0);
        // Changement de règle qui ne se voit pas d'un coup d'œil (il ne détournera plus le regard) : il reste écrit.
        if (phase === 1 && progress >= 0.55) {
          phase = 2;
          setOwl('watching');
          api.toast('Le hibou se retourne et ne te quitte plus des yeux !');
        }
        if (progress >= 1) {
          cat.style.transition = 'opacity 0.6s';
          cat.style.opacity = '0';
          api.solve();
        }
      });

      // Point à droite du coq de la girouette, où montent ses notes ou ses « zzz ».
      const ROOSTER_NOTE = { x: 68, y: 34 };

      addCloud(api, 135, 54, () => {
        isMoonlit = true;
        rooster.classList.add('lit');
        api.later(() => {
          rooster.classList.add('crowing');
          Game.emote(svg, ROOSTER_NOTE.x, ROOSTER_NOTE.y, '🎵');
          phase = 3;
          setOwl('asleep');
        }, 700);
      });

      // Le coq chante au clair de lune, sinon il dort ; le hibou endormi ronfle, éveillé il ne se laisse pas approcher.
      tap(rooster, () => {
        if (isMoonlit) {
          Game.emote(svg, ROOSTER_NOTE.x, ROOSTER_NOTE.y, '🎵');
        } else {
          Game.emote(svg, ROOSTER_NOTE.x, ROOSTER_NOTE.y, '💤');
        }
      });
      tap(owl, () => {
        if (owlState === 'asleep') {
          Game.emote(svg, 262, 112, '💤');
        } else {
          Game.wiggle(owl);
        }
      });

      const holdButton = Game.el('button', 'hold-button', 'Maintiens pour avancer');
      function setHolding(isPressed) {
        isHolding = isPressed;
        holdButton.classList.toggle('pressed', isPressed);
      }
      holdButton.addEventListener('pointerdown', event => {
        event.preventDefault();
        Game.capturePointer(holdButton, event);
        setHolding(true);
      });
      holdButton.addEventListener('pointerup', () => setHolding(false));
      holdButton.addEventListener('pointercancel', () => setHolding(false));
      holdButton.addEventListener('contextmenu', event => event.preventDefault());
      api.listen(document, 'keydown', event => {
        if (event.code === 'Space') {
          event.preventDefault();
          setHolding(true);
        }
      });
      api.listen(document, 'keyup', event => {
        if (event.code === 'Space') setHolding(false);
      });
      api.panel.appendChild(holdButton);
    },
  };

  Game.addRooms('chateau', 'c1', [
    drawbridgeRoom,
    portcullisRoom,
    guardNoteRoom,
    marbleRoom,
    cloudRoom,
    pavingRoom,
    dogRoom,
    gutterRoom,
    shieldsRoom,
    owlRoom,
  ]);
})();
