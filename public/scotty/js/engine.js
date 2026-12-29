'use strict';

/* Le déroulement du jeu : accueil, liste des chapitres, écrans d'histoire,
   salle en cours (dessin, sac, indices), victoire et sauvegarde.
   Les salles elles-mêmes sont dans adventures/<aventure>/chapitreN.js. */

(function (Game) {
  const isDevMode = new URLSearchParams(location.search).has('dev');
  const progress = Game.storage.load();
  const TYPE_LABELS = { astuce: 'Astuce', logique: 'Logique', minijeu: 'Mini-jeu', capteur: 'Téléphone', boss: 'Boss' };
  const PAW_SVG = '<svg viewBox="0 0 20 20" aria-hidden="true"><ellipse cx="10" cy="13.5" rx="5" ry="4.2"/><circle cx="4.2" cy="8" r="2.2"/><circle cx="7.8" cy="4.6" r="2.2"/><circle cx="12.2" cy="4.6" r="2.2"/><circle cx="15.8" cy="8" r="2.2"/></svg>';

  const current = {
    adventure: null,
    chapterIndex: 0,
    roomIndex: 0,
    room: null,
    controller: {},
    cleanups: [],
    isSolved: false,
    hintLevel: 0,
    hintExtra: '',
    isSkipArmed: false,
    bag: [],
    selectedItem: null,
  };

  function byId(id) {
    return document.getElementById(id);
  }

  /* ---------- Progression ---------- */

  function adventureProgress(adventure) {
    if (!progress.adventures[adventure.id]) {
      progress.adventures[adventure.id] = { solved: {}, seen: {} };
    }
    return progress.adventures[adventure.id];
  }

  function listRooms(adventure) {
    const list = [];
    for (let chapterIndex = 0; chapterIndex < adventure.chapters.length; chapterIndex += 1) {
      const rooms = adventure.chapters[chapterIndex].rooms;
      for (let roomIndex = 0; roomIndex < rooms.length; roomIndex += 1) {
        list.push({ chapterIndex, roomIndex, room: rooms[roomIndex] });
      }
    }
    return list;
  }

  function isRoomDone(adventure, room) {
    return Boolean(adventureProgress(adventure).solved[room.id]);
  }

  // Une salle est ouverte si la précédente est faite (réussie ou passée).
  function isRoomUnlocked(adventure, room) {
    if (isDevMode) return true;
    const rooms = listRooms(adventure);
    const index = rooms.findIndex(entry => entry.room === room);
    return index === 0 || isRoomDone(adventure, rooms[index - 1].room);
  }

  function firstOpenRoom(adventure) {
    const rooms = listRooms(adventure);
    for (const entry of rooms) {
      if (!isRoomDone(adventure, entry.room)) return entry;
    }
    return rooms[rooms.length - 1];
  }

  function markRoom(status) {
    const solved = adventureProgress(current.adventure).solved;
    if (solved[current.room.id] !== 'ok') {
      solved[current.room.id] = status;
    }
    Game.storage.save(progress);
  }

  /* ---------- Hauteur de l'écran ---------- */

  // Les écrans prennent la hauteur vraiment visible, barres du navigateur déduites, remesurée quand elles
  // apparaissent ou disparaissent (voir .screen dans style.css).
  function measureVisibleHeight() {
    document.documentElement.style.setProperty('--visible-height', window.innerHeight + 'px');
  }
  measureVisibleHeight();
  window.addEventListener('resize', measureVisibleHeight);
  window.addEventListener('orientationchange', measureVisibleHeight);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', measureVisibleHeight);

  /* ---------- Petits outils d'interface ---------- */

  function showScreen(name) {
    for (const screen of document.querySelectorAll('.screen')) {
      screen.classList.toggle('active', screen.id === 'screen-' + name);
    }
    Game.keepScreenOn(name === 'room' || name === 'story');
  }

  let toastTimer = null;
  function showToast(message, durationMs) {
    if (!message) return;
    const toast = byId('toast');
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), durationMs || 2800);
  }

  function shake(element) {
    Game.playSound('wrong');
    element.classList.remove('shake');
    void element.offsetWidth;
    element.classList.add('shake');
  }

  function clearHints() {
    for (const element of document.querySelectorAll('.hinted')) {
      element.classList.remove('hinted');
    }
  }

  function clamp(value) {
    return Math.max(-1, Math.min(1, value));
  }

  /* ---------- Accueil ---------- */

  function renderHome() {
    leaveRoom();
    const list = byId('adventure-list');
    list.replaceChildren();
    for (const adventure of Game.adventures) {
      const rooms = listRooms(adventure);
      let doneCount = 0;
      for (const entry of rooms) {
        if (isRoomDone(adventure, entry.room)) doneCount += 1;
      }
      const card = Game.el('button', 'adventure-card');
      card.append(
        Game.el('div', 'adventure-kicker', adventure.kicker),
        Game.el('div', 'adventure-title', adventure.title),
        Game.el('div', 'adventure-subtitle', adventure.subtitle),
        Game.el('div', 'adventure-progress', doneCount + ' / ' + rooms.length + ' salles')
      );
      card.addEventListener('click', () => renderAdventure(adventure));
      list.appendChild(card);
    }
    const upcoming = Game.el('div', 'adventure-card upcoming');
    upcoming.append(
      Game.el('div', 'adventure-kicker', 'Prochaine aventure'),
      Game.el('div', 'adventure-title', 'Bientôt…'),
      Game.el('div', 'adventure-subtitle', 'Scotty n’a pas fini de faire des siennes.')
    );
    list.appendChild(upcoming);
    showScreen('home');
  }

  /* ---------- Chapitres d'une aventure ---------- */

  function renderAdventure(adventure) {
    leaveRoom();
    current.adventure = adventure;
    byId('adventure-name').textContent = adventure.title;
    const list = byId('chapter-list');
    list.replaceChildren();

    const continueEntry = firstOpenRoom(adventure);
    const continueButton = Game.el('button', 'button continue-button', 'Continuer');
    continueButton.addEventListener('click', () => enterRoom(adventure, continueEntry.chapterIndex, continueEntry.roomIndex));
    list.appendChild(continueButton);

    for (let chapterIndex = 0; chapterIndex < adventure.chapters.length; chapterIndex += 1) {
      const chapter = adventure.chapters[chapterIndex];
      const card = Game.el('section', 'chapter-card');
      card.appendChild(Game.el('div', 'chapter-number', 'Chapitre ' + (chapterIndex + 1)));
      card.appendChild(Game.el('div', 'chapter-title', chapter.title));
      if (chapter.rooms.length === 0) {
        card.classList.add('upcoming');
        card.appendChild(Game.el('div', 'chapter-soon', 'À venir…'));
      } else {
        const grid = Game.el('div', 'room-grid');
        for (let roomIndex = 0; roomIndex < chapter.rooms.length; roomIndex += 1) {
          const room = chapter.rooms[roomIndex];
          const button = Game.el('button', 'room-button', String(roomIndex + 1));
          const status = adventureProgress(adventure).solved[room.id];
          if (status === 'ok') button.classList.add('solved');
          if (status === 'skip') button.classList.add('skipped');
          if (room.type === 'boss') button.classList.add('boss');
          if (isRoomUnlocked(adventure, room)) {
            button.addEventListener('click', () => enterRoom(adventure, chapterIndex, roomIndex));
          } else {
            button.classList.add('locked');
            button.disabled = true;
          }
          grid.appendChild(button);
        }
        card.appendChild(grid);
      }
      list.appendChild(card);
    }
    showScreen('adventure');
  }

  /* ---------- Écran d'histoire ---------- */

  function showStory(story) {
    leaveRoom();
    byId('story-label').textContent = story.label;
    byId('story-title').textContent = story.title;
    byId('story-text').textContent = story.text;
    const button = byId('story-button');
    button.textContent = story.button;
    button.onclick = story.onContinue;
    showScreen('story');
  }

  /* ---------- Salle ---------- */

  function enterRoom(adventure, chapterIndex, roomIndex) {
    current.adventure = adventure;
    const chapter = adventure.chapters[chapterIndex];
    const seen = adventureProgress(adventure).seen;
    const introKey = chapter.id + ':intro';
    if (roomIndex === 0 && !seen[introKey]) {
      seen[introKey] = true;
      Game.storage.save(progress);
      showStory({
        label: 'Chapitre ' + (chapterIndex + 1),
        title: chapter.title,
        text: chapter.intro,
        button: 'C’est parti',
        onContinue: () => startRoom(adventure, chapterIndex, roomIndex),
      });
      return;
    }
    startRoom(adventure, chapterIndex, roomIndex);
  }

  function leaveRoom() {
    for (const cleanup of current.cleanups) {
      cleanup();
    }
    current.cleanups = [];
    byId('victory').classList.remove('visible');
    byId('hint-modal').classList.remove('visible');
  }

  function startRoom(adventure, chapterIndex, roomIndex) {
    leaveRoom();
    const room = adventure.chapters[chapterIndex].rooms[roomIndex];
    current.adventure = adventure;
    current.chapterIndex = chapterIndex;
    current.roomIndex = roomIndex;
    current.room = room;
    current.isSolved = false;
    current.hintLevel = 0;
    current.hintExtra = '';
    current.isSkipArmed = false;
    current.startedAt = Date.now();
    current.bag = [];
    current.selectedItem = null;

    // Nouveau dessin à chaque salle : les écouteurs de la salle précédente disparaissent avec l'ancien.
    const svg = Game.svgEl('svg', {
      id: 'scene',
      viewBox: room.viewBox || '0 0 300 360',
      preserveAspectRatio: 'xMidYMax meet',
    });
    byId('scene').replaceWith(svg);
    const panel = byId('panel');
    panel.replaceChildren();
    renderBag();

    byId('room-label').textContent = 'Chapitre ' + (chapterIndex + 1) + ' · Salle ' + (roomIndex + 1);
    byId('room-type').textContent = TYPE_LABELS[room.type];
    byId('room-type').className = 'room-type type-' + room.type;
    const paws = byId('room-difficulty');
    paws.replaceChildren();
    for (let level = 1; level <= 3; level += 1) {
      const paw = Game.el('span', level <= room.difficulty ? 'paw on' : 'paw');
      paw.innerHTML = PAW_SVG;
      paws.appendChild(paw);
    }
    paws.setAttribute('aria-label', 'Difficulté ' + room.difficulty + ' sur 3');
    byId('room-goal').textContent = room.goal;

    showScreen('room');
    try {
      current.controller = room.build(createApi(svg, panel, room)) || {};
    } catch (error) {
      console.error(error);
      current.controller = {};
      showToast('Oups, cette salle a un souci.');
    }
    // Le compte à rebours des indices avance chaque seconde, tant qu'on est dans la salle.
    refreshHintWaits();
    const hintTimer = setInterval(refreshHintWaits, 1000);
    current.cleanups.push(() => clearInterval(hintTimer));
  }

  function createApi(svg, panel, room) {
    function addCleanup(cleanup) {
      current.cleanups.push(cleanup);
    }
    return {
      scene: svg,
      panel,
      goal: byId('room-goal'),
      random: Game.createRandom(Game.hashText(room.id)),
      solve: solveRoom,
      isSolved: () => current.isSolved,
      toast: showToast,
      shakeScene: () => shake(byId('scene-wrap')),
      clearHints,

      later(callback, delayMs) {
        const timer = setTimeout(callback, delayMs);
        addCleanup(() => clearTimeout(timer));
        return timer;
      },
      // Appelle callback à chaque image avec le temps écoulé en secondes.
      onFrame(callback) {
        let last = performance.now();
        let frame = 0;
        function loop(now) {
          const elapsed = Math.min((now - last) / 1000, 0.05);
          last = now;
          callback(elapsed);
          frame = requestAnimationFrame(loop);
        }
        frame = requestAnimationFrame(loop);
        addCleanup(() => cancelAnimationFrame(frame));
      },
      listen(target, type, handler, options) {
        target.addEventListener(type, handler, options);
        addCleanup(() => target.removeEventListener(type, handler, options));
      },
      // Appelé quand on quitte la salle (pour retirer un élément ajouté hors du dessin, par exemple).
      onLeave(callback) {
        addCleanup(callback);
      },

      bag: {
        add(itemId) {
          if (!current.bag.includes(itemId)) {
            current.bag.push(itemId);
            Game.playSound('pick');
          }
          renderBag();
        },
        has(itemId) {
          return current.bag.includes(itemId);
        },
        remove(itemId) {
          current.bag = current.bag.filter(other => other !== itemId);
          if (current.selectedItem === itemId) current.selectedItem = null;
          renderBag();
        },
        selected() {
          return current.selectedItem;
        },
        clearSelection() {
          current.selectedItem = null;
          renderBag();
        },
      },

      // Inclinaison du téléphone, de -1 à 1 sur chaque axe. La position du départ sert de repère.
      onTilt(callback) {
        let neutralBeta = null;
        const handler = event => {
          if (event.beta === null || event.gamma === null) return;
          if (neutralBeta === null) neutralBeta = event.beta;
          callback(clamp(event.gamma / 25), clamp((event.beta - neutralBeta) / 25));
        };
        window.addEventListener('deviceorientation', handler);
        addCleanup(() => window.removeEventListener('deviceorientation', handler));
        return {
          recalibrate() {
            neutralBeta = null;
          },
        };
      },
      // Secousse : trois à-coups rapprochés.
      onShake(callback) {
        let lastMagnitude = null;
        let peaks = [];
        let quietUntil = 0;
        const handler = event => {
          const acceleration = event.accelerationIncludingGravity;
          if (!acceleration || acceleration.x === null) return;
          const magnitude = Math.sqrt(acceleration.x ** 2 + acceleration.y ** 2 + acceleration.z ** 2);
          if (lastMagnitude !== null && Math.abs(magnitude - lastMagnitude) > 8) {
            const now = Date.now();
            peaks = peaks.filter(time => now - time < 1200);
            peaks.push(now);
            if (peaks.length >= 3 && now > quietUntil) {
              quietUntil = now + 1500;
              peaks = [];
              callback();
            }
          }
          lastMagnitude = magnitude;
        };
        window.addEventListener('devicemotion', handler);
        addCleanup(() => window.removeEventListener('devicemotion', handler));
      },
    };
  }

  /* ---------- Sac d'objets ---------- */

  function renderBag() {
    const bag = byId('bag');
    bag.replaceChildren();
    bag.classList.toggle('visible', current.bag.length > 0);
    if (current.bag.length === 0) return;
    bag.appendChild(Game.el('span', 'bag-label', 'Sac'));
    for (const itemId of current.bag) {
      const item = current.adventure.items[itemId];
      const slot = Game.el('button', 'slot');
      slot.innerHTML = item.icon;
      slot.setAttribute('aria-label', item.name);
      if (current.selectedItem === itemId) slot.classList.add('selected');
      slot.addEventListener('click', () => {
        const isSelecting = current.selectedItem !== itemId;
        current.selectedItem = isSelecting ? itemId : null;
        renderBag();
        if (isSelecting) Game.playSound('select');
        if (isSelecting) showToast(item.name + ' en main : touche l’endroit où t’en servir.');
      });
      bag.appendChild(slot);
    }
  }

  /* ---------- Victoire et suite ---------- */

  // Pièces pour le compagnon du site Wonderland, à la première réussite d'une salle seulement (une salle passée
  // ne rapporte rien tant qu'elle n'est pas réussie). Le jeu les compte dans progress.coinsEarned ;
  // l'accueil du site verse à Pompon ce qu'il n'a pas encore versé (src/games/scotty/scottyCoins.ts).
  const COINS_BY_DIFFICULTY = { 1: 5, 2: 10, 3: 15 };
  const BOSS_COINS = 25;

  function coinsForRoom(room) {
    if (room.type === 'boss') return BOSS_COINS;
    return COINS_BY_DIFFICULTY[room.difficulty] || 0;
  }

  function solveRoom() {
    if (current.isSolved) return;
    current.isSolved = true;
    const isFirstSuccess = adventureProgress(current.adventure).solved[current.room.id] !== 'ok';
    const coins = isFirstSuccess ? coinsForRoom(current.room) : 0;
    progress.coinsEarned = (progress.coinsEarned || 0) + coins;
    byId('victory-coins').textContent = coins > 0 ? '+' + coins + ' pièces pour ton compagnon' : '';
    markRoom('ok');
    clearHints();
    Game.playSound('win');
    const timer = setTimeout(() => showVictory('Bien joué !', current.room.victory), 1100);
    current.cleanups.push(() => clearTimeout(timer));
  }

  function skipRoom() {
    current.isSolved = true;
    markRoom('skip');
    byId('victory-coins').textContent = '';
    showVictory('Salle passée', 'Tu pourras revenir la tenter quand tu veux.');
  }

  function showVictory(title, text) {
    byId('victory-title').textContent = title;
    byId('victory-text').textContent = text;
    byId('victory').classList.add('visible');
  }

  function continueAfterRoom() {
    const adventure = current.adventure;
    const chapterIndex = current.chapterIndex;
    const chapter = adventure.chapters[chapterIndex];
    if (current.roomIndex + 1 < chapter.rooms.length) {
      enterRoom(adventure, chapterIndex, current.roomIndex + 1);
      return;
    }
    const nextChapter = adventure.chapters[chapterIndex + 1];
    showStory({
      label: 'Fin du chapitre ' + (chapterIndex + 1),
      title: chapter.title,
      text: chapter.outro,
      button: 'Continuer',
      onContinue: () => {
        if (nextChapter && nextChapter.rooms.length > 0) {
          enterRoom(adventure, chapterIndex + 1, 0);
        } else if (nextChapter) {
          showStory({
            label: 'Chapitre ' + (chapterIndex + 2),
            title: nextChapter.title,
            text: 'La suite de l’aventure arrive bientôt…',
            button: 'Retour aux chapitres',
            onContinue: () => renderAdventure(adventure),
          });
        } else {
          showStory({
            label: 'Fin',
            title: adventure.title,
            text: adventure.ending,
            button: 'Retour aux chapitres',
            onContinue: () => renderAdventure(adventure),
          });
        }
      },
    });
  }

  /* ---------- Indices ---------- */

  // Les indices se méritent : le premier après une minute dans la salle, le second après trois,
  // « Passer la salle » après cinq. Sortir de la salle remet le compte à zéro.
  // En mode test (?dev), tout est disponible tout de suite.
  const HINT_DELAYS_SECONDS = [60, 180];
  const SKIP_DELAY_SECONDS = 300;

  // Secondes à attendre encore avant qu'une étape (indice ou « Passer ») soit ouverte.
  function secondsUntil(delaySeconds) {
    if (isDevMode) return 0;
    const secondsInRoom = (Date.now() - current.startedAt) / 1000;
    return Math.max(0, Math.ceil(delaySeconds - secondsInRoom));
  }

  // Délai de l'indice numéro hintIndex (0 pour le premier) ; au-delà de la liste, le dernier délai.
  function hintDelaySeconds(hintIndex) {
    const lastIndex = HINT_DELAYS_SECONDS.length - 1;
    return HINT_DELAYS_SECONDS[Math.min(hintIndex, lastIndex)];
  }

  // 83 secondes donnent « 1:23 ».
  function formatWait(seconds) {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return minutes + ':' + (rest < 10 ? '0' : '') + rest;
  }

  // Bouton « Indice » : un sablier et le temps restant tant que le premier indice n'est pas ouvert.
  function refreshHintWaits() {
    const button = byId('hint-button');
    const wait = current.hintLevel === 0 ? secondsUntil(hintDelaySeconds(0)) : 0;
    button.textContent = wait > 0 ? '⏳ ' + formatWait(wait) : 'Indice';
    button.classList.toggle('waiting', wait > 0);
    if (byId('hint-modal').classList.contains('visible')) renderHintModal();
  }

  function revealHint(level) {
    current.hintLevel = level;
    clearHints();
    current.hintExtra = '';
    if (current.controller.showHint) {
      current.hintExtra = current.controller.showHint(level) || '';
    }
  }

  function renderHintModal() {
    const hints = current.room.hints;
    const level = current.hintLevel;
    byId('hint-title').textContent = 'Indice ' + level + ' sur ' + hints.length;
    byId('hint-text').textContent = hints[level - 1] + (current.hintExtra ? ' ' + current.hintExtra : '');
    const nextButton = byId('hint-next');
    let wait = 0;
    if (level < hints.length) {
      wait = secondsUntil(hintDelaySeconds(level));
      nextButton.textContent = wait > 0 ? 'Indice suivant dans ' + formatWait(wait) : 'Indice suivant';
    } else if (current.isSkipArmed) {
      nextButton.textContent = 'Vraiment ? Touche encore';
    } else {
      wait = secondsUntil(SKIP_DELAY_SECONDS);
      nextButton.textContent = wait > 0 ? 'Passer la salle dans ' + formatWait(wait) : 'Passer la salle';
    }
    nextButton.disabled = wait > 0;
  }

  function openHints() {
    if (current.isSolved) return;
    const isFirstHintWaiting = current.hintLevel === 0 && secondsUntil(hintDelaySeconds(0)) > 0;
    if (isFirstHintWaiting) {
      Game.wiggle(byId('hint-button'));
      return;
    }
    if (current.hintLevel === 0) revealHint(1);
    current.isSkipArmed = false;
    renderHintModal();
    byId('hint-modal').classList.add('visible');
  }

  function onHintNext() {
    if (byId('hint-next').disabled) return;
    if (current.hintLevel < current.room.hints.length) {
      revealHint(current.hintLevel + 1);
      renderHintModal();
    } else if (!current.isSkipArmed) {
      current.isSkipArmed = true;
      renderHintModal();
    } else {
      byId('hint-modal').classList.remove('visible');
      skipRoom();
    }
  }

  /* ---------- Démarrage ---------- */

  function findRoomById(roomId) {
    for (const adventure of Game.adventures) {
      for (const entry of listRooms(adventure)) {
        if (entry.room.id === roomId) return { adventure, entry };
      }
    }
    return null;
  }

  function boot() {
    if (isDevMode) {
      window.addEventListener('error', event => showToast('Erreur : ' + event.message, 8000));
    }
    byId('home-cat').innerHTML = Game.CAT_MARKUP;
    byId('story-cat').innerHTML = Game.CAT_MARKUP;
    byId('adventure-back').addEventListener('click', renderHome);
    const soundToggle = byId('sound-toggle');
    const paintSoundToggle = () => {
      soundToggle.textContent = Game.isMuted() ? '🔇' : '🔊';
      soundToggle.setAttribute('aria-label', Game.isMuted() ? 'Activer le son' : 'Couper le son');
    };
    soundToggle.addEventListener('click', () => {
      Game.setMuted(!Game.isMuted());
      paintSoundToggle();
      Game.playSound('select');
    });
    paintSoundToggle();
    byId('room-back').addEventListener('click', () => renderAdventure(current.adventure));
    byId('hint-button').addEventListener('click', openHints);
    byId('hint-next').addEventListener('click', onHintNext);
    byId('hint-close').addEventListener('click', () => byId('hint-modal').classList.remove('visible'));
    byId('victory-button').addEventListener('click', () => {
      byId('victory').classList.remove('visible');
      continueAfterRoom();
    });

    // En mode test (?dev), #identifiant-de-salle ouvre directement cette salle.
    const found = isDevMode ? findRoomById(location.hash.slice(1)) : null;
    if (found) {
      startRoom(found.adventure, found.entry.chapterIndex, found.entry.roomIndex);
    } else {
      renderHome();
    }
  }

  boot();
})(window.Game);
