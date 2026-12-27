'use strict';

/* Salles difficiles mises de côté : trop dures pour le début du jeu (retour d'Eloise et Florian, 2026-12-27).
   Une énigme qui demande un calepin casse le rythme : elle vient à partir du chapitre 3 ou 4, ou plus tard.
   Ce fichier n'est chargé nulle part. Pour réutiliser une salle : la copier dans un chapitre, lui donner un
   NOUVEL id (celui-ci est déjà pris par la version douce, publiée, et la sauvegarde s'appuie dessus),
   et adapter son histoire et son décor au chapitre.

   1. Le cadenas à quatre chiffres (version d'origine de c1-parchemin, chapitre 1 salle 3)
      Même salle que la version douce de chapitre1.js, avec ces seules différences :
        difficulty: 3,
        tap(guard, () => api.toast('« Zzz… quatre chiffres… zzz… tous différents… »'));
        tap(door, () => api.toast('Un cadenas à quatre chiffres bloque la porte.'));
        Game.logic.lock.render(api.panel, { digitCount: 4, isHardPick: true, isPruned: true }, api.random, { ... })
      Exemple de tirage : 6 indices, comme « 3782 : un mal placé », « 6509 : un bien placé, un mal placé ».

   2. Le faux fromage, 12 fromages en trois pesées, plus lourd ou plus léger (version d'origine de c2-faux-fromage,
      chapitre 2 salle 8). L'énigme classique des 12 pièces, et le jeu s'adapte aux pesées. Code d'origine
      ci-dessous ; il utilise svgGroup et kitchenUpperMarkup, définis en haut de chapitre2.js. */

  /* ------------------------------------------------------------------
     Salle 8 : le faux fromage (logique, très difficile)
     ------------------------------------------------------------------ */

  // Le jeu ne choisit pas le faux fromage à l'avance : après chaque pesée, il garde le résultat
  // qui laisse le plus de possibilités. Seule une vraie méthode en 3 pesées gagne à coup sûr.
  const cheeseScaleRoom = {
    id: 'c2-faux-fromage',
    goal: 'Trouve le faux fromage en trois pesées, et dis s’il est plus lourd ou plus léger.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 170',
    hints: [
      '24 possibilités (12 fromages, plus lourd ou plus léger) et chaque pesée a 3 résultats : 3 × 3 × 3 = 27. C’est tout juste assez, aucune pesée ne doit être gâchée. La chance n’aidera pas : le jeu s’adapte à tes pesées.',
      'Première pesée : 4 contre 4. Si ça penche, note quels fromages étaient du côté lourd et lesquels du côté léger, puis échange-les et mélange-les avec des fromages sûrs à la deuxième pesée.',
    ],
    victory: 'Démasqué ! Le faux fromage cachait une petite clé dans sa croûte. « Trois pesées, pas une de plus », savoure Scotty.',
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

      const CHEESE_COUNT = 12;
      const places = new Array(CHEESE_COUNT + 1).fill('shelf');
      let weighingsLeft = 3;
      let isAccusing = false;
      let accused = null;
      let hypotheses = [];
      const history = [];

      function resetHypotheses() {
        hypotheses = [];
        for (let cheese = 1; cheese <= CHEESE_COUNT; cheese += 1) {
          hypotheses.push({ cheese, isHeavy: true });
          hypotheses.push({ cheese, isHeavy: false });
        }
      }
      resetHypotheses();

      const grid = Game.el('div', 'cheese-grid');
      const cheeseButtons = [];
      for (let cheese = 1; cheese <= CHEESE_COUNT; cheese += 1) {
        const button = Game.el('button', 'cheese', String(cheese));
        button.addEventListener('click', () => onCheese(cheese));
        cheeseButtons[cheese] = button;
        grid.appendChild(button);
      }
      const legend = Game.el('div', 'panel-note', 'Touche un fromage : il passe dans le plateau gauche, puis le droit, puis revient.');
      const actions = Game.el('div', 'row');
      const weighButton = Game.el('button', 'button small', 'Peser');
      const clearButton = Game.el('button', 'button secondary small', 'Tout reposer');
      const accuseButton = Game.el('button', 'button secondary small', 'Désigner le faux');
      actions.append(weighButton, clearButton, accuseButton);
      const verdict = Game.el('div', 'row');
      verdict.style.display = 'none';
      const heavyButton = Game.el('button', 'button small', 'Il est plus lourd');
      const lightButton = Game.el('button', 'button small', 'Il est plus léger');
      verdict.append(heavyButton, lightButton);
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
        legend.textContent = isAccusing ? 'Touche le fromage que tu soupçonnes.' : 'Touche un fromage : il passe dans le plateau gauche, puis le droit, puis revient.';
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
        if (weighingsLeft === 0) {
          api.toast('Plus de pesée ! Désigne le faux fromage.');
          return;
        }
        if (left.length === 0 || left.length !== right.length) {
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
        api.toast('Raté ! C’était le n°' + truth.cheese + ', plus ' + (truth.isHeavy ? 'lourd' : 'léger') + '. Pépite mélange les fromages : on recommence.', 4500);
        weighingsLeft = 3;
        isAccusing = false;
        accused = null;
        historyList.replaceChildren();
        resetHypotheses();
        setTilt(null);
        refresh();
      }
      heavyButton.addEventListener('click', () => accuse(true));
      lightButton.addEventListener('click', () => accuse(false));
      refresh();
    },
  };
