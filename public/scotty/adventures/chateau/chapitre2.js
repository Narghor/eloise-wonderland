'use strict';

/* Aventure 1, chapitre 2 : les cuisines.
   Même format de salle que chapitre1.js. Pépite, la souris, rejoint Scotty dès la salle 1.
   Chapitre plus dur : la salle 8 (le faux fromage) est faite pour qu'on y galère. */

(function () {
  const svgGroup = Game.svgGroup;

  function tap(element, handler) {
    element.classList.add('tap');
    element.addEventListener('click', handler);
    return element;
  }

  // Haut des cuisines, au-dessus du cadre (visible sur un téléphone en hauteur) : poutres, fenêtre,
  // lanterne, étagères à bocaux, casseroles pendues, ail et herbes, frise de carreaux bleus, lumière chaude.
  function kitchenUpperMarkup(isPanRackShown) {
    let jars = '';
    const jarColors = ['#c0392b', '#e8b52c', '#6aa84f', '#8e44ad'];
    jarColors.forEach((color, index) => {
      const x = 22 + index * 26;
      jars += '<rect x="' + x + '" y="-66" width="18" height="24" rx="4" fill="#cfe9f7" fill-opacity="0.25" stroke="#d8ecf7" stroke-width="1"/>' +
        '<rect x="' + (x + 2) + '" y="-56" width="14" height="13" rx="2" fill="' + color + '"/>' +
        '<rect x="' + (x - 1) + '" y="-70" width="20" height="5" rx="1.5" fill="#8a5a34"/>' +
        '<rect x="' + (x + 4) + '" y="-60" width="10" height="5" fill="#efe2c4"/>';
    });
    let pans = '';
    [[196, 14], [226, 18], [262, 12]].forEach(pan => {
      const x = pan[0];
      const radius = pan[1];
      pans += '<path d="M' + x + ' -118 V' + (-104 + 0) + '" stroke="#6c7389" stroke-width="2"/>' +
        '<rect x="' + (x - 2) + '" y="-104" width="4" height="12" fill="#7a4a20"/>' +
        '<circle cx="' + x + '" cy="' + (-92 + radius) + '" r="' + radius + '" fill="#b87333" stroke="#7a4a20" stroke-width="2"/>' +
        '<ellipse cx="' + (x - radius * 0.35) + '" cy="' + (-92 + radius * 0.6) + '" rx="' + (radius * 0.25) + '" ry="' + (radius * 0.45) + '" fill="#f0c08a" opacity="0.5"/>';
    });
    return '<defs><radialGradient id="c2-warm"><stop offset="0" stop-color="#ffb347" stop-opacity="0.22"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>' +
      '<rect x="-300" y="-330" width="900" height="34" fill="#4a2e1a"/>' +
      '<rect x="-300" y="-298" width="900" height="4" fill="#000" opacity="0.3"/>' +
      '<path d="M-60 -296 V-200 M360 -296 V-200" stroke="#4a2e1a" stroke-width="14"/>' +
      '<rect x="24" y="-262" width="70" height="80" rx="35" fill="#4a3a2d"/>' +
      '<rect x="30" y="-256" width="58" height="74" rx="29" fill="#141831"/>' +
      '<circle cx="70" cy="-232" r="9" fill="#f5eed2"/>' +
      '<path d="M59 -256 V-182 M30 -220 H88" stroke="#4a3a2d" stroke-width="3"/>' +
      '<rect x="20" y="-184" width="78" height="7" fill="#6b4226"/>' +
      '<path d="M150 -296 V-150" stroke="#3b3f57" stroke-width="1.5" stroke-dasharray="3 2"/>' +
      '<circle class="glow-pulse" cx="150" cy="-128" r="60" fill="url(#fire-glow)"/>' +
      '<path d="M138 -150 H162 L158 -144 H142 Z" fill="#3b3f57"/>' +
      '<rect x="140" y="-144" width="20" height="26" rx="3" fill="#f2c14e" opacity="0.85" stroke="#3b3f57" stroke-width="2.5"/>' +
      '<path d="M150 -144 V-118" stroke="#3b3f57" stroke-width="1.5"/>' +
      '<path d="M138 -118 H162 L158 -112 H142 Z" fill="#3b3f57"/>' +
      '<circle cx="150" cy="-110" r="320" fill="url(#c2-warm)"/>' +
      '<rect x="10" y="-42" width="116" height="7" fill="#6b4226"/>' +
      '<path d="M18 -35 l6 10 M118 -35 l-6 10" stroke="#4a2e1a" stroke-width="3"/>' +
      jars +
      (isPanRackShown === false ? '' : '<rect x="176" y="-121" width="110" height="4" rx="2" fill="#8a8fa8"/>' + pans) +
      '<path d="M292 -190 q-6 14 0 28 q6 14 0 28 q-6 14 0 28" stroke="#c9b27a" stroke-width="2" fill="none"/>' +
      '<circle cx="292" cy="-176" r="6" fill="#efe6cf"/><circle cx="291" cy="-160" r="6" fill="#f3ead6"/><circle cx="293" cy="-144" r="6" fill="#efe6cf"/><circle cx="291" cy="-128" r="6" fill="#f3ead6"/>' +
      '<path d="M8 -150 v20 M4 -130 l4 -6 l4 6 M2 -126 q6 -16 12 0" stroke="#5f8f4a" stroke-width="2" fill="none"/>' +
      '<path d="M2 -126 q6 14 12 0" fill="#6aa84f"/>' +
      '<rect x="-300" y="-14" width="900" height="10" fill="#e9e4da"/>' +
      '<path d="M-300 -9 H600" stroke="#3f7fd6" stroke-width="5" stroke-dasharray="5 5"/>' +
      '<rect x="-300" y="-4" width="900" height="3" fill="#000" opacity="0.2"/>';
  }

  function drawKitchen(svg, height) {
    svgGroup(
      '<rect x="-300" y="-600" width="900" height="' + (600 + height) + '" fill="url(#tiles)"/>' +
      kitchenUpperMarkup() +
      '<rect x="-300" y="' + (height - 46) + '" width="900" height="46" fill="url(#checker)"/>' +
      '<rect x="-300" y="' + (height - 46) + '" width="900" height="4" fill="#000" opacity="0.3"/>', svg);
  }

  // Petit pavé de flèches + glissement du doigt, partagé par les salles de glissade.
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
      button.setAttribute('aria-label', 'Glisser ' + ARROWS[name].label);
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

  /* ------------------------------------------------------------------
     Salle 1 : le bocal (astuce, moyen) — nouvelle notion : tourner à deux doigts
     ------------------------------------------------------------------ */

  const jarRoom = {
    id: 'c2-bocal',
    goal: 'Libère la souris : le couvercle du bocal est collé. Déplace le bocal, touche le décor, puis dévisse en tournant le doigt.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Ce couvercle est collé par la confiture. Comment décolle-t-on un couvercle récalcitrant, en cuisine ?',
      'Pose le bocal sous le robinet d’eau chaude, puis dévisse le couvercle dans le sens inverse des aiguilles d’une montre : deux doigts qui tournent, ou un doigt qui fait des cercles.',
    ],
    victory: 'Pépite bondit hors du bocal : « Merci, beau chat ! Je connais ces cuisines comme ma poche. » Scotty a une nouvelle alliée.',
    build(api) {
      const svg = api.scene;
      const JAR_X = 80;
      const JAR_Y = 236;
      const SINK_OFFSET = { x: 142, y: -6 };
      drawKitchen(svg, 360);
      svgGroup(`
        <rect x="-300" y="236" width="900" height="12" fill="#8a6440"/>
        <rect x="-300" y="236" width="900" height="3" fill="#b08050"/>
        <rect x="-300" y="248" width="900" height="70" fill="url(#wood)"/>
        <rect x="-300" y="248" width="900" height="70" fill="#000" opacity="0.25"/>
        <rect x="-300" y="248" width="900" height="5" fill="#000" opacity="0.35"/>
        <path d="M60 256 V310 M150 256 V310 M240 256 V310" stroke="#3b2414" stroke-width="2"/>
        <circle cx="52" cy="283" r="2.5" fill="#c9a24a"/><circle cx="68" cy="283" r="2.5" fill="#c9a24a"/><circle cx="142" cy="283" r="2.5" fill="#c9a24a"/><circle cx="158" cy="283" r="2.5" fill="#c9a24a"/>
        <ellipse cx="140" cy="236" rx="22" ry="3" fill="#000" opacity="0.3"/>
        <path d="M120 236 Q122 220 140 219 Q158 220 160 236 Z" fill="#c98a3a"/>
        <path d="M128 226 l4 -4 M138 224 l4 -4 M148 225 l4 -4" stroke="#8a5a20" stroke-width="2" stroke-linecap="round"/>
        <circle cx="168" cy="231" r="6" fill="#c0392b"/><path d="M168 225 q2 -4 5 -4" stroke="#4f7f45" stroke-width="1.5" fill="none"/>
        <circle cx="12" cy="230" r="7" fill="#d9a92c"/><circle cx="24" cy="232" r="5.5" fill="#6aa84f"/>
        <path d="M186 236 L194 212 H278 L286 236 Z" fill="#8f96ad"/>
        <path d="M194 214 H278" stroke="#c9ced9" stroke-width="1.5"/>
        <rect x="194" y="212" width="84" height="5" fill="#5e6584"/>
        <rect x="232" y="60" width="8" height="62" fill="#aab1c7"/>
        <path d="M236 120 Q236 136 222 136" stroke="#aab1c7" stroke-width="8" fill="none"/>
      `, svg);
      const hotTap = svgGroup('<rect x="206" y="92" width="26" height="6" fill="#aab1c7"/><circle cx="206" cy="95" r="8" fill="#d64541"/>', svg);
      const coldTap = svgGroup('<rect x="240" y="92" width="26" height="6" fill="#aab1c7"/><circle cx="266" cy="95" r="8" fill="#3f7fd6"/>', svg);
      const stream = Game.svgEl('rect', { x: 219, y: 138, width: 6, height: 92, fill: '#9fd3f5', opacity: 0 }, svg);
      const steam = svgGroup('<path d="M200 200 q6 -10 0 -20 q-6 -10 0 -20 M246 196 q6 -10 0 -20 q-6 -10 0 -20" stroke="#ffffff" stroke-width="2.5" fill="none" stroke-linecap="round"/>', svg, 'steam');

      const jarHolder = svgGroup('', svg);
      jarHolder.setAttribute('transform', 'translate(' + JAR_X + ' ' + JAR_Y + ')');
      const jar = svgGroup('', jarHolder);
      const mouseHolder = svgGroup('', jar);
      mouseHolder.setAttribute('transform', 'translate(6 -4) scale(1.5)');
      const mouse = svgGroup(Game.MOUSE_MARKUP, mouseHolder);
      svgGroup(`
        <rect x="-24" y="-62" width="48" height="62" rx="8" fill="#cfe9f7" fill-opacity="0.2" stroke="#d8ecf7" stroke-width="2"/>
        <rect x="-18" y="-56" width="5" height="40" rx="2.5" fill="#ffffff" opacity="0.35"/>
        <path d="M-22 -12 Q0 -6 22 -14 V-4 Q0 2 -22 -4 Z" fill="#b8342f" opacity="0.45"/>
      `, jar);
      const lid = svgGroup(`
        <rect x="-27" y="-75" width="54" height="13" rx="3" fill="#c0392b"/>
        <path class="lid-band" d="M-27 -68.5 H27" stroke="#f1e6d0" stroke-width="3" stroke-dasharray="5 5"/>
      `, jar, 'lid');
      const lidHit = Game.svgEl('circle', { cx: 0, cy: -68, r: 36, fill: 'transparent' }, jar);
      const lidBand = lid.querySelector('.lid-band');
      // Flèche courbe qui montre le geste pour dévisser, une fois la confiture fondue (sens inverse des aiguilles d'une montre).
      const unscrewArrow = svgGroup(`
        <path d="M26 -6 A26 26 0 1 0 6 25" fill="none" stroke="#f2c14e" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M-3 18 L6 25 L-4 31" fill="none" stroke="#f2c14e" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
      `, jar, 'unscrew-arrow');
      unscrewArrow.setAttribute('transform', 'translate(0 -68)');

      const cat = Game.drawCat(svg, 150, 352, 0.85);
      let isAtSink = false;
      let isHeated = false;
      let isOpen = false;
      let turnedDegrees = 0;
      let stuckDegrees = 0;
      let hasWarned = false;

      const jarDrag = Game.makeDraggable(svg, jar, {
        canDrag: () => !isOpen,
        onDrop(point) {
          if (point.x > 180 && point.y > 90 && point.y < 250) {
            isAtSink = true;
            jarDrag.setOffset(SINK_OFFSET.x, SINK_OFFSET.y, 200);
            return true;
          }
          isAtSink = false;
          return false;
        },
        onTap() {
          api.toast('Une petite souris tambourine contre le verre. Le bocal glisse sur le plan de travail.');
        },
      });

      function runWater(color, durationMs) {
        stream.setAttribute('fill', color);
        stream.setAttribute('height', isAtSink ? 18 : 92);
        stream.setAttribute('opacity', 0.85);
        api.later(() => stream.setAttribute('opacity', 0), durationMs);
      }

      tap(hotTap, () => {
        runWater('#bfe3f5', 1600);
        if (isAtSink && !isHeated) {
          steam.classList.add('visible');
          api.later(() => {
            isHeated = true;
            unscrewArrow.classList.add('visible');
            api.toast('La confiture fond : dévisse le couvercle, dans le sens de la flèche !');
          }, 900);
        } else if (!isAtSink) {
          // Une icône au-dessus de l'évier dit quel robinet est le chaud.
          Game.emote(svg, 236, 196, '♨️');
        }
      });
      tap(coldTap, () => {
        runWater('#7fb8f0', 1200);
        Game.emote(svg, 236, 196, '❄️');
        // L'eau froide ne décolle pas la confiture : le bocal frétille sans s'ouvrir.
        if (isAtSink) Game.wiggle(jar);
      });

      // Rotation du couvercle : angle entre deux doigts, ou angle d'un doigt autour du couvercle.
      const pointers = new Map();
      let lastAngle = null;

      function lidCenter() {
        const offset = jarDrag.offset();
        return { x: JAR_X + offset.x, y: JAR_Y - 68 + offset.y };
      }

      function pointerAngle() {
        const points = Array.from(pointers.values());
        if (points.length >= 2) {
          return Math.atan2(points[1].y - points[0].y, points[1].x - points[0].x);
        }
        const center = lidCenter();
        return Math.atan2(points[0].y - center.y, points[0].x - center.x);
      }

      function turnLid(degrees) {
        if (isOpen) return;
        if (!isHeated) {
          stuckDegrees += Math.abs(degrees);
          // Couvercle collé : il frétille sur place, une fois par geste (hasWarned revient à faux au doigt suivant).
          if (stuckDegrees > 25 && !hasWarned) {
            hasWarned = true;
            Game.wiggle(lid);
          }
          return;
        }
        turnedDegrees += degrees;
        if (turnedDegrees > 60) {
          turnedDegrees = 60;
          // Mauvais sens : le couvercle frétille, la flèche dorée montre déjà le bon.
          if (!hasWarned) {
            hasWarned = true;
            Game.wiggle(lid);
          }
        }
        lidBand.style.strokeDashoffset = String(turnedDegrees / 12);
        const lift = Math.max(0, -turnedDegrees) / 540 * 7;
        lid.style.transform = 'translateY(' + (-lift) + 'px)';
        if (turnedDegrees <= -540) openJar();
      }

      function openJar() {
        isOpen = true;
        unscrewArrow.classList.remove('visible');
        lid.style.transition = 'transform 0.7s ease-out';
        lid.style.transform = 'translate(40px, -90px) rotate(50deg)';
        mouse.style.transition = 'transform 0.8s ease-in-out';
        mouse.style.transform = 'translate(-30px, -50px)';
        api.later(() => {
          mouse.style.transform = 'translate(-50px, 10px)';
          Game.moveCat(cat, 120, 352, 600);
        }, 800);
        api.solve();
      }

      lidHit.addEventListener('pointerdown', event => {
        // Tant que le bocal n'est pas dans l'évier, on le déplace au lieu de tourner le couvercle.
        if (!isAtSink) return;
        event.stopPropagation();
        event.preventDefault();
        Game.capturePointer(lidHit, event);
        pointers.set(event.pointerId, Game.toSvgPoint(svg, event));
        lastAngle = pointerAngle();
        hasWarned = false;
        stuckDegrees = 0;
      });
      lidHit.addEventListener('pointermove', event => {
        if (!pointers.has(event.pointerId)) return;
        pointers.set(event.pointerId, Game.toSvgPoint(svg, event));
        const angle = pointerAngle();
        let delta = angle - lastAngle;
        while (delta > Math.PI) delta -= 2 * Math.PI;
        while (delta < -Math.PI) delta += 2 * Math.PI;
        lastAngle = angle;
        turnLid(delta * 180 / Math.PI);
      });
      function releasePointer(event) {
        pointers.delete(event.pointerId);
        lastAngle = pointers.size > 0 ? pointerAngle() : null;
      }
      lidHit.addEventListener('pointerup', releasePointer);
      lidHit.addEventListener('pointercancel', releasePointer);

      return {
        showHint(level) {
          if (level !== 2) return;
          if (!isAtSink) jar.classList.add('hinted');
          else if (!isHeated) hotTap.classList.add('hinted');
          else lid.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : duel de louches (mini-jeu, moyen) — nouvelle notion : réflexes et feintes
     ------------------------------------------------------------------ */

  const duelRoom = {
    id: 'c2-duel',
    goal: 'Pare 10 attaques avant de perdre tes 3 cœurs. Touche « Parer ! » quand la louche brille en blanc, jamais quand elle rougit.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Pare seulement quand la louche brille en blanc. Quand elle rougit, c’est une feinte : ne bouge surtout pas.',
      'Regarde la louche, pas le marmiton. Parer trop tôt coûte aussi un cœur.',
    ],
    victory: 'Le marmiton lâche sa louche et s’enfuit en pleurnichant. « En garde, la prochaine fois ! » lance Scotty en rengainant.',
    build(api) {
      const svg = api.scene;
      const PARRIES_TO_WIN = 10;
      drawKitchen(svg, 360);
      svgGroup(`
        <rect x="186" y="300" width="12" height="40" fill="#3b3f57"/>
        <rect x="212" y="300" width="12" height="40" fill="#3b3f57"/>
        <path d="M178 230 Q176 300 186 306 H226 Q236 300 232 230 Z" fill="#e9e4da"/>
        <path d="M186 250 H226 L230 304 H182 Z" fill="#cfc4ae"/>
        <circle cx="205" cy="206" r="20" fill="#e8b48c"/>
        <path d="M187 196 Q190 176 205 178 Q222 176 223 196 Z" fill="#ffffff"/>
        <rect x="186" y="192" width="38" height="6" fill="#eeeeee"/>
        <path d="M195 204 l7 3 M215 204 l-7 3" stroke="#3a2a14" stroke-width="2"/>
        <circle cx="199" cy="210" r="1.8" fill="#3a2a14"/><circle cx="211" cy="210" r="1.8" fill="#3a2a14"/>
        <path d="M199 219 q6 -4 12 0" stroke="#3a2a14" stroke-width="1.6" fill="none"/>
      `, svg);
      const arm = svgGroup(`
        <path d="M205 238 L176 250" stroke="#e9e4da" stroke-width="9" stroke-linecap="round"/>
        <path d="M176 250 L140 256" stroke="#8a8fa8" stroke-width="4" stroke-linecap="round"/>
        <circle class="ladle-bowl" cx="134" cy="257" r="10" fill="#8a8fa8"/>
      `, svg, 'ladle-arm');
      const bowl = arm.querySelector('.ladle-bowl');
      const cat = Game.drawCat(svg, 92, 334, 1.4);
      Game.drawMouse(svg, 30, 345, 1);

      const status = Game.el('div', 'duel-status');
      const parryButton = Game.el('button', 'hold-button', 'Parer !');
      api.panel.append(status, parryButton);

      let parries = 0;
      let hearts = 3;
      let phase = 'rest';
      let attackToken = 0;

      function updateStatus() {
        let heartText = '';
        for (let i = 0; i < 3; i += 1) {
          heartText += i < hearts ? '♥' : '♡';
        }
        status.textContent = 'Parades : ' + parries + ' / ' + PARRIES_TO_WIN + '   ' + heartText;
      }

      function setArm(state) {
        arm.classList.remove('raised', 'strike');
        if (state) arm.classList.add(state);
      }

      function setBowl(color) {
        bowl.classList.remove('glow-white', 'glow-red');
        if (color) bowl.classList.add('glow-' + color);
      }

      // Une attaque : repos, louche levée, lueur blanche (vraie) ou rouge (feinte), puis frappe.
      function scheduleAttack(delayMs) {
        attackToken += 1;
        const token = attackToken;
        phase = 'rest';
        setArm(null);
        setBowl(null);
        api.later(() => {
          if (token !== attackToken || api.isSolved()) return;
          phase = 'windup';
          setArm('raised');
          api.later(() => {
            if (token !== attackToken) return;
            const feintChance = 0.3 + parries * 0.02;
            const isReal = api.random() > feintChance;
            phase = isReal ? 'real' : 'feint';
            setBowl(isReal ? 'white' : 'red');
            const windowMs = Math.max(360, 640 - parries * 28);
            api.later(() => {
              if (token !== attackToken) return;
              if (phase === 'real') {
                setArm('strike');
                // La frappe se voit : un choc sur la tête de Scotty, sans message.
                Game.emote(svg, 100, 246, '💥');
                loseHeart('');
              }
              scheduleAttack(700);
            }, isReal ? windowMs : 750);
          }, 300 + api.random() * 400);
        }, delayMs + api.random() * 900);
      }

      // message vide : la faute se voit déjà, pas de texte. Feinte et parade trop tôt gardent le leur, qui apprend la règle.
      function loseHeart(message) {
        hearts -= 1;
        if (message !== '') api.toast(message);
        api.shakeScene();
        if (hearts <= 0) {
          api.toast('Désarmé ! On reprend le duel depuis le début.');
          hearts = 3;
          parries = 0;
        }
        updateStatus();
      }

      function parry() {
        if (api.isSolved()) return;
        Game.moveCat(cat, 112, 334, 80);
        api.later(() => Game.moveCat(cat, 92, 334, 120), 120);
        if (phase === 'real') {
          phase = 'parried';
          parries += 1;
          Game.playTone(1320, 110);
          updateStatus();
          if (parries >= PARRIES_TO_WIN) {
            attackToken += 1;
            setArm(null);
            setBowl(null);
            arm.style.transition = 'transform 0.6s, opacity 0.6s';
            arm.style.opacity = '0';
            api.solve();
            return;
          }
          scheduleAttack(400);
        } else if (phase === 'feint') {
          loseHeart('C’était une feinte !');
          scheduleAttack(700);
        } else if (phase === 'windup') {
          loseHeart('Trop tôt !');
          scheduleAttack(700);
        }
      }

      parryButton.addEventListener('pointerdown', event => {
        event.preventDefault();
        parry();
      });
      svg.addEventListener('pointerdown', parry);
      api.listen(document, 'keydown', event => {
        if (event.code === 'Space') {
          event.preventDefault();
          parry();
        }
      });

      updateStatus();
      scheduleAttack(1200);
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : le mot « fromage » (astuce d'interface, moyen)
     ------------------------------------------------------------------ */

  // L'objectif s'affiche deux fois : en texte simple, puis réécrit par build() avec le mot « fromage » à faire glisser.
  const CHEESE_WORD_GOAL = 'Mets du fromage dans l’assiette pour que le rat quitte le tuyau. Cherche partout, fais-le glisser, puis touche le tuyau.';

  const cheeseWordRoom = {
    id: 'c2-fromage',
    goal: CHEESE_WORD_GOAL,
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Il n’y a pas une miette de fromage dans cette pièce. Vraiment nulle part ?',
      'Relis l’objectif, tout en haut de l’écran… et fais glisser le mot « fromage » jusqu’à l’assiette.',
    ],
    victory: 'Le rat se jette sur le fromage. Pépite file dans le tuyau, Scotty sur ses talons. « Le fromage le plus léger du monde : il était fait de lettres ! »',
    build(api) {
      const svg = api.scene;
      drawKitchen(svg, 360);
      svgGroup(`
        <rect x="20" y="70" width="150" height="8" fill="#8a6440"/>
        <rect x="20" y="140" width="150" height="8" fill="#8a6440"/>
        <rect x="20" y="78" width="150" height="3" fill="#000" opacity="0.3"/>
        <rect x="20" y="148" width="150" height="3" fill="#000" opacity="0.3"/>
        <rect x="26" y="78" width="4" height="62" fill="#6b4a2f"/>
        <rect x="160" y="78" width="4" height="62" fill="#6b4a2f"/>
        <path d="M30 81 L52 81 M30 81 L30 103 M30 81 L46 97 M30 90 Q36 89 37 84 M30 97 Q42 96 44 86 M36 103 Q41 92 50 90" stroke="#d8d4e8" stroke-width="0.6" fill="none" opacity="0.7"/>
        <path d="M160 81 L140 81 M160 81 L160 100 M160 81 L146 95 M160 90 Q154 89 153 84 M160 96 Q150 95 148 86" stroke="#d8d4e8" stroke-width="0.6" fill="none" opacity="0.7"/>
        <circle cx="80" cy="69" r="1.2" fill="#e8c35a"/><circle cx="86" cy="68.5" r="0.9" fill="#e8c35a"/><circle cx="120" cy="139" r="1.1" fill="#e8c35a"/>
        <text x="95" y="112" text-anchor="middle" font-size="9" fill="#efe2c4" font-family="Georgia" opacity="0.7">Garde-manger du Baron</text>
        <ellipse cx="255" cy="318" rx="34" ry="5" fill="#000" opacity="0.3"/>
        <circle cx="255" cy="290" r="26" fill="#14100c"/>
        <path d="M229 290 A26 26 0 0 1 281 290" stroke="#6c7389" stroke-width="6" fill="none"/>
      `, svg);
      const shelves = svgGroup('<rect x="20" y="62" width="150" height="90" fill="transparent"/>', svg);
      const pipe = svgGroup('<circle cx="255" cy="290" r="28" fill="transparent"/>', svg);
      const plate = svgGroup(`
        <ellipse cx="70" cy="330" rx="34" ry="10" fill="#e9e6df"/>
        <ellipse cx="70" cy="328" rx="24" ry="6" fill="#d9d4c9"/>
        <circle cx="60" cy="327" r="1.4" fill="#e8c35a"/><circle cx="78" cy="329" r="1.2" fill="#e8c35a"/>
      `, svg);
      const cheese = svgGroup('<path d="M52 326 L88 314 L90 326 Z" fill="#f2c94c"/><circle cx="74" cy="322" r="2" fill="#d9a92c"/><circle cx="83" cy="321" r="1.5" fill="#d9a92c"/>', svg);
      cheese.style.display = 'none';
      const rat = svgGroup(`
        <path d="M30 4 Q52 8 56 -10" stroke="#c9a3a0" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="0" cy="-14" rx="34" ry="20" fill="#6e6259"/>
        <circle cx="-30" cy="-22" r="14" fill="#6e6259"/>
        <circle cx="-30" cy="-38" r="8" fill="#6e6259"/><circle cx="-30" cy="-38" r="4.5" fill="#d9a3a0"/>
        <circle cx="-38" cy="-24" r="2" fill="#111"/>
        <circle cx="-44" cy="-18" r="2.5" fill="#d98a9a"/>
        <path d="M-40 -16 l-12 -2 M-40 -14 l-12 3" stroke="#ddd" stroke-width="0.7"/>
      `, svg);
      Game.place(rat, 262, 330, 0);
      Game.drawCat(svg, 150, 350, 0.85);
      const pepite = Game.drawMouse(svg, 190, 348, 1);

      let hasCheese = false;
      let floating = null;

      api.goal.innerHTML = CHEESE_WORD_GOAL.replace('fromage', '<span class="goal-word">fromage</span>');
      const word = api.goal.querySelector('.goal-word');
      word.style.touchAction = 'none';

      function moveFloating(event) {
        floating.style.left = event.clientX + 'px';
        floating.style.top = event.clientY + 'px';
      }

      word.addEventListener('pointerdown', event => {
        if (hasCheese || api.isSolved()) return;
        event.preventDefault();
        floating = Game.el('div', 'floating-word', 'fromage');
        document.body.appendChild(floating);
        moveFloating(event);
        word.classList.add('taken');
      });
      api.listen(document, 'pointermove', event => {
        if (floating) moveFloating(event);
      });
      api.listen(document, 'pointerup', event => {
        if (!floating) return;
        floating.remove();
        floating = null;
        const point = Game.toSvgPoint(svg, event);
        if (Math.hypot(point.x - 70, point.y - 328) < 48) {
          serveCheese();
          return;
        }
        word.classList.remove('taken');
        if (Math.hypot(point.x - 240, point.y - 320) < 50) {
          api.toast('Le rat est maniaque : il ne mange que dans son assiette.');
        }
      });
      api.onLeave(() => {
        if (floating) floating.remove();
      });

      function serveCheese() {
        hasCheese = true;
        word.textContent = '…';
        cheese.style.display = 'inline';
        Game.emote(svg, 72, 306, '✨');
        Game.place(rat, 120, 336, 1300);
      }

      // Rat et assiette : avant le fromage, les répliques donnent l'indice (il lui faut du fromage, dans son assiette).
      tap(rat, () => {
        if (hasCheese) {
          Game.emote(svg, 92, 282, '😋');
        } else {
          api.toast('Le rat renifle son assiette vide : « Pas de fromage, pas de passage. »');
        }
      });
      tap(plate, () => {
        if (hasCheese) {
          Game.wiggle(plate);
        } else {
          api.toast('Une assiette vide, avec quelques miettes de fromage.');
        }
      });
      // Étagères vides : une toile d'araignée suffit à le dire.
      tap(shelves, () => Game.emote(svg, 95, 60, '🕸️'));
      tap(pipe, () => {
        // Le rat bloque l'entrée du tuyau : il frétille, l'air pas content.
        if (!hasCheese) {
          Game.wiggle(rat);
          Game.emote(svg, 234, 278, '😾');
          return;
        }
        Game.moveCat(pepite, 255, 300, 700);
        api.solve();
      });

      return {
        showHint(level) {
          if (level === 2 && !hasCheese) word.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : les fourneaux (logique, difficile)
     ------------------------------------------------------------------ */

  // Six boutons, chacun bascule 3 ou 4 feux. Un seul ensemble de boutons éteint tout.
  function generateStove(random) {
    while (true) {
      const masks = [];
      while (masks.length < 6) {
        const size = random() < 0.5 ? 3 : 4;
        const cells = Game.shuffle(random, Game.range(9)).slice(0, size);
        let mask = 0;
        for (const cell of cells) {
          mask |= 1 << cell;
        }
        if (!masks.includes(mask)) masks.push(mask);
      }
      const solution = Game.shuffle(random, Game.range(6)).slice(0, 4);
      let initial = 0;
      for (const index of solution) {
        initial ^= masks[index];
      }
      if (initial === 0) continue;
      let matchCount = 0;
      for (let subset = 0; subset < 64; subset += 1) {
        let value = 0;
        for (let index = 0; index < 6; index += 1) {
          if (subset & (1 << index)) value ^= masks[index];
        }
        if (value === initial) matchCount += 1;
      }
      if (matchCount === 1) {
        let solutionMask = 0;
        for (const index of solution) {
          solutionMask |= 1 << index;
        }
        return { masks, initial, solutionMask };
      }
    }
  }

  const stoveRoom = {
    id: 'c2-fourneaux',
    goal: 'Éteins les 9 feux en 4 pressions au plus. Chaque bouton inverse les feux de ses points dorés : allumé s’éteint, éteint s’allume.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 200',
    hints: [
      'Chaque bouton montre les feux qu’il fait basculer (point doré). Appuyer deux fois sur le même bouton revient à ne rien faire, et l’ordre ne compte pas.',
      'Un feu qu’un seul bouton peut toucher décide de ce bouton : s’il est allumé, le bouton fait partie de la solution, sinon non.',
    ],
    victory: 'Les neuf feux s’éteignent d’un coup. Dans le silence, Pépite chuchote : « Bravo… le chef, lui, n’y comprend jamais rien. »',
    build(api) {
      const svg = api.scene;
      // Pile le nombre de boutons de la solution (toujours 4) : il faut déduire avant d'appuyer, le hasard ne passe pas.
      const MAX_PRESSES = 4;
      const puzzle = generateStove(api.random);
      svgGroup(`
        <rect x="-300" y="-600" width="900" height="800" fill="url(#tiles)"/>
        ${kitchenUpperMarkup()}
        <rect x="45" y="18" width="210" height="170" rx="10" fill="#2b2d38"/>
        <rect x="45" y="18" width="210" height="8" rx="4" fill="#3d4050"/>
      `, svg);
      const burnerCenters = [];
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          burnerCenters.push({ x: 90 + col * 60, y: 55 + row * 52 });
        }
      }
      const burners = burnerCenters.map(center => svgGroup(
        '<circle cx="' + center.x + '" cy="' + center.y + '" r="19" fill="#1b1c24" stroke="#555a6e" stroke-width="3"/>' +
        '<g class="burner-flame">' +
        '<path d="M' + (center.x - 12) + ' ' + (center.y + 4) + ' q4 -18 12 -22 q8 4 12 22 Z" fill="#3f8cff" opacity="0.85"/>' +
        '<path d="M' + (center.x - 6) + ' ' + (center.y + 4) + ' q2 -10 6 -13 q4 3 6 13 Z" fill="#bfe0ff"/>' +
        '</g>', svg, 'burner'));

      let pressedMask = 0;
      let pressCount = 0;
      let state = puzzle.initial;
      let isLocked = false;

      const gas = Game.el('div', 'duel-status');
      const grid = Game.el('div', 'stove-buttons');
      const buttons = [];
      for (let index = 0; index < 6; index += 1) {
        const button = Game.el('button', 'stove-button');
        button.dataset.mask = puzzle.masks[index];
        let dots = '<svg viewBox="0 0 30 30" aria-hidden="true">';
        for (let cell = 0; cell < 9; cell += 1) {
          const isOn = (puzzle.masks[index] >> cell) & 1;
          dots += '<circle cx="' + (5 + (cell % 3) * 10) + '" cy="' + (5 + Math.floor(cell / 3) * 10) + '" r="3.6" class="' + (isOn ? 'dot on' : 'dot') + '"/>';
        }
        button.innerHTML = dots + '</svg>';
        button.setAttribute('aria-label', 'Bouton ' + (index + 1));
        button.addEventListener('click', () => press(index));
        buttons.push(button);
        grid.appendChild(button);
      }
      api.panel.append(gas, grid);
      refresh();

      function refresh() {
        for (let cell = 0; cell < 9; cell += 1) {
          burners[cell].classList.toggle('on', Boolean((state >> cell) & 1));
        }
        for (let index = 0; index < 6; index += 1) {
          buttons[index].classList.toggle('pressed', Boolean((pressedMask >> index) & 1));
        }
        gas.textContent = 'Gaz : ' + (MAX_PRESSES - pressCount) + ' pression' + (MAX_PRESSES - pressCount > 1 ? 's' : '') + ' restante' + (MAX_PRESSES - pressCount > 1 ? 's' : '');
      }

      function press(index) {
        if (isLocked || api.isSolved()) return;
        api.clearHints();
        state ^= puzzle.masks[index];
        pressedMask ^= 1 << index;
        pressCount += 1;
        refresh();
        if (state === 0) {
          api.solve();
          return;
        }
        if (pressCount >= MAX_PRESSES) {
          isLocked = true;
          api.shakeScene();
          refillGas();
        }
      }

      // Plus de gaz : la jauge se remplit en clignotant pendant 4 secondes, puis les feux repartent comme au début.
      // Assez long pour qu'appuyer au hasard en boucle ne paie pas ; quelqu'un qui réfléchit ne le voit jamais.
      function refillGas() {
        const REFILL_MS = 4000;
        gas.textContent = 'Plus de gaz… la bonbonne se remplit';
        gas.classList.add('refilling');
        api.later(() => {
          state = puzzle.initial;
          pressedMask = 0;
          pressCount = 0;
          isLocked = false;
          gas.classList.remove('refilling');
          refresh();
        }, REFILL_MS);
      }

      return {
        showHint(level) {
          if (level !== 2) return;
          const remaining = puzzle.solutionMask ^ pressedMask;
          for (let index = 0; index < 6; index += 1) {
            if ((remaining >> index) & 1) {
              buttons[index].classList.add('hinted');
              return 'Ce bouton-là doit changer d’état (appuyé ou pas).';
            }
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : la mélodie des casseroles (mini-jeu, difficile)
     ------------------------------------------------------------------ */

  const PAN_TONES = [523, 587, 659, 784, 880];
  const ROUND_LENGTHS = [3, 4, 5, 6, 6];

  const melodyRoom = {
    id: 'c2-casseroles',
    goal: 'Rejoue les 5 mélodies de Pépite sans fausse note. Touche « Écouter Pépite », puis frappe les casseroles dans le même ordre.',
    type: 'minijeu',
    difficulty: 3,
    viewBox: '0 0 300 230',
    hints: [
      'Écoute et regarde Pépite, puis touche les casseroles dans le même ordre. Une fausse note, et elle rejoue une autre mélodie.',
      'À la dernière manche, Pépite demande de la rejouer à l’envers : commence par la dernière casserole qu’elle a frappée.',
    ],
    victory: 'Pépite applaudit des deux pattes : « Quelle oreille ! » Derrière la dernière casserole, un crochet libère une trappe.',
    build(api) {
      const svg = api.scene;
      svgGroup('<rect x="-300" y="-600" width="900" height="830" fill="url(#tiles)"/>' + kitchenUpperMarkup(false) + '<rect x="10" y="34" width="280" height="6" rx="3" fill="#8a8fa8"/>', svg);
      const pans = [];
      const panSpecs = [{ x: 50, r: 30 }, { x: 112, r: 27 }, { x: 168, r: 24 }, { x: 218, r: 21 }, { x: 262, r: 18 }];
      for (let index = 0; index < 5; index += 1) {
        const spec = panSpecs[index];
        const top = 40;
        const centerY = top + 34 + spec.r;
        const pan = svgGroup(
          '<path d="M' + spec.x + ' ' + top + ' V' + (top + 30) + '" stroke="#6c7389" stroke-width="5"/>' +
          '<circle class="pan-body" cx="' + spec.x + '" cy="' + centerY + '" r="' + spec.r + '" fill="#b87333" stroke="#7a4a20" stroke-width="3"/>' +
          '<circle cx="' + spec.x + '" cy="' + centerY + '" r="' + (spec.r * 0.62) + '" fill="#000" opacity="0.15"/>', svg, 'pan');
        pans.push(pan);
      }
      const pepite = Game.drawMouse(svg, 24, 34, 1);

      const status = Game.el('div', 'duel-status', 'Manche 1 sur ' + ROUND_LENGTHS.length);
      const startButton = Game.el('button', 'button', 'Écouter Pépite');
      api.panel.append(status, startButton);

      let round = 0;
      let sequence = [];
      let expected = [];
      let inputIndex = 0;
      let canPlay = false;

      function ring(index) {
        Game.playTone(PAN_TONES[index], 380);
        pans[index].classList.add('ringing');
        api.later(() => pans[index].classList.remove('ringing'), 260);
      }

      function newSequence() {
        sequence = [];
        for (let i = 0; i < ROUND_LENGTHS[round]; i += 1) {
          sequence.push(Game.randomInt(api.random, 0, 4));
        }
      }

      function isFinalRound() {
        return round === ROUND_LENGTHS.length - 1;
      }

      function playSequence() {
        canPlay = false;
        status.textContent = 'Manche ' + (round + 1) + ' sur ' + ROUND_LENGTHS.length + ' : écoute…';
        const gap = 560 - round * 30;
        sequence.forEach((pan, position) => {
          api.later(() => {
            Game.moveCat(pepite, panSpecs[pan].x - 8, 34, 120);
            ring(pan);
          }, 500 + position * gap);
        });
        api.later(() => {
          expected = isFinalRound() ? sequence.slice().reverse() : sequence.slice();
          inputIndex = 0;
          canPlay = true;
          status.textContent = isFinalRound() ? 'Et maintenant… rejoue-la à l’envers !' : 'À toi !';
        }, 500 + sequence.length * gap);
      }

      function startRound() {
        newSequence();
        playSequence();
      }

      startButton.addEventListener('click', () => {
        startButton.remove();
        startRound();
      });

      for (let index = 0; index < 5; index += 1) {
        tap(pans[index], () => {
          ring(index);
          if (!canPlay || api.isSolved()) return;
          if (index !== expected[inputIndex]) {
            // Fausse note : la scène tremble et la ligne d'état le dit, puis Pépite joue une nouvelle mélodie.
            canPlay = false;
            api.shakeScene();
            status.textContent = 'Fausse note !';
            api.later(startRound, 1200);
            return;
          }
          inputIndex += 1;
          if (inputIndex < expected.length) return;
          canPlay = false;
          round += 1;
          if (round >= ROUND_LENGTHS.length) {
            status.textContent = 'Bravo !';
            api.solve();
            return;
          }
          status.textContent = 'Bravo ! Manche suivante…';
          api.later(startRound, 1100);
        });
      }
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : la recette en miroir et les carafes (logique, difficile)
     ------------------------------------------------------------------ */

  const RECIPE_TEXT = 'Soupe du Baron : verser dans la marmite exactement 4 litres d’eau. Pas une goutte de plus, ou le chef se réveille !';

  const recipeRoom = {
    id: 'c2-recette',
    goal: 'Verse dans la marmite pile la quantité d’eau de la recette. Elle est écrite à l’envers : un objet du décor aide à la lire.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 300',
    hints: [
      'La recette est écrite à l’envers. Le plat en argent, accroché au mur, ferait un très bon miroir.',
      'Il faut 4 litres avec une carafe de 3 et une de 5. Remplis la grande, verse-la dans la petite : il reste 2 litres dans la grande… continue dans cette idée.',
    ],
    victory: 'La marmite frémit, pile 4 litres. « Un chat qui sait cuisiner, on aura tout vu », s’étonne Pépite.',
    build(api) {
      const svg = api.scene;
      drawKitchen(svg, 300);
      svgGroup(`
        <rect x="96" y="226" width="164" height="9" fill="#8a6440"/>
        <rect x="104" y="235" width="7" height="20" fill="#5c3c22"/>
        <rect x="245" y="235" width="7" height="20" fill="#5c3c22"/>
        <circle cx="262" cy="282" r="30" fill="url(#fire-glow)"/>
      `, svg);
      const plate = svgGroup('<ellipse cx="72" cy="66" rx="40" ry="32" fill="#c9ced9" stroke="#8f96ad" stroke-width="4"/><ellipse cx="62" cy="56" rx="14" ry="9" fill="#ffffff" opacity="0.5"/>', svg);
      const pump = svgGroup(`
        <rect x="14" y="150" width="20" height="104" fill="#5e6584"/>
        <path d="M34 162 H52 V176" stroke="#5e6584" stroke-width="7" fill="none"/>
        <path d="M24 150 L10 128" stroke="#8a8fa8" stroke-width="4" stroke-linecap="round"/>
      `, svg);
      const bucket = svgGroup('<path d="M38 236 H72 L68 262 H42 Z" fill="#7a7f99"/><path d="M38 240 H72" stroke="#5e6584" stroke-width="3"/>', svg);
      const pot = svgGroup(`
        <path d="M232 238 H292 Q294 276 262 278 Q230 276 232 238 Z" fill="#23242e"/>
        <rect x="228" y="232" width="68" height="8" rx="4" fill="#34364a"/>
      `, svg);

      const carafeSpecs = {
        small: { capacity: 3, x: 140, height: 46, width: 26 },
        big: { capacity: 5, x: 196, height: 70, width: 32 },
      };
      const carafes = {};
      for (const name of Object.keys(carafeSpecs)) {
        const spec = carafeSpecs[name];
        const left = spec.x - spec.width / 2;
        const top = 226 - spec.height;
        const group = svgGroup(
          '<rect class="water" x="' + (left + 2) + '" y="' + (top + 4) + '" width="' + (spec.width - 4) + '" height="' + (spec.height - 6) + '" fill="#5aa7e8"/>' +
          '<rect x="' + left + '" y="' + top + '" width="' + spec.width + '" height="' + spec.height + '" rx="4" fill="#cfe9f7" fill-opacity="0.18" stroke="#d8ecf7" stroke-width="2"/>' +
          '<text x="' + spec.x + '" y="' + (top - 4) + '" text-anchor="middle" font-size="10" fill="#efe6cf" font-family="Georgia">' + spec.capacity + ' L</text>', svg, 'carafe');
        carafes[name] = { spec, group, amount: 0, water: group.querySelector('.water') };
      }

      const parchmentHolder = svgGroup('', svg);
      parchmentHolder.setAttribute('transform', 'translate(116 218)');
      const parchment = svgGroup('<rect x="-12" y="-8" width="26" height="16" rx="2" fill="#efe2c4" transform="rotate(-8)"/><path d="M-8 -3 H8 M-8 1 H6 M-8 5 H8" stroke="#8d7a5a" stroke-width="1" transform="rotate(-8)"/>', parchmentHolder);

      Game.drawMouse(svg, 92, 296, 1);
      const recipe = Game.el('div', 'recipe mirrored', RECIPE_TEXT);
      const help = Game.el('div', 'panel-note', 'Touche une carafe pour la choisir, puis touche : la pompe pour la remplir, le seau pour la vider, l’autre carafe pour y verser ce qui rentre, la marmite pour tout y verser.');
      api.panel.append(recipe, help);

      let selected = null;
      let potAmount = 0;

      function refresh() {
        for (const name of Object.keys(carafes)) {
          const carafe = carafes[name];
          carafe.water.style.transform = 'scaleY(' + (carafe.amount / carafe.spec.capacity) + ')';
          carafe.group.classList.toggle('selected', selected === name);
        }
      }

      Game.makeDraggable(svg, parchment, {
        onDrop(point) {
          if (Math.hypot(point.x - 72, point.y - 66) < 50) {
            recipe.classList.remove('mirrored');
            Game.emote(svg, 72, 26, '✨');
          }
          return false;
        },
        onTap() {
          // La recette à l'envers est déjà visible sous la scène.
          Game.emote(svg, 116, 202, '❓');
        },
      });

      for (const name of Object.keys(carafes)) {
        tap(carafes[name].group, () => {
          if (selected === null) {
            selected = name;
          } else if (selected === name) {
            selected = null;
          } else {
            const from = carafes[selected];
            const to = carafes[name];
            const poured = Math.min(from.amount, to.spec.capacity - to.amount);
            from.amount -= poured;
            to.amount += poured;
            selected = null;
          }
          refresh();
        });
      }

      // Pompe, seau ou marmite touchés sans carafe choisie : ils frétillent (la note sous la scène donne la marche à suivre).
      tap(pump, () => {
        if (selected === null) {
          Game.wiggle(pump);
          return;
        }
        carafes[selected].amount = carafes[selected].spec.capacity;
        selected = null;
        refresh();
      });
      tap(bucket, () => {
        if (selected === null) {
          Game.wiggle(bucket);
          return;
        }
        carafes[selected].amount = 0;
        selected = null;
        refresh();
      });
      tap(pot, () => {
        if (selected === null) {
          Game.wiggle(pot);
          return;
        }
        potAmount += carafes[selected].amount;
        carafes[selected].amount = 0;
        selected = null;
        refresh();
        if (potAmount === 4) {
          api.solve();
        } else if (potAmount > 4) {
          potAmount = 0;
          api.shakeScene();
          api.toast('Trop d’eau ! Pépite vide la marmite en catastrophe. On recommence.');
        } else if (potAmount > 0) {
          // L'eau de la marmite ne se dessine pas : des gouttes montrent qu'elle a bien reçu la carafe.
          Game.emote(svg, 262, 224, '💦');
        }
      });
      tap(plate, () => api.toast('Un plat en argent, brillant comme un miroir.'));
      refresh();
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : l'huile renversée et les tonneaux (logique, difficile)
     ------------------------------------------------------------------ */

  // # sac de farine, B tonneau, O trappe, S départ. Minimum : 12 glissades,
  // impossible sans pousser les tonneaux (vérifié par ordinateur).
  const OIL_MAP = [
    '#..B...',
    '..#.#O.',
    '...###.',
    '...#...',
    '..#....',
    '.....B#',
    '....#.S',
  ];
  const OIL_SIZE = 7;

  function parseOilMap() {
    const rocks = [];
    const barrels = [];
    let start = 0;
    let goal = 0;
    for (let row = 0; row < OIL_SIZE; row += 1) {
      for (let col = 0; col < OIL_SIZE; col += 1) {
        const cell = row * OIL_SIZE + col;
        const character = OIL_MAP[row][col];
        rocks.push(character === '#');
        if (character === 'B') barrels.push(cell);
        if (character === 'S') start = cell;
        if (character === 'O') goal = cell;
      }
    }
    return { rocks, barrels, start, goal };
  }

  // Une glissade : on avance jusqu'à un obstacle. Un tonneau percuté glisse à son tour,
  // et Scotty s'arrête juste avant la place qu'il occupait.
  function slideOnOil(rocks, player, barrels, directionName) {
    const direction = ARROWS[directionName];
    const nextBarrels = barrels.slice();
    let x = player % OIL_SIZE;
    let y = Math.floor(player / OIL_SIZE);
    const isInside = (cx, cy) => cx >= 0 && cy >= 0 && cx < OIL_SIZE && cy < OIL_SIZE;
    while (true) {
      const nextX = x + direction.dx;
      const nextY = y + direction.dy;
      if (!isInside(nextX, nextY) || rocks[nextY * OIL_SIZE + nextX]) break;
      const barrelIndex = nextBarrels.indexOf(nextY * OIL_SIZE + nextX);
      if (barrelIndex >= 0) {
        let barrelX = nextX;
        let barrelY = nextY;
        while (true) {
          const afterX = barrelX + direction.dx;
          const afterY = barrelY + direction.dy;
          const afterCell = afterY * OIL_SIZE + afterX;
          if (!isInside(afterX, afterY) || rocks[afterCell] || nextBarrels.includes(afterCell)) break;
          barrelX = afterX;
          barrelY = afterY;
        }
        nextBarrels[barrelIndex] = barrelY * OIL_SIZE + barrelX;
        break;
      }
      x = nextX;
      y = nextY;
    }
    return { player: y * OIL_SIZE + x, barrels: nextBarrels };
  }

  function oilStateKey(player, barrels) {
    return player + '|' + barrels.slice().sort((a, b) => a - b).join(',');
  }

  // Premier coup d'un plus court chemin vers la trappe, ou null si c'est impossible d'ici.
  function firstOilMove(rocks, goal, player, barrels) {
    const startKey = oilStateKey(player, barrels);
    const firstMove = new Map([[startKey, null]]);
    const queue = [{ player, barrels }];
    for (let index = 0; index < queue.length; index += 1) {
      const state = queue[index];
      const key = oilStateKey(state.player, state.barrels);
      if (state.player === goal) return firstMove.get(key);
      for (const name of ARROW_NAMES) {
        const next = slideOnOil(rocks, state.player, state.barrels, name);
        const nextKey = oilStateKey(next.player, next.barrels);
        if (firstMove.has(nextKey)) continue;
        firstMove.set(nextKey, firstMove.get(key) || name);
        queue.push(next);
      }
    }
    return null;
  }

  const oilRoom = {
    id: 'c2-huile',
    goal: 'Arrête Scotty pile sur la trappe. Flèche ou doigt glissé : il file jusqu’au prochain obstacle et pousse un tonneau heurté.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 300',
    hints: [
      'Sur l’huile, on glisse jusqu’au prochain obstacle. Un tonneau percuté glisse à son tour jusqu’au bout, et Scotty s’arrête juste avant sa place de départ.',
      'Les tonneaux servent de butées. Pense d’abord à l’endroit où tu voudrais t’arrêter, puis à comment y amener un tonneau.',
    ],
    victory: 'Scotty s’arrête pile sur la trappe et s’y laisse tomber avec élégance. Pépite atterrit sur son chapeau.',
    build(api) {
      const svg = api.scene;
      const CELL = 40;
      const OFFSET = 10;
      const board = parseOilMap();
      let player = board.start;
      let barrels = board.barrels.slice();
      let moveCount = 0;
      let isMoving = false;
      const history = [];

      let markup = '<rect x="-300" y="-600" width="900" height="1200" fill="url(#wood)"/>' +
        '<rect x="-300" y="-600" width="900" height="1200" fill="#1c120a" opacity="0.55"/>' +
        '<rect x="' + (OFFSET + 4) + '" y="' + (OFFSET + 6) + '" width="280" height="280" rx="6" fill="#000" opacity="0.4"/>' +
        '<rect x="' + OFFSET + '" y="' + OFFSET + '" width="280" height="280" rx="6" fill="#6b5a3a" stroke="#3b2a1a" stroke-width="3"/>' +
        '<ellipse cx="90" cy="70" rx="70" ry="30" fill="#e8c35a" opacity="0.12"/>' +
        '<ellipse cx="200" cy="160" rx="80" ry="34" fill="#e8c35a" opacity="0.12"/>' +
        '<ellipse cx="100" cy="240" rx="70" ry="26" fill="#e8c35a" opacity="0.12"/>' +
        '<path d="M30 60 q40 -16 80 0 M150 150 q50 -20 100 0 M40 230 q50 -14 90 0" stroke="#fff3c4" stroke-width="2.5" opacity="0.3" fill="none"/>' +
        '<path d="M60 50 q12 -4 24 0 M180 140 q14 -5 28 0 M70 220 q12 -4 24 0" stroke="#ffffff" stroke-width="1.5" opacity="0.35" fill="none"/>' +
        '<ellipse cx="40" cy="-110" rx="26" ry="20" fill="#e4d6b5"/><text x="40" y="-106" text-anchor="middle" font-size="9" fill="#8a7a5a" font-family="Georgia">FARINE</text>' +
        '<ellipse cx="92" cy="-96" rx="22" ry="17" fill="#ddd0ad"/><text x="92" y="-92" text-anchor="middle" font-size="8" fill="#8a7a5a" font-family="Georgia">FARINE</text>' +
        '<circle cx="250" cy="-110" r="22" fill="#8a5a34" stroke="#3b2414" stroke-width="2"/><circle cx="250" cy="-110" r="14" fill="none" stroke="#3b2414" stroke-width="2"/>' +
        '<path d="M150 -60 l50 -40" stroke="#8a6440" stroke-width="5" stroke-linecap="round"/><path d="M196 -104 l16 -6 l-6 16 Z" fill="#c9b27a"/>';
      for (let cell = 0; cell < OIL_SIZE * OIL_SIZE; cell += 1) {
        const x = OFFSET + (cell % OIL_SIZE) * CELL;
        const y = OFFSET + Math.floor(cell / OIL_SIZE) * CELL;
        if (board.rocks[cell]) {
          markup += '<rect x="' + (x + 3) + '" y="' + (y + 5) + '" width="34" height="32" rx="9" fill="#e4d6b5"/><path d="M' + (x + 10) + ' ' + (y + 12) + ' q10 -6 20 0" stroke="#b9a77d" stroke-width="2" fill="none"/>';
        }
        if (cell === board.goal) {
          markup += '<rect x="' + (x + 4) + '" y="' + (y + 4) + '" width="32" height="32" rx="3" fill="#4a2f1b" stroke="#c9a24a" stroke-width="2"/><circle cx="' + (x + 20) + '" cy="' + (y + 20) + '" r="4" fill="none" stroke="#c9a24a" stroke-width="2"/>';
        }
      }
      svgGroup(markup, svg);

      const barrelElements = barrels.map(() => svgGroup(
        '<circle cx="0" cy="0" r="16" fill="#8a5a34" stroke="#3b2414" stroke-width="2"/><circle cx="0" cy="0" r="10" fill="none" stroke="#3b2414" stroke-width="2"/>', svg, 'barrel'));
      const token = Game.drawCat(svg, 0, 0, 0.55);

      function cellCenter(cell) {
        return { x: OFFSET + (cell % OIL_SIZE) * CELL + CELL / 2, y: OFFSET + Math.floor(cell / OIL_SIZE) * CELL + CELL / 2 };
      }

      function render(durationMs) {
        const playerCenter = cellCenter(player);
        Game.moveCat(token, playerCenter.x, playerCenter.y + 15, durationMs);
        barrels.forEach((cell, index) => {
          const center = cellCenter(cell);
          Game.place(barrelElements[index], center.x, center.y, durationMs);
        });
      }

      const stats = Game.el('div', 'stats');
      function updateStats() {
        stats.textContent = 'Glissades : ' + moveCount + ' · minimum possible : 12';
      }
      api.panel.appendChild(stats);

      function move(name) {
        if (isMoving || api.isSolved()) return;
        const next = slideOnOil(board.rocks, player, barrels, name);
        const isSame = next.player === player && oilStateKey(player, barrels) === oilStateKey(next.player, next.barrels);
        if (isSame) return;
        history.push({ player, barrels: barrels.slice(), moveCount });
        player = next.player;
        barrels = next.barrels;
        moveCount += 1;
        isMoving = true;
        api.clearHints();
        render(380);
        updateStats();
        api.later(() => {
          isMoving = false;
          if (player === board.goal) api.solve();
        }, 420);
      }

      const padButtons = addArrowPad(api, move);
      const controls = Game.el('div', 'row');
      const undoButton = Game.el('button', 'button secondary small', 'Annuler');
      const restartButton = Game.el('button', 'button secondary small', 'Recommencer');
      undoButton.addEventListener('click', () => {
        if (isMoving || history.length === 0) return;
        const previous = history.pop();
        player = previous.player;
        barrels = previous.barrels;
        moveCount = previous.moveCount;
        render(0);
        updateStats();
      });
      restartButton.addEventListener('click', () => {
        if (isMoving) return;
        player = board.start;
        barrels = board.barrels.slice();
        moveCount = 0;
        history.length = 0;
        api.clearHints();
        render(0);
        updateStats();
      });
      controls.append(undoButton, restartButton);
      api.panel.appendChild(controls);
      render(0);
      updateStats();

      return {
        showHint(hintLevel) {
          if (hintLevel !== 2) return '';
          const name = firstOilMove(board.rocks, board.goal, player, barrels);
          if (name === null) {
            restartButton.classList.add('hinted');
            return 'D’ici, plus moyen d’atteindre la trappe : recommence.';
          }
          padButtons[name].classList.add('hinted');
          return 'Et le bon coup, maintenant : la flèche qui brille.';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : le faux fromage (logique, moyen)
     ------------------------------------------------------------------ */

  // Version douce : 9 fromages, le faux est plus lourd, 2 pesées. Au début du jeu, une énigme se résout de tête ;
  // la version à 12 fromages (plus lourd ou plus léger, 3 pesées) attend dans scotty-atelier/salles-difficiles.js.
  // Le jeu ne choisit pas le faux fromage à l'avance : après chaque pesée, il garde le résultat
  // qui laisse le plus de possibilités. Seule la bonne méthode en 2 pesées gagne à coup sûr.
  const cheeseScaleRoom = {
    id: 'c2-faux-fromage',
    goal: 'Trouve le fromage plus lourd que les 8 autres, en 2 pesées. Mets-en autant sur chaque plateau, pèse, puis désigne le faux.',
    type: 'logique',
    difficulty: 2,
    viewBox: '0 0 300 170',
    hints: [
      'Une pesée a trois résultats : ça penche à gauche, ça penche à droite, ou ça s’équilibre. Et si le faux n’est sur aucun plateau ?',
      'Fais trois tas de trois. Pèse un tas contre un autre : le faux est dans le tas qui descend, ou dans celui resté de côté si ça s’équilibre. Puis recommence avec ces trois fromages, un contre un.',
    ],
    victory: 'Démasqué ! Le faux fromage cachait une petite clé dans sa croûte. « Deux pesées, pas une de plus », savoure Scotty.',
    build(api) {
      const svg = api.scene;
      svgGroup(`
        <rect x="-300" y="-600" width="900" height="770" fill="url(#tiles)"/>
        ${kitchenUpperMarkup()}
        <rect x="-300" y="150" width="900" height="20" fill="#5c3c22"/>
        <path d="M150 150 V44" stroke="#8a8fa8" stroke-width="6"/>
        <path d="M128 150 H172" stroke="#8a8fa8" stroke-width="6" stroke-linecap="round"/>
      `, svg);
      const beam = svgGroup('<rect x="60" y="40" width="180" height="6" rx="3" fill="#c9a24a"/><circle cx="150" cy="43" r="6" fill="#8a6f2a"/>', svg, 'beam');
      function makePan(x) {
        const pan = svgGroup(
          '<path d="M' + x + ' 46 L' + (x - 26) + ' 104 M' + x + ' 46 L' + (x + 26) + ' 104" stroke="#8a8fa8" stroke-width="1.5"/>' +
          '<path d="M' + (x - 34) + ' 104 H' + (x + 34) + ' Q' + x + ' 124 ' + (x - 34) + ' 104 Z" fill="#c9a24a"/>' +
          '<g class="pan-cheeses"></g>', svg, 'scale-pan');
        return pan;
      }
      const leftPan = makePan(66);
      const rightPan = makePan(234);
      Game.drawMouse(svg, 150, 168, 1);

      const CHEESE_COUNT = 9;
      const WEIGHINGS = 2;
      const places = new Array(CHEESE_COUNT + 1).fill('shelf');
      let weighingsLeft = WEIGHINGS;
      let isAccusing = false;
      let accused = null;
      let hypotheses = [];
      const history = [];

      function resetHypotheses() {
        hypotheses = [];
        for (let cheese = 1; cheese <= CHEESE_COUNT; cheese += 1) {
          hypotheses.push({ cheese, isHeavy: true });
        }
      }
      resetHypotheses();

      const grid = Game.el('div', 'cheese-grid three-by-three');
      const cheeseButtons = [];
      for (let cheese = 1; cheese <= CHEESE_COUNT; cheese += 1) {
        const button = Game.el('button', 'cheese', String(cheese));
        button.addEventListener('click', () => onCheese(cheese));
        cheeseButtons[cheese] = button;
        grid.appendChild(button);
      }
      const PLACING_NOTE = 'Chaque toucher sur un fromage le déplace : plateau gauche, puis plateau droit, puis retour à l’écart.';
      const ACCUSING_NOTE = 'Touche le fromage que tu accuses, puis « C’est lui, le faux ! ».';
      const legend = Game.el('div', 'panel-note', PLACING_NOTE);
      const actions = Game.el('div', 'row');
      const weighButton = Game.el('button', 'button small', 'Peser');
      const clearButton = Game.el('button', 'button secondary small', 'Tout reposer');
      const accuseButton = Game.el('button', 'button secondary small', 'Désigner le faux');
      actions.append(weighButton, clearButton, accuseButton);
      const verdict = Game.el('div', 'row');
      verdict.style.display = 'none';
      const accuseConfirmButton = Game.el('button', 'button small', 'C’est lui, le faux !');
      verdict.append(accuseConfirmButton);
      const historyList = Game.el('ol', 'weigh-history');
      api.panel.append(grid, legend, actions, verdict, historyList);

      function sideList(side) {
        const list = [];
        for (let cheese = 1; cheese <= CHEESE_COUNT; cheese += 1) {
          if (places[cheese] === side) list.push(cheese);
        }
        return list;
      }

      function drawPan(pan, count, x) {
        let markup = '';
        for (let i = 0; i < count; i += 1) {
          const row = Math.floor(i / 4);
          const col = i % 4;
          markup += '<ellipse cx="' + (x - 21 + col * 14) + '" cy="' + (100 - row * 8) + '" rx="7" ry="4" fill="#f2c94c" stroke="#b8902c" stroke-width="1"/>';
        }
        pan.querySelector('.pan-cheeses').innerHTML = markup;
      }

      function setTilt(result) {
        let beamAngle = 0;
        let drop = 0;
        if (result === 'left') {
          beamAngle = -9;
          drop = 13;
        } else if (result === 'right') {
          beamAngle = 9;
          drop = -13;
        }
        beam.style.transform = 'rotate(' + beamAngle + 'deg)';
        leftPan.style.transform = 'translateY(' + drop + 'px)';
        rightPan.style.transform = 'translateY(' + (-drop) + 'px)';
      }

      function refresh() {
        for (let cheese = 1; cheese <= CHEESE_COUNT; cheese += 1) {
          const button = cheeseButtons[cheese];
          button.classList.toggle('left', places[cheese] === 'left');
          button.classList.toggle('right', places[cheese] === 'right');
          button.classList.toggle('accused', accused === cheese);
        }
        drawPan(leftPan, sideList('left').length, 66);
        drawPan(rightPan, sideList('right').length, 234);
        weighButton.textContent = 'Peser (' + weighingsLeft + ')';
        accuseButton.textContent = isAccusing ? 'Annuler' : 'Désigner le faux';
        verdict.style.display = isAccusing && accused !== null ? 'flex' : 'none';
        legend.textContent = isAccusing ? ACCUSING_NOTE : PLACING_NOTE;
      }

      function onCheese(cheese) {
        if (api.isSolved()) return;
        if (isAccusing) {
          accused = cheese;
        } else {
          const order = { shelf: 'left', left: 'right', right: 'shelf' };
          places[cheese] = order[places[cheese]];
          setTilt(null);
        }
        refresh();
      }

      function outcomeOf(hypothesis, left, right) {
        const isLeft = left.includes(hypothesis.cheese);
        const isRight = right.includes(hypothesis.cheese);
        if (!isLeft && !isRight) return 'equal';
        const isLeftDown = (isLeft && hypothesis.isHeavy) || (isRight && !hypothesis.isHeavy);
        return isLeftDown ? 'left' : 'right';
      }

      weighButton.addEventListener('click', () => {
        if (api.isSolved()) return;
        const left = sideList('left');
        const right = sideList('right');
        // Pesée refusée : le bouton frétille, et le message garde la règle, qui ne se devine pas.
        if (weighingsLeft === 0) {
          Game.wiggle(weighButton);
          api.toast('Plus de pesée ! Désigne le faux fromage.');
          return;
        }
        if (left.length === 0 || left.length !== right.length) {
          Game.wiggle(weighButton);
          api.toast('Il faut autant de fromages de chaque côté, sinon la pesée ne veut rien dire.');
          return;
        }
        const groups = { left: [], right: [], equal: [] };
        for (const hypothesis of hypotheses) {
          groups[outcomeOf(hypothesis, left, right)].push(hypothesis);
        }
        let best = [];
        let bestSize = -1;
        for (const name of ['left', 'right', 'equal']) {
          if (groups[name].length > bestSize) {
            best = [name];
            bestSize = groups[name].length;
          } else if (groups[name].length === bestSize) {
            best.push(name);
          }
        }
        const result = best[Game.randomInt(api.random, 0, best.length - 1)];
        hypotheses = groups[result];
        weighingsLeft -= 1;
        setTilt(result);
        const labels = { left: 'penche à gauche', right: 'penche à droite', equal: 'équilibre' };
        historyList.appendChild(Game.el('li', '', left.join(' ') + '  contre  ' + right.join(' ') + '  →  ' + labels[result]));
        history.push(result);
        refresh();
      });

      clearButton.addEventListener('click', () => {
        for (let cheese = 1; cheese <= CHEESE_COUNT; cheese += 1) {
          places[cheese] = 'shelf';
        }
        setTilt(null);
        refresh();
      });

      accuseButton.addEventListener('click', () => {
        isAccusing = !isAccusing;
        accused = null;
        refresh();
      });

      function accuse(isHeavy) {
        const isOnlyAnswer = hypotheses.length === 1 && hypotheses[0].cheese === accused && hypotheses[0].isHeavy === isHeavy;
        if (isOnlyAnswer) {
          isAccusing = false;
          refresh();
          api.solve();
          return;
        }
        let truth = hypotheses[0];
        for (const hypothesis of hypotheses) {
          if (hypothesis.cheese !== accused || hypothesis.isHeavy !== isHeavy) {
            truth = hypothesis;
            break;
          }
        }
        api.shakeScene();
        api.toast('Raté ! C’était le n°' + truth.cheese + '. Pépite mélange les fromages : on recommence.', 4500);
        weighingsLeft = WEIGHINGS;
        isAccusing = false;
        accused = null;
        historyList.replaceChildren();
        resetHypotheses();
        setTilt(null);
        refresh();
      }
      accuseConfirmButton.addEventListener('click', () => accuse(true));
      refresh();
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : le lait (téléphone, moyen) — une respiration
     ------------------------------------------------------------------ */

  const milkRoom = {
    id: 'c2-lait',
    goal: 'Remplis la soucoupe jusqu’au bord, sans déborder. Pour verser, penche le téléphone à droite ou garde le doigt sur la scène.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'Penche le téléphone vers la droite pour verser, redresse-le pour arrêter.',
      'Sans capteur, maintiens le doigt sur la scène pour verser. Le lait met une demi-seconde à arriver : arrête-toi un peu avant le bord.',
    ],
    victory: 'Une soucoupe pleine à ras bord, pas une goutte à côté. Scotty lape son lait avec une dignité toute aristocratique.',
    build(api) {
      const svg = api.scene;
      drawKitchen(svg, 360);
      svgGroup('<rect x="-300" y="300" width="900" height="14" fill="#8a6440"/><rect x="-300" y="314" width="900" height="46" fill="#5c3c22"/>', svg);
      const stream = Game.svgEl('rect', { x: 220, y: 152, width: 6, height: 140, fill: '#fbf8ef', opacity: 0 }, svg);
      svgGroup('<ellipse cx="214" cy="298" rx="44" ry="8" fill="#e9e6df"/><ellipse cx="214" cy="294" rx="36" ry="5" fill="#d0ccc2"/>', svg);
      const milk = Game.svgEl('ellipse', { cx: 214, cy: 294, rx: 4, ry: 1, fill: '#fffdf6' }, svg);
      const jug = svgGroup(`
        <path d="M92 175 L96 110 Q116 98 136 110 L140 175 Z" fill="#c4d3e0" stroke="#8fa3b8" stroke-width="2"/>
        <path d="M136 110 L152 100 L140 118 Z" fill="#c4d3e0" stroke="#8fa3b8" stroke-width="2"/>
        <path d="M92 130 Q72 134 80 156 Q86 166 94 160" stroke="#8fa3b8" stroke-width="5" fill="none"/>
        <rect x="98" y="140" width="38" height="30" fill="#fffdf6" opacity="0.8"/>
      `, svg, 'jug');
      const cat = Game.drawCat(svg, 120, 300, 0.85);
      Game.drawMouse(svg, 270, 300, 1);

      let tilt = 0;
      let sensorTilt = 0;
      let isHolding = false;
      let level = 0;
      let jugMilk = 150;
      let stillTime = 0;
      let isResetting = false;
      const flowHistory = [];

      api.onTilt(x => {
        sensorTilt = Math.max(0, x);
      });
      svg.addEventListener('pointerdown', event => {
        Game.capturePointer(svg, event);
        isHolding = true;
      });
      svg.addEventListener('pointerup', () => {
        isHolding = false;
      });
      svg.addEventListener('pointercancel', () => {
        isHolding = false;
      });

      function restart(message) {
        isResetting = true;
        api.toast(message);
        api.shakeScene();
        api.later(() => {
          level = 0;
          jugMilk = 150;
          flowHistory.length = 0;
          isResetting = false;
        }, 1200);
      }

      api.onFrame(elapsed => {
        if (api.isSolved()) return;
        const holdTarget = isHolding ? 1 : 0;
        const target = Math.max(holdTarget, sensorTilt);
        const speed = target > tilt ? 1.4 : 3;
        tilt += Math.max(-speed * elapsed, Math.min(speed * elapsed, target - tilt));
        jug.style.transform = 'rotate(' + (tilt * 70) + 'deg)';

        let flow = 0;
        if (!isResetting && jugMilk > 0 && tilt > 0.45) {
          flow = (tilt - 0.45) / 0.55 * 45;
        }
        jugMilk -= flow * elapsed;
        const now = performance.now();
        flowHistory.push({ time: now, flow });
        while (flowHistory.length > 1 && now - flowHistory[1].time > 450) {
          flowHistory.shift();
        }
        const arriving = now - flowHistory[0].time >= 450 ? flowHistory[0].flow : 0;
        level += arriving * elapsed;
        stream.setAttribute('opacity', arriving > 0 ? 0.95 : 0);
        stream.setAttribute('width', 2 + arriving / 8);
        milk.setAttribute('rx', 4 + Math.min(level, 100) * 0.32);
        milk.setAttribute('ry', 1 + Math.min(level, 100) * 0.04);

        if (isResetting) return;
        if (level > 100) {
          // La soucoupe ne se dessine pas plus grande que pleine : des éclaboussures montrent le débordement.
          Game.emote(svg, 214, 282, '💦');
          restart('Ça déborde ! Scotty a les moustaches pleines de lait. On recommence.');
          return;
        }
        if (jugMilk <= 0 && level < 85) {
          restart('Le pot est vide ! Pépite le remplit à nouveau.');
          return;
        }
        if (level >= 85 && flow === 0 && arriving === 0) {
          stillTime += elapsed;
          if (stillTime > 1.2) {
            Game.moveCat(cat, 180, 300, 600);
            api.solve();
          }
        } else {
          stillTime = 0;
        }
      });

      Game.addSensorButton(api.panel, api.toast);
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : boss, le chef somnambule
     ------------------------------------------------------------------ */

  // La routine du chef, en boucle. La clé n'est attrapable que pendant qu'il goûte.
  const CHEF_ROUTINE = [
    { pose: 'stir', bell: true, duration: 1300 },
    { pose: 'stir', duration: 1400 },
    { pose: 'season', spice: 'sel', duration: 1300 },
    { pose: 'taste', duration: 1300 },
    { pose: 'season', spice: 'thym', duration: 1300 },
    { pose: 'stir', duration: 1300 },
    { pose: 'season', spice: 'poivre', duration: 1300 },
    { pose: 'taste', duration: 1100 },
    { pose: 'season', spice: 'sel', duration: 1300 },
  ];
  const SPICE_CODE = ['sel', 'thym', 'poivre', 'sel'];
  const SPICE_LABELS = { sel: 'Sel', thym: 'Thym', poivre: 'Poivre' };

  const chefRoom = {
    id: 'c2-chef',
    goal: 'Ouvre le garde-manger. Prends la clé du tablier pendant que le chef goûte sa soupe, puis trouve les 4 épices du cadenas.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Le chef ne lâche sa clé que quand il goûte sa soupe. Observe sa routine… en entier.',
      'Le garde-manger demande les épices « dans l’ordre de la recette ». Après le coup de cloche, regarde quelles épices le chef verse, et dans quel ordre.',
    ],
    victory: 'Le garde-manger s’ouvre sur un escalier en colimaçon. Derrière, le chef sert la soupe à une casserole vide, en ronflant.',
    build(api) {
      const svg = api.scene;
      drawKitchen(svg, 360);
      svgGroup(`
        <circle cx="150" cy="320" r="60" fill="url(#fire-glow)"/>
        <rect x="18" y="160" width="62" height="110" rx="4" fill="url(#wood)"/>
        <path d="M49 160 V270" stroke="#3b2414" stroke-width="2"/>
        <rect x="56" y="206" width="14" height="12" rx="2" fill="#c9a24a"/>
        <text x="49" y="152" text-anchor="middle" font-size="9" fill="#efe6cf" font-family="Georgia">Garde-manger</text>
      `, svg);
      const cupboard = svgGroup('<rect x="18" y="160" width="62" height="110" fill="transparent"/>', svg);
      const bell = svgGroup('<path d="M40 40 Q40 24 52 24 Q64 24 64 40 L68 46 H36 Z" fill="#c9a24a"/><circle cx="52" cy="48" r="3" fill="#8a6f2a"/><path d="M52 24 V14" stroke="#8a8fa8" stroke-width="2"/>', svg, 'bell');

      const chef = svgGroup(`
        <path d="M112 200 Q104 290 120 300 H180 Q196 290 188 200 Q150 180 112 200 Z" fill="#f4f1ea"/>
        <path d="M124 214 H176 L182 296 H118 Z" fill="#ddd6c6"/>
        <g class="key-holder">
          <path d="M168 232 V240" stroke="#8a8fa8" stroke-width="1.2"/>
          <circle cx="168" cy="243" r="3" fill="none" stroke="#e2b955" stroke-width="2"/>
          <rect x="167" y="245" width="2" height="8" fill="#e2b955"/>
          <rect class="key-hit" x="156" y="228" width="24" height="30" fill="transparent"/>
        </g>
        <circle cx="150" cy="170" r="22" fill="#e8b48c"/>
        <path d="M128 160 Q126 120 150 126 Q174 120 172 160 Z" fill="#ffffff"/>
        <circle cx="136" cy="130" r="12" fill="#ffffff"/><circle cx="150" cy="122" r="13" fill="#ffffff"/><circle cx="164" cy="130" r="12" fill="#ffffff"/>
        <path d="M138 170 q5 3 10 0 M152 170 q5 3 10 0" stroke="#3a2a14" stroke-width="1.6" fill="none"/>
        <path d="M134 182 Q150 176 166 182 Q150 190 134 182 Z" fill="#5a3a22"/>
        <text class="zzz" x="172" y="146" fill="#c9c6e0" font-size="12" font-family="Georgia">z Z</text>
        <g class="stir-arm">
          <path d="M122 206 L118 250" stroke="#f4f1ea" stroke-width="11" stroke-linecap="round"/>
          <path d="M118 250 L132 292" stroke="#8a8fa8" stroke-width="4" stroke-linecap="round"/>
        </g>
        <g class="action-arm">
          <path d="M178 206 L182 250" stroke="#f4f1ea" stroke-width="11" stroke-linecap="round"/>
          <g class="spoon"><path d="M182 250 L184 266" stroke="#8a8fa8" stroke-width="3"/><circle cx="184" cy="268" r="4" fill="#8a8fa8"/></g>
          <g class="shaker"><rect class="shaker-body" x="176" y="246" width="12" height="18" rx="3"/><rect x="176" y="244" width="12" height="4" fill="#8a8fa8"/></g>
        </g>
      `, svg, 'chef stir');
      svgGroup(`
        <path d="M96 290 H204 Q206 344 150 346 Q94 344 96 290 Z" fill="#23242e"/>
        <rect x="90" y="284" width="120" height="10" rx="5" fill="#34364a"/>
        <ellipse cx="150" cy="289" rx="52" ry="4" fill="#8a6a3a"/>
      `, svg);
      const keyHit = chef.querySelector('.key-hit');
      const keyHolder = chef.querySelector('.key-holder');
      const shaker = chef.querySelector('.shaker');
      Game.drawCat(svg, 240, 352, 0.85);
      Game.drawMouse(svg, 272, 352, 1);

      let step = 0;
      let hasKey = false;
      let isChased = false;
      const entered = [];

      function applyStep() {
        const current = CHEF_ROUTINE[step];
        chef.setAttribute('class', 'chef ' + current.pose);
        shaker.setAttribute('class', 'shaker ' + (current.spice || ''));
        if (hasKey) chef.classList.add('no-key');
        if (current.bell) {
          bell.classList.remove('ringing');
          void bell.getBoundingClientRect();
          bell.classList.add('ringing');
          Game.playTone(1568, 500);
        }
        api.later(() => {
          step = (step + 1) % CHEF_ROUTINE.length;
          applyStep();
        }, current.duration);
      }
      applyStep();

      keyHit.addEventListener('click', event => {
        event.stopPropagation();
        if (hasKey) return;
        // Pendant que le chef est fâché, la clé frétille sans se laisser prendre.
        if (isChased) {
          Game.wiggle(keyHolder);
          return;
        }
        if (CHEF_ROUTINE[step].pose === 'taste') {
          hasKey = true;
          chef.classList.add('no-key');
          Game.emote(svg, 168, 224, '🔑');
          showSpiceLock();
        } else {
          // Geste au mauvais moment : la scène tremble et le chef se fâche dans son sommeil.
          isChased = true;
          api.shakeScene();
          Game.emote(svg, 178, 116, '💢');
          // Assez long pour qu'on ne gagne pas en touchant la clé sans arrêt.
          api.later(() => {
            isChased = false;
          }, 4000);
        }
      });
      keyHit.classList.add('tap');

      tap(cupboard, () => {
        // Avec la clé, le cadenas à épices est déjà sous la scène : un cadenas qui monte suffit.
        // Sans la clé, la réplique dit où la trouver.
        if (hasKey) {
          Game.emote(svg, 49, 140, '🔒');
          Game.playSound('nope');
        } else {
          api.toast('Fermé à clé. La clé ? Accrochée au tablier du chef.');
        }
      });

      const lockNote = Game.el('div', 'panel-note', 'Cadenas : « Mes 4 épices, dans l’ordre de ma recette, qui commence au coup de cloche. » Une erreur, et le chef reprend sa clé.');
      const slots = Game.el('div', 'spice-slots');
      const spiceButtons = Game.el('div', 'row');

      function renderSlots() {
        slots.replaceChildren();
        for (let i = 0; i < SPICE_CODE.length; i += 1) {
          const slot = Game.el('span', 'spice-slot' + (entered[i] ? ' filled spice-' + entered[i] : ''), entered[i] ? SPICE_LABELS[entered[i]] : '');
          slots.appendChild(slot);
        }
      }

      // Mauvaises épices : le chef remue et reprend sa clé ; il faut attendre qu'il regoûte sa soupe.
      // Sans ça, on essaierait les 81 combinaisons au hasard.
      function loseKey() {
        api.shakeScene();
        api.toast('Le chef remue… et rattrape sa clé !');
        api.later(() => {
          entered.length = 0;
          hasKey = false;
          chef.classList.remove('no-key');
          lockNote.remove();
          slots.remove();
          spiceButtons.remove();
        }, 700);
      }

      function showSpiceLock() {
        spiceButtons.replaceChildren();
        for (const spice of Object.keys(SPICE_LABELS)) {
          const button = Game.el('button', 'button secondary small spice-button spice-' + spice, SPICE_LABELS[spice]);
          button.addEventListener('click', () => {
            if (api.isSolved() || entered.length >= SPICE_CODE.length) return;
            entered.push(spice);
            renderSlots();
            if (entered.length < SPICE_CODE.length) return;
            const isRight = entered.every((value, index) => value === SPICE_CODE[index]);
            if (isRight) {
              api.solve();
            } else {
              loseKey();
            }
          });
          spiceButtons.appendChild(button);
        }
        const eraseButton = Game.el('button', 'button secondary small', 'Effacer');
        eraseButton.addEventListener('click', () => {
          entered.length = 0;
          renderSlots();
        });
        spiceButtons.appendChild(eraseButton);
        renderSlots();
        api.panel.append(lockNote, slots, spiceButtons);
      }

      return {
        showHint(level) {
          if (level === 2 && !hasKey) keyHit.classList.add('hinted');
        },
      };
    },
  };

  Game.addRooms('chateau', 'c2', [
    jarRoom,
    duelRoom,
    cheeseWordRoom,
    stoveRoom,
    melodyRoom,
    recipeRoom,
    oilRoom,
    cheeseScaleRoom,
    milkRoom,
    chefRoom,
  ]);
})();
