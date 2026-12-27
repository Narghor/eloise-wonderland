'use strict';

/* Briques réutilisables par les salles : Scotty le chat, le ciel de nuit,
   le glisser-déposer, le cadenas à molettes, les capteurs du téléphone. */

(function (Game) {

  /* ---------- Scotty, le héros ---------- */

  // Scotty, scottish fold gris tigré aux yeux ambre : toutes petites oreilles pliées, tête ronde,
  // museau et menton blancs, plastron beige rayé. En tenue : chapeau à plume, cape, bottes et épée.
  // Origine : sous ses pattes. Couleurs dans FUR.
  const FUR = {
    main: '#a49e96',
    dark: '#56504a',
    face: '#cbc6bf',
    white: '#f5f3ef',
    chest: '#dcc6a6',
    legs: '#d1c0a6',
    eyes: '#f3a81f',
    eyeRing: '#b86d12',
    nose: '#c48690',
  };
  const CAT_MARKUP =
    // ombre au sol, cape et queue rayée (la queue ondule, voir .cat-tail)
    '<ellipse cx="2" cy="1.2" rx="21" ry="3.4" fill="#000" opacity="0.3"/>' +
    '<path d="M-9 -27 Q-23 -10 -19 1 L19 1 Q23 -10 9 -27 Z" fill="#b8342f" stroke="#7a1f1b" stroke-width="0.8"/>' +
    '<path d="M-6 -24 Q-15 -10 -13 0" stroke="#d6574f" stroke-width="1.4" fill="none" opacity="0.7"/>' +
    '<g class="cat-tail">' +
    '<path d="M10 -3 Q27 -3 25 -17 Q24 -23 19 -25" stroke="#3d3833" stroke-width="7.4" fill="none" stroke-linecap="round"/>' +
    '<path d="M10 -3 Q27 -3 25 -17 Q24 -23 19 -25" stroke="' + FUR.main + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
    '<path d="M10 -3 Q27 -3 25 -17 Q24 -23 19 -25" stroke="' + FUR.dark + '" stroke-width="6" fill="none" stroke-dasharray="2.5 4"/>' +
    '</g>' +
    // corps, plastron beige et ses rayures
    '<path d="M-12 -1 Q-17 -20 -7 -28 L7 -28 Q17 -20 12 -1 Z" fill="' + FUR.main + '" stroke="#3d3833" stroke-width="0.8"/>' +
    '<path d="M-7 -3 Q-8.5 -17 0 -24.5 Q8.5 -17 7 -3 Z" fill="' + FUR.chest + '"/>' +
    '<path d="M-6.4 -20 Q0 -17.4 6.4 -20 M-7.6 -15 Q0 -12.2 7.6 -15" stroke="' + FUR.dark + '" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.75"/>' +
    '<path d="M-14 -19 Q-10 -18 -8 -14 M-15 -12 Q-11 -11 -9 -7 M14 -19 Q10 -18 8 -14 M15 -12 Q11 -11 9 -7" stroke="' + FUR.dark + '" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    // pattes avant rayées
    '<rect x="-10.5" y="-15" width="7" height="9" rx="3.5" fill="' + FUR.legs + '"/>' +
    '<rect x="3.5" y="-15" width="7" height="9" rx="3.5" fill="' + FUR.legs + '"/>' +
    '<path d="M-10.3 -12 H-3.7 M-10.3 -9 H-3.7 M3.7 -12 H10.3 M3.7 -9 H10.3" stroke="' + FUR.dark + '" stroke-width="1.1" opacity="0.8"/>' +
    // épée et bottes
    '<path d="M-10 -11 L-27 3" stroke="#d8dce6" stroke-width="1.8" stroke-linecap="round"/>' +
    '<circle cx="-10" cy="-11" r="2.2" fill="#e2b955"/>' +
    '<rect x="-12" y="-7" width="10" height="8" rx="3" fill="#6b4226"/>' +
    '<rect x="2" y="-7" width="10" height="8" rx="3" fill="#6b4226"/>' +
    '<rect x="-13" y="-9" width="12" height="3" rx="1.5" fill="#8a5a34"/>' +
    '<rect x="1" y="-9" width="12" height="3" rx="1.5" fill="#8a5a34"/>' +
    // tête ronde, bas du visage plus clair, rayures du front et des joues
    '<ellipse cx="0" cy="-36.8" rx="15" ry="12.8" fill="' + FUR.main + '" stroke="#3d3833" stroke-width="0.8"/>' +
    '<ellipse cx="0" cy="-31.8" rx="10.5" ry="6" fill="' + FUR.face + '"/>' +
    '<path d="M-4.5 -48.5 L-3.2 -43.5 M0 -49.5 L0 -44 M4.5 -48.5 L3.2 -43.5 M-14.6 -38.5 L-10.6 -37.6 M-14.6 -35 L-11 -35 M14.6 -38.5 L10.6 -37.6 M14.6 -35 L11 -35" stroke="' + FUR.dark + '" stroke-width="1.4" stroke-linecap="round"/>' +
    // toutes petites oreilles pliées vers l'avant
    '<path d="M-13.6 -42 Q-14.5 -49.5 -7.5 -48.8 Q-8.8 -44.4 -13.6 -42 Z" fill="' + FUR.main + '" stroke="' + FUR.dark + '" stroke-width="0.9"/>' +
    '<path d="M13.6 -42 Q14.5 -49.5 7.5 -48.8 Q8.8 -44.4 13.6 -42 Z" fill="' + FUR.main + '" stroke="' + FUR.dark + '" stroke-width="0.9"/>' +
    // chapeau à plume
    '<g transform="rotate(-10 0 -50)">' +
    '<path d="M-6 -50 Q-5 -60 2 -60 Q9 -60 8 -50 Z" fill="#3a2a4a"/>' +
    '<rect x="-6" y="-53" width="14" height="2.6" fill="#d64541"/>' +
    '<ellipse cx="1" cy="-50" rx="13" ry="2.8" fill="#3a2a4a"/>' +
    '<path class="cat-feather" d="M7 -54 Q20 -66 27 -55 Q18 -59 8 -52 Z" fill="#f2c14e"/>' +
    '</g>' +
    // grands yeux ambre tout ronds (ils clignent, voir .cat-eyes)
    '<g class="cat-eyes">' +
    '<circle cx="-5.6" cy="-37.2" r="4.5" fill="' + FUR.eyes + '" stroke="' + FUR.eyeRing + '" stroke-width="0.7"/>' +
    '<circle cx="5.6" cy="-37.2" r="4.5" fill="' + FUR.eyes + '" stroke="' + FUR.eyeRing + '" stroke-width="0.7"/>' +
    '<circle cx="-5.6" cy="-37.2" r="2.7" fill="#111"/>' +
    '<circle cx="5.6" cy="-37.2" r="2.7" fill="#111"/>' +
    '<circle cx="-4.4" cy="-38.7" r="1.1" fill="#fff"/>' +
    '<circle cx="6.8" cy="-38.7" r="1.1" fill="#fff"/>' +
    '<circle cx="-6.6" cy="-35.9" r="0.5" fill="#fff"/>' +
    '<circle cx="4.6" cy="-35.9" r="0.5" fill="#fff"/>' +
    '</g>' +
    // museau et menton blancs, nez rose, longues moustaches
    '<ellipse cx="-2.7" cy="-31.2" rx="3.3" ry="2.5" fill="' + FUR.white + '"/>' +
    '<ellipse cx="2.7" cy="-31.2" rx="3.3" ry="2.5" fill="' + FUR.white + '"/>' +
    '<ellipse cx="0" cy="-28.4" rx="3.8" ry="2.3" fill="' + FUR.white + '"/>' +
    '<path d="M-2 -34 h4 l-2 2.3 Z" fill="' + FUR.nose + '"/>' +
    '<path d="M-5.5 -31.2 L-19.5 -33.8 M-5.5 -30.2 L-19.5 -29.4 M-5.2 -29.3 L-17.5 -25.6 M5.5 -31.2 L19.5 -33.8 M5.5 -30.2 L19.5 -29.4 M5.2 -29.3 L17.5 -25.6" stroke="#ffffff" stroke-width="0.55" stroke-linecap="round"/>';

  Game.CAT_MARKUP = CAT_MARKUP;

  // Pépite, la souris compagne de Scotty, tournée vers la gauche. Origine : sous ses pattes.
  Game.MOUSE_MARKUP =
    '<ellipse cx="1" cy="0.6" rx="11" ry="2" fill="#000" opacity="0.3"/>' +
    '<path d="M8 -3 Q18 -2 20 -10" stroke="#d99aa0" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="0" cy="-6" rx="9" ry="6" fill="#b3a594"/>' +
    '<circle cx="-8" cy="-10" r="5" fill="#b3a594"/>' +
    '<circle cx="-9" cy="-16" r="3.4" fill="#b3a594"/><circle cx="-9" cy="-16" r="2" fill="#e8b3b8"/>' +
    '<circle cx="-4.5" cy="-15" r="3" fill="#b3a594"/><circle cx="-4.5" cy="-15" r="1.7" fill="#e8b3b8"/>' +
    '<circle cx="-10.5" cy="-10.5" r="1" fill="#111"/>' +
    '<circle cx="-13" cy="-9" r="1" fill="#d98a9a"/>' +
    '<path d="M-3 -11 l3.5 -2.5 l0.5 3.5 Z M-3 -11 l-2 3 l3 0.5 Z" fill="#d64541"/>';

  Game.drawMouse = function (parent, x, y, scale) {
    const mouse = Game.svgGroup(Game.MOUSE_MARKUP, parent, 'mouse');
    mouse.dataset.scale = scale || 1;
    Game.moveCat(mouse, x, y, 0);
    return mouse;
  };

  /* ---------- Son ---------- */

  // Même volume et même sourdine que les autres jeux du site Wonderland : les deux réglages sont lus dans le
  // localStorage, sous les clés du site. Hors du site, rien n'est enregistré et le son est au niveau normal.
  const MUTE_KEY = 'casino-sound-muted';
  const VOLUME_KEY = 'sound-effects-volume';
  const C_MAJOR = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  let audioContext = null;
  let master = null;

  function readSetting(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  Game.isMuted = function () {
    return readSetting(MUTE_KEY) === '1';
  };

  Game.setMuted = function (isMuted) {
    try {
      localStorage.setItem(MUTE_KEY, isMuted ? '1' : '0');
    } catch (error) {
      // Stockage bloqué : le choix vaut pour cette visite seulement.
    }
    if (master) master.gain.value = masterLevel();
  };

  function masterLevel() {
    if (Game.isMuted()) return 0;
    const saved = Number(readSetting(VOLUME_KEY));
    const volume = readSetting(VOLUME_KEY) === null || !Number.isFinite(saved) ? 1 : Math.min(1, Math.max(0, saved));
    return 0.5 * volume;
  }

  // Le navigateur n'autorise le son qu'après un premier toucher : le son est préparé à ce moment-là.
  function prepareSound() {
    try {
      if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        master = audioContext.createGain();
        master.connect(audioContext.destination);
      }
      master.gain.value = masterLevel();
      if (audioContext.state === 'suspended') audioContext.resume();
      return audioContext;
    } catch (error) {
      return null;
    }
  }
  window.addEventListener('pointerdown', prepareSound, { once: true, capture: true });

  function note(frequency, startSeconds, durationSeconds, type, volume) {
    const context = prepareSound();
    if (!context || Game.isMuted()) return;
    const time = context.currentTime + startSeconds;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + durationSeconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(time);
    oscillator.stop(time + durationSeconds + 0.05);
  }

  // Joue une note courte (utilisé par certaines salles).
  Game.playTone = function (frequency, durationMs) {
    note(frequency, 0, durationMs / 1000, 'triangle', 0.3);
  };

  // Les sons des moments clés : objet ramassé, objet pris en main, erreur, salle réussie.
  const SOUNDS = {
    pick() {
      note(C_MAJOR[2] * 2, 0, 0.12, 'sine', 0.14);
      note(C_MAJOR[4] * 2, 0.07, 0.16, 'sine', 0.1);
    },
    select() {
      note(C_MAJOR[0] * 1.5, 0, 0.08, 'sine', 0.08);
    },
    nope() {
      note(310, 0, 0.07, 'triangle', 0.09);
      note(260, 0.06, 0.08, 'triangle', 0.07);
    },
    wrong() {
      note(220, 0, 0.12, 'triangle', 0.12);
      note(165, 0.1, 0.2, 'triangle', 0.1);
    },
    win() {
      [0, 2, 4].forEach((step, index) => note(C_MAJOR[step], index * 0.1, 0.22, 'triangle', 0.12));
      note(C_MAJOR[5], 0.3, 0.6, 'triangle', 0.12);
      note(C_MAJOR[2] * 2, 0.3, 0.6, 'sine', 0.08);
    },
  };

  Game.playSound = function (name) {
    try {
      SOUNDS[name]();
    } catch (error) {
      // Pas de son disponible : le jeu continue sans.
    }
    if (VIBRATIONS[name]) Game.vibrate(VIBRATIONS[name]);
  };

  /* ---------- Réactions visuelles (plutôt qu'un message) ---------- */

  // L'élément touché frétille, avec un petit son : « ça ne bouge pas », « pas comme ça ».
  // isSilent : sans le son, quand ce n'est pas un refus (une feuille qui frémit, un papillon qui esquive).
  // Animé par la propriété CSS translate, qui s'ajoute à la position de l'élément dans le dessin sans la remplacer.
  Game.wiggle = function (element, isSilent) {
    element.classList.remove('wiggle');
    void element.getBoundingClientRect();
    element.classList.add('wiggle');
    // Retirée à la fin : restée sur l'élément, elle empêcherait le clignotement d'un indice (.hinted).
    element.addEventListener('animationend', () => element.classList.remove('wiggle'), { once: true });
    if (!isSilent) Game.playSound('nope');
  };

  // Une petite icône (💤, ❓, ✨, ❗, ❤️…) monte et s'efface au point (x, y) du dessin, puis disparaît.
  Game.emote = function (svg, x, y, symbol) {
    const icon = Game.svgEl('text', { x: x, y: y, class: 'emote', 'text-anchor': 'middle', 'font-size': 22 }, svg);
    icon.textContent = symbol;
    setTimeout(() => icon.remove(), 1400);
    return icon;
  };

  /* ---------- Vibration ---------- */

  // Un petit coup quand on touche un élément du jeu, un plus marqué avec certains sons (durées en millisecondes).
  // Android seulement : Safari sur iPhone ne laisse pas une page faire vibrer le téléphone.
  const TOUCH_VIBRATION = 10;
  const VIBRATIONS = {
    pick: 25,
    wrong: [40, 60, 40],
    win: [30, 50, 30, 50, 80],
  };
  const TOUCHABLE = '#scene .tap, #scene .draggable, button, .slot';

  Game.vibrate = function (pattern) {
    // Le navigateur refuse (avec un avertissement) de vibrer avant le premier vrai toucher de l'écran.
    const hasBeenTouched = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    if (!hasBeenTouched) return;
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (error) {
      // Pas de vibration : le jeu continue sans.
    }
  };

  window.addEventListener('pointerdown', event => {
    const target = event.target;
    if (target.closest && target.closest(TOUCHABLE)) Game.vibrate(TOUCH_VIBRATION);
  }, { passive: true, capture: true });

  /* ---------- Écran allumé ---------- */

  // Pendant une salle ou une page d'histoire, l'écran reste allumé tant que quelqu'un joue : après trois minutes
  // sans toucher, le téléphone peut se mettre en veille ; le toucher suivant le rallume. Comme sur le site.
  const PLAYER_AWAY_MS = 3 * 60 * 1000;
  let isScreenWanted = false;
  let wakeLock = null;
  let isAskingWakeLock = false;
  let lastTouch = 0;
  let awayTimer = null;

  Game.keepScreenOn = function (isOn) {
    isScreenWanted = isOn;
    if (isOn) onPlayerTouch();
    else releaseWakeLock();
  };

  function onPlayerTouch() {
    lastTouch = Date.now();
    if (!isScreenWanted) return;
    clearTimeout(awayTimer);
    awayTimer = setTimeout(releaseWakeLock, PLAYER_AWAY_MS);
    takeWakeLock();
  }

  async function takeWakeLock() {
    if (!isScreenWanted || wakeLock || isAskingWakeLock || document.hidden || !('wakeLock' in navigator)) return;
    isAskingWakeLock = true;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch (error) {
      // Refusé (économie d'énergie) : le téléphone se met en veille comme d'habitude.
    } finally {
      isAskingWakeLock = false;
    }
  }

  function releaseWakeLock() {
    clearTimeout(awayTimer);
    if (wakeLock) wakeLock.release();
    wakeLock = null;
  }

  window.addEventListener('pointerdown', onPlayerTouch, { passive: true, capture: true });
  window.addEventListener('keydown', onPlayerTouch, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => {
    const isPlayerHere = Date.now() - lastTouch < PLAYER_AWAY_MS;
    if (!document.hidden && isScreenWanted && isPlayerHere) takeWakeLock();
  });

  // Ajoute Scotty dans le dessin. Le déplacer : Game.moveCat(cat, x, y, durée).
  Game.drawCat = function (parent, x, y, scale) {
    const cat = Game.svgGroup(CAT_MARKUP, parent, 'cat');
    cat.dataset.scale = scale || 1;
    Game.moveCat(cat, x, y, 0);
    return cat;
  };

  Game.moveCat = function (cat, x, y, durationMs) {
    Game.place(cat, x, y, durationMs, 'scale(' + cat.dataset.scale + ')');
  };

  /* ---------- Ciel de nuit ---------- */

  Game.drawSky = function (svg, options) {
    const settings = options || {};
    const random = Game.createRandom(settings.seed || 7);
    const width = settings.width || 300;
    const height = settings.height || 360;
    // Le ciel déborde largement du cadre pour remplir l'écran au-dessus du décor.
    let markup = '<rect x="-300" y="-600" width="' + (width + 600) + '" height="' + (height + 600) + '" fill="url(#sky)"/>';
    // Les étoiles montent bien au-dessus du cadre : sur un téléphone en hauteur, on voit le haut du ciel.
    for (let i = 0; i < (settings.starCount || 26) * 2; i += 1) {
      const x = (random() * (width + 120) - 60).toFixed(1);
      const y = (random() * (height * 0.55 + 320) - 320).toFixed(1);
      const radius = (0.5 + random() * 1.1).toFixed(2);
      const twinkle = i % 3 === 0 ? ' class="twinkle' + (i % 2 ? ' slow' : '') + '"' : '';
      markup += '<circle' + twinkle + ' cx="' + x + '" cy="' + y + '" r="' + radius + '" fill="#fff" opacity="' + (0.4 + random() * 0.5).toFixed(2) + '"/>';
    }
    // Deux voiles de nuages très pâles, haut dans le ciel.
    markup += '<g opacity="0.18" fill="#8a8fc0"><ellipse cx="' + (width * 0.25) + '" cy="-150" rx="70" ry="9"/><ellipse cx="' + (width * 0.3) + '" cy="-158" rx="40" ry="8"/>' +
      '<ellipse cx="' + (width * 0.8) + '" cy="-60" rx="60" ry="7"/><ellipse cx="' + (width * 0.75) + '" cy="-66" rx="30" ry="6"/></g>';
    if (settings.moonX !== undefined) {
      markup +=
        '<circle cx="' + settings.moonX + '" cy="' + settings.moonY + '" r="42" fill="url(#moon-glow)"/>' +
        '<circle cx="' + settings.moonX + '" cy="' + settings.moonY + '" r="17" fill="#f5eed2"/>' +
        '<circle cx="' + (settings.moonX - 5) + '" cy="' + (settings.moonY - 4) + '" r="3" fill="#e4dbb9"/>' +
        '<circle cx="' + (settings.moonX + 6) + '" cy="' + (settings.moonY + 5) + '" r="2" fill="#e4dbb9"/>';
    }
    return Game.svgGroup(markup, svg);
  };

  Game.CLOUD_MARKUP =
    '<g fill="#5b5f86">' +
    '<ellipse cx="0" cy="6" rx="38" ry="14"/>' +
    '<circle cx="-14" cy="-2" r="15"/><circle cx="8" cy="-8" r="19"/><circle cx="26" cy="2" r="12"/>' +
    '</g>' +
    '<g fill="#6d719b"><circle cx="4" cy="-12" r="11"/><circle cx="-16" cy="-5" r="8"/></g>';

  /* ---------- Glisser-déposer dans un dessin SVG ---------- */

  // Garde le doigt « accroché » à l'élément pendant le glissé, même s'il en sort.
  Game.capturePointer = function (element, event) {
    try {
      element.setPointerCapture(event.pointerId);
    } catch (error) {
      // Événement simulé ou doigt déjà relâché : sans importance.
    }
  };

  Game.toSvgPoint = function (svg, event) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };

  // options.onDrop(point) : renvoie true pour laisser l'objet là où il est lâché,
  // false pour le renvoyer à sa place. options.onTap() : appelé sur un simple toucher.
  Game.makeDraggable = function (svg, element, options) {
    let start = null;
    let offset = { x: 0, y: 0 };
    let hasMoved = false;
    element.classList.add('draggable');

    function apply(durationMs) {
      element.style.transition = durationMs ? 'transform ' + durationMs + 'ms ease-out' : 'none';
      element.style.transform = 'translate(' + offset.x + 'px, ' + offset.y + 'px)';
    }

    element.addEventListener('pointerdown', event => {
      if (options.canDrag && !options.canDrag()) return;
      event.preventDefault();
      Game.capturePointer(element, event);
      const point = Game.toSvgPoint(svg, event);
      start = { x: point.x - offset.x, y: point.y - offset.y };
      hasMoved = false;
      apply(0);
    });
    element.addEventListener('pointermove', event => {
      if (start === null) return;
      const point = Game.toSvgPoint(svg, event);
      const next = { x: point.x - start.x, y: point.y - start.y };
      if (Math.abs(next.x - offset.x) + Math.abs(next.y - offset.y) > 0.5) {
        hasMoved = true;
      }
      offset = next;
      apply(0);
    });
    function release(event) {
      if (start === null) return;
      start = null;
      if (!hasMoved) {
        if (options.onTap) options.onTap();
        return;
      }
      const point = Game.toSvgPoint(svg, event);
      const isKept = options.onDrop ? options.onDrop(point, offset) : true;
      if (!isKept) {
        offset = { x: 0, y: 0 };
        apply(300);
      }
    }
    element.addEventListener('pointerup', release);
    element.addEventListener('pointercancel', release);

    return {
      offset() {
        return { x: offset.x, y: offset.y };
      },
      // Replace l'objet (par exemple pour le caler pile sous un robinet).
      setOffset(x, y, durationMs) {
        offset = { x, y };
        apply(durationMs || 0);
      },
    };
  };

  /* ---------- Cadenas à molettes ---------- */

  // onSubmit reçoit le code tapé et renvoie true s'il est bon.
  Game.createWheelLock = function (container, digitCount, onSubmit) {
    const lockElement = Game.el('div', 'lock');
    const wheelsElement = Game.el('div', 'wheels');
    const values = new Array(digitCount).fill(0);
    const isLocked = new Array(digitCount).fill(false);
    const wheels = [];

    for (let position = 0; position < digitCount; position += 1) {
      const wheel = Game.el('div', 'wheel');
      const up = Game.el('button', 'arrow', '▲');
      const digit = Game.el('button', 'digit', '0');
      const down = Game.el('button', 'arrow', '▼');
      up.setAttribute('aria-label', 'Chiffre suivant');
      down.setAttribute('aria-label', 'Chiffre précédent');
      up.addEventListener('click', () => turn(position, 1));
      digit.addEventListener('click', () => turn(position, 1));
      down.addEventListener('click', () => turn(position, -1));
      wheel.append(up, digit, down);
      wheels.push({ wheel, digit });
      wheelsElement.appendChild(wheel);
    }

    const openButton = Game.el('button', 'button', 'Ouvrir');
    openButton.addEventListener('click', () => {
      const isRight = onSubmit(values.join(''));
      if (!isRight) {
        Game.playSound('wrong');
        lockElement.classList.remove('shake');
        void lockElement.offsetWidth;
        lockElement.classList.add('shake');
      }
    });
    lockElement.append(wheelsElement, openButton);
    container.appendChild(lockElement);

    function turn(position, step) {
      if (isLocked[position]) return;
      values[position] = (values[position] + step + 10) % 10;
      wheels[position].digit.textContent = values[position];
    }

    return {
      reveal(position, digit) {
        values[position] = digit;
        isLocked[position] = true;
        wheels[position].digit.textContent = digit;
        wheels[position].wheel.classList.add('revealed');
      },
    };
  };

  /* ---------- Capteurs du téléphone ---------- */

  // Sur iPhone, l'accès à l'inclinaison et aux secousses doit être demandé par un bouton.
  // Partout, il faut une page en HTTPS (GitHub Pages convient).
  let isAccessGranted = false;

  Game.sensors = {
    needsPermission() {
      if (isAccessGranted) return false;
      const hasOrientationPrompt = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
      const hasMotionPrompt = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
      return hasOrientationPrompt || hasMotionPrompt;
    },
    // À appeler directement dans un clic.
    async requestAccess() {
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          const answer = await DeviceOrientationEvent.requestPermission();
          if (answer !== 'granted') return false;
        }
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          const answer = await DeviceMotionEvent.requestPermission();
          if (answer !== 'granted') return false;
        }
        isAccessGranted = true;
        return true;
      } catch (error) {
        return false;
      }
    },
  };

  // Bouton « Activer les capteurs », affiché seulement quand le téléphone le demande.
  Game.addSensorButton = function (container, toast) {
    if (!Game.sensors.needsPermission()) return;
    const button = Game.el('button', 'button small', 'Activer les capteurs du téléphone');
    button.addEventListener('click', async () => {
      const isGranted = await Game.sensors.requestAccess();
      if (isGranted) {
        button.remove();
        toast('Capteurs activés !');
      } else {
        toast('Capteurs refusés : utilise la solution tactile.');
      }
    });
    container.prepend(button);
  };
})(window.Game);
