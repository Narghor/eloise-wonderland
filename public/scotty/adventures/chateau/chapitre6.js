'use strict';

/* Aventure 1, chapitre 6 : la salle d'armes.
   Même format de salle que chapitre1.js. Boulon, petite armure d'écuyer rouillée, devient l'allié de Scotty.
   Nouveauté du chapitre : la lumière renvoyée par les boucliers polis.
   Aussi : le vent sur les carreaux d'arbalète, une horloge à régler sur l'heure du vrai monde,
   les armures qui tombent comme des dominos, le jonglage, les lances entre les boucliers,
   le trébuchet miniature, les engrenages, et un vrai duel à l'épée contre Sire Cliquetis. */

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

  // Glisser du doigt sur la scène : appelle onMove('haut' | 'bas' | 'gauche' | 'droite').
  function listenSwipes(svg, onMove) {
    let swipeStart = null;
    svg.addEventListener('pointerdown', event => {
      swipeStart = { x: event.clientX, y: event.clientY };
    });
    svg.addEventListener('pointerup', event => {
      if (swipeStart === null) return;
      const dx = event.clientX - swipeStart.x;
      const dy = event.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) onMove(dx > 0 ? 'droite' : 'gauche');
      else onMove(dy > 0 ? 'bas' : 'haut');
    });
  }

  /* ---------- Objets du sac ---------- */

  // La burette, dessinée avec une goutte de la couleur de ce qu'elle contient (aucune goutte : vide).
  function oilCanIcon(dropColor) {
    let drop = '';
    if (dropColor !== '') drop = `<path d="M37 15 q-2.6 4 0 5.4 q2.6 -1.4 0 -5.4 Z" fill="${dropColor}"/>`;
    return '<svg viewBox="0 0 40 40"><path d="M10 34 h18 l-2 -16 h-14 Z" fill="#b8862e"/><path d="M14 18 q5 -6 10 0" fill="#8a6420"/><path d="M26 22 L37 10" stroke="#8a6420" stroke-width="3" stroke-linecap="round"/><path d="M10 26 q-6 0 -6 -5 q0 -4 5 -4" stroke="#8a6420" stroke-width="2.5" fill="none"/>' + drop + '</svg>';
  }

  Game.addItems('chateau', {
    burette: { name: 'Burette vide', icon: oilCanIcon('') },
    'burette-huile': { name: 'Burette pleine d’huile', icon: oilCanIcon('#f2c14e') },
    'burette-eau': { name: 'Burette pleine d’eau', icon: oilCanIcon('#7fc8ff') },
    aiguille: {
      name: 'Grande aiguille de l’horloge',
      icon: '<svg viewBox="0 0 40 40"><path d="M6 22 L34 20 L6 18 Z" fill="#2a2a33"/><circle cx="34" cy="20" r="3" fill="#2a2a33"/><circle cx="8" cy="20" r="2.4" fill="#d9b45a"/></svg>',
    },
  });

  /* ---------- Décor partagé de la salle d'armes ---------- */

  const ARMOURY_DEFS = `
    <defs>
      <radialGradient id="c6-torch-glow">
        <stop offset="0" stop-color="#ffb04a" stop-opacity="0.5"/>
        <stop offset="0.45" stop-color="#ff8a2a" stop-opacity="0.15"/>
        <stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="c6-glass-glow">
        <stop offset="0" stop-color="#9ab8ff" stop-opacity="0.35"/>
        <stop offset="1" stop-color="#9ab8ff" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="c6-steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#5d6274"/>
        <stop offset="0.38" stop-color="#d9dde8"/>
        <stop offset="0.6" stop-color="#9aa0b4"/>
        <stop offset="1" stop-color="#4a4e5e"/>
      </linearGradient>
      <linearGradient id="c6-rust" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#6b5a4e"/>
        <stop offset="0.4" stop-color="#b9b0a2"/>
        <stop offset="1" stop-color="#5a4c42"/>
      </linearGradient>
      <linearGradient id="c6-brass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f0cf7e"/>
        <stop offset="1" stop-color="#a27a32"/>
      </linearGradient>
      <linearGradient id="c6-vault" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#07080e" stop-opacity="0.96"/>
        <stop offset="1" stop-color="#07080e" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="c6-carpet" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7a1f24"/>
        <stop offset="1" stop-color="#4e1216"/>
      </linearGradient>
      <pattern id="c6-floor" width="48" height="24" patternUnits="userSpaceOnUse">
        <rect width="48" height="24" fill="#2a2320"/>
        <rect x="1" y="1" width="22" height="10" rx="1.5" fill="#4a3f38"/>
        <rect x="25" y="1" width="22" height="10" rx="1.5" fill="#443a33"/>
        <rect x="-11" y="13" width="22" height="10" rx="1.5" fill="#463b34"/>
        <rect x="13" y="13" width="22" height="10" rx="1.5" fill="#4d423a"/>
        <rect x="37" y="13" width="22" height="10" rx="1.5" fill="#463b34"/>
        <path d="M2 1.8 H22 M26 1.8 H46 M14 13.8 H34" stroke="#6a5c50" stroke-width="0.8" opacity="0.7"/>
      </pattern>
    </defs>`;

  // Le blason du Baron Ronchon : une lune endormie en bonnet de nuit.
  function baronEmblemMarkup(x, y, size) {
    const s = size / 10;
    return `<g transform="translate(${x} ${y}) scale(${s})">
      <path d="M2 -7 A7.5 7.5 0 1 0 2 7 A5.6 5.6 0 1 1 2 -7 Z" fill="#f2d675"/>
      <path d="M-3 -6.5 Q1 -12 7 -9.5 L9 -6 Q4 -8 -1 -5 Z" fill="#3a4f8a"/>
      <circle cx="9.6" cy="-5.4" r="1.4" fill="#fff"/>
      <path d="M-4.6 -0.6 q1.2 1 2.4 0" stroke="#7a5a20" stroke-width="0.7" fill="none"/>
    </g>`;
  }

  // Bannière suspendue (x = milieu, top = haut de la hampe).
  function bannerMarkup(x, top, length, color) {
    const half = 15;
    return `
      <path d="M${x - half - 4} ${top} H${x + half + 4}" stroke="#7a5a2a" stroke-width="3" stroke-linecap="round"/>
      <circle cx="${x - half - 5}" cy="${top}" r="2.4" fill="#d9b45a"/><circle cx="${x + half + 5}" cy="${top}" r="2.4" fill="#d9b45a"/>
      <g class="c6-banner">
        <path d="M${x - half} ${top + 2} H${x + half} V${top + length} L${x} ${top + length - 10} L${x - half} ${top + length} Z" fill="${color}"/>
        <path d="M${x - half} ${top + 2} H${x + half} V${top + length} L${x} ${top + length - 10} L${x - half} ${top + length} Z" fill="none" stroke="#d9b45a" stroke-width="1.4"/>
        <path d="M${x - half + 4} ${top + 2} V${top + length - 6}" stroke="#fff" stroke-width="2" opacity="0.12"/>
        ${baronEmblemMarkup(x, top + length * 0.42, 9)}
      </g>`;
  }

  // Torche murale allumée et son halo.
  function torchMarkup(x, y) {
    return `<circle class="glow-pulse" cx="${x}" cy="${y - 10}" r="80" fill="url(#c6-torch-glow)"/>
      <path d="M${x - 8} ${y + 12} h16 l-3 6 h-10 Z" fill="#3a3e4e"/>
      <path d="M${x - 4} ${y - 2} L${x - 2} ${y + 16} H${x + 2} L${x + 4} ${y - 2} Z" fill="#6b4226"/>
      <path d="M${x - 6} ${y - 5} h12 l-2 5 h-8 Z" fill="#4a4f62"/>
      <g class="flicker">
        <path d="M${x} ${y - 25} Q${x + 9} ${y - 12} ${x + 4} ${y - 5} Q${x} ${y - 2} ${x - 4} ${y - 5} Q${x - 9} ${y - 12} ${x} ${y - 25} Z" fill="#ff8f2a"/>
        <path d="M${x} ${y - 16} Q${x + 4} ${y - 9} ${x} ${y - 6} Q${x - 4} ${y - 9} ${x} ${y - 16} Z" fill="#ffe27a"/>
      </g>`;
  }

  // Deux épées croisées derrière un écu, accrochées au mur.
  function swordRackMarkup(x, y) {
    return `
      <path d="M${x - 26} ${y + 26} L${x + 22} ${y - 22}" stroke="#c9cfdc" stroke-width="3" stroke-linecap="round"/>
      <path d="M${x + 26} ${y + 26} L${x - 22} ${y - 22}" stroke="#c9cfdc" stroke-width="3" stroke-linecap="round"/>
      <path d="M${x - 19} ${y + 13} l-8 8 M${x + 19} ${y + 13} l8 8" stroke="#8a6a2a" stroke-width="4" stroke-linecap="round"/>
      <path d="M${x - 24} ${y + 16} l6 6 M${x + 24} ${y + 16} l-6 6" stroke="#d9b45a" stroke-width="2.4"/>
      <path d="M${x - 14} ${y - 12} H${x + 14} V${y + 4} Q${x + 14} ${y + 18} ${x} ${y + 24} Q${x - 14} ${y + 18} ${x - 14} ${y + 4} Z" fill="#2f4a7a" stroke="#d9b45a" stroke-width="1.6"/>
      <path d="M${x} ${y - 12} V${y + 24} M${x - 14} ${y + 2} H${x + 14}" stroke="#d9b45a" stroke-width="1" opacity="0.6"/>
      ${baronEmblemMarkup(x, y + 3, 6)}`;
  }

  // Rosace de vitrail au clair de lune, haut sur le mur.
  function roseWindowMarkup(x, y, radius) {
    const colors = ['#3b5fa8', '#a83b4a', '#d9b45a', '#3f8a5a', '#7a4aa8', '#3b8aa8', '#a8683b', '#5a7ad9'];
    let markup = `<circle cx="${x}" cy="${y}" r="${radius * 2.4}" fill="url(#c6-glass-glow)" class="glow-pulse"/>
      <circle cx="${x}" cy="${y}" r="${radius + 6}" fill="#3a3530"/>
      <circle cx="${x}" cy="${y}" r="${radius + 6}" fill="none" stroke="#6a625a" stroke-width="2"/>`;
    for (let i = 0; i < 8; i += 1) {
      const a1 = i / 8 * Math.PI * 2;
      const a2 = (i + 1) / 8 * Math.PI * 2;
      const x1 = (x + Math.cos(a1) * radius).toFixed(1);
      const y1 = (y + Math.sin(a1) * radius).toFixed(1);
      const x2 = (x + Math.cos(a2) * radius).toFixed(1);
      const y2 = (y + Math.sin(a2) * radius).toFixed(1);
      markup += `<path d="M${x} ${y} L${x1} ${y1} A${radius} ${radius} 0 0 1 ${x2} ${y2} Z" fill="${colors[i]}" opacity="0.85"/>`;
    }
    markup += `<circle cx="${x}" cy="${y}" r="${radius * 0.36}" fill="#f2d675" opacity="0.9"/>`;
    for (let i = 0; i < 8; i += 1) {
      const angle = i / 8 * Math.PI * 2;
      markup += `<path d="M${x} ${y} L${(x + Math.cos(angle) * radius).toFixed(1)} ${(y + Math.sin(angle) * radius).toFixed(1)}" stroke="#2a2622" stroke-width="2"/>`;
    }
    markup += `<circle cx="${x}" cy="${y}" r="${radius * 0.36}" fill="none" stroke="#2a2622" stroke-width="2"/>
      <circle cx="${x}" cy="${y}" r="${radius * 0.7}" fill="none" stroke="#2a2622" stroke-width="1.4"/>`;
    return markup;
  }

  // Voûtes de pierre en haut de la salle, visibles sur les écrans hauts.
  function vaultMarkup() {
    let markup = '';
    for (let x = -300; x < 600; x += 150) {
      markup += `<path d="M${x} 10 Q${x + 75} -150 ${x + 150} 10" stroke="#5a544c" stroke-width="9" fill="none"/>
        <path d="M${x} 10 Q${x + 75} -150 ${x + 150} 10" stroke="#7a7268" stroke-width="2" fill="none" transform="translate(0 -4)"/>
        <rect x="${x - 9}" y="-60" width="18" height="80" fill="#4a453f"/>
        <rect x="${x - 9}" y="-60" width="4" height="80" fill="#6a645c"/>
        <rect x="${x - 13}" y="16" width="26" height="8" fill="#5a544c"/>`;
    }
    return markup;
  }

  // Une armure debout (origine : sous les pieds, environ 78 de haut à l'échelle 1).
  // options : plume (couleur), weapon ('lance' | 'epee' | aucun), steel (dégradé de l'acier).
  function armourMarkup(options) {
    const settings = options || {};
    const steel = settings.steel || 'url(#c6-steel)';
    const plume = settings.plume || '#b8342f';
    let weapon = '';
    if (settings.weapon === 'lance') {
      weapon = `<path d="M17 2 V-92" stroke="#7a5a2a" stroke-width="2.6"/><path d="M17 -92 l-4 -4 l4 -12 l4 12 Z" fill="#c9cfdc"/><path d="M12 -86 h10 l-5 9 Z" fill="${plume}"/>`;
    } else if (settings.weapon === 'epee') {
      weapon = `<path d="M15 -30 V8" stroke="#d8dce6" stroke-width="2.4"/><path d="M10 -30 h10" stroke="#8a6a2a" stroke-width="2.6"/><circle cx="15" cy="-33" r="2" fill="#d9b45a"/>`;
    }
    return `
      <ellipse cx="0" cy="1" rx="17" ry="3" fill="#000" opacity="0.3"/>
      ${weapon}
      <path d="M-9 -2 h7 v-26 h-6 Z M2 -2 h7 l-1 -26 h-6 Z" fill="${steel}" stroke="#2c2f3a" stroke-width="0.8"/>
      <path d="M-12 1 q0 -5 5 -5 h6 v5 Z M12 1 q0 -5 -5 -5 h-6 v5 Z" fill="#4a4e5e"/>
      <circle cx="-5" cy="-16" r="2.4" fill="${steel}" stroke="#2c2f3a" stroke-width="0.6"/><circle cx="5" cy="-16" r="2.4" fill="${steel}" stroke="#2c2f3a" stroke-width="0.6"/>
      <path d="M-11 -27 h22 l-2 9 h-18 Z" fill="${steel}" stroke="#2c2f3a" stroke-width="0.8"/>
      <path d="M-12 -52 Q-14 -32 -10 -27 H10 Q14 -32 12 -52 Q0 -57 -12 -52 Z" fill="${steel}" stroke="#2c2f3a" stroke-width="0.8"/>
      <path d="M-6 -50 Q-7 -38 -4 -30" stroke="#fff" stroke-width="2" opacity="0.35" fill="none"/>
      <path d="M0 -54 V-29" stroke="#2c2f3a" stroke-width="0.6" opacity="0.6"/>
      <ellipse cx="-14" cy="-50" rx="6" ry="5" fill="${steel}" stroke="#2c2f3a" stroke-width="0.8"/>
      <ellipse cx="14" cy="-50" rx="6" ry="5" fill="${steel}" stroke="#2c2f3a" stroke-width="0.8"/>
      <path d="M-18 -47 l-1 18 h6 l1 -17 Z M18 -47 l1 18 h-6 l-1 -17 Z" fill="${steel}" stroke="#2c2f3a" stroke-width="0.7"/>
      <rect x="-20" y="-30" width="7" height="6" rx="2" fill="#4a4e5e"/><rect x="13" y="-30" width="7" height="6" rx="2" fill="#4a4e5e"/>
      <path d="M-9 -56 Q-10 -74 0 -75 Q10 -74 9 -56 Z" fill="${steel}" stroke="#2c2f3a" stroke-width="0.8"/>
      <path d="M-8 -64 H8" stroke="#16181f" stroke-width="2.4"/>
      <path d="M-6 -60 h12 M-6 -58 h12" stroke="#2c2f3a" stroke-width="0.6" opacity="0.7"/>
      <path d="M0 -75 Q8 -86 15 -80 Q8 -82 2 -74 Z" fill="${plume}"/>`;
  }

  // Boulon, la petite armure d'écuyer, un peu rouillée (origine : sous les pieds, 46 de haut).
  const BOULON_MARKUP = `
    <ellipse cx="0" cy="1" rx="12" ry="2.4" fill="#000" opacity="0.3"/>
    <g class="c6-boulon-legs">
      <path d="M-7 -1 h5 v-12 h-5 Z M2 -1 h5 v-12 h-5 Z" fill="url(#c6-rust)" stroke="#3a2f28" stroke-width="0.7"/>
      <circle class="c6-knee" cx="-4.5" cy="-8" r="2.3" fill="#8a5a3a" stroke="#3a2f28" stroke-width="0.6"/>
      <circle class="c6-knee" cx="4.5" cy="-8" r="2.3" fill="#8a5a3a" stroke="#3a2f28" stroke-width="0.6"/>
      <path d="M-9 1 q0 -4 4 -4 h4 v4 Z M9 1 q0 -4 -4 -4 h-4 v4 Z" fill="#5a4c42"/>
    </g>
    <path d="M-9 -27 Q-11 -16 -8 -12 H8 Q11 -16 9 -27 Q0 -30 -9 -27 Z" fill="url(#c6-rust)" stroke="#3a2f28" stroke-width="0.7"/>
    <circle cx="-4" cy="-21" r="1.6" fill="#a8683b" opacity="0.8"/><circle cx="5" cy="-17" r="1.2" fill="#a8683b" opacity="0.8"/>
    <path d="M-3.5 -26 Q-4.5 -19 -2.5 -14" stroke="#fff" stroke-width="1.4" opacity="0.3" fill="none"/>
    <ellipse cx="-10.5" cy="-25" rx="4" ry="3.4" fill="url(#c6-rust)" stroke="#3a2f28" stroke-width="0.6"/>
    <ellipse cx="10.5" cy="-25" rx="4" ry="3.4" fill="url(#c6-rust)" stroke="#3a2f28" stroke-width="0.6"/>
    <path d="M-13 -23 l-1 9 h4 l1 -9 Z M13 -23 l1 9 h-4 l-1 -9 Z" fill="url(#c6-rust)" stroke="#3a2f28" stroke-width="0.6"/>
    <path d="M-10.5 -29 Q-12 -46 0 -47 Q12 -46 10.5 -29 Z" fill="url(#c6-rust)" stroke="#3a2f28" stroke-width="0.8"/>
    <rect x="-8" y="-41" width="16" height="6" rx="3" fill="#15171e"/>
    <circle cx="-3.6" cy="-38" r="2" fill="#ffe27a"/><circle cx="3.6" cy="-38" r="2" fill="#ffe27a"/>
    <circle cx="-3.1" cy="-38.6" r="0.7" fill="#fff"/><circle cx="4.1" cy="-38.6" r="0.7" fill="#fff"/>
    <circle cx="6" cy="-32" r="1.6" fill="#a8683b" opacity="0.8"/>
    <path d="M0 -47 Q5 -56 10 -52 Q5 -53 1 -46 Z" fill="#d64541"/>`;

  // Lumignon la luciole (même dessin qu'aux chapitres 4 et 5). Origine : sous son ventre.
  const LUMIGNON_MARKUP = `
    <defs>
      <radialGradient id="c6-lumignon-glow">
        <stop offset="0" stop-color="#fff7a0" stop-opacity="0.85"/>
        <stop offset="1" stop-color="#fff7a0" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g class="c6-hover">
      <circle class="glow-pulse" cx="0" cy="-8" r="15" fill="url(#c6-lumignon-glow)"/>
      <ellipse class="c6-wing" cx="-4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(-28 -4.5 -12)"/>
      <ellipse class="c6-wing" cx="4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(28 4.5 -12)"/>
      <ellipse cx="0" cy="-6.5" rx="3.2" ry="4.6" fill="#f4e04d"/>
      <path d="M-2.6 -5 H2.6 M-2.4 -3 H2.4" stroke="#c9b23a" stroke-width="0.6"/>
      <circle cx="0" cy="-12.4" r="2.5" fill="#5a4a2a"/>
      <path d="M-1 -14.4 Q-3 -18 -5 -18.6 M1 -14.4 Q3 -18 5 -18.6" stroke="#5a4a2a" stroke-width="0.7" fill="none"/>
      <circle cx="-0.9" cy="-12.8" r="0.55" fill="#fff"/>
      <circle cx="0.9" cy="-12.8" r="0.55" fill="#fff"/>
    </g>`;

  // Place un dessin (origine sous ses pieds) à une position et une taille données.
  // Le dessin est enveloppé dans .c6-body pour pouvoir l'animer sans gêner sa position.
  function drawFigure(parent, markup, x, y, scale, className) {
    const figure = svgGroup('<g class="c6-body">' + markup + '</g>', parent, className || 'figure');
    figure.dataset.scale = scale;
    Game.moveCat(figure, x, y, 0);
    return figure;
  }

  function drawLumignon(parent, x, y, scale) {
    return drawFigure(parent, LUMIGNON_MARKUP, x, y, scale, 'lumignon');
  }

  function drawBoulon(parent, x, y, scale) {
    return drawFigure(parent, BOULON_MARKUP, x, y, scale, 'figure c6-boulon');
  }

  // Fond de la salle d'armes : murs de pierre, voûtes, rosace, bannières, torches, rangées d'armures sur les côtés.
  // options : floorY, banners ([{ x, color }]), torches ([{ x, y }]), racks ([{ x, y }]), rose (true par défaut), carpet.
  function drawArmoury(svg, options) {
    const settings = options || {};
    const floorY = settings.floorY || 300;
    let markup = ARMOURY_DEFS + `
      <rect x="-300" y="-600" width="900" height="${600 + floorY}" fill="url(#stones)"/>
      <rect x="-300" y="-600" width="900" height="${600 + floorY}" fill="#2a1a10" opacity="0.32"/>
      <rect x="-300" y="-600" width="900" height="470" fill="#07080e"/>
      <rect x="-300" y="-131" width="900" height="150" fill="url(#c6-vault)"/>
      ${vaultMarkup()}`;
    if (settings.rose !== false) markup += roseWindowMarkup(150, -64, 26);
    for (const rack of settings.racks || []) markup += swordRackMarkup(rack.x, rack.y);
    for (const banner of settings.banners || []) markup += bannerMarkup(banner.x, banner.top || 26, banner.length || 66, banner.color);
    for (const torch of settings.torches || []) markup += torchMarkup(torch.x, torch.y);
    // Rangées d'armures au-delà du cadre (vues sur les écrans larges).
    let sideArmours = '';
    for (const x of [-40, -84, -128, -172, 340, 384, 428, 472]) {
      sideArmours += `<g transform="translate(${x} ${floorY}) scale(0.95)">${armourMarkup({ weapon: 'lance', plume: x < 0 ? '#b8342f' : '#3b5fa8' })}</g>`;
    }
    markup += sideArmours + `
      <rect x="-300" y="${floorY}" width="900" height="400" fill="url(#c6-floor)"/>
      <rect x="-300" y="${floorY - 3}" width="900" height="6" fill="#1a1512"/>
      <rect x="-300" y="${floorY - 3}" width="900" height="1.5" fill="#6a5c50"/>
      <rect x="-300" y="${floorY + 3}" width="900" height="16" fill="#000" opacity="0.25"/>`;
    if (settings.carpet) {
      markup += `<path d="M90 ${floorY + 2} H210 L240 ${floorY + 80} H60 Z" fill="url(#c6-carpet)"/>
        <path d="M96 ${floorY + 6} H204 L232 ${floorY + 80} M96 ${floorY + 6} L68 ${floorY + 80}" stroke="#d9b45a" stroke-width="1.4" fill="none" opacity="0.7"/>`;
    }
    svgGroup(markup, svg);
  }

  /* ------------------------------------------------------------------
     Salle 1 : les genoux de Boulon (astuce, facile)
     ------------------------------------------------------------------ */

  const boulonRoom = {
    id: 'c6-boulon',
    goal: 'Huile les genoux rouillés de Boulon. Touche les objets pour fouiller ; pour te servir d’un objet du sac, choisis-le puis touche sa cible.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Il faut d’abord une burette : un heaume peut cacher quelque chose sous sa visière. Elle est vide ; dans cette salle, un seul objet contient de l’huile, et il brûle.',
      'Relève la visière du heaume sur le guéridon et prends la burette. Choisis-la dans le sac, touche la lampe à huile pour la remplir (pas le seau d’eau), puis touche Boulon.',
    ],
    victory: 'Boulon plie un genou, puis l’autre, puis esquisse une petite gigue. « Écuyer Boulon, à votre service ! Je connais la salle d’armes comme ma poche… enfin, je n’ai pas de poche. »',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        banners: [{ x: 40, color: '#7a1f24' }, { x: 260, color: '#24407a' }],
        torches: [{ x: 98, y: 120 }, { x: 202, y: 120 }],
        racks: [{ x: 150, y: 96 }],
      });
      svgGroup(`
        <g transform="translate(206 298) scale(0.95)">${armourMarkup({ weapon: 'lance' })}</g>
        <g transform="translate(244 298) scale(0.95)">${armourMarkup({ weapon: 'epee', plume: '#3b5fa8' })}</g>
        <g transform="translate(282 298) scale(0.95)">${armourMarkup({ weapon: 'lance', plume: '#d9b45a' })}</g>
        <rect x="222" y="158" width="64" height="7" fill="#6b4226"/><rect x="222" y="158" width="64" height="1.6" fill="#9a6a3c"/>
        <path d="M228 165 l6 10 M280 165 l-6 10" stroke="#4a2e1a" stroke-width="3"/>
        <path d="M34 300 V262 M76 300 V262" stroke="#4a2e1a" stroke-width="4"/>
        <ellipse cx="55" cy="260" rx="30" ry="6" fill="#7a5230"/><ellipse cx="55" cy="258" rx="30" ry="5" fill="#8a5c34"/>`, svg);
      const lamp = svgGroup(`
        <rect x="232" y="126" width="54" height="32" fill="transparent"/>
        <path d="M238 158 q2 -10 10 -10 h10 q8 0 10 10 Z" fill="#c9a24a"/>
        <path d="M268 150 l10 -6" stroke="#c9a24a" stroke-width="3" stroke-linecap="round"/>
        <g class="flicker"><path d="M279 143 q3 -7 0 -11 q-3 4 0 11 Z" fill="#ffb04a"/></g>`, svg);
      const bucket = svgGroup(`
        <path d="M150 300 l-4 -22 h28 l-4 22 Z" fill="#6b4a2a" stroke="#3a2614" stroke-width="1"/>
        <path d="M147 286 h26 M146 280 h28" stroke="#3a3e4e" stroke-width="2"/>
        <ellipse cx="160" cy="278" rx="14" ry="3.4" fill="#3f7fb6"/>
        <ellipse class="ripple" cx="160" cy="278" rx="8" ry="1.6" fill="none" stroke="#bfe8ff" stroke-width="0.8"/>
        <path d="M146 278 Q160 262 174 278" stroke="#3a3e4e" stroke-width="1.4" fill="none"/>`, svg);
      // Le heaume sur le guéridon, avec sa visière qui se relève.
      const helmet = svgGroup(`
        <path d="M41 256 Q38 230 55 228 Q72 230 69 256 Z" fill="url(#c6-steel)" stroke="#2c2f3a" stroke-width="1"/>
        <path d="M55 228 Q63 214 72 220 Q63 220 57 228 Z" fill="#3b5fa8"/>`, svg);
      const oilCan = svgGroup(`
        <path d="M49 252 h12 l-1.5 -10 h-9 Z" fill="#b8862e"/>
        <path d="M58 245 l8 -8" stroke="#8a6420" stroke-width="2" stroke-linecap="round"/>
        <path d="M51 242 q4 -4 8 0" fill="#8a6420"/>`, svg);
      oilCan.style.display = 'none';
      const visor = svgGroup(`
        <g class="c6-visor">
          <path d="M42 238 Q55 232 68 238 V250 Q55 254 42 250 Z" fill="url(#c6-steel)" stroke="#2c2f3a" stroke-width="1"/>
          <path d="M45 243 H65" stroke="#16181f" stroke-width="2.4"/>
          <circle cx="44" cy="244" r="1.6" fill="#d9b45a"/><circle cx="66" cy="244" r="1.6" fill="#d9b45a"/>
        </g>`, svg);
      const boulon = drawBoulon(svg, 112, 300, 1.15);
      Game.drawCat(svg, 190, 352, 0.85);
      Game.drawMouse(svg, 226, 352, 1);
      drawLumignon(svg, 218, 316, 1);

      let isVisorOpen = false;
      let isOiled = false;
      let hasAskedForOil = false;

      // Remplace la burette du sac par une autre (vide, d'huile ou d'eau).
      function swapOilCan(newItem) {
        api.bag.remove('burette');
        api.bag.remove('burette-huile');
        api.bag.remove('burette-eau');
        api.bag.add(newItem);
      }

      tap(boulon, () => {
        if (isOiled) return;
        const selected = api.bag.selected();
        if (selected === 'burette-eau') {
          // De l'eau sur de la rouille : pire qu'avant. La burette revient vide.
          swapOilCan('burette');
          replayClass(boulon, 'c6-squeak');
          Game.playSound('wrong');
          Game.emote(svg, 112, 236, '😖');
          api.later(() => Game.emote(svg, 112, 262, '💦'), 300);
          return;
        }
        if (selected !== 'burette-huile') {
          replayClass(boulon, 'c6-squeak');
          Game.playTone(1400, 80);
          Game.emote(svg, 112, 236, '💧');
          // La demande d'huile est l'indice : dite une seule fois, ensuite le grincement suffit.
          if (hasAskedForOil === false) {
            hasAskedForOil = true;
            api.toast('Couiiic ! « Mes genoux rouillent. De l’huile, par pitié ! »', 3500);
          }
          return;
        }
        isOiled = true;
        api.bag.remove('burette-huile');
        boulon.classList.add('c6-oiled');
        Game.emote(svg, 106, 284, '💧');
        Game.playSound('select');
        api.later(() => Game.emote(svg, 118, 284, '💧'), 350);
        api.later(() => replayClass(boulon, 'c6-hop'), 900);
        api.later(() => api.solve(), 2200);
      });
      tap(visor, () => {
        if (isVisorOpen) {
          Game.wiggle(visor, true);
          return;
        }
        isVisorOpen = true;
        visor.classList.add('open');
        oilCan.style.display = '';
        Game.playTone(700, 80);
      });
      // Le heaume sonne creux : il cache quelque chose.
      tap(helmet, () => {
        Game.wiggle(helmet, true);
        Game.playTone(260, 160);
        Game.emote(svg, 55, 222, '❔');
      });
      tap(oilCan, () => {
        api.bag.add('burette');
        oilCan.style.display = 'none';
      });
      // La lampe à huile : une burette vide s'y remplit d'huile.
      tap(lamp, () => {
        if (api.bag.selected() !== 'burette') {
          Game.wiggle(lamp);
          Game.emote(svg, 279, 128, '🔥');
          return;
        }
        swapOilCan('burette-huile');
        Game.playTone(520, 120);
        Game.emote(svg, 252, 140, '💧');
      });
      // Le seau d'eau : une burette vide s'y remplit aussi, mais l'eau ne vaut rien contre la rouille.
      tap(bucket, () => {
        if (api.bag.selected() !== 'burette') {
          Game.wiggle(bucket);
          Game.emote(svg, 160, 262, '💦');
          return;
        }
        swapOilCan('burette-eau');
        Game.playTone(330, 120);
        Game.emote(svg, 160, 262, '💦');
      });

      return {
        showHint(level) {
          if (level !== 2) return;
          if (api.bag.has('burette-huile')) boulon.classList.add('hinted');
          else if (api.bag.has('burette') || api.bag.has('burette-eau')) lamp.classList.add('hinted');
          else if (isVisorOpen) oilCan.classList.add('hinted');
          else visor.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : l'arbalète et le vent (mini-jeu)
     ------------------------------------------------------------------ */

  const TARGET = { x: 196, y: 168 };
  const RING_STEP = 8;
  const BULLS_NEEDED = 4;
  // Après un raté, Boulon ramasse les carreaux et retend l'arbalète : le tir suivant attend.
  // Sans ce temps, tirer à l'aveugle en boucle finirait par aligner quatre coups chanceux.
  const RELOAD_MS = 2500;
  // Vent en anneaux : jusqu'à trois flèches, le viseur (42 de part et d'autre) peut toujours compenser.
  const WIND_SEQUENCE = [2, -1, 3, -2, 0, -3, 1, 2, -2, 3, -1, 0];

  const crossbowRoom = {
    id: 'c6-tir',
    goal: 'Plante quatre carreaux d’affilée dans le cœur jaune. Le vent pousse le carreau d’un anneau par flèche : vise à côté pour compenser.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Regarde le fanion avant chaque tir : chaque flèche ← ou → décale le carreau d’un anneau pendant son vol. Le vent change après chaque tir.',
      'Avec → →, tire quand le viseur est deux anneaux à gauche du centre ; avec ← ← ←, trois anneaux à droite. Le viseur accélère à chaque réussite, mais il repasse toujours : attends le bon moment.',
    ],
    victory: 'Quatre carreaux dans le mille, serrés comme des sardines. Boulon en laisse tomber sa mâchoire, ce qui fait un bruit de casserole.',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        banners: [{ x: 36, color: '#24407a' }],
        torches: [{ x: 110, y: 118 }],
        racks: [{ x: 272, y: 80 }],
      });
      // La meurtrière d'où vient le courant d'air, et le fanion qui le montre.
      svgGroup(`
        <rect x="120" y="40" width="12" height="52" rx="6" fill="#0b0f1e"/>
        <rect x="123" y="46" width="6" height="40" rx="3" fill="#1d2a52"/>
        <circle cx="126" cy="56" r="1" fill="#fff" class="twinkle"/>
        <path d="M150 300 V70" stroke="#7a5a2a" stroke-width="3"/>
        <circle cx="150" cy="68" r="3" fill="#d9b45a"/>
        <path d="M140 300 h20" stroke="#4a2e1a" stroke-width="5"/>
        <ellipse cx="196" cy="300" rx="44" ry="5" fill="#000" opacity="0.3"/>
        <path d="M168 300 L184 214 M224 300 L208 214" stroke="#5c3c22" stroke-width="5"/>
        <path d="M152 270 q10 -24 30 -20 q24 -4 34 16 q20 -2 26 14 v20 h-90 Z" fill="#c9a54a"/>
        <path d="M160 280 q20 -8 40 0 M190 270 q20 -6 44 4" stroke="#8a6a2a" stroke-width="1.4" fill="none"/>`, svg);
      const pennant = svgGroup('', svg, 'c6-pennant');
      let target = `<circle cx="${TARGET.x}" cy="${TARGET.y}" r="46" fill="#5c3c22"/>`;
      const ringColors = ['#f3efe6', '#2a2a33', '#3b6fc8', '#d64541', '#f2c14e'];
      for (let ring = 5; ring >= 1; ring -= 1) {
        target += `<circle cx="${TARGET.x}" cy="${TARGET.y}" r="${ring * RING_STEP - 0.5}" fill="${ringColors[5 - ring]}" stroke="#1a1a22" stroke-width="0.6"/>`;
      }
      svgGroup(target, svg);
      const marks = svgGroup('', svg);
      const sight = svgGroup(`
        <circle cx="0" cy="${TARGET.y}" r="6" fill="none" stroke="#ff5a5a" stroke-width="1.6"/>
        <path d="M0 ${TARGET.y - 13} V${TARGET.y - 7} M0 ${TARGET.y + 7} V${TARGET.y + 13} M-13 ${TARGET.y} H-7 M7 ${TARGET.y} H13" stroke="#ff5a5a" stroke-width="1.6"/>`, svg, 'c6-sight');
      const bolt = svgGroup('<path d="M-9 0 H6 M6 0 l-4 -3 M6 0 l-4 3 M-9 0 l-3 -3 M-9 0 l-3 3" stroke="#e8dcc0" stroke-width="1.6" fill="none"/>', svg, 'c6-bolt');
      bolt.style.display = 'none';
      // L'arbalète sur son chevalet, et Scotty qui vise.
      svgGroup(`
        <path d="M40 300 L52 262 M78 300 L66 262" stroke="#4a2e1a" stroke-width="4"/>
        <rect x="34" y="252" width="56" height="7" rx="2" fill="#7a5230"/>
        <path d="M84 238 Q92 255 84 272" stroke="#8a6a2a" stroke-width="3.4" fill="none"/>
        <path d="M84 238 L64 255 L84 272" stroke="#e8dcc0" stroke-width="0.9" fill="none"/>
        <path d="M60 255 H92" stroke="#c9cfdc" stroke-width="2"/>`, svg);
      Game.drawCat(svg, 54, 350, 0.8);
      const boulon = drawBoulon(svg, 260, 352, 0.95);
      Game.drawMouse(svg, 112, 352, 1);

      const status = Game.el('div', 'duel-status');
      const windLine = Game.el('div', 'panel-note');
      const fireButton = Game.el('button', 'button', 'Tirer !');
      api.panel.append(status, windLine, fireButton);

      // bulls : carreaux dans le mille d'affilée ; un raté remet à zéro.
      let bulls = 0;
      let shotCount = 0;
      let wind = WIND_SEQUENCE[0];
      let phase = 0;
      let isFlying = false;
      let isReloading = false;
      let sightX = 0;

      function windText() {
        if (wind === 0) return 'Vent : aucun';
        const arrow = wind > 0 ? '→' : '←';
        return 'Vent : ' + arrow.repeat(Math.abs(wind));
      }

      function renderPennant() {
        const length = 10 + Math.abs(wind) * 12;
        const direction = wind >= 0 ? 1 : -1;
        if (wind === 0) {
          pennant.innerHTML = '<path d="M152 72 q3 10 -1 22 l-4 -2 q3 -10 1 -20 Z" fill="#d64541"/>';
        } else {
          const tipX = 150 + direction * length;
          pennant.innerHTML = `<path class="wave" d="M150 72 Q${150 + direction * length * 0.5} 76 ${tipX} 78 Q${150 + direction * length * 0.5} 82 150 86 Z" fill="#d64541"/>`;
        }
        svg.dataset.wind = wind;
      }

      function renderStatus() {
        status.textContent = 'Dans le mille d’affilée : ' + bulls + ' / ' + BULLS_NEEDED;
        windLine.textContent = windText() + '. Un raté remet la série à zéro.';
        fireButton.disabled = isReloading;
        fireButton.textContent = isReloading ? 'Boulon recharge…' : 'Tirer !';
      }

      api.onFrame(elapsed => {
        if (api.isSolved()) return;
        phase += elapsed * (2.5 + bulls * 0.5);
        sightX = Math.sin(phase) * 42;
        sight.setAttribute('transform', 'translate(' + (TARGET.x + sightX).toFixed(1) + ' 0)');
        svg.dataset.sight = sightX.toFixed(1);
      });

      function shoot() {
        if (isFlying || isReloading || api.isSolved()) return;
        api.clearHints();
        isFlying = true;
        const hitX = TARGET.x + sightX + wind * RING_STEP;
        const distance = Math.abs(hitX - TARGET.x);
        bolt.style.display = '';
        bolt.style.transition = 'none';
        bolt.style.transform = 'translate(92px, 255px)';
        Game.playTone(520, 60);
        api.later(() => {
          bolt.style.display = 'none';
          marks.insertAdjacentHTML('beforeend', `<g transform="translate(${hitX.toFixed(1)} ${TARGET.y})"><circle r="2.4" fill="#3a2614"/><path d="M0 0 l-7 3" stroke="#e8dcc0" stroke-width="1.6"/></g>`);
          const isBull = distance <= RING_STEP - 0.5;
          if (isBull) {
            bulls += 1;
            Game.playTone(880, 120);
            replayClass(boulon, 'c6-hop');
            Game.emote(svg, TARGET.x, TARGET.y - 50, '🎯');
          } else {
            // Raté : la série repart de zéro, Boulon ramasse les carreaux et retend l'arbalète.
            bulls = 0;
            isReloading = true;
            Game.playSound('wrong');
            Game.wiggle(boulon, true);
            Game.emote(svg, 260, 300, '🙈');
            api.later(() => {
              marks.replaceChildren();
              isReloading = false;
              renderStatus();
            }, RELOAD_MS);
          }
          shotCount += 1;
          wind = WIND_SEQUENCE[shotCount % WIND_SEQUENCE.length];
          renderPennant();
          if (bulls >= BULLS_NEEDED) {
            api.solve();
            return;
          }
          renderStatus();
          isFlying = false;
        }, 260);
        // Le carreau vole de l'arbalète à la cible.
        requestAnimationFrame(() => {
          bolt.style.transition = 'transform 0.25s linear';
          bolt.style.transform = 'translate(' + hitX.toFixed(1) + 'px, ' + TARGET.y + 'px)';
        });
      }

      fireButton.addEventListener('click', shoot);
      api.listen(window, 'keydown', event => {
        if (event.key !== ' ' && event.key !== 'Enter') return;
        event.preventDefault();
        shoot();
      });
      renderPennant();
      renderStatus();

      return {
        showHint(level) {
          if (level === 2) pennant.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : les boucliers miroirs (logique, difficile) — nouvelle notion : la lumière renvoyée
     ------------------------------------------------------------------ */

  // Grille de 6 colonnes sur 7 lignes. M = bouclier poli (numéro), G = gemme, B = armure qui arrête la lumière.
  // Un seul réglage des 13 boucliers allume les quatre gemmes (vérifié par ordinateur sur les 3^13 positions) :
  // une spirale de 9 reflets, et 4 boucliers couchés que la lumière doit survoler, dont le tout premier.
  // Tous les boucliers sont sur le trajet. Toucher au hasard ne tombe pas sur la bonne position (une chance sur 1,6 million).
  const MIRROR_GRID = [
    '. . B . G .',
    '. . B . . .',
    'M4 M12 . G . M2',
    'M3 . M9 G . M8',
    '. B M5 . M7 .',
    'M6 . M11 . . M1',
    'M0 . . . G M10',
  ];
  const MIRROR_COLUMNS = 6;
  const MIRROR_ROWS = 7;
  const MIRROR_START_ROW = 6;
  // Positions : 0 = « / », 1 = « \ », 2 = couché (la lumière passe au-dessus).
  const MIRROR_SOLUTION = [2, 1, 1, 2, 0, 1, 1, 0, 0, 0, 0, 2, 2];
  // Au départ, chaque bouclier est une position après la bonne.
  const MIRROR_FIRST = [0, 2, 2, 0, 1, 2, 2, 1, 1, 1, 1, 0, 0];
  const MIRROR_CELL = 40;
  const MIRROR_ORIGIN = { x: 30, y: 20 };
  const TURN_SLASH = { E: 'N', N: 'E', W: 'S', S: 'W' };
  const TURN_BACKSLASH = { E: 'S', S: 'E', W: 'N', N: 'W' };
  const STEP = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };

  function parseMirrorGrid() {
    return MIRROR_GRID.map(row => row.split(' '));
  }

  // Suit la lumière de Lumignon. Renvoie les cases traversées, les gemmes allumées et l'ordre des boucliers touchés.
  function traceLight(grid, states) {
    let x = -1;
    let y = MIRROR_START_ROW;
    let direction = 'E';
    const cells = [];
    const litGems = [];
    const mirrorsHit = [];
    const seen = new Set();
    while (cells.length < 100) {
      x += STEP[direction][0];
      y += STEP[direction][1];
      const isOutside = x < 0 || y < 0 || x >= MIRROR_COLUMNS || y >= MIRROR_ROWS;
      if (isOutside) break;
      const key = x + ',' + y + direction;
      if (seen.has(key)) break;
      seen.add(key);
      cells.push({ x, y });
      const cell = grid[y][x];
      if (cell === 'B') break;
      if (cell === 'G') litGems.push(x + ',' + y);
      if (cell.startsWith('M')) {
        const index = Number(cell.slice(1));
        mirrorsHit.push(index);
        if (states[index] === 0) direction = TURN_SLASH[direction];
        else if (states[index] === 1) direction = TURN_BACKSLASH[direction];
      }
    }
    return { cells, litGems, mirrorsHit, endsOnArmour: cells.length > 0 && grid[y] && grid[y][x] === 'B' };
  }

  function mirrorCenter(x, y) {
    return { x: MIRROR_ORIGIN.x + x * MIRROR_CELL + MIRROR_CELL / 2, y: MIRROR_ORIGIN.y + y * MIRROR_CELL + MIRROR_CELL / 2 };
  }

  const mirrorRoom = {
    id: 'c6-reflets',
    goal: 'Allume les quatre gemmes avec la lumière de Lumignon. Touche un bouclier pour le tourner ; couché, il laisse passer la lumière.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Suis le rayon depuis Lumignon : un bouclier debout le renvoie à angle droit, un bouclier couché le laisse filer. Les quatre gemmes sont sur un seul trajet, et tous les boucliers servent.',
      'Le tout premier bouclier doit être couché, et le rayon fait une spirale de l’extérieur vers le centre. Le bouclier qui brille n’est pas encore dans la bonne position.',
    ],
    victory: 'Les quatre gemmes s’embrasent, et la porte au soleil s’ouvre toute seule. Lumignon, ébloui par son propre talent, fait trois loopings.',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, { floorY: 304, rose: true, banners: [{ x: 18, top: 6, length: 50, color: '#7a1f24' }, { x: 282, top: 6, length: 50, color: '#24407a' }] });
      const grid = parseMirrorGrid();
      const boardWidth = MIRROR_CELL * MIRROR_COLUMNS;
      const boardHeight = MIRROR_CELL * MIRROR_ROWS;
      let board = `<rect x="${MIRROR_ORIGIN.x - 8}" y="${MIRROR_ORIGIN.y - 8}" width="${boardWidth + 16}" height="${boardHeight + 16}" rx="6" fill="#3a2a1c" stroke="#d9b45a" stroke-width="1.5"/>`;
      for (let y = 0; y < MIRROR_ROWS; y += 1) {
        for (let x = 0; x < MIRROR_COLUMNS; x += 1) {
          const shade = (x + y) % 2 === 0 ? '#2b2826' : '#33302d';
          board += `<rect x="${MIRROR_ORIGIN.x + x * MIRROR_CELL}" y="${MIRROR_ORIGIN.y + y * MIRROR_CELL}" width="${MIRROR_CELL}" height="${MIRROR_CELL}" fill="${shade}" stroke="#1a1816" stroke-width="1"/>`;
        }
      }
      // La niche de Lumignon, à gauche de la dernière ligne.
      const startCenter = mirrorCenter(0, MIRROR_START_ROW);
      board += `<rect x="1" y="${startCenter.y - 16}" width="20" height="32" rx="4" fill="#1a1512" stroke="#6a5c50"/>`;
      svgGroup(board, svg);
      const beamLayer = svgGroup('', svg, 'c6-beam');
      const gemElements = {};
      const mirrors = [];
      for (let y = 0; y < MIRROR_ROWS; y += 1) {
        for (let x = 0; x < MIRROR_COLUMNS; x += 1) {
          const cell = grid[y][x];
          const center = mirrorCenter(x, y);
          if (cell === 'B') {
            svgGroup(`<g transform="translate(${center.x} ${center.y + 20}) scale(0.52)">${armourMarkup({ plume: '#3b5fa8' })}</g>`, svg);
          } else if (cell === 'G') {
            gemElements[x + ',' + y] = svgGroup(`
              <circle class="c6-gem-glow" cx="${center.x}" cy="${center.y}" r="18" fill="#7fd1ff" opacity="0"/>
              <path d="M${center.x} ${center.y - 12} L${center.x + 10} ${center.y} L${center.x} ${center.y + 12} L${center.x - 10} ${center.y} Z" fill="#2a5f8a" stroke="#9fd8ff" stroke-width="1.2"/>
              <path d="M${center.x} ${center.y - 12} L${center.x + 4} ${center.y} L${center.x} ${center.y + 12}" fill="#4f9fd8" opacity="0.8"/>`, svg, 'c6-gem');
          } else if (cell.startsWith('M')) {
            const index = Number(cell.slice(1));
            const group = svgGroup(`
              <rect x="${center.x - MIRROR_CELL / 2}" y="${center.y - MIRROR_CELL / 2}" width="${MIRROR_CELL}" height="${MIRROR_CELL}" fill="transparent"/>
              <ellipse cx="${center.x}" cy="${center.y + 14}" rx="10" ry="3" fill="#000" opacity="0.35"/>
              <g class="c6-mirror-face" style="transform-origin:${center.x}px ${center.y}px">
                <ellipse cx="${center.x}" cy="${center.y}" rx="17" ry="5.5" fill="url(#c6-steel)" stroke="#d9b45a" stroke-width="1.4"/>
                <ellipse cx="${center.x - 5}" cy="${center.y - 1.5}" rx="6" ry="1.6" fill="#fff" opacity="0.7"/>
              </g>`, svg, 'c6-mirror');
            mirrors[index] = group;
          }
        }
      }
      drawLumignon(svg, startCenter.x - MIRROR_CELL + 1, startCenter.y + 8, 1.1);
      Game.drawCat(svg, 268, 352, 0.7);
      drawBoulon(svg, 26, 352, 0.85);

      api.panel.appendChild(Game.el('div', 'panel-note', 'Chaque bouclier a trois positions : ╱, puis ╲, puis couché. Les armures arrêtent la lumière.'));

      const states = MIRROR_FIRST.slice();
      let isDone = false;

      function renderMirror(index) {
        const face = mirrors[index].querySelector('.c6-mirror-face');
        if (states[index] === 0) face.style.transform = 'rotate(-45deg)';
        else if (states[index] === 1) face.style.transform = 'rotate(45deg)';
        else face.style.transform = 'translateY(12px) scale(0.75, 0.6)';
        mirrors[index].classList.toggle('lying', states[index] === 2);
      }

      function renderLight() {
        const result = traceLight(grid, states);
        let points = (startCenter.x - MIRROR_CELL + 8) + ',' + startCenter.y;
        for (const cell of result.cells) {
          const center = mirrorCenter(cell.x, cell.y);
          points += ' ' + center.x + ',' + center.y;
        }
        const last = result.cells[result.cells.length - 1];
        if (last && !result.endsOnArmour) {
          // La lumière sort du plateau : on prolonge un peu le trait.
          const before = result.cells.length > 1 ? result.cells[result.cells.length - 2] : { x: -1, y: MIRROR_START_ROW };
          const center = mirrorCenter(last.x, last.y);
          const dx = Math.sign(last.x - before.x);
          const dy = Math.sign(last.y - before.y);
          points += ' ' + (center.x + dx * 26) + ',' + (center.y + dy * 26);
        }
        beamLayer.innerHTML = `<polyline points="${points}" fill="none" stroke="#fff3a0" stroke-width="7" opacity="0.28" stroke-linejoin="round"/>
          <polyline points="${points}" fill="none" stroke="#fffbe0" stroke-width="2" stroke-linejoin="round" class="c6-beam-core"/>`;
        for (const key of Object.keys(gemElements)) {
          gemElements[key].classList.toggle('lit', result.litGems.includes(key));
        }
        return result;
      }

      mirrors.forEach((mirror, index) => {
        renderMirror(index);
        tap(mirror, () => {
          if (isDone) return;
          api.clearHints();
          states[index] = (states[index] + 1) % 3;
          renderMirror(index);
          Game.playTone(states[index] === 2 ? 300 : 620, 60);
          const result = renderLight();
          const gemCount = Object.keys(gemElements).length;
          if (new Set(result.litGems).size === gemCount) {
            isDone = true;
            Game.playTone(990, 200);
            api.later(() => api.solve(), 700);
          }
        });
      });
      renderLight();

      return {
        showHint(level) {
          if (level !== 2) return;
          // Le premier bouclier mal placé sur le bon trajet.
          const solutionPath = traceLight(grid, MIRROR_SOLUTION);
          for (const index of solutionPath.mirrorsHit) {
            if (states[index] !== MIRROR_SOLUTION[index]) {
              mirrors[index].classList.add('hinted');
              return;
            }
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : l'horloge du maître d'armes (astuce) — la réponse est dans le vrai monde
     ------------------------------------------------------------------ */

  const CLOCK = { x: 150, y: 112, r: 58 };
  const MINUTE_TOLERANCE = 3;
  // Après une mauvaise heure, l'horloge se remonte : on ne peut pas la refaire sonner tout de suite.
  const CLOCK_REWIND_MS = 3000;
  const HOUR_TOLERANCE_DEGREES = 20;

  function angleDifference(a, b) {
    const difference = Math.abs(((a - b) % 360 + 360) % 360);
    return Math.min(difference, 360 - difference);
  }

  const clockRoom = {
    id: 'c6-horloge',
    goal: 'Ouvre le coffre : fais sonner l’horloge à la bonne heure. Il lui manque sa grande aiguille ; trouve-la et pose-la d’abord.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'La grande aiguille est noire avec une boule au bout, comme la petite. Et la bonne heure ? Pas celle du château, où le temps s’est arrêté : celle de chez toi.',
      'Prends l’aiguille sur le râtelier, choisis-la dans le sac et touche le cadran. Puis règle les aiguilles sur l’heure de ton téléphone (à 3 minutes près) et fais sonner.',
    ],
    victory: 'Dong ! L’horloge sonne l’heure juste et le coffre s’ouvre en grinçant : dedans, une épée d’exercice et un mot du maître d’armes : « À l’heure, comme un chat. »',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        banners: [{ x: 30, color: '#7a1f24' }, { x: 270, color: '#7a1f24' }],
        torches: [{ x: 62, y: 210 }, { x: 238, y: 210 }],
        rose: false,
      });
      let face = `
        <rect x="${CLOCK.x - 72}" y="${CLOCK.y - 74}" width="144" height="160" rx="10" fill="#4a2e1a"/>
        <rect x="${CLOCK.x - 72}" y="${CLOCK.y - 74}" width="144" height="160" rx="10" fill="url(#wood)" opacity="0.6"/>
        <path d="M${CLOCK.x - 80} ${CLOCK.y - 74} L${CLOCK.x} ${CLOCK.y - 104} L${CLOCK.x + 80} ${CLOCK.y - 74} Z" fill="#5c3c22"/>
        ${baronEmblemMarkup(CLOCK.x, CLOCK.y - 84, 9)}
        <circle cx="${CLOCK.x}" cy="${CLOCK.y}" r="${CLOCK.r + 6}" fill="url(#c6-brass)"/>
        <circle cx="${CLOCK.x}" cy="${CLOCK.y}" r="${CLOCK.r}" fill="#f1e6cc"/>
        <circle cx="${CLOCK.x}" cy="${CLOCK.y}" r="${CLOCK.r - 4}" fill="none" stroke="#c9b48a" stroke-width="1"/>`;
      const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      numerals.forEach((numeral, index) => {
        const angle = index / 12 * Math.PI * 2 - Math.PI / 2;
        const x = CLOCK.x + Math.cos(angle) * (CLOCK.r - 13);
        const y = CLOCK.y + Math.sin(angle) * (CLOCK.r - 13) + 3.5;
        face += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="10" font-family="Georgia" fill="#3a2a1a">${numeral}</text>`;
      });
      for (let minute = 0; minute < 60; minute += 1) {
        const angle = minute / 60 * Math.PI * 2;
        const inner = minute % 5 === 0 ? CLOCK.r - 6 : CLOCK.r - 3.5;
        face += `<path d="M${(CLOCK.x + Math.sin(angle) * inner).toFixed(1)} ${(CLOCK.y - Math.cos(angle) * inner).toFixed(1)} L${(CLOCK.x + Math.sin(angle) * (CLOCK.r - 1.5)).toFixed(1)} ${(CLOCK.y - Math.cos(angle) * (CLOCK.r - 1.5)).toFixed(1)}" stroke="#5a4a30" stroke-width="${minute % 5 === 0 ? 1.6 : 0.7}"/>`;
      }
      face += `
        <path d="M${CLOCK.x - 6} ${CLOCK.y + 70} V${CLOCK.y + 84} M${CLOCK.x + 6} ${CLOCK.y + 70} V${CLOCK.y + 84}" stroke="#c9a24a" stroke-width="1.4"/>
        <rect x="${CLOCK.x - 58}" y="${CLOCK.y + 70}" width="116" height="16" rx="3" fill="url(#c6-brass)"/>
        <text x="${CLOCK.x}" y="${CLOCK.y + 81.5}" text-anchor="middle" font-size="8.6" font-family="Georgia" font-style="italic" fill="#3a2a1a">Je m’ouvre à l’heure qu’il est.</text>`;
      svgGroup(face, svg);
      const hourHand = svgGroup(`<path d="M${CLOCK.x - 3} ${CLOCK.y + 8} L${CLOCK.x} ${CLOCK.y - 32} L${CLOCK.x + 3} ${CLOCK.y + 8} Z" fill="#2a2a33"/>`, svg, 'c6-hand c6-hour');
      const minuteHand = svgGroup(`<path d="M${CLOCK.x - 2} ${CLOCK.y + 10} L${CLOCK.x} ${CLOCK.y - 50} L${CLOCK.x + 2} ${CLOCK.y + 10} Z" fill="#2a2a33"/><circle cx="${CLOCK.x}" cy="${CLOCK.y - 50}" r="2.4" fill="#2a2a33"/>`, svg, 'c6-hand c6-minute');
      svgGroup(`<circle cx="${CLOCK.x}" cy="${CLOCK.y}" r="4" fill="#d9b45a" stroke="#7a5a1a"/>`, svg);
      // Une zone de prise ronde sur tout le cadran.
      const dial = svgGroup(`<circle cx="${CLOCK.x}" cy="${CLOCK.y}" r="${CLOCK.r + 6}" fill="transparent"/>`, svg, 'c6-dial');
      // Le coffre.
      const chest = svgGroup(`
        <ellipse cx="150" cy="300" rx="60" ry="5" fill="#000" opacity="0.35"/>
        <rect x="98" y="252" width="104" height="48" rx="4" fill="#6b4226" stroke="#3a2614" stroke-width="1.4"/>
        <rect x="98" y="252" width="104" height="48" rx="4" fill="url(#wood)" opacity="0.5"/>
        <path d="M112 252 V300 M188 252 V300" stroke="#3a3e4e" stroke-width="5"/>
        <g class="c6-chest-lid"><path d="M96 254 Q150 224 204 254 Z" fill="#7a5230" stroke="#3a2614" stroke-width="1.4"/>
        <path d="M112 246 Q112 236 116 236 M188 246 Q188 236 184 236" stroke="#3a3e4e" stroke-width="5" fill="none"/></g>
        <rect x="142" y="258" width="16" height="16" rx="2" fill="url(#c6-brass)"/><circle cx="150" cy="265" r="2.4" fill="#3a2614"/>`, svg);
      // Le râtelier du mur gauche : deux dagues, et la grande aiguille rangée parmi elles.
      svgGroup(`
        <rect x="6" y="100" width="64" height="82" rx="4" fill="#4a2e1a" stroke="#2a1a10" stroke-width="1.4"/>
        <rect x="6" y="100" width="64" height="82" rx="4" fill="url(#wood)" opacity="0.5"/>
        <circle cx="14" cy="114" r="2" fill="#d9b45a"/><circle cx="14" cy="141" r="2" fill="#d9b45a"/><circle cx="14" cy="168" r="2" fill="#d9b45a"/>`, svg);
      const rackItems = [
        svgGroup(`<rect x="8" y="101" width="60" height="26" fill="transparent"/>
          <path d="M22 114 L60 112 L64 114 L60 116 Z" fill="url(#c6-steel)" stroke="#2c2f3a" stroke-width="0.6"/>
          <path d="M22 108 V120" stroke="#8a6a2a" stroke-width="3"/><path d="M12 114 H22" stroke="#6b4226" stroke-width="3.4"/>`, svg, 'c6-rack-item'),
        svgGroup(`<rect x="8" y="128" width="60" height="26" fill="transparent"/>
          <path d="M18 143.5 L60 141 L18 138.5 Z" fill="#2a2a33"/><circle cx="60" cy="141" r="2.4" fill="#2a2a33"/><circle cx="20" cy="141" r="2.2" fill="#d9b45a"/>`, svg, 'c6-rack-item c6-minute-spare'),
        svgGroup(`<rect x="8" y="155" width="60" height="26" fill="transparent"/>
          <path d="M24 168 L58 166 Q64 168 58 170 Z" fill="url(#c6-steel)" stroke="#2c2f3a" stroke-width="0.6"/>
          <path d="M24 162 V174" stroke="#3a3e4e" stroke-width="3"/><path d="M12 168 H24" stroke="#2a2a33" stroke-width="3.4"/><circle cx="12" cy="168" r="2.4" fill="#3a3e4e"/>`, svg, 'c6-rack-item'),
      ];
      const minuteSpare = rackItems[1];
      Game.drawCat(svg, 60, 352, 0.85);
      Game.drawMouse(svg, 96, 352, 1);
      const boulon = drawBoulon(svg, 244, 352, 1);

      const button = Game.el('button', 'button', 'Faire sonner l’horloge');
      api.panel.appendChild(button);

      // L'horloge commence arrêtée cinq heures et vingt minutes après l'heure qu'il est.
      const now = new Date();
      let minuteAngle = ((now.getMinutes() + 20) % 60) * 6;
      let hourAngle = (((now.getHours() + 5) % 12) + now.getMinutes() / 60) * 30;
      let draggedHand = null;
      let wrongTries = 0;
      let hasMinuteHand = false;
      minuteHand.style.display = 'none';

      function renderHands() {
        minuteHand.setAttribute('transform', 'rotate(' + minuteAngle.toFixed(1) + ' ' + CLOCK.x + ' ' + CLOCK.y + ')');
        hourHand.setAttribute('transform', 'rotate(' + hourAngle.toFixed(1) + ' ' + CLOCK.x + ' ' + CLOCK.y + ')');
        svg.dataset.hands = hourAngle.toFixed(1) + ' ' + minuteAngle.toFixed(1);
        svg.dataset.minuteHand = hasMinuteHand ? 'oui' : 'non';
      }

      function pointerAngle(event) {
        const point = Game.toSvgPoint(svg, event);
        const degrees = Math.atan2(point.x - CLOCK.x, -(point.y - CLOCK.y)) * 180 / Math.PI;
        return (degrees + 360) % 360;
      }

      dial.addEventListener('pointerdown', event => {
        if (api.isSolved()) return;
        event.preventDefault();
        api.clearHints();
        // L'aiguille choisie dans le sac se pose sur le cadran.
        if (hasMinuteHand === false && api.bag.selected() === 'aiguille') {
          hasMinuteHand = true;
          api.bag.remove('aiguille');
          minuteHand.style.display = '';
          Game.playTone(880, 90);
          renderHands();
          return;
        }
        Game.capturePointer(dial, event);
        const angle = pointerAngle(event);
        // On attrape l'aiguille la plus proche du doigt ; à égalité, la grande. Sans grande aiguille, la petite.
        const isHourCloser = angleDifference(angle, hourAngle) + 8 < angleDifference(angle, minuteAngle);
        draggedHand = isHourCloser || hasMinuteHand === false ? 'hour' : 'minute';
      });
      dial.addEventListener('pointermove', event => {
        if (draggedHand === null) return;
        const angle = pointerAngle(event);
        if (draggedHand === 'minute') minuteAngle = Math.round(angle / 6) * 6 % 360;
        else hourAngle = angle;
        renderHands();
      });
      function release() {
        draggedHand = null;
      }
      dial.addEventListener('pointerup', release);
      dial.addEventListener('pointercancel', release);

      function isRightTime() {
        const time = new Date();
        const expectedMinute = time.getMinutes() * 6;
        const expectedHour = ((time.getHours() % 12) + time.getMinutes() / 60) * 30;
        const isMinuteRight = angleDifference(minuteAngle, expectedMinute) <= MINUTE_TOLERANCE * 6;
        const isHourRight = angleDifference(hourAngle, expectedHour) <= HOUR_TOLERANCE_DEGREES;
        return isMinuteRight && isHourRight;
      }

      // Les dagues ne servent à rien ; l'aiguille rangée parmi elles va dans le sac.
      for (const item of rackItems) {
        tap(item, () => {
          if (item !== minuteSpare) {
            Game.wiggle(item);
            Game.playTone(1300, 50);
            return;
          }
          api.bag.add('aiguille');
          minuteSpare.style.display = 'none';
        });
      }

      button.addEventListener('click', () => {
        if (api.isSolved() || button.disabled) return;
        if (hasMinuteHand === false) {
          // Il manque une aiguille : l'horloge tousse, rien de plus.
          Game.wiggle(dial);
          Game.playTone(196, 200);
          Game.emote(svg, CLOCK.x, CLOCK.y - 20, '❓');
          return;
        }
        if (isRightTime()) {
          [523, 659, 784, 1046].forEach((frequency, index) => api.later(() => Game.playTone(frequency, 300), index * 260));
          chest.classList.add('open');
          api.later(() => api.solve(), 1300);
          return;
        }
        wrongTries += 1;
        Game.playTone(196, 400);
        Game.playSound('wrong');
        api.shakeScene();
        Game.wiggle(chest, true);
        // L'horloge se remonte : le bouton attend, ce qui se voit.
        button.disabled = true;
        button.textContent = 'L’horloge se remonte…';
        api.later(() => {
          button.disabled = false;
          button.textContent = 'Faire sonner l’horloge';
        }, CLOCK_REWIND_MS);
        // Ces deux phrases sont l'indice (l'heure du vrai monde) : elles ne peuvent pas se dessiner.
        if (wrongTries === 1) {
          api.toast('Dong… Le coffre ne bronche pas. Boulon : « Depuis que le Baron a volé l’horloge du soleil, plus personne ne sait l’heure ici. »', 5000);
        } else if (wrongTries === 2) {
          api.toast('Dong… Pépite tapote son poignet, là où les humains portent leur montre.', 4000);
        } else {
          Game.emote(svg, 96, 300, '⌚');
        }
      });
      tap(chest, () => Game.wiggle(chest));
      tap(boulon, () => {
        replayClass(boulon, 'c6-squeak');
        Game.emote(svg, 244, 290, '🤷');
      });
      renderHands();

      return {
        showHint(level) {
          if (level !== 2) return;
          if (hasMinuteHand) {
            hourHand.classList.add('hinted');
            minuteHand.classList.add('hinted');
          } else if (api.bag.has('aiguille')) {
            dial.classList.add('hinted');
          } else {
            minuteSpare.classList.add('hinted');
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : les armures dominos (logique)
     ------------------------------------------------------------------ */

  // Hauteur de chaque armure (0 = case vide). Une armure qui tombe renverse celles à portée : autant de cases que sa hauteur.
  // Les deux armures dorées (cases 7 et 12 à l'écran) ne doivent pas tomber, et on ne peut pas les pousser.
  // Minimum : 4 poussées, une seule solution (vérifié par ordinateur) : la petite de la case 11 vers la gauche d'abord,
  // sinon la grande de la case 8, poussée vers la droite, la renverse sur la dorée ; puis la case 13 vers la droite,
  // la case 6 vers la gauche (toute la gauche tombe) et la case 8 vers la droite, dans n'importe quel ordre.
  // Quatre poussées au hasard réussissent environ une fois sur 700.
  const DOMINO_HEIGHTS = [2, 1, 2, 1, 0, 2, 1, 3, 1, 0, 1, 3, 3, 2];
  const DOMINO_GOLDEN_SLOTS = [6, 11];
  // Ordre conseillé par l'indice : la case 11 (index 10) doit tomber avant la poussée de la case 8 (index 7).
  const DOMINO_SOLUTION_SLOTS = [10, 12, 5, 7];
  const DOMINO_PUSHES = 4;
  const DOMINO_SLOT = 19;
  const DOMINO_LEFT = 17;
  const DOMINO_FLOOR = 236;
  // Taille du dessin selon la hauteur : en tombant, sa tête arrive aussi loin que sa portée.
  const DOMINO_SCALES = [0, 0.27, 0.5, 0.74];

  const dominoRoom = {
    id: 'c6-dominos',
    goal: 'Fais tomber toutes les armures grises en quatre poussées, sans faire tomber les dorées. Touche une armure, puis choisis le sens.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 330',
    hints: [
      'Une armure qui a une dorée à sa portée ne doit pas tomber de ce côté-là. Et l’ordre compte : une armure déjà couchée ne renverse plus rien.',
      'Commence par la petite armure juste à gauche de la grande dorée : pousse-la vers la gauche. L’armure qui brille est la prochaine à pousser.',
    ],
    victory: 'Patatras ! Toute la rangée s’écroule dans un vacarme de casseroles. Boulon applaudit, ce qui fait encore plus de bruit.',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        floorY: 270,
        banners: [{ x: 70, color: '#24407a' }, { x: 230, color: '#24407a' }],
        torches: [{ x: 150, y: 120 }],
        racks: [],
      });
      // L'estrade, découpée en cases.
      const slotCount = DOMINO_HEIGHTS.length;
      const stageWidth = DOMINO_SLOT * slotCount;
      let stage = `<rect x="${DOMINO_LEFT - 6}" y="${DOMINO_FLOOR}" width="${stageWidth + 12}" height="14" rx="2" fill="#5c3c22"/>
        <rect x="${DOMINO_LEFT - 6}" y="${DOMINO_FLOOR}" width="${stageWidth + 12}" height="2" fill="#9a6a3c"/>
        <path d="M${DOMINO_LEFT} ${DOMINO_FLOOR + 14} V270 M${DOMINO_LEFT + stageWidth} ${DOMINO_FLOOR + 14} V270" stroke="#3a2614" stroke-width="5"/>`;
      for (let slot = 0; slot < slotCount; slot += 1) {
        const x = DOMINO_LEFT + slot * DOMINO_SLOT;
        stage += `<rect x="${x + 1}" y="${DOMINO_FLOOR - 3}" width="${DOMINO_SLOT - 2}" height="3" fill="${slot % 2 === 0 ? '#7a5230' : '#6b4226'}"/>
          <text x="${x + DOMINO_SLOT / 2}" y="${DOMINO_FLOOR + 11}" text-anchor="middle" font-size="7" fill="#e8d6b0" opacity="0.6" font-family="Georgia">${slot + 1}</text>`;
      }
      svgGroup(stage, svg);

      const armours = [];
      DOMINO_HEIGHTS.forEach((height, slot) => {
        if (height === 0) {
          armours.push(null);
          return;
        }
        const x = DOMINO_LEFT + slot * DOMINO_SLOT + DOMINO_SLOT / 2;
        const scale = DOMINO_SCALES[height];
        const plumes = ['', '#d9b45a', '#b8342f', '#7a2ad9'];
        const isGolden = DOMINO_GOLDEN_SLOTS.includes(slot);
        const steel = isGolden ? 'url(#c6-brass)' : 'url(#c6-steel)';
        // Zone à toucher : toute la colonne, même pour une petite armure.
        const zoneHeight = Math.max(80 * scale + 6, 64);
        const group = svgGroup(`
          <rect x="${x - DOMINO_SLOT / 2}" y="${DOMINO_FLOOR - zoneHeight}" width="${DOMINO_SLOT}" height="${zoneHeight}" fill="transparent"/>
          <g class="c6-domino" style="transform-origin:${x}px ${DOMINO_FLOOR}px">
            <g transform="translate(${x} ${DOMINO_FLOOR}) scale(${scale})">${armourMarkup({ weapon: height === 1 ? 'epee' : '', plume: isGolden ? '#fff3a0' : plumes[height], steel })}</g>
          </g>`, svg, isGolden ? 'c6-domino-slot c6-golden' : 'c6-domino-slot');
        armours.push({ group, slot, height, isGolden, isDown: false });
      });
      Game.drawCat(svg, 64, 322, 0.8);
      Game.drawMouse(svg, 100, 322, 1);
      drawBoulon(svg, 236, 322, 1);

      const status = Game.el('div', 'duel-status');
      const row = Game.el('div', 'row');
      const leftButton = Game.el('button', 'button small c6-push', '◀ Pousser à gauche');
      const rightButton = Game.el('button', 'button small c6-push', 'Pousser à droite ▶');
      const resetButton = Game.el('button', 'button small secondary', 'Tout relever');
      row.append(leftButton, rightButton);
      api.panel.append(status, row, resetButton);

      let pushes = 0;
      let selected = null;
      let isBusy = false;

      // Armures grises encore debout.
      function standingCount() {
        let count = 0;
        for (const armour of armours) {
          if (armour !== null && armour.isGolden === false && armour.isDown === false) count += 1;
        }
        return count;
      }

      function isGoldenDown() {
        return armours.some(armour => armour !== null && armour.isGolden && armour.isDown);
      }

      function renderStatus() {
        status.textContent = 'Poussées : ' + pushes + ' / ' + DOMINO_PUSHES + '   Grises debout : ' + standingCount();
        const canPush = selected !== null && !isBusy;
        leftButton.disabled = !canPush;
        rightButton.disabled = !canPush;
      }

      function select(armour) {
        if (isBusy || armour.isDown) return;
        // Les dorées ne se poussent pas.
        if (armour.isGolden) {
          Game.wiggle(armour.group);
          Game.emote(svg, DOMINO_LEFT + armour.slot * DOMINO_SLOT + DOMINO_SLOT / 2, 150, '🚫');
          return;
        }
        for (const other of armours) {
          if (other !== null) other.group.classList.remove('c6-selected');
        }
        selected = armour;
        armour.group.classList.add('c6-selected');
        renderStatus();
      }

      function topple(armour, direction, delay) {
        armour.isDown = true;
        api.later(() => {
          armour.group.classList.add(direction > 0 ? 'c6-fall-right' : 'c6-fall-left');
          Game.playTone(240 + armour.height * 40, 90);
        }, delay);
      }

      function push(direction) {
        if (selected === null || isBusy) return;
        if (pushes >= DOMINO_PUSHES || isGoldenDown()) {
          Game.wiggle(resetButton);
          return;
        }
        api.clearHints();
        pushes += 1;
        isBusy = true;
        selected.group.classList.remove('c6-selected');
        // Chaîne : chaque armure qui tombe renverse celles à sa portée, dans le même sens.
        const queue = [{ armour: selected, depth: 0 }];
        topple(selected, direction, 0);
        let longest = 0;
        while (queue.length > 0) {
          const current = queue.shift();
          longest = Math.max(longest, current.depth);
          for (let step = 1; step <= current.armour.height; step += 1) {
            const slot = current.armour.slot + direction * step;
            if (slot < 0 || slot >= slotCount) break;
            const target = armours[slot];
            if (target !== null && !target.isDown) {
              topple(target, direction, (current.depth + 1) * 220);
              queue.push({ armour: target, depth: current.depth + 1 });
            }
          }
        }
        selected = null;
        api.later(() => {
          isBusy = false;
          renderStatus();
          if (isGoldenDown()) {
            // Une dorée est tombée : c'est perdu, il faut tout relever.
            Game.playSound('wrong');
            api.shakeScene();
            Game.wiggle(resetButton, true);
            Game.emote(svg, 236, 280, '😱');
          } else if (standingCount() === 0) {
            api.solve();
          } else if (pushes >= DOMINO_PUSHES) {
            // Plus de poussées : il en reste debout, le bouton « Tout relever » frétille.
            Game.playSound('wrong');
            Game.wiggle(resetButton, true);
            Game.emote(svg, 236, 280, '🙈');
          }
        }, (longest + 1) * 220 + 300);
        renderStatus();
      }

      // Boulon relève les armures une à une : recommencer prend un moment, qui se voit.
      function resetAll() {
        if (isBusy) return;
        isBusy = true;
        pushes = 0;
        selected = null;
        let delay = 0;
        for (const armour of armours) {
          if (armour === null) continue;
          armour.group.classList.remove('c6-selected');
          if (armour.isDown === false) continue;
          armour.isDown = false;
          api.later(() => {
            armour.group.classList.remove('c6-fall-left', 'c6-fall-right');
            Game.playTone(300 + armour.height * 60, 50);
          }, delay);
          delay += 160;
        }
        api.later(() => {
          isBusy = false;
          renderStatus();
        }, delay + 300);
        renderStatus();
      }

      for (const armour of armours) {
        if (armour !== null) tap(armour.group, () => select(armour));
      }
      api.panel.appendChild(Game.el('div', 'panel-note', 'Une armure qui tombe renverse celles à sa portée, même par-dessus un trou : 1 case pour une petite, 2 pour une moyenne, 3 pour une grande.'));
      leftButton.addEventListener('click', () => push(-1));
      rightButton.addEventListener('click', () => push(1));
      resetButton.addEventListener('click', resetAll);
      renderStatus();

      return {
        showHint(level) {
          if (level !== 2) return;
          for (const slot of DOMINO_SOLUTION_SLOTS) {
            const armour = armours[slot];
            if (armour !== null && !armour.isDown) {
              armour.group.classList.add('hinted');
              return;
            }
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : le jonglage de Boulon (mini-jeu)
     ------------------------------------------------------------------ */

  const JUGGLE_GOAL = 40;
  const JUGGLE_DROPS = 2;
  const JUGGLE_GRAVITY = 300;
  const JUGGLE_FLOOR = 290;
  // Rebonds où un heaume de plus arrive : jusqu'à quatre en l'air.
  const JUGGLE_ADD_AT = [5, 14, 26];
  const JUGGLE_ADD_X = [80, 220, 150];

  const HELMET_MARKUP = `
    <path d="M-11 9 Q-13 -12 0 -13 Q13 -12 11 9 Z" fill="url(#c6-steel)" stroke="#2c2f3a" stroke-width="1"/>
    <path d="M-9 0 H9" stroke="#16181f" stroke-width="2.4"/>
    <path d="M-7 4 h14" stroke="#2c2f3a" stroke-width="0.7" opacity="0.7"/>
    <path d="M-4 -10 Q-6 -4 -4 2" stroke="#fff" stroke-width="1.6" opacity="0.4" fill="none"/>
    <path d="M0 -13 Q6 -22 12 -17 Q6 -18 1 -12 Z" fill="#b8342f"/>`;

  const juggleRoom = {
    id: 'c6-jonglage',
    goal: 'Fais rebondir les heaumes 40 fois en les touchant, sans en laisser tomber deux. Un heaume de plus arrive à 5, 14 et 26 rebonds.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Inutile d’attendre qu’un heaume soit tout en bas pour le relancer, et rien n’empêche de toucher deux fois de suite le même.',
      'Relance toujours celui qui est le plus bas : les heaumes repartent vers le milieu, alors garde les yeux au centre. Un ❗ annonce d’où tombe le prochain.',
    ],
    victory: 'Quarante rebonds ! Le maître d’armes en aurait pleuré de fierté. Boulon, qui n’avait jamais réussi l’épreuve des écuyers, salue la foule imaginaire.',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        banners: [{ x: 40, color: '#24407a' }, { x: 260, color: '#7a1f24' }],
        torches: [{ x: 100, y: 120 }, { x: 200, y: 120 }],
        carpet: true,
      });
      const boulon = drawBoulon(svg, 150, 300, 1.2);
      Game.drawCat(svg, 54, 350, 0.85);
      Game.drawMouse(svg, 252, 350, 1);
      drawLumignon(svg, 236, 300, 1);
      const helmetLayer = svgGroup('', svg);

      const status = Game.el('div', 'duel-status');
      api.panel.appendChild(status);

      let bounces = 0;
      let drops = 0;
      let helmets = [];
      // Après la troisième chute, tout s'arrête le temps que Boulon ramasse : les heaumes encore en l'air
      // ne doivent plus compter de chute ni relancer la partie une deuxième fois.
      let isRestarting = false;

      function addHelmet(x) {
        const element = svgGroup(HELMET_MARKUP, helmetLayer, 'c6-helmet');
        helmets.push({ element, x, y: -40, vx: 0, vy: 30, spin: 0, isDown: false });
        // Un ❗ annonce d'où tombe le nouveau heaume.
        Game.emote(svg, x, 40, '❗');
      }

      function renderStatus() {
        status.textContent = 'Rebonds : ' + bounces + ' / ' + JUGGLE_GOAL + '   Chutes : ' + drops + ' / ' + JUGGLE_DROPS;
      }

      function restart() {
        helmetLayer.replaceChildren();
        helmets = [];
        bounces = 0;
        drops = 0;
        isRestarting = false;
        addHelmet(150);
        renderStatus();
      }

      function bounce(helmet) {
        helmet.vy = -330 - api.random() * 20;
        const towardCenter = (150 - helmet.x) * 0.5;
        helmet.vx = clamp(towardCenter + (api.random() - 0.5) * 70, -90, 90);
        helmet.spin = (api.random() - 0.5) * 400;
        bounces += 1;
        Game.playTone(500 + bounces * 12, 50);
        const addIndex = JUGGLE_ADD_AT.indexOf(bounces);
        if (addIndex >= 0) {
          addHelmet(JUGGLE_ADD_X[addIndex]);
          replayClass(boulon, 'c6-hop');
        }
        renderStatus();
        if (bounces >= JUGGLE_GOAL) {
          replayClass(boulon, 'c6-hop');
          api.solve();
        }
      }

      api.listen(svg, 'pointerdown', event => {
        if (api.isSolved() || isRestarting) return;
        const point = Game.toSvgPoint(svg, event);
        let nearest = null;
        let nearestDistance = 32;
        for (const helmet of helmets) {
          if (helmet.isDown) continue;
          const distance = Math.hypot(helmet.x - point.x, helmet.y - point.y);
          if (distance < nearestDistance) {
            nearest = helmet;
            nearestDistance = distance;
          }
        }
        if (nearest !== null) bounce(nearest);
      });

      api.onFrame(elapsed => {
        if (api.isSolved() || isRestarting) return;
        for (const helmet of helmets) {
          if (helmet.isDown) continue;
          helmet.vy += JUGGLE_GRAVITY * elapsed;
          helmet.x += helmet.vx * elapsed;
          helmet.y += helmet.vy * elapsed;
          helmet.spin += helmet.vx * elapsed * 2;
          if (helmet.x < 18 || helmet.x > 282) {
            helmet.vx = -helmet.vx;
            helmet.x = clamp(helmet.x, 18, 282);
          }
          if (helmet.y >= JUGGLE_FLOOR) {
            helmet.y = JUGGLE_FLOOR;
            helmet.isDown = true;
            drops += 1;
            Game.playTone(150, 200);
            api.shakeScene();
            Game.emote(svg, helmet.x, JUGGLE_FLOOR - 20, '💥');
            if (drops >= JUGGLE_DROPS) {
              // Trois chutes : Boulon ramasse tout en rougissant, et on recommence à zéro.
              isRestarting = true;
              Game.playSound('wrong');
              replayClass(boulon, 'c6-squeak');
              Game.emote(svg, 150, 236, '😳');
              api.later(restart, 1600);
            } else {
              api.later(() => {
                helmet.element.remove();
                helmets = helmets.filter(other => other !== helmet);
                addHelmet(90 + api.random() * 120);
              }, 900);
            }
            renderStatus();
          }
          helmet.element.setAttribute('transform', 'translate(' + helmet.x.toFixed(1) + ' ' + helmet.y.toFixed(1) + ') rotate(' + helmet.spin.toFixed(0) + ')');
          helmet.element.dataset.x = helmet.x.toFixed(1);
          helmet.element.dataset.y = helmet.y.toFixed(1);
          helmet.element.dataset.vy = helmet.vy.toFixed(1);
        }
      });

      restart();

      return {
        showHint(level) {
          if (level !== 2) return;
          let lowest = null;
          for (const helmet of helmets) {
            if (!helmet.isDown && (lowest === null || helmet.y > lowest.y)) lowest = helmet;
          }
          if (lowest !== null) lowest.element.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : les lances entre les boucliers (logique, difficile)
     ------------------------------------------------------------------ */

  // Règles des « ponts » : chaque bouclier reçoit autant de lances que son nombre, deux lances au plus
  // entre deux boucliers, pas de croisement, et tout doit être relié. 20 boucliers, jamais deux voisins
  // (la zone à toucher entre deux boucliers reste assez longue). Solution unique (vérifiée par ordinateur).
  const LANCE_SHIELDS = [
    { x: 5, y: 5, n: 2 }, { x: 3, y: 3, n: 2 }, { x: 5, y: 3, n: 3 }, { x: 6, y: 1, n: 2 },
    { x: 0, y: 0, n: 2 }, { x: 2, y: 4, n: 4 }, { x: 4, y: 6, n: 2 }, { x: 4, y: 1, n: 2 },
    { x: 1, y: 1, n: 3 }, { x: 3, y: 5, n: 3 }, { x: 6, y: 4, n: 3 }, { x: 0, y: 6, n: 3 },
    { x: 2, y: 0, n: 3 }, { x: 1, y: 5, n: 2 }, { x: 1, y: 3, n: 2 }, { x: 5, y: 0, n: 3 },
    { x: 2, y: 6, n: 2 }, { x: 4, y: 4, n: 2 }, { x: 0, y: 4, n: 5 }, { x: 6, y: 6, n: 2 },
  ];
  // Lances de la solution : [bouclier, bouclier, nombre].
  const LANCE_SOLUTION = [
    [1, 2, 1], [2, 0, 1], [3, 10, 2], [4, 12, 1], [4, 18, 1], [5, 17, 2], [6, 19, 1],
    [8, 7, 2], [8, 14, 1], [9, 0, 1], [10, 19, 1], [11, 16, 1], [12, 15, 2], [13, 9, 2],
    [14, 1, 1], [15, 2, 1], [16, 6, 1], [18, 5, 2], [18, 11, 2],
  ];
  const LANCE_CELL = 38;
  const LANCE_ORIGIN = { x: 36, y: 34 };

  function lanceCenter(shield) {
    return { x: LANCE_ORIGIN.x + shield.x * LANCE_CELL, y: LANCE_ORIGIN.y + shield.y * LANCE_CELL };
  }

  // Les paires de boucliers qui se voient (même ligne ou même colonne, rien entre les deux).
  function lancePairs() {
    const pairs = [];
    LANCE_SHIELDS.forEach((shield, index) => {
      for (const step of [[1, 0], [0, 1]]) {
        let x = shield.x + step[0];
        let y = shield.y + step[1];
        while (x < 7 && y < 7) {
          const other = LANCE_SHIELDS.findIndex(candidate => candidate.x === x && candidate.y === y);
          if (other >= 0) {
            pairs.push({ a: index, b: other, isHorizontal: step[1] === 0, count: 0 });
            break;
          }
          x += step[0];
          y += step[1];
        }
      }
    });
    return pairs;
  }

  function pairsCross(first, second) {
    if (first.isHorizontal === second.isHorizontal) return false;
    const horizontal = first.isHorizontal ? first : second;
    const vertical = first.isHorizontal ? second : first;
    const row = LANCE_SHIELDS[horizontal.a].y;
    const left = Math.min(LANCE_SHIELDS[horizontal.a].x, LANCE_SHIELDS[horizontal.b].x);
    const right = Math.max(LANCE_SHIELDS[horizontal.a].x, LANCE_SHIELDS[horizontal.b].x);
    const column = LANCE_SHIELDS[vertical.a].x;
    const top = Math.min(LANCE_SHIELDS[vertical.a].y, LANCE_SHIELDS[vertical.b].y);
    const bottom = Math.max(LANCE_SHIELDS[vertical.a].y, LANCE_SHIELDS[vertical.b].y);
    return column > left && column < right && row > top && row < bottom;
  }

  function lanceMarkup(from, to, count) {
    const isHorizontal = from.y === to.y;
    const offsets = count === 2 ? [-4, 4] : [0];
    let markup = '';
    for (const offset of offsets) {
      const x1 = isHorizontal ? from.x + 15 : from.x + offset;
      const y1 = isHorizontal ? from.y + offset : from.y + 15;
      const x2 = isHorizontal ? to.x - 15 : to.x + offset;
      const y2 = isHorizontal ? to.y + offset : to.y - 15;
      markup += `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#2a1a10" stroke-width="3.6" stroke-linecap="round"/>
        <path d="M${x1} ${y1} L${x2} ${y2}" stroke="#a8753f" stroke-width="2" stroke-linecap="round"/>`;
      const tip = isHorizontal
        ? `M${x2 + 2} ${y2} l-7 -3 v6 Z`
        : `M${x2} ${y2 + 2} l-3 -7 h6 Z`;
      markup += `<path d="${tip}" fill="#d8dce6" stroke="#5a5f70" stroke-width="0.6"/>`;
    }
    return markup;
  }

  const lanceRoom = {
    id: 'c6-lances',
    goal: 'Relie tous les boucliers par des lances : chaque nombre dit combien de lances il reçoit. Touche l’espace entre deux boucliers pour en poser.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'Un bouclier ne peut être relié qu’aux boucliers qu’il voit en ligne droite, sans rien entre les deux. Compte ses voisins : un 5 qui n’en a que trois reçoit au moins une lance de chacun.',
      'Le 5 du bord gauche a trois voisins : une lance vers celui du coin en haut, deux vers celui du bas, deux vers le 4 de droite. La lance qui brille est fausse ou manquante.',
    ],
    victory: 'Le dernier bouclier s’illumine, et le mur de lances pivote sur un gond secret. Boulon siffle : « Même le maître d’armes n’y arrivait qu’avec son dictionnaire. »',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        floorY: 300,
        banners: [{ x: 16, top: 2, length: 50, color: '#7a1f24' }, { x: 284, top: 2, length: 50, color: '#7a1f24' }],
      });
      svgGroup(`<rect x="${LANCE_ORIGIN.x - 26}" y="${LANCE_ORIGIN.y - 26}" width="${LANCE_CELL * 6 + 52}" height="${LANCE_CELL * 6 + 52}" rx="8" fill="#2e2018" stroke="#6b4226" stroke-width="3"/>
        <rect x="${LANCE_ORIGIN.x - 26}" y="${LANCE_ORIGIN.y - 26}" width="${LANCE_CELL * 6 + 52}" height="${LANCE_CELL * 6 + 52}" rx="8" fill="url(#wood)" opacity="0.35"/>`, svg);
      const pairs = lancePairs();
      const lanceLayer = svgGroup('', svg);
      // Zones à toucher entre deux boucliers.
      pairs.forEach(pair => {
        const from = lanceCenter(LANCE_SHIELDS[pair.a]);
        const to = lanceCenter(LANCE_SHIELDS[pair.b]);
        const zone = pair.isHorizontal
          ? `<rect x="${from.x + 15}" y="${from.y - 14}" width="${to.x - from.x - 30}" height="28" fill="transparent"/>`
          : `<rect x="${from.x - 14}" y="${from.y + 15}" width="28" height="${to.y - from.y - 30}" fill="transparent"/>`;
        pair.zone = svgGroup(zone + '<g class="c6-lance-art"></g>', svg, 'c6-gap');
      });
      const shieldElements = LANCE_SHIELDS.map(shield => {
        const center = lanceCenter(shield);
        return svgGroup(`
          <circle cx="${center.x}" cy="${center.y + 1.5}" r="14" fill="#000" opacity="0.35"/>
          <circle class="c6-shield-face" cx="${center.x}" cy="${center.y}" r="13.5" fill="#2f4a7a" stroke="#d9b45a" stroke-width="2"/>
          <circle cx="${center.x}" cy="${center.y}" r="9.5" fill="none" stroke="#d9b45a" stroke-width="0.7" opacity="0.6"/>
          <text x="${center.x}" y="${center.y + 5}" text-anchor="middle" font-size="14" font-weight="700" font-family="Georgia" fill="#f3e7c4">${shield.n}</text>`, svg, 'c6-lance-shield');
      });
      Game.drawCat(svg, 270, 352, 0.75);
      Game.drawMouse(svg, 236, 352, 1);
      drawBoulon(svg, 30, 352, 0.9);

      api.panel.appendChild(Game.el('div', 'panel-note', 'Touche encore pour deux lances, puis aucune. Jamais de croisement, et tous les boucliers reliés en un seul réseau.'));

      let isDone = false;

      function shieldTotals() {
        const totals = LANCE_SHIELDS.map(() => 0);
        for (const pair of pairs) {
          totals[pair.a] += pair.count;
          totals[pair.b] += pair.count;
        }
        return totals;
      }

      function isConnected() {
        const reached = new Set([0]);
        const stack = [0];
        while (stack.length > 0) {
          const current = stack.pop();
          for (const pair of pairs) {
            if (pair.count === 0) continue;
            let other = -1;
            if (pair.a === current) other = pair.b;
            if (pair.b === current) other = pair.a;
            if (other >= 0 && !reached.has(other)) {
              reached.add(other);
              stack.push(other);
            }
          }
        }
        return reached.size === LANCE_SHIELDS.length;
      }

      function render() {
        for (const pair of pairs) {
          const art = pair.zone.querySelector('.c6-lance-art');
          const from = lanceCenter(LANCE_SHIELDS[pair.a]);
          const to = lanceCenter(LANCE_SHIELDS[pair.b]);
          art.innerHTML = pair.count > 0 ? lanceMarkup(from, to, pair.count) : '';
        }
        const totals = shieldTotals();
        shieldElements.forEach((element, index) => {
          element.classList.toggle('full', totals[index] === LANCE_SHIELDS[index].n);
          element.classList.toggle('over', totals[index] > LANCE_SHIELDS[index].n);
        });
      }

      function checkWin() {
        const totals = shieldTotals();
        const isEveryShieldFull = totals.every((total, index) => total === LANCE_SHIELDS[index].n);
        if (isEveryShieldFull && isConnected()) {
          isDone = true;
          Game.playTone(990, 220);
          api.later(() => api.solve(), 600);
        } else if (isEveryShieldFull) {
          // La règle « tout relié » ne se voit pas sur les boucliers : on la rappelle.
          Game.playSound('wrong');
          api.toast('Les nombres sont bons, mais tous les boucliers doivent être reliés entre eux.', 3500);
        }
      }

      pairs.forEach(pair => {
        tap(pair.zone, () => {
          if (isDone) return;
          api.clearHints();
          const next = (pair.count + 1) % 3;
          if (next > 0 && pair.count === 0) {
            // Les lances ne se croisent pas : celle qui barre le passage frétille.
            const blocker = pairs.find(other => other.count > 0 && pairsCross(pair, other));
            if (blocker !== undefined) {
              Game.wiggle(blocker.zone);
              return;
            }
          }
          pair.count = next;
          Game.playTone(next === 0 ? 300 : 480 + next * 120, 60);
          render();
          // Un bouclier qui reçoit trop de lances rougit et frétille.
          const totals = shieldTotals();
          for (const index of [pair.a, pair.b]) {
            if (totals[index] > LANCE_SHIELDS[index].n) Game.wiggle(shieldElements[index]);
          }
          checkWin();
        });
      });
      render();

      return {
        showHint(level) {
          if (level !== 2) return;
          for (const pair of pairs) {
            const expected = LANCE_SOLUTION.find(entry => (entry[0] === pair.a && entry[1] === pair.b) || (entry[0] === pair.b && entry[1] === pair.a));
            const expectedCount = expected === undefined ? 0 : expected[2];
            if (pair.count !== expectedCount) {
              pair.zone.classList.add('hinted');
              if (pair.count === 0) {
                // Lance manquante : on la dessine en pointillés pour montrer où elle va.
                const from = lanceCenter(LANCE_SHIELDS[pair.a]);
                const to = lanceCenter(LANCE_SHIELDS[pair.b]);
                pair.zone.querySelector('.c6-lance-art').innerHTML = `<path d="M${from.x} ${from.y} L${to.x} ${to.y}" stroke="#f2c14e" stroke-width="3" stroke-dasharray="4 4"/>`;
              }
              return;
            }
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : le trébuchet miniature (téléphone)
     ------------------------------------------------------------------ */

  const LAUNCH = { x: 72, y: 250 };
  const LAUNCH_SPEED = 300;
  const LAUNCH_GRAVITY = 260;
  // Cinq pelotes pour quatre heaumes : un seul tir de réglage. Plus de pelote : Boulon remet les heaumes en place.
  const TREBUCHET_BALLS = 5;
  const TREBUCHET_RESET_MS = 2500;
  const TREBUCHET_HIT_RADIUS = 7;
  // Angles qui touchent (calculés avec la même physique) : caisse 26 à 34°, étagère 60 à 65° (ou 72 à 74° en retombant),
  // fond 20 à 24°, crochet 38 à 42°. Aucun tir n'en décroche deux à la fois.
  const TREBUCHET_TARGETS = [
    { x: 158, y: 214 },
    { x: 204, y: 116 },
    { x: 268, y: 236 },
    { x: 250, y: 178 },
  ];
  // L'étagère et le crochet arrêtent la pelote : pas de tir en cloche qui décroche tout d'un coup.
  const TREBUCHET_WALLS = [
    { x1: 186, y1: 128, x2: 226, y2: 134 },
    { x1: 236, y1: 186, x2: 264, y2: 191 },
  ];

  const trebuchetRoom = {
    id: 'c6-trebuchet',
    goal: 'Décroche les quatre heaumes avec le trébuchet, en cinq pelotes au plus. Penche le téléphone ou garde le doigt sur ▲ ▼ pour régler l’angle.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'Le pointillé rose montre le trajet de la pelote d’avant : corrige l’angle d’après lui. Plus l’angle est grand, plus la pelote monte haut et retombe près.',
      'Vers 30° pour le heaume sur la caisse, 22° pour celui du fond, 40° pour celui du crochet et 62° pour celui de l’étagère.',
    ],
    victory: 'Bong, bong, bong, bong ! Les quatre heaumes roulent par terre. Pépite récupère la pelote : « Je la garde, elle est bien trop douce pour la guerre. »',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        banners: [{ x: 120, top: 18, length: 56, color: '#24407a' }],
        torches: [{ x: 40, y: 130 }],
        racks: [],
      });
      // Étagères et caisses qui portent les heaumes.
      svgGroup(`
        <rect x="186" y="128" width="40" height="6" fill="#6b4226"/><path d="M190 134 l6 10 M222 134 l-6 10" stroke="#4a2e1a" stroke-width="3"/>
        <rect x="140" y="226" width="36" height="74" fill="#7a5230" stroke="#3a2614" stroke-width="1.2"/>
        <path d="M140 226 L176 300 M176 226 L140 300" stroke="#5c3c22" stroke-width="2"/>
        <rect x="248" y="248" width="40" height="52" fill="#7a5230" stroke="#3a2614" stroke-width="1.2"/>
        <path d="M248 266 H288 M248 284 H288" stroke="#5c3c22" stroke-width="2"/>
        <rect x="236" y="186" width="28" height="5" fill="#3a3e4e"/><path d="M262 191 L270 206 V160" stroke="#3a3e4e" stroke-width="3" fill="none"/>`, svg);
      const targets = TREBUCHET_TARGETS.map(target => {
        const group = svgGroup(`<g transform="translate(${target.x} ${target.y})">${HELMET_MARKUP}</g>`, svg, 'c6-target-helmet');
        return { element: group, x: target.x, y: target.y, isDown: false };
      });
      // Le trébuchet : châssis, bras qui pivote, et la pelote.
      svgGroup(`
        <path d="M44 300 L60 254 L76 300 M40 300 H90" stroke="#5c3c22" stroke-width="5" fill="none"/>
        <circle cx="60" cy="254" r="4" fill="#3a3e4e"/>`, svg);
      const arm = svgGroup(`<path d="M60 254 L${60 + 34} 254" stroke="#8a5c34" stroke-width="5" stroke-linecap="round"/><rect x="${60 - 18}" y="247" width="14" height="14" fill="#3a3e4e"/>`, svg, 'c6-arm');
      const aimLine = svgGroup('', svg, 'c6-aim');
      // Le trajet de la dernière pelote, en pointillés, pour corriger le tir suivant.
      const trail = svgGroup('', svg, 'c6-trail');
      const ball = svgGroup('<circle cx="0" cy="0" r="5" fill="#e07aa0"/><path d="M-4 -2 Q0 1 4 -3 M-3 2 Q1 4 4 1" stroke="#b84a78" stroke-width="0.9" fill="none"/>', svg, 'c6-ball');
      ball.style.display = 'none';
      Game.drawCat(svg, 106, 352, 0.85);
      Game.drawMouse(svg, 24, 352, 1);
      const boulon = drawBoulon(svg, 210, 352, 0.95);

      const status = Game.el('div', 'duel-status');
      const angleRow = Game.el('div', 'row');
      const upButton = Game.el('button', 'hold-button half', '▲');
      const downButton = Game.el('button', 'hold-button half', '▼');
      const fireButton = Game.el('button', 'button', 'Lancer !');
      angleRow.append(upButton, downButton);
      api.panel.append(status, angleRow, fireButton);
      Game.addSensorButton(api.panel, api.toast);

      let angle = 45;
      let heldDirection = 0;
      let shot = null;
      let ballsLeft = TREBUCHET_BALLS;
      let isResetting = false;
      let trailPoints = '';

      function knockedCount() {
        return targets.filter(target => target.isDown).length;
      }
      const targetCount = TREBUCHET_TARGETS.length;

      function renderAim() {
        const radians = angle * Math.PI / 180;
        arm.setAttribute('transform', 'rotate(' + (-angle).toFixed(1) + ' 60 254)');
        const endX = LAUNCH.x + Math.cos(radians) * 34;
        const endY = LAUNCH.y - Math.sin(radians) * 34;
        aimLine.innerHTML = `<path d="M${LAUNCH.x} ${LAUNCH.y} L${endX.toFixed(1)} ${endY.toFixed(1)}" stroke="#f2c14e" stroke-width="1.6" stroke-dasharray="3 3"/>`;
        status.textContent = 'Angle : ' + Math.round(angle) + '°   Heaumes : ' + knockedCount() + ' / ' + targetCount + '   Pelotes : ' + '●'.repeat(ballsLeft) + '○'.repeat(TREBUCHET_BALLS - ballsLeft);
        svg.dataset.angle = Math.round(angle);
      }

      // Plus de pelote et des heaumes encore en place : Boulon remet tout debout, on recommence.
      function resetTargets() {
        isResetting = true;
        Game.playSound('wrong');
        replayClass(boulon, 'c6-squeak');
        Game.emote(svg, 210, 296, '😅');
        api.later(() => {
          for (const target of targets) {
            target.isDown = false;
            target.element.classList.remove('c6-knocked');
          }
          ballsLeft = TREBUCHET_BALLS;
          isResetting = false;
          Game.playTone(500, 80);
          renderAim();
        }, TREBUCHET_RESET_MS);
      }

      function holdButton(button, direction) {
        button.addEventListener('pointerdown', event => {
          event.preventDefault();
          heldDirection = direction;
          button.classList.add('pressed');
          angle = clamp(Math.round(angle) + direction, 15, 85);
          renderAim();
        });
        function release() {
          heldDirection = 0;
          button.classList.remove('pressed');
        }
        button.addEventListener('pointerup', release);
        button.addEventListener('pointerleave', release);
        button.addEventListener('pointercancel', release);
      }
      holdButton(upButton, 1);
      holdButton(downButton, -1);

      api.onTilt(tiltX => {
        if (shot !== null) return;
        // Pencher vers la droite : tir plus tendu. Vers la gauche : plus haut.
        angle = clamp(50 - tiltX * 35, 15, 85);
        renderAim();
      });

      function fire() {
        if (shot !== null || isResetting || api.isSolved()) return;
        api.clearHints();
        ballsLeft -= 1;
        const radians = angle * Math.PI / 180;
        shot = { x: LAUNCH.x, y: LAUNCH.y, vx: Math.cos(radians) * LAUNCH_SPEED, vy: -Math.sin(radians) * LAUNCH_SPEED };
        trailPoints = LAUNCH.x + ',' + LAUNCH.y;
        trail.innerHTML = '';
        ball.style.display = '';
        Game.playTone(380, 80);
        renderAim();
      }

      // La pelote est retombée : on garde son trajet en pointillés, et on recharge si besoin.
      function endShot() {
        shot = null;
        ball.style.display = 'none';
        trail.innerHTML = `<polyline points="${trailPoints}" fill="none" stroke="#e07aa0" stroke-width="1.4" stroke-dasharray="2 4" opacity="0.8"/>`;
        const isEverythingDown = knockedCount() === targetCount;
        if (isEverythingDown === false && ballsLeft === 0) resetTargets();
      }

      api.onFrame(elapsed => {
        if (heldDirection !== 0 && shot === null) {
          angle = clamp(angle + heldDirection * 24 * elapsed, 15, 85);
          renderAim();
        }
        if (shot === null) return;
        // Plusieurs petits pas par image, pour ne pas sauter par-dessus un heaume.
        for (let step = 0; step < 4; step += 1) {
          const dt = elapsed / 4;
          shot.vy += LAUNCH_GRAVITY * dt;
          shot.x += shot.vx * dt;
          shot.y += shot.vy * dt;
          for (const target of targets) {
            if (target.isDown) continue;
            if (Math.hypot(shot.x - target.x, shot.y - target.y) < TREBUCHET_HIT_RADIUS) {
              target.isDown = true;
              target.element.classList.add('c6-knocked');
              Game.playTone(740, 160);
              renderAim();
              if (knockedCount() === targetCount) api.later(() => api.solve(), 700);
            }
          }
          // La pelote s'arrête net sur l'étagère ou le crochet.
          const wall = TREBUCHET_WALLS.find(box => shot.x >= box.x1 && shot.x <= box.x2 && shot.y >= box.y1 && shot.y <= box.y2);
          if (wall !== undefined) {
            Game.playTone(200, 60);
            endShot();
            return;
          }
        }
        ball.setAttribute('transform', 'translate(' + shot.x.toFixed(1) + ' ' + shot.y.toFixed(1) + ')');
        trailPoints += ' ' + shot.x.toFixed(1) + ',' + shot.y.toFixed(1);
        const isOver = shot.y > 300 || shot.x > 330 || shot.x < -30;
        if (isOver) endShot();
      });

      fireButton.addEventListener('click', fire);
      api.listen(window, 'keydown', event => {
        if (event.key === 'ArrowUp') angle = clamp(Math.round(angle) + 1, 15, 85);
        else if (event.key === 'ArrowDown') angle = clamp(Math.round(angle) - 1, 15, 85);
        else if (event.key === ' ') fire();
        else return;
        event.preventDefault();
        renderAim();
      });
      renderAim();

      return {
        showHint(level) {
          if (level !== 2) return;
          const next = targets.find(target => !target.isDown);
          if (next !== undefined) next.element.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : les engrenages de la herse (logique, difficile)
     ------------------------------------------------------------------ */

  // La manivelle tourne dans le sens des aiguilles d'une montre ; le tambour doit tourner dans l'autre sens.
  // Cinq roues et huit pivots : une seule disposition marche (vérifié par ordinateur sur toutes les dispositions),
  // une chaîne de quatre roues ; la plus grande ne sert pas. Une vingtaine d'autres dispositions atteignent
  // le tambour, mais dans le mauvais sens, et certaines bloquent le mécanisme.
  const GEAR_CRANK = { x: 70, y: 196, r: 22 };
  const GEAR_DRUM = { x: 230, y: 196, r: 22 };
  const GEAR_SIZES = [12, 15, 18, 22, 26];
  const GEAR_PEGS = [
    { x: 61.58, y: 156.46 }, { x: 106.05, y: 178.68 }, { x: 104.34, y: 207.14 }, { x: 133.66, y: 160.59 },
    { x: 144.01, y: 202.55 }, { x: 154.31, y: 177.98 }, { x: 213.88, y: 160.56 }, { x: 187.92, y: 183.16 },
  ];
  // La chaîne gagnante, depuis la manivelle : [roue, pivot].
  const GEAR_CHAIN = [[2, 1], [1, 3], [0, 5], [3, 7]];
  const GEAR_TRAY = [{ x: 40, y: 288 }, { x: 77, y: 288 }, { x: 120, y: 288 }, { x: 170, y: 288 }, { x: 228, y: 288 }];
  const GEAR_TOLERANCE = 1.6;

  function gearPath(radius) {
    const teeth = Math.max(8, Math.round(radius * 0.75));
    let path = '';
    for (let tooth = 0; tooth < teeth; tooth += 1) {
      const base = tooth / teeth * Math.PI * 2;
      const width = Math.PI * 2 / teeth;
      const points = [
        [base, radius - 3], [base + width * 0.15, radius + 2], [base + width * 0.45, radius + 2], [base + width * 0.6, radius - 3],
      ];
      for (const point of points) {
        const command = path === '' ? 'M' : 'L';
        path += command + (Math.cos(point[0]) * point[1]).toFixed(1) + ' ' + (Math.sin(point[0]) * point[1]).toFixed(1) + ' ';
      }
    }
    return path + 'Z';
  }

  function gearMarkup(radius, color) {
    return `<path d="${gearPath(radius)}" fill="${color}" stroke="#5a4214" stroke-width="1"/>
      <circle r="${(radius * 0.62).toFixed(1)}" fill="none" stroke="#5a4214" stroke-width="1" opacity="0.6"/>
      <path d="M${-radius * 0.5} 0 H${radius * 0.5} M0 ${-radius * 0.5} V${radius * 0.5}" stroke="#7a5a1a" stroke-width="${(radius * 0.16).toFixed(1)}" opacity="0.6"/>
      <circle r="3.4" fill="#3a2614"/>`;
  }

  const gearRoom = {
    id: 'c6-engrenages',
    goal: 'Lève la herse : glisse des roues sur les pivots pour relier la manivelle au tambour, puis tourne. Le tambour doit suivre la flèche bleue.',
    type: 'logique',
    difficulty: 3,
    hints: [
      'La manivelle tourne comme les aiguilles d’une montre, le tambour doit tourner dans l’autre sens : compte les roues entre les deux. Une roue ne se pose que si elle ne chevauche rien.',
      'Il faut quatre des cinq roues ; la plus grande ne sert pas. La roue qui brille va sur le pivot qui brille.',
    ],
    victory: 'Cric, cric, cric… La herse remonte en grinçant, juste assez pour un chat, une souris, une luciole et un écuyer. Boulon passe en dernier et se cogne quand même.',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        floorY: 316,
        banners: [{ x: 22, top: 10, length: 54, color: '#7a1f24' }, { x: 278, top: 10, length: 54, color: '#7a1f24' }],
        rose: false,
      });
      // La herse au-dessus du passage, reliée au tambour par une chaîne.
      const portcullis = svgGroup(`
        <rect x="96" y="-50" width="108" height="${110}" fill="#07080d" opacity="0.7"/>
        <g class="c6-portcullis">
          ${[104, 120, 136, 152, 168, 184, 200].map(x => `<rect x="${x - 2.5}" y="-50" width="5" height="108" fill="url(#c6-steel)"/>`).join('')}
          <rect x="96" y="-10" width="108" height="5" fill="url(#c6-steel)"/><rect x="96" y="26" width="108" height="5" fill="url(#c6-steel)"/>
          ${[104, 120, 136, 152, 168, 184, 200].map(x => `<path d="M${x - 2.5} 58 l2.5 6 l2.5 -6 Z" fill="#9aa0b4"/>`).join('')}
        </g>
        <path d="M86 -60 V66 M214 -60 V66" stroke="#4a453f" stroke-width="12"/>
        <path d="M230 172 V70 H206" stroke="#6a6f84" stroke-width="2" stroke-dasharray="3 2" fill="none"/>`, svg);
      // Le panneau du mécanisme.
      svgGroup(`
        <rect x="36" y="112" width="228" height="140" rx="8" fill="#2e2018" stroke="#6b4226" stroke-width="3"/>
        <rect x="36" y="112" width="228" height="140" rx="8" fill="url(#wood)" opacity="0.3"/>
        <rect x="20" y="262" width="260" height="58" rx="6" fill="#3a2a1c" stroke="#6b4226" stroke-width="2"/>`, svg);
      const pegElements = GEAR_PEGS.map(peg => svgGroup(`<circle cx="${peg.x}" cy="${peg.y}" r="5" fill="#15171e" stroke="#8a8fa8" stroke-width="1.4"/><circle cx="${peg.x}" cy="${peg.y}" r="1.6" fill="#8a8fa8"/>`, svg, 'c6-peg'));
      const crank = svgGroup(`<g transform="translate(${GEAR_CRANK.x} ${GEAR_CRANK.y})"><g class="c6-spin-target">${gearMarkup(GEAR_CRANK.r, '#9aa0b4')}
        <path d="M0 0 L-16 14" stroke="#5c3c22" stroke-width="4" stroke-linecap="round"/><circle cx="-16" cy="14" r="4" fill="#8a5c34"/></g></g>
        <path d="M${GEAR_CRANK.x - 8} ${GEAR_CRANK.y + 38} a40 40 0 0 1 -24 -14" stroke="#f2c14e" stroke-width="2" fill="none"/>
        <path d="M${GEAR_CRANK.x - 36} ${GEAR_CRANK.y + 20} l8 2 l-4 6 Z" fill="#f2c14e"/>`, svg, 'c6-crank');
      const drum = svgGroup(`<g transform="translate(${GEAR_DRUM.x} ${GEAR_DRUM.y})"><g class="c6-spin-target">${gearMarkup(GEAR_DRUM.r, '#9aa0b4')}<circle r="10" fill="#4a3020"/></g></g>
        <path d="M${GEAR_DRUM.x + 4} ${GEAR_DRUM.y + 40} a40 40 0 0 0 26 -12" stroke="#7fd1ff" stroke-width="2" fill="none"/>
        <path d="M${GEAR_DRUM.x + 34} ${GEAR_DRUM.y + 24} l-9 1 l5 7 Z" fill="#7fd1ff"/>
        <text x="${GEAR_DRUM.x + 8}" y="${GEAR_DRUM.y + 56}" text-anchor="middle" font-size="8" fill="#7fd1ff" font-family="Georgia">lève la herse</text>`, svg, 'c6-drum');
      const gears = GEAR_SIZES.map((radius, index) => {
        const home = GEAR_TRAY[index];
        const group = svgGroup(`<g transform="translate(${home.x} ${home.y})"><g class="c6-spin-target">${gearMarkup(radius, 'url(#c6-brass)')}</g></g>`, svg, 'c6-gear');
        return { group, radius, home, peg: -1, handle: null };
      });
      Game.drawCat(svg, 28, 352, 0.7);
      Game.drawMouse(svg, 60, 352, 0.9);
      drawBoulon(svg, 270, 352, 0.9);

      const turnButton = Game.el('button', 'button', 'Tourner la manivelle');
      api.panel.append(Game.el('div', 'panel-note', 'Deux roues qui se touchent tournent en sens contraire. Glisse une roue hors du panneau pour la rendre à la caisse.'), turnButton);

      let isTurning = false;
      let hasSaidWrongWay = false;

      // La roue (ou la manivelle, ou le tambour) que chevaucherait cette roue posée sur ce pivot, sinon null.
      function findOverlappedWheel(gear, peg) {
        const fixed = [
          { wheel: GEAR_CRANK, element: crank },
          { wheel: GEAR_DRUM, element: drum },
        ];
        for (const other of fixed) {
          if (Math.hypot(other.wheel.x - peg.x, other.wheel.y - peg.y) < other.wheel.r + gear.radius - GEAR_TOLERANCE) return other.element;
        }
        for (const other of gears) {
          if (other === gear || other.peg < 0) continue;
          const center = GEAR_PEGS[other.peg];
          if (Math.hypot(center.x - peg.x, center.y - peg.y) < other.radius + gear.radius - GEAR_TOLERANCE) return other.group;
        }
        return null;
      }

      gears.forEach(gear => {
        gear.handle = Game.makeDraggable(svg, gear.group, {
          canDrag: () => !isTurning && !api.isSolved(),
          onDrop(point, offset) {
            api.clearHints();
            const dropped = { x: gear.home.x + offset.x, y: gear.home.y + offset.y };
            let pegIndex = -1;
            let bestDistance = 22;
            GEAR_PEGS.forEach((peg, index) => {
              const distance = Math.hypot(peg.x - dropped.x, peg.y - dropped.y);
              if (distance < bestDistance) {
                bestDistance = distance;
                pegIndex = index;
              }
            });
            if (pegIndex < 0) {
              gear.peg = -1;
              return false;
            }
            // Pivot déjà pris, ou roue trop grande pour la place : elle retourne dans la caisse,
            // et la roue qui gêne frétille.
            const occupant = gears.find(other => other !== gear && other.peg === pegIndex);
            if (occupant !== undefined) {
              Game.wiggle(occupant.group);
              gear.peg = -1;
              return false;
            }
            const blocker = findOverlappedWheel(gear, GEAR_PEGS[pegIndex]);
            if (blocker !== null) {
              Game.wiggle(blocker);
              gear.peg = -1;
              return false;
            }
            gear.peg = pegIndex;
            gear.handle.setOffset(GEAR_PEGS[pegIndex].x - gear.home.x, GEAR_PEGS[pegIndex].y - gear.home.y, 120);
            Game.playTone(600, 50);
            return true;
          },
        });
      });

      // Propage la rotation depuis la manivelle. Renvoie le résultat et le sens de chaque roue entraînée.
      function runMechanism() {
        const wheels = [
          { x: GEAR_CRANK.x, y: GEAR_CRANK.y, r: GEAR_CRANK.r, element: crank, direction: 1 },
          { x: GEAR_DRUM.x, y: GEAR_DRUM.y, r: GEAR_DRUM.r, element: drum, direction: 0 },
        ];
        for (const gear of gears) {
          if (gear.peg < 0) continue;
          const center = GEAR_PEGS[gear.peg];
          wheels.push({ x: center.x, y: center.y, r: gear.radius, element: gear.group, direction: 0 });
        }
        const queue = [0];
        let isJammed = false;
        while (queue.length > 0) {
          const current = wheels[queue.shift()];
          wheels.forEach((other, index) => {
            if (other === current) return;
            const gap = Math.abs(Math.hypot(other.x - current.x, other.y - current.y) - (other.r + current.r));
            if (gap > GEAR_TOLERANCE) return;
            if (other.direction === 0) {
              other.direction = -current.direction;
              queue.push(index);
            } else if (other.direction === current.direction) {
              isJammed = true;
            }
          });
        }
        return { wheels, isJammed, drumDirection: wheels[1].direction };
      }

      function animate(wheels, durationMs) {
        for (const wheel of wheels) {
          if (wheel.direction === 0) continue;
          const spinner = wheel.element.querySelector('.c6-spin-target');
          spinner.classList.add(wheel.direction > 0 ? 'c6-spin-cw' : 'c6-spin-ccw');
          spinner.style.animationDuration = (wheel.r / 10).toFixed(2) + 's';
        }
        api.later(() => {
          for (const wheel of wheels) {
            const spinner = wheel.element.querySelector('.c6-spin-target');
            spinner.classList.remove('c6-spin-cw', 'c6-spin-ccw');
          }
        }, durationMs);
      }

      turnButton.addEventListener('click', () => {
        if (isTurning || api.isSolved()) return;
        api.clearHints();
        const result = runMechanism();
        if (result.isJammed) {
          replayClass(crank, 'c6-jam');
          api.shakeScene();
          Game.playTone(140, 300);
          Game.playSound('wrong');
          Game.emote(svg, GEAR_CRANK.x, GEAR_CRANK.y - 30, '💢');
          return;
        }
        isTurning = true;
        animate(result.wheels, 1800);
        api.later(() => {
          isTurning = false;
        }, 1800);
        if (result.drumDirection === 0) {
          // Seules les roues entraînées tournent : on voit où la chaîne s'arrête.
          Game.emote(svg, GEAR_DRUM.x, GEAR_DRUM.y - 30, '❓');
        } else if (result.drumDirection > 0) {
          // Mauvais sens : la herse, déjà tout en bas, force et tremble.
          Game.playTone(200, 300);
          Game.playSound('wrong');
          replayClass(portcullis, 'c6-strain');
          api.shakeScene();
          Game.emote(svg, GEAR_DRUM.x, GEAR_DRUM.y - 30, '❌');
          // Le sens du tambour est la clé de l'énigme : dit une fois, la flèche bleue montre le reste.
          if (hasSaidWrongWay === false) {
            hasSaidWrongWay = true;
            api.toast('Le tambour tourne à l’envers de la flèche bleue : la herse force vers le bas.', 3500);
          }
        } else {
          portcullis.classList.add('raised');
          [440, 554, 659].forEach((frequency, index) => api.later(() => Game.playTone(frequency, 200), index * 300));
          api.later(() => api.solve(), 1600);
        }
      });
      tap(crank, () => Game.wiggle(crank, true));

      return {
        showHint(level) {
          if (level !== 2) return;
          // La première roue de la chaîne qui n'est pas à sa place, depuis la manivelle.
          for (const link of GEAR_CHAIN) {
            const gear = gears[link[0]];
            const pegIndex = link[1];
            if (gear.peg !== pegIndex) {
              pegElements[pegIndex].classList.add('hinted');
              gear.group.classList.add('hinted');
              return;
            }
          }
          // La chaîne est en place : c'est la roue de trop qui gêne, s'il y en a une.
          const extra = gears.find(gear => gear.peg >= 0 && GEAR_CHAIN.every(link => gears[link[0]] !== gear));
          if (extra !== undefined) extra.group.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : le duel contre Sire Cliquetis (boss)
     ------------------------------------------------------------------ */

  // Manche 1 : sept coups annoncés par un symbole, puis les mêmes sept sans symbole : il faut les avoir retenus.
  // Manche 2 : il reprend son souffle, ses quatre sangles de cuir brillent l'une après l'autre ; il faut les trancher
  // dans le même ordre (une mauvaise sangle ou trop lent : il se redresse, frappe, et montre un nouvel ordre).
  // Manche 3 : la furie, plus rapide, au hasard, avec des coups d'estoc qu'on ne pare pas : on les esquive.
  const DUEL_PATTERN = ['gauche', 'haut', 'droite', 'haut', 'gauche', 'droite', 'droite'];
  const DUEL_FURY = 10;
  const DUEL_HEARTS = 3;
  const DUEL_STRAPS = [{ x: 196, y: 230 }, { x: 234, y: 236 }, { x: 202, y: 262 }, { x: 230, y: 284 }];
  // Temps d'éclat de chaque sangle quand il montre l'ordre, puis temps laissé pour trancher les quatre.
  const STRAP_SHOW_MS = 550;
  const STRAP_CUT_MS = 4500;
  const DUEL_SYMBOLS = { gauche: '◀', haut: '▲', droite: '▶', estoc: '▼' };

  const CLIQUETIS_MARKUP = `
    ${armourMarkup({ plume: '#7a2ad9' })}
    <path d="M17 -48 Q34 -40 30 -16 Q24 -2 17 -6 Z" fill="#24407a" stroke="#d9b45a" stroke-width="1.4"/>
    ${baronEmblemMarkup(24, -28, 6)}
    <path d="M0 -75 Q-4 -96 10 -100 Q6 -90 4 -76 Z" fill="#9a4ae8"/>
    <path d="M-8 -64 H8" stroke="#ff4a3a" stroke-width="1.4" opacity="0.8"/>`;

  const cliquetisRoom = {
    id: 'c6-cliquetis',
    goal: 'Bats Sire Cliquetis en trois manches. Pare chaque coup du côté de son symbole, avec les boutons ou en glissant le doigt.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Manche 1 : retiens ses sept premiers coups, il les refait dans le même ordre sous un « ? ». Manche 2 : regarde l’ordre dans lequel ses sangles brillent, puis touche-les dans cet ordre.',
      'Ses sept coups : ◀ ▲ ▶ ▲ ◀ ▶ ▶. Dans la furie, le symbole rouge ▼ annonce un coup d’estoc : celui-là, on l’esquive vers le bas.',
    ],
    victory: 'Sire Cliquetis lâche son épée, vacille, et s’effondre en un tas de ferraille… qui se met à ronfler. Scotty rengaine avec panache : « En garde, toujours. En retard, jamais. »',
    build(api) {
      const svg = api.scene;
      drawArmoury(svg, {
        banners: [{ x: 34, color: '#7a1f24' }, { x: 266, color: '#7a1f24' }],
        torches: [{ x: 90, y: 118 }, { x: 210, y: 118 }],
        racks: [{ x: 150, y: 70 }],
        carpet: true,
      });
      const cliquetis = drawFigure(svg, CLIQUETIS_MARKUP, 214, 302, 1.45, 'figure c6-cliquetis');
      const swordArm = svgGroup(`<g class="c6-sword">
        <path d="M0 0 L-44 -6" stroke="#e1e5ef" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M-44 -6 l-6 -1" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
        <path d="M2 -6 V6" stroke="#d9b45a" stroke-width="3"/><circle cx="6" cy="0" r="3" fill="#d9b45a"/></g>`, svg, 'c6-sword-arm');
      swordArm.setAttribute('transform', 'translate(185 262)');
      const straps = DUEL_STRAPS.map(strap => svgGroup(`
        <rect x="${strap.x - 14}" y="${strap.y - 14}" width="28" height="28" fill="transparent"/>
        <rect x="${strap.x - 7}" y="${strap.y - 3}" width="14" height="6" rx="2" fill="#7a4a24" stroke="#3a2614" stroke-width="0.8"/>
        <circle class="c6-strap-glint" cx="${strap.x}" cy="${strap.y}" r="9" fill="none" stroke="#ffe27a" stroke-width="2"/>`, svg, 'c6-strap'));
      const tell = svgGroup('', svg, 'c6-tell');
      const cat = Game.drawCat(svg, 92, 304, 1.25);
      Game.drawMouse(svg, 30, 352, 1);
      drawBoulon(svg, 282, 352, 0.9);
      drawLumignon(svg, 40, 250, 1);

      const status = Game.el('div', 'duel-status');
      const controls = Game.el('div', 'row');
      const buttons = {};
      for (const move of ['gauche', 'haut', 'droite', 'estoc']) {
        const label = move === 'estoc' ? '▼ Esquive' : DUEL_SYMBOLS[move];
        const button = Game.el('button', 'button small c6-parry', label);
        button.addEventListener('click', () => answer(move));
        buttons[move] = button;
        controls.appendChild(button);
      }
      const phaseNote = Game.el('div', 'panel-note');
      api.panel.append(status, phaseNote, controls);

      let phase = 1;
      let hearts = DUEL_HEARTS;
      let progress = 0;
      let expected = '';
      let attackTimer = null;
      // Manche 2 : l'ordre des sangles à trancher, et si c'est au joueur de les toucher.
      let strapOrder = [];
      let isCutting = false;
      let token = 0;

      function phaseName() {
        if (phase === 1) return 'Manche 1, les coups';
        if (phase === 2) return 'Manche 2, les sangles';
        return 'Manche 3, la furie';
      }

      function phaseRule() {
        if (phase === 1) return 'Retiens ses 7 coups : il les refait ensuite sans symbole.';
        if (phase === 2) return 'Ses sangles brillent l’une après l’autre : tranche-les dans le même ordre.';
        return 'Symbole rouge ▼ : coup d’estoc, esquive vers le bas.';
      }

      function goalCount() {
        if (phase === 1) return DUEL_PATTERN.length * 2;
        if (phase === 2) return DUEL_STRAPS.length;
        return DUEL_FURY;
      }

      function renderStatus() {
        status.textContent = phaseName() + ' · ' + progress + ' / ' + goalCount() + '   ' + '♥'.repeat(hearts) + '♡'.repeat(DUEL_HEARTS - hearts);
        phaseNote.textContent = phaseRule();
      }

      function poseFor(move) {
        if (move === 'gauche') return 'rotate(40)';
        if (move === 'haut') return 'rotate(80)';
        if (move === 'droite') return 'rotate(-30)';
        if (move === 'estoc') return 'rotate(4) translate(8 0)';
        return 'rotate(15)';
      }

      // Dans la deuxième moitié de la phase 1, il ne montre plus son symbole : un « ? » à la place.
      function isTellHidden() {
        return phase === 1 && progress >= DUEL_PATTERN.length;
      }

      function showTell(move) {
        expected = move;
        svg.dataset.expect = move;
        const color = move === 'estoc' ? '#ff5a4a' : '#f2c14e';
        const symbol = isTellHidden() ? '?' : DUEL_SYMBOLS[move];
        tell.innerHTML = `<circle cx="214" cy="140" r="17" fill="#15171e" stroke="${color}" stroke-width="2.4"/>
          <text x="214" y="147" text-anchor="middle" font-size="18" fill="${color}">${symbol}</text>`;
        swordArm.querySelector('.c6-sword').setAttribute('transform', poseFor(move));
        Game.playTone(move === 'estoc' ? 260 : 420, 70);
      }

      function clearTell() {
        expected = '';
        svg.dataset.expect = '';
        tell.innerHTML = '';
        swordArm.querySelector('.c6-sword').setAttribute('transform', poseFor(''));
      }

      function nextAttackMove() {
        if (phase === 1) return DUEL_PATTERN[progress % DUEL_PATTERN.length];
        const moves = phase === 3 ? ['gauche', 'haut', 'droite', 'estoc'] : ['gauche', 'haut', 'droite'];
        return moves[Math.floor(api.random() * moves.length)];
      }

      function windupMs() {
        if (phase === 3) return 720;
        return 1000;
      }

      // Un coup : il prévient, puis frappe. Il faut répondre avant la frappe.
      // handlers.expectedMove : la bonne réponse ; handlers.onSuccess : la suite si Scotty pare ou esquive.
      function strike(handlers) {
        token += 1;
        const myToken = token;
        showTell(handlers.expectedMove);
        attackTimer = { handlers, token: myToken };
        api.later(() => {
          if (attackTimer === null || attackTimer.token !== myToken) return;
          attackTimer = null;
          clearTell();
          hurt();
        }, windupMs());
      }

      function hurt() {
        hearts -= 1;
        replayClass(cat, 'c6-hurt');
        api.shakeScene();
        Game.playTone(150, 250);
        if (hearts <= 0) {
          api.toast('Touché, encore ! Scotty reprend son souffle… et la manche recommence.', 3500);
          hearts = DUEL_HEARTS;
          progress = 0;
          renderStatus();
          api.later(startPhase, 1800);
          return;
        }
        renderStatus();
        api.later(continuePhase, 700);
      }

      function answer(move) {
        if (api.isSolved()) return;
        if (attackTimer === null) return;
        const handlers = attackTimer.handlers;
        attackTimer = null;
        clearTell();
        if (move !== handlers.expectedMove) {
          hurt();
          return;
        }
        replayClass(cliquetis, 'c6-clang');
        replayClass(cat, move === 'estoc' ? 'c6-dodge' : 'c6-parry-pose');
        Game.playTone(move === 'estoc' ? 600 : 980, 90);
        handlers.onSuccess();
      }

      function startPhase() {
        clearTell();
        progress = 0;
        renderStatus();
        if (phase === 2) {
          for (const strap of straps) strap.classList.remove('cut', 'glint');
          cliquetis.classList.add('c6-panting');
          api.toast('Sire Cliquetis reprend son souffle : ses sangles sont à nu ! Retiens l’ordre où elles brillent.', 4000);
          api.later(showStrapOrder, 2000);
          return;
        }
        cliquetis.classList.remove('c6-panting');
        if (phase === 3) api.toast('« Assez joué ! » La furie de Sire Cliquetis commence. Attention aux coups d’estoc, en rouge.', 4000);
        api.later(continuePhase, phase === 3 ? 1800 : 900);
      }

      function continuePhase() {
        if (api.isSolved()) return;
        if (phase === 2) {
          showStrapOrder();
          return;
        }
        strike({
          expectedMove: nextAttackMove(),
          onSuccess() {
            progress += 1;
            renderStatus();
            if (progress >= goalCount()) {
              finishPhase();
              return;
            }
            // Fin des six coups annoncés : la règle change, il faut le dire.
            if (phase === 1 && progress === DUEL_PATTERN.length) {
              Game.emote(svg, 214, 120, '🤫');
              api.toast('« Et maintenant, les mêmes, sans prévenir ! »', 3000);
              api.later(continuePhase, 2200);
              return;
            }
            api.later(continuePhase, phase === 3 ? 420 : 600);
          },
        });
      }

      // Les sangles encore entières brillent l'une après l'autre, dans un ordre nouveau à chaque fois.
      function showStrapOrder() {
        if (api.isSolved()) return;
        token += 1;
        const myToken = token;
        isCutting = false;
        svg.dataset.strapOrder = '';
        cliquetis.classList.add('c6-panting');
        strapOrder = [];
        for (let index = 0; index < straps.length; index += 1) {
          if (straps[index].classList.contains('cut') === false) strapOrder.push(index);
        }
        // Mélange de Fisher-Yates avec le hasard de la salle.
        for (let index = strapOrder.length - 1; index > 0; index -= 1) {
          const other = Math.floor(api.random() * (index + 1));
          const kept = strapOrder[index];
          strapOrder[index] = strapOrder[other];
          strapOrder[other] = kept;
        }
        strapOrder.forEach((strapIndex, step) => {
          api.later(() => {
            if (token !== myToken) return;
            straps[strapIndex].classList.add('glint');
            Game.playTone(660 + step * 110, 120);
          }, step * STRAP_SHOW_MS);
          api.later(() => {
            if (token !== myToken) return;
            straps[strapIndex].classList.remove('glint');
          }, step * STRAP_SHOW_MS + STRAP_SHOW_MS - 120);
        });
        // À toi : il faut trancher avant qu'il ne se redresse.
        api.later(() => {
          if (token !== myToken) return;
          isCutting = true;
          svg.dataset.strapOrder = strapOrder.join(',');
          Game.emote(svg, 214, 120, '⚔️');
          api.later(() => {
            if (token !== myToken || isCutting === false) return;
            counterAttack();
          }, STRAP_CUT_MS);
        }, strapOrder.length * STRAP_SHOW_MS);
      }

      // Trop lent, ou mauvaise sangle : il se redresse et frappe un coup à parer,
      // avant que les sangles ne brillent de nouveau, dans un autre ordre.
      function counterAttack() {
        token += 1;
        isCutting = false;
        svg.dataset.strapOrder = '';
        for (const strap of straps) strap.classList.remove('glint');
        cliquetis.classList.remove('c6-panting');
        Game.emote(svg, 214, 120, '💢');
        const move = ['gauche', 'haut', 'droite'][Math.floor(api.random() * 3)];
        api.later(() => {
          strike({
            expectedMove: move,
            onSuccess() {
              cliquetis.classList.add('c6-panting');
              api.later(showStrapOrder, 900);
            },
          });
        }, 500);
      }

      straps.forEach((strap, index) => {
        tap(strap, () => {
          if (phase !== 2 || isCutting === false || strap.classList.contains('cut')) return;
          if (index !== strapOrder[0]) {
            Game.wiggle(strap);
            counterAttack();
            return;
          }
          strapOrder.shift();
          strap.classList.add('cut');
          Game.playTone(1200, 90);
          replayClass(cliquetis, 'c6-clang');
          progress += 1;
          renderStatus();
          if (progress >= DUEL_STRAPS.length) {
            token += 1;
            isCutting = false;
            svg.dataset.strapOrder = '';
            finishPhase();
          }
        });
      });

      function finishPhase() {
        clearTell();
        if (phase === 3) {
          cliquetis.classList.add('c6-defeated');
          swordArm.classList.add('c6-dropped');
          api.later(() => api.solve(), 1400);
          return;
        }
        phase += 1;
        hearts = DUEL_HEARTS;
        api.later(startPhase, 900);
      }

      listenSwipes(svg, direction => {
        if (direction === 'bas') answer('estoc');
        else answer(direction);
      });
      api.listen(window, 'keydown', event => {
        const moves = { ArrowLeft: 'gauche', ArrowUp: 'haut', ArrowRight: 'droite', ArrowDown: 'estoc' };
        if (moves[event.key] === undefined) return;
        event.preventDefault();
        answer(moves[event.key]);
      });

      clearTell();
      renderStatus();
      api.toast('« En garde, petit chat ! » Lis son symbole, et pare du même côté.', 3500);
      api.later(startPhase, 1500);

      return {
        showHint(level) {
          if (level !== 2) return;
          if (phase === 2 && isCutting && strapOrder.length > 0) straps[strapOrder[0]].classList.add('hinted');
          else if (expected !== '') buttons[expected].classList.add('hinted');
        },
      };
    },
  };

  Game.addRooms('chateau', 'c6', [
    boulonRoom,
    crossbowRoom,
    mirrorRoom,
    clockRoom,
    dominoRoom,
    juggleRoom,
    lanceRoom,
    trebuchetRoom,
    gearRoom,
    cliquetisRoom,
  ]);
})();
