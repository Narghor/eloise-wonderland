'use strict';

/* Aventure 1, chapitre 5 : les cachots.
   Même format de salle que chapitre1.js. Lumignon la luciole éclaire le chemin,
   et chaque salle libère un animal du village enfermé par le Baron.
   Nouveautés : Lumignon guidé dans le noir, la serrure à goupilles, la ronde des gardes
   au tour par tour, le code frappé au mur, la manivelle, les bottes à pousser,
   les pattes de l'en-tête, et un boss qui se gagne en comptant. */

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

  /* ---------- Décor partagé des cachots ---------- */

  const DUNGEON_DEFS = `
    <defs>
      <radialGradient id="c5-torch-glow">
        <stop offset="0" stop-color="#ffb04a" stop-opacity="0.5"/>
        <stop offset="0.45" stop-color="#ff8a2a" stop-opacity="0.16"/>
        <stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="c5-ceiling" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#05060c" stop-opacity="0.95"/>
        <stop offset="1" stop-color="#05060c" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="c5-iron" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#2c2f3c"/>
        <stop offset="0.45" stop-color="#848aa0"/>
        <stop offset="1" stop-color="#2a2d39"/>
      </linearGradient>
      <linearGradient id="c5-brass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ecc874"/>
        <stop offset="1" stop-color="#9a7230"/>
      </linearGradient>
      <linearGradient id="c5-pit" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#03040a" stop-opacity="0"/>
        <stop offset="0.35" stop-color="#03040a" stop-opacity="0.6"/>
        <stop offset="1" stop-color="#03040a" stop-opacity="1"/>
      </linearGradient>
      <pattern id="c5-flags" width="44" height="22" patternUnits="userSpaceOnUse">
        <rect width="44" height="22" fill="#171924"/>
        <rect x="1" y="1" width="20" height="9" rx="2" fill="#2f3248"/>
        <rect x="23" y="1" width="20" height="9" rx="2" fill="#2a2d41"/>
        <rect x="-10" y="12" width="20" height="9" rx="2" fill="#2c2f44"/>
        <rect x="12" y="12" width="20" height="9" rx="2" fill="#32364d"/>
        <rect x="34" y="12" width="20" height="9" rx="2" fill="#2c2f44"/>
        <path d="M2 1.8 H20 M24 1.8 H42 M13 12.8 H31" stroke="#474c66" stroke-width="0.8" opacity="0.7"/>
      </pattern>
    </defs>`;

  // Fond des cachots : mur de pierre froide, plafond noyé d'ombre, sol dallé.
  function drawDungeon(svg, floorY) {
    svgGroup(DUNGEON_DEFS + `
      <rect x="-300" y="-600" width="900" height="${600 + floorY}" fill="url(#stones)"/>
      <rect x="-300" y="-600" width="900" height="${600 + floorY}" fill="#0a1020" opacity="0.35"/>
      <rect x="-300" y="-600" width="900" height="560" fill="#05060c"/>
      <rect x="-300" y="-41" width="900" height="130" fill="url(#c5-ceiling)"/>
      <rect x="-300" y="${floorY}" width="900" height="400" fill="url(#c5-flags)"/>
      <rect x="-300" y="${floorY - 2}" width="900" height="5" fill="#0d0e16" opacity="0.8"/>
      <rect x="-300" y="${floorY + 3}" width="900" height="18" fill="#000" opacity="0.25"/>`, svg);
  }

  // Une torche murale allumée, avec sa flaque de lumière chaude sur la pierre.
  function torchMarkup(x, y) {
    return `<circle class="glow-pulse" cx="${x}" cy="${y - 10}" r="90" fill="url(#c5-torch-glow)"/>` +
      torchBodyMarkup(x, y) + flameMarkup(x, y);
  }

  function torchBodyMarkup(x, y) {
    return `
      <path d="M${x - 9} ${y + 14} h18 l-3 6 h-12 Z" fill="#3a3e4e"/>
      <path d="M${x - 4} ${y - 2} L${x - 2} ${y + 18} H${x + 2} L${x + 4} ${y - 2} Z" fill="#6b4226"/>
      <path d="M${x - 6} ${y - 5} h12 l-2 5 h-8 Z" fill="#4a4f62"/>`;
  }

  function flameMarkup(x, y) {
    return `
      <g class="flicker">
        <path d="M${x} ${y - 26} Q${x + 9} ${y - 13} ${x + 4} ${y - 5} Q${x} ${y - 2} ${x - 4} ${y - 5} Q${x - 9} ${y - 13} ${x} ${y - 26} Z" fill="#ff8f2a"/>
        <path d="M${x} ${y - 17} Q${x + 4} ${y - 10} ${x} ${y - 6} Q${x - 4} ${y - 10} ${x} ${y - 17} Z" fill="#ffe27a"/>
      </g>`;
  }

  // Barreaux de fer, chacun ombré comme un cylindre.
  function barsMarkup(x, y, width, height) {
    let markup = '';
    for (let barX = x + 6; barX < x + width - 3; barX += 13) {
      markup += `<rect x="${barX}" y="${y}" width="4.5" height="${height}" fill="url(#c5-iron)"/>`;
    }
    markup += `<rect x="${x}" y="${y}" width="${width}" height="6" fill="url(#c5-iron)"/>`;
    markup += `<rect x="${x}" y="${y + height * 0.55}" width="${width}" height="4" fill="url(#c5-iron)"/>`;
    markup += `<rect x="${x}" y="${y + height - 6}" width="${width}" height="6" fill="url(#c5-iron)"/>`;
    return markup;
  }

  function strawMarkup(random, x, y, width) {
    let markup = `<ellipse cx="${x + width / 2}" cy="${y}" rx="${width / 2 + 4}" ry="5" fill="#6b5222" opacity="0.6"/>`;
    for (let i = 0; i < width / 2.2; i += 1) {
      const startX = x + random() * width;
      const angle = (random() - 0.5) * 1.6;
      const length = 6 + random() * 8;
      const color = random() < 0.5 ? '#c9a54a' : '#a8873a';
      markup += `<path d="M${startX.toFixed(1)} ${y + 2} l${(Math.sin(angle) * length).toFixed(1)} ${(-Math.cos(angle) * length).toFixed(1)}" stroke="${color}" stroke-width="1.3" stroke-linecap="round"/>`;
    }
    return markup;
  }

  // Toile d'araignée accrochée dans un coin (x, y = le coin).
  function cobwebMarkup(x, y, size) {
    let markup = '<g stroke="#c9cbd8" stroke-width="0.6" fill="none" opacity="0.55">';
    for (let i = 0; i <= 4; i += 1) {
      const angle = i / 4 * Math.PI / 2;
      markup += `<path d="M${x} ${y} L${(x + Math.cos(angle) * size).toFixed(1)} ${(y + Math.sin(angle) * size).toFixed(1)}"/>`;
    }
    for (let ring = 1; ring <= 3; ring += 1) {
      const radius = size * ring / 3.4;
      markup += `<path d="M${x + radius} ${y} Q${x + radius * 0.8} ${y + radius * 0.8} ${x} ${y + radius}"/>`;
    }
    return markup + '</g>';
  }

  // Toile ronde tendue en l'air, avec son araignée au centre.
  function roundWebMarkup(x, y, radius) {
    let markup = `<g stroke="#d8dae6" stroke-width="0.7" fill="none">`;
    for (let i = 0; i < 8; i += 1) {
      const angle = i / 8 * Math.PI * 2;
      markup += `<path d="M${x} ${y} L${(x + Math.cos(angle) * radius).toFixed(1)} ${(y + Math.sin(angle) * radius).toFixed(1)}"/>`;
    }
    for (let ring = 1; ring <= 3; ring += 1) {
      markup += `<circle cx="${x}" cy="${y}" r="${(radius * ring / 3.3).toFixed(1)}"/>`;
    }
    markup += '</g>';
    markup += `<circle cx="${x}" cy="${y}" r="2.4" fill="#2a2a33"/>` +
      `<path d="M${x - 3} ${y - 2} l-3 -2 M${x + 3} ${y - 2} l3 -2 M${x - 3} ${y + 2} l-3 2 M${x + 3} ${y + 2} l3 2" stroke="#2a2a33" stroke-width="0.9"/>`;
    return markup;
  }

  function chainMarkup(x, fromY, toY) {
    let markup = '';
    for (let y = fromY; y < toY; y += 7) {
      const isFlat = ((y - fromY) / 7) % 2 === 0;
      markup += isFlat
        ? `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="4" fill="none" stroke="#6a6f84" stroke-width="1.6"/>`
        : `<rect x="${x - 0.8}" y="${y - 4}" width="1.6" height="8" rx="0.8" fill="#4a4f62"/>`;
    }
    return markup;
  }

  // Une goutte qui tombe du plafond, et sa flaque qui frémit.
  function dripMarkup(x, fromY, toY, delay) {
    return `
      <ellipse cx="${x}" cy="${toY + 2}" rx="12" ry="2.6" fill="#22304a" opacity="0.8"/>
      <g class="c5-drip" style="--drop:${toY - fromY}px; animation-delay:${delay}s">
        <path d="M${x} ${fromY - 4} Q${x + 2.4} ${fromY} ${x} ${fromY + 1.5} Q${x - 2.4} ${fromY} ${x} ${fromY - 4} Z" fill="#9fc3e8"/>
      </g>
      <ellipse class="c5-splash" style="animation-delay:${delay}s" cx="${x}" cy="${toY + 2}" rx="4" ry="1" fill="none" stroke="#9fc3e8" stroke-width="0.8"/>`;
  }

  /* ---------- Les personnages ---------- */

  // Lumignon la luciole (même dessin qu'au chapitre 4). Origine : sous son ventre.
  const LUMIGNON_MARKUP = `
    <defs>
      <radialGradient id="c5-lumignon-glow">
        <stop offset="0" stop-color="#fff7a0" stop-opacity="0.85"/>
        <stop offset="1" stop-color="#fff7a0" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g class="c5-hover">
      <circle class="glow-pulse" cx="0" cy="-8" r="15" fill="url(#c5-lumignon-glow)"/>
      <ellipse class="c5-wing" cx="-4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(-28 -4.5 -12)"/>
      <ellipse class="c5-wing" cx="4.5" cy="-12" rx="5" ry="2.8" fill="#ffffff" opacity="0.6" transform="rotate(28 4.5 -12)"/>
      <ellipse cx="0" cy="-6.5" rx="3.2" ry="4.6" fill="#f4e04d"/>
      <path d="M-2.6 -5 H2.6 M-2.4 -3 H2.4" stroke="#c9b23a" stroke-width="0.6"/>
      <circle cx="0" cy="-12.4" r="2.5" fill="#5a4a2a"/>
      <path d="M-1 -14.4 Q-3 -18 -5 -18.6 M1 -14.4 Q3 -18 5 -18.6" stroke="#5a4a2a" stroke-width="0.7" fill="none"/>
      <circle cx="-0.9" cy="-12.8" r="0.55" fill="#fff"/>
      <circle cx="0.9" cy="-12.8" r="0.55" fill="#fff"/>
    </g>`;

  function drawLumignon(parent, x, y, scale) {
    const lumignon = svgGroup(LUMIGNON_MARKUP, parent, 'lumignon');
    lumignon.dataset.scale = scale;
    Game.moveCat(lumignon, x, y, 0);
    return lumignon;
  }

  // Place un dessin (origine sous ses pieds) à une position et une taille données.
  // Le dessin est enveloppé dans .c5-body pour pouvoir l'animer sans gêner sa position.
  function drawFigure(parent, markup, x, y, scale, className) {
    const figure = svgGroup('<g class="c5-body">' + markup + '</g>', parent, className || 'figure');
    figure.dataset.scale = scale;
    Game.moveCat(figure, x, y, 0);
    return figure;
  }

  const DOG_HEAD = `
    <ellipse cx="-13" cy="-2" rx="6" ry="12" fill="#7a4a24" transform="rotate(16 -13 -2)"/>
    <ellipse cx="13" cy="-2" rx="6" ry="12" fill="#7a4a24" transform="rotate(-16 13 -2)"/>
    <circle cx="0" cy="-4" r="13" fill="#c98b4e"/>
    <path d="M-4 -16 Q0 -10 4 -16" fill="#e0a76a"/>
    <ellipse cx="0" cy="3" rx="8" ry="6" fill="#f1dcc0"/>
    <ellipse cx="0" cy="-0.5" rx="3" ry="2.2" fill="#2a1a10"/>
    <circle cx="-5" cy="-8" r="2" fill="#2a1a10"/><circle cx="5" cy="-8" r="2" fill="#2a1a10"/>
    <circle cx="-4.4" cy="-8.6" r="0.7" fill="#fff"/><circle cx="5.6" cy="-8.6" r="0.7" fill="#fff"/>
    <path d="M-3 4 Q0 6 3 4" stroke="#2a1a10" stroke-width="0.9" fill="none"/>
    <path d="M-1.8 5 Q0 11 1.8 5 Z" fill="#e8748a"/>`;

  const GOAT_HEAD = `
    <path d="M-6 -14 Q-13 -25 -4 -27 Q-7 -21 -3 -15 Z" fill="#cbb79a"/>
    <path d="M6 -14 Q13 -25 4 -27 Q7 -21 3 -15 Z" fill="#cbb79a"/>
    <ellipse cx="-14" cy="-7" rx="7" ry="3" fill="#e2ddd4" transform="rotate(22 -14 -7)"/>
    <ellipse cx="14" cy="-7" rx="7" ry="3" fill="#e2ddd4" transform="rotate(-22 14 -7)"/>
    <path d="M-10 -14 Q0 -19 10 -14 L7 8 Q0 14 -7 8 Z" fill="#f3efe8"/>
    <ellipse cx="-5" cy="-6" rx="2.7" ry="2.3" fill="#e8c35a"/><rect x="-6.5" y="-6.6" width="3" height="1.2" fill="#222"/>
    <ellipse cx="5" cy="-6" rx="2.7" ry="2.3" fill="#e8c35a"/><rect x="3.5" y="-6.6" width="3" height="1.2" fill="#222"/>
    <ellipse cx="0" cy="6" rx="4.2" ry="2.6" fill="#e3b6b6"/>
    <path d="M-1.4 5.5 h0.8 M0.6 5.5 h0.8" stroke="#8a5a5a" stroke-width="0.8"/>
    <path d="M-2.4 11 Q0 21 2.4 11 Z" fill="#e2ddd4"/>`;

  const FROG = `
    <ellipse cx="0" cy="-6" rx="10" ry="7" fill="#5f9e3f"/>
    <ellipse cx="0" cy="-4" rx="6.5" ry="4.5" fill="#bfe08a"/>
    <circle cx="-5" cy="-12" r="3.6" fill="#5f9e3f"/><circle cx="5" cy="-12" r="3.6" fill="#5f9e3f"/>
    <circle cx="-5" cy="-12.4" r="2.4" fill="#fff"/><circle cx="5" cy="-12.4" r="2.4" fill="#fff"/>
    <circle cx="-4.6" cy="-12.2" r="1.3" fill="#111"/><circle cx="5.4" cy="-12.2" r="1.3" fill="#111"/>
    <path d="M-4 -7 Q0 -4.5 4 -7" stroke="#2f5a20" stroke-width="0.9" fill="none"/>
    <ellipse cx="-8" cy="-0.6" rx="4" ry="1.6" fill="#4d8a32"/><ellipse cx="8" cy="-0.6" rx="4" ry="1.6" fill="#4d8a32"/>`;

  const DONKEY_HEAD = `
    <path d="M-9 -18 Q-16 -40 -11 -44 Q-5 -36 -5 -18 Z" fill="#8f8379"/>
    <path d="M-9 -20 Q-13 -36 -10.5 -39 Q-7.5 -33 -7 -20 Z" fill="#e4b5b5"/>
    <path d="M9 -18 Q16 -40 11 -44 Q5 -36 5 -18 Z" fill="#8f8379"/>
    <path d="M9 -20 Q13 -36 10.5 -39 Q7.5 -33 7 -20 Z" fill="#e4b5b5"/>
    <path d="M-11 -16 Q0 -24 11 -16 L9 6 Q0 10 -9 6 Z" fill="#a0948a"/>
    <path d="M-3 -24 Q0 -30 3 -24 Q2 -20 0 -19 Q-2 -20 -3 -24 Z" fill="#4a3f38"/>
    <ellipse cx="0" cy="8" rx="9.5" ry="7.5" fill="#e9e1d6"/>
    <ellipse cx="-3.4" cy="8" rx="1.3" ry="1.8" fill="#5a4a40"/><ellipse cx="3.4" cy="8" rx="1.3" ry="1.8" fill="#5a4a40"/>
    <circle cx="-5.5" cy="-7" r="2" fill="#2a201a"/><circle cx="5.5" cy="-7" r="2" fill="#2a201a"/>
    <circle cx="-4.9" cy="-7.6" r="0.7" fill="#fff"/><circle cx="6.1" cy="-7.6" r="0.7" fill="#fff"/>
    <path d="M-3 12.5 Q0 14.5 3 12.5" stroke="#5a4a40" stroke-width="0.9" fill="none"/>`;

  const ROOSTER = `
    <path d="M8 -20 Q22 -34 20 -14 Q26 -22 24 -6 Q18 -10 10 -8 Z" fill="#2f5a3a"/>
    <path d="M10 -18 Q20 -28 19 -12" stroke="#4a8a5a" stroke-width="1.5" fill="none"/>
    <ellipse cx="0" cy="-12" rx="12" ry="10" fill="#c8642a"/>
    <path d="M-6 -12 Q2 -6 10 -12 Q4 -4 -6 -6 Z" fill="#a34f20"/>
    <circle cx="-8" cy="-24" r="6.5" fill="#d9783a"/>
    <path d="M-12 -30 q1 -5 3 -1 q1 -5 3 0 q2 -4 3 1 Z" fill="#d93b30"/>
    <path d="M-14.5 -24 L-19 -22.5 L-14.5 -21 Z" fill="#f2c14e"/>
    <path d="M-13 -20 q-1 5 1.5 5 q1.5 -2 0 -5 Z" fill="#d93b30"/>
    <circle cx="-10" cy="-25" r="1.3" fill="#111"/>
    <path d="M-3 -2 V3 M3 -2 V3 M-3 3 h-3 M3 3 h-3" stroke="#e0a030" stroke-width="1.2"/>`;

  const PIGLET = `
    <ellipse cx="0" cy="-8" rx="11" ry="8.5" fill="#f2a7b5"/>
    <path d="M10 -10 q5 -1 3 3 q-2 2 -1 -1" stroke="#d98596" stroke-width="1" fill="none"/>
    <path d="M-10 -15 L-7 -21 L-4 -15 Z" fill="#e8909f"/>
    <path d="M-2 -15 L1 -21 L3 -15 Z" fill="#e8909f"/>
    <ellipse cx="-7" cy="-8" rx="3.6" ry="2.8" fill="#e8909f"/>
    <circle cx="-8" cy="-8" r="0.7" fill="#a0505e"/><circle cx="-6" cy="-8" r="0.7" fill="#a0505e"/>
    <circle cx="-5" cy="-12.5" r="1" fill="#222"/><circle cx="-1" cy="-12.5" r="1" fill="#222"/>
    <path d="M-6 -1 V0.6 M-1 -1 V0.6 M4 -1 V0.6 M7 -1 V0.6" stroke="#d98596" stroke-width="2" stroke-linecap="round"/>`;

  const DUCKLING = `
    <ellipse cx="0" cy="-5" rx="6" ry="5" fill="#f6d44a"/>
    <circle cx="-3" cy="-11" r="3.8" fill="#f6d44a"/>
    <path d="M-6.5 -11 L-9.5 -10 L-6.5 -9 Z" fill="#f08a24"/>
    <circle cx="-3.6" cy="-12" r="0.8" fill="#222"/>
    <path d="M3 -6 q3 -1 2 2" stroke="#e0b830" stroke-width="1" fill="none"/>`;

  const DUCK = `
    <path d="M8 -12 Q16 -16 14 -8 Z" fill="#d8d2c4"/>
    <ellipse cx="0" cy="-9" rx="12" ry="8" fill="#f1ede4"/>
    <path d="M-4 -10 Q4 -4 10 -9" stroke="#c9c2b2" stroke-width="1.4" fill="none"/>
    <path d="M-8 -14 Q-10 -24 -4 -26 Q2 -26 1 -18 Z" fill="#f1ede4"/>
    <circle cx="-4" cy="-22" r="5.5" fill="#f1ede4"/>
    <path d="M-9 -22 L-15 -21 L-9 -19 Z" fill="#f08a24"/>
    <circle cx="-5.5" cy="-23" r="1" fill="#222"/>
    <path d="M-2 -1 V2 M3 -1 V2" stroke="#f08a24" stroke-width="1.5"/>`;

  const RABBIT = `
    <ellipse cx="0" cy="-9" rx="10" ry="9" fill="#eeeae4"/>
    <circle cx="9" cy="-5" r="3.5" fill="#ffffff"/>
    <circle cx="-5" cy="-20" r="7" fill="#eeeae4"/>
    <ellipse cx="-8" cy="-34" rx="2.8" ry="9" fill="#eeeae4" transform="rotate(-12 -8 -34)"/>
    <ellipse cx="-8" cy="-34" rx="1.4" ry="6.5" fill="#f2b8c2" transform="rotate(-12 -8 -34)"/>
    <ellipse cx="-2" cy="-34" rx="2.8" ry="9" fill="#eeeae4" transform="rotate(10 -2 -34)"/>
    <ellipse cx="-2" cy="-34" rx="1.4" ry="6.5" fill="#f2b8c2" transform="rotate(10 -2 -34)"/>
    <circle cx="-8" cy="-21" r="1.3" fill="#3a2a2a"/><circle cx="-2.6" cy="-21" r="1.3" fill="#3a2a2a"/>
    <ellipse cx="-5.4" cy="-17.6" rx="1.4" ry="1" fill="#e48a9a"/>
    <path d="M-10 -1 h5 M1 -1 h5" stroke="#d8d2ca" stroke-width="2.4" stroke-linecap="round"/>`;

  // Un rat garde, vu de dessus, tourné vers la droite (on le fait pivoter).
  const GUARD_TOP = `
    <ellipse cx="-2" cy="0" rx="10" ry="7.5" fill="#7d6e63"/>
    <path d="M-11 0 Q-18 4 -20 -3" stroke="#e0a0a8" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M6 -5 L14 0 L6 5 Z" fill="#8f8075"/>
    <circle cx="14.5" cy="0" r="1.4" fill="#e48a9a"/>
    <circle cx="5" cy="-5.5" r="2.6" fill="#b79a92"/><circle cx="5" cy="5.5" r="2.6" fill="#b79a92"/>
    <circle cx="0" cy="0" r="5" fill="#5a6075"/><circle cx="0" cy="0" r="2" fill="#8a90a5"/>
    <circle cx="12" cy="7" r="4" fill="#ffd76a" opacity="0.4"/>
    <circle cx="12" cy="7" r="2.4" fill="#ffd76a"/>`;

  // Un rat qui trotte, vu de côté, tourné vers la droite.
  const RAT_SIDE = `
    <ellipse cx="0" cy="0" rx="22" ry="3" fill="#000" opacity="0.3"/>
    <path d="M-14 -6 Q-26 -4 -30 -12" stroke="#e0a0a8" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <ellipse cx="-2" cy="-9" rx="14" ry="8" fill="#7d6e63"/>
    <path d="M8 -15 Q18 -12 20 -7 Q14 -3 8 -4 Z" fill="#8f8075"/>
    <circle cx="20" cy="-7.5" r="1.6" fill="#e48a9a"/>
    <circle cx="9" cy="-16" r="3.6" fill="#b79a92"/>
    <circle cx="13" cy="-11" r="1.3" fill="#111"/>
    <path d="M2 -17 Q8 -24 14 -17 Z" fill="#5a6075"/>
    <path d="M-8 -2 l-2 3 M2 -2 l2 3" stroke="#5a4c42" stroke-width="2" stroke-linecap="round"/>`;

  const BARREL_SIDE = `
    <ellipse cx="0" cy="0" rx="16" ry="2.6" fill="#000" opacity="0.3"/>
    <g class="c5-roll">
      <circle cx="0" cy="-14" r="14" fill="#7a4a26"/>
      <circle cx="0" cy="-14" r="14" fill="none" stroke="#3a3e4e" stroke-width="2.4"/>
      <circle cx="0" cy="-14" r="8" fill="none" stroke="#5c3518" stroke-width="1.4"/>
      <path d="M-14 -14 H14 M0 -28 V0" stroke="#5c3518" stroke-width="1.2"/>
    </g>`;

  /* ------------------------------------------------------------------
     Salle 1 : les trois torches (astuce, facile). Nouvelle notion : guider Lumignon
     ------------------------------------------------------------------ */

  const LUMIGNON_SPEED = 75;

  const torchRoom = {
    id: 'c5-torches',
    goal: 'Rallume les 3 torches en y amenant Lumignon. Touche l’écran là où il doit voler, et contourne les toiles d’araignée.',
    type: 'astuce',
    difficulty: 1,
    hints: [
      'Touche l’écran (ou bouge la souris) : Lumignon vole doucement vers ce point et éclaire autour de lui. Les braises rouges trahissent les torches éteintes.',
      'Une torche à gauche, une en haut à droite, une à droite de la porte. Lumignon doit les frôler. Contourne les toiles d’araignée : il s’y prend les ailes.',
    ],
    victory: 'Les trois torches flambent. Lumignon, fier comme un paon, fait trois loopings. « Joli travail, petite flamme », salue Scotty en soulevant son chapeau.',
    build(api) {
      const svg = api.scene;
      drawDungeon(svg, 300);
      const TORCHES = [{ x: 36, y: 150 }, { x: 262, y: 112 }, { x: 214, y: 238 }];
      const WEBS = [{ x: 150, y: 122, r: 26 }, { x: 86, y: 238, r: 20 }, { x: 254, y: 186, r: 18 }];
      svgGroup(`
        <path d="M118 300 V214 Q150 186 182 214 V300 Z" fill="#100f16"/>
        <path d="M122 300 V216 Q150 192 178 216 V300 Z" fill="url(#wood)"/>
        <path d="M122 236 H178 M122 278 H178" stroke="#2c2f3c" stroke-width="5"/>
        <circle cx="170" cy="258" r="3" fill="#c9a24a"/>
        <path d="M112 212 Q150 178 188 212" stroke="#3a3e52" stroke-width="7" fill="none"/>
        ${chainMarkup(64, 0, 96)}
        ${chainMarkup(76, 0, 70)}
        <path d="M60 96 h20 v6 h-20 Z" fill="#4a4f62"/>
        ${strawMarkup(api.random, 10, 312, 60)}
        ${strawMarkup(api.random, 222, 318, 50)}
        ${dripMarkup(196, 70, 318, 0)}
        ${cobwebMarkup(-4, 40, 50)}
      `, svg);
      const torches = TORCHES.map(spot => {
        const group = svgGroup(torchBodyMarkup(spot.x, spot.y) + '<g class="c5-flame-slot"></g>', svg);
        return { x: spot.x, y: spot.y, group, isLit: false };
      });
      Game.drawCat(svg, 100, 346, 0.9);
      Game.drawMouse(svg, 134, 347, 1);

      const darkness = svgGroup(`
        <defs>
          <radialGradient id="c5-light"><stop offset="0.35" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
          <mask id="c5-dark-mask" maskUnits="userSpaceOnUse" x="-300" y="-600" width="900" height="1400">
            <rect x="-300" y="-600" width="900" height="1400" fill="#fff"/>
            <g class="c5-holes"></g>
          </mask>
        </defs>
        <rect x="-300" y="-600" width="900" height="1400" fill="#03040a" opacity="0.94" mask="url(#c5-dark-mask)"/>`, svg, 'c5-darkness');
      const holes = darkness.querySelector('.c5-holes');
      function addHole(x, y, radius) {
        return Game.svgEl('circle', { cx: x, cy: y, r: radius, fill: 'url(#c5-light)' }, holes);
      }
      // Les toiles brillent un peu dans le noir, les braises aussi.
      for (const web of WEBS) {
        svgGroup(roundWebMarkup(web.x, web.y, web.r), svg, 'c5-glint');
      }
      for (const torch of torches) {
        torch.ember = svgGroup(`<circle class="glow-pulse" cx="${torch.x}" cy="${torch.y - 6}" r="5" fill="#ff5a1a" opacity="0.5"/><circle cx="${torch.x}" cy="${torch.y - 5}" r="1.8" fill="#ff8a3a"/>`, svg);
      }

      const position = { x: 150, y: 290 };
      const target = { x: 150, y: 290 };
      const lumignon = drawLumignon(svg, position.x, position.y, 1.4);
      const lightSpot = addHole(position.x, position.y - 8, 64);
      let stuckTime = 0;
      let litCount = 0;

      function aimAt(event) {
        const point = Game.toSvgPoint(svg, event);
        target.x = clamp(point.x, 6, 294);
        target.y = clamp(point.y, 20, 330);
      }
      svg.addEventListener('pointerdown', aimAt);
      svg.addEventListener('pointermove', aimAt);

      function lightTorch(torch) {
        torch.isLit = true;
        torch.ember.remove();
        torch.group.querySelector('.c5-flame-slot').innerHTML =
          `<circle class="glow-pulse" cx="${torch.x}" cy="${torch.y - 10}" r="90" fill="url(#c5-torch-glow)"/>` + flameMarkup(torch.x, torch.y);
        addHole(torch.x, torch.y - 10, 105);
        litCount += 1;
        Game.playTone(520 + litCount * 160, 220);
        if (litCount === TORCHES.length) {
          darkness.classList.add('lit');
          api.later(() => api.solve(), 900);
        } else {
          // La flamme se voit : une petite étincelle au-dessus suffit à fêter la torche.
          Game.emote(svg, torch.x, torch.y - 34, '✨');
        }
      }

      function isInWeb() {
        for (const web of WEBS) {
          if (Math.hypot(position.x - web.x, position.y - 8 - web.y) < web.r - 4) return true;
        }
        return false;
      }

      api.onFrame(elapsed => {
        if (api.isSolved()) return;
        if (stuckTime > 0) {
          stuckTime -= elapsed;
          return;
        }
        const dx = target.x - position.x;
        const dy = target.y - position.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0.5) {
          const step = Math.min(distance, LUMIGNON_SPEED * elapsed);
          position.x += dx / distance * step;
          position.y += dy / distance * step;
          if (isInWeb()) {
            // Pris dans la toile : il se débat, puis recule un peu.
            position.x -= dx / distance * 10;
            position.y -= dy / distance * 10;
            target.x = position.x;
            target.y = position.y;
            stuckTime = 1.3;
            replayClass(lumignon, 'stuck');
            Game.playTone(240, 160);
            // Il frissonne déjà dans la toile ; l'icône dit pourquoi il ne vole plus.
            Game.emote(svg, position.x, position.y - 30, '🕸️');
          }
        }
        Game.moveCat(lumignon, position.x, position.y, 0);
        lightSpot.setAttribute('cx', position.x);
        lightSpot.setAttribute('cy', position.y - 8);
        for (const torch of torches) {
          const isClose = Math.hypot(position.x - torch.x, position.y - 8 - (torch.y - 12)) < 22;
          if (!torch.isLit && isClose) lightTorch(torch);
        }
      });

      return {
        showHint(level) {
          if (level !== 2) return '';
          const names = ['sur le mur de gauche', 'en haut à droite', 'à droite de la porte'];
          const next = torches.findIndex(torch => !torch.isLit);
          return next >= 0 ? 'La prochaine torche éteinte est ' + names[next] + '.' : '';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 2 : la serrure à goupilles (mini-jeu, moyen). On libère Brioche le chien
     ------------------------------------------------------------------ */

  const PIN_COUNT = 5;
  const SHEAR_Y = 264;
  const PIN_AMPLITUDE = 17;
  const PIN_SPEEDS = [1.8, 2.3, 2.8, 3.3, 3.8];
  const PIN_TOLERANCES = [6.5, 6, 5.5, 5, 4.5];

  const lockpickRoom = {
    id: 'c5-crochet',
    goal: 'Lève les 5 goupilles, une par une. Appuie quand leur fente passe sur la ligne dorée : un raté fait tout retomber.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'La goupille qui bouge est en deux morceaux. Appuie (bouton, scène ou barre d’espace) au moment où la fente entre les deux passe sur la ligne dorée.',
      'Regarde la fente, pas la goupille entière. Les dernières vont plus vite : appuie un tout petit peu avant qu’elle n’arrive sur la ligne.',
    ],
    victory: 'Clic ! La serrure cède. Brioche, le chien du boulanger, jaillit de sa cellule et lèche Scotty des bottes au chapeau. « Du calme, mon brave, j’ai un rang à tenir. »',
    build(api) {
      const svg = api.scene;
      drawDungeon(svg, 168);
      svgGroup(`
        ${torchMarkup(40, 70)}
        ${torchMarkup(262, 70)}
        <rect x="92" y="18" width="116" height="150" fill="#100f16"/>
        <rect x="96" y="22" width="108" height="146" fill="url(#wood)"/>
        <path d="M96 52 H204 M96 140 H204" stroke="#2c2f3c" stroke-width="6"/>
        <circle cx="104" cy="52" r="2" fill="#8a8fa8"/><circle cx="196" cy="52" r="2" fill="#8a8fa8"/>
        <circle cx="104" cy="140" r="2" fill="#8a8fa8"/><circle cx="196" cy="140" r="2" fill="#8a8fa8"/>
        <rect x="122" y="66" width="56" height="44" rx="4" fill="#0a0a10"/>
        ${cobwebMarkup(-20, -30, 60)}
        ${chainMarkup(222, -20, 60)}
      `, svg);
      const dog = drawFigure(svg, DOG_HEAD, 150, 98, 1.25, 'figure');
      svgGroup(barsMarkup(122, 66, 56, 44), svg);
      drawLumignon(svg, 236, 132, 1.2).classList.add('c5-idle');

      // Gros plan sur la serrure.
      svgGroup(`
        <rect x="18" y="178" width="264" height="170" rx="14" fill="#000" opacity="0.4"/>
        <rect x="22" y="180" width="256" height="166" rx="14" fill="#1c140c" stroke="#6b5222" stroke-width="2"/>
        <rect x="34" y="192" width="232" height="142" rx="8" fill="url(#c5-brass)"/>
        <rect x="34" y="192" width="232" height="10" rx="4" fill="#fff" opacity="0.15"/>
        <circle cx="42" cy="200" r="2.4" fill="#6b5222"/><circle cx="258" cy="200" r="2.4" fill="#6b5222"/>
        <circle cx="42" cy="326" r="2.4" fill="#6b5222"/><circle cx="258" cy="326" r="2.4" fill="#6b5222"/>
        <rect x="48" y="${SHEAR_Y}" width="204" height="56" rx="10" fill="#b48a3c"/>
        <rect x="48" y="${SHEAR_Y}" width="204" height="56" rx="10" fill="none" stroke="#7a5a22" stroke-width="2"/>
        <rect x="56" y="${SHEAR_Y + 34}" width="188" height="9" rx="4" fill="#2a1d10"/>
      `, svg);
      const plug = svgGroup('', svg, 'c5-plug');
      const pins = [];
      for (let index = 0; index < PIN_COUNT; index += 1) {
        const x = 70 + index * 40;
        svgGroup(`<rect x="${x - 11}" y="200" width="22" height="${SHEAR_Y + 30 - 200}" rx="3" fill="#2a1d10"/>`, plug);
        const pin = svgGroup(`
          <path class="c5-spring" d="" stroke="#c8ccd8" stroke-width="1.4" fill="none"/>
          <rect class="c5-driver" x="${x - 8}" y="0" width="16" height="30" rx="2" fill="#9aa3b5"/>
          <rect class="c5-key-pin" x="${x - 8}" y="0" width="16" height="30" rx="7" fill="#e3b04c"/>
        `, plug, 'c5-pin');
        pins.push({ x, group: pin, spring: pin.querySelector('.c5-spring'), driver: pin.querySelector('.c5-driver'), keyPin: pin.querySelector('.c5-key-pin') });
      }
      const shearLine = svgGroup(`<path d="M46 ${SHEAR_Y} H254" stroke="#ffe27a" stroke-width="2" stroke-dasharray="6 4"/>`, svg, 'c5-shear');
      const pick = svgGroup(`
        <path d="M-80 ${SHEAR_Y + 38} H-4 L0 ${SHEAR_Y + 31}" stroke="#c8ccd8" stroke-width="3" fill="none" stroke-linecap="round"/>
        <rect x="-110" y="${SHEAR_Y + 33}" width="34" height="10" rx="4" fill="#5a3a22"/>`, svg, 'c5-pick');

      const button = Game.el('button', 'hold-button', 'Lever la goupille !');
      const status = Game.el('div', 'duel-status');
      api.panel.append(status, button);

      let current = 0;
      let time = 0;
      let isOpen = false;
      let isResetting = false;

      function gapFor(index) {
        if (index < current) return SHEAR_Y;
        if (index > current) return SHEAR_Y + PIN_AMPLITUDE;
        return SHEAR_Y + PIN_AMPLITUDE * Math.sin(time * PIN_SPEEDS[index] + 1.2);
      }

      function springPath(x, fromY, toY) {
        let path = 'M' + x + ' ' + fromY;
        const steps = 8;
        for (let step = 1; step <= steps; step += 1) {
          const y = fromY + (toY - fromY) * step / steps;
          let offset = step % 2 === 0 ? -5 : 5;
          if (step === steps) offset = 0;
          path += ' L' + (x + offset) + ' ' + y.toFixed(1);
        }
        return path;
      }

      function render() {
        pins.forEach((pin, index) => {
          const gap = gapFor(index);
          pin.driver.setAttribute('y', gap - 30);
          pin.keyPin.setAttribute('y', gap);
          pin.spring.setAttribute('d', springPath(pin.x, 202, gap - 30));
          pin.group.classList.toggle('set', index < current);
          pin.group.classList.toggle('active', index === current && !isOpen);
        });
        status.textContent = 'Goupilles : ' + current + ' / ' + PIN_COUNT;
      }

      function movePick() {
        const index = Math.min(current, PIN_COUNT - 1);
        pick.style.transition = 'transform 0.25s';
        pick.style.transform = 'translate(' + pins[index].x + 'px, 0px)';
      }

      function lift() {
        if (isOpen || isResetting || api.isSolved()) return;
        api.clearHints();
        const gap = gapFor(current);
        if (Math.abs(gap - SHEAR_Y) <= PIN_TOLERANCES[current]) {
          current += 1;
          Game.playTone(1100 + current * 90, 90);
          movePick();
          if (current === PIN_COUNT) openLock();
          return;
        }
        isResetting = true;
        Game.playTone(180, 220);
        api.shakeScene();
        // Rater la première goupille : on rappelle la règle. Rater plus loin : les goupilles qui retombent se voient.
        if (current === 0) api.toast('Raté ! Attends que la fente passe sur la ligne dorée.');
        api.later(() => {
          current = 0;
          isResetting = false;
          movePick();
        }, 650);
      }

      function openLock() {
        isOpen = true;
        plug.classList.add('turned');
        dog.classList.add('c5-hop');
        Game.playTone(660, 140);
        api.later(() => Game.playTone(880, 200), 160);
        api.later(() => api.solve(), 900);
      }

      button.addEventListener('pointerdown', event => {
        event.preventDefault();
        lift();
      });
      svg.addEventListener('pointerdown', lift);
      api.listen(document, 'keydown', event => {
        if (event.code === 'Space') {
          event.preventDefault();
          lift();
        }
      });

      api.onFrame(elapsed => {
        if (!isResetting) time += elapsed;
        render();
      });
      movePick();
      render();

      return {
        showHint(level) {
          if (level === 2) shearLine.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 3 : le courant d'air (astuce, moyen). On libère Praline la chèvre
     ------------------------------------------------------------------ */

  const KNOCKS_TO_PUSH = 3;

  const draftRoom = {
    id: 'c5-courant-air',
    goal: 'Trouve la pierre creuse qui mène à Praline. Observe bien le mur, puis frappe la bonne pierre plusieurs fois de suite.',
    type: 'astuce',
    difficulty: 2,
    hints: [
      'Les vieux murs ont leurs secrets. Observe bien les toiles d’araignée : y en a-t-il une qui bouge alors qu’aucune porte n’est ouverte ?',
      'Une seule toile frémit : un courant d’air passe derrière la pierre qu’elle recouvre. Frappe cette pierre plusieurs fois.',
    ],
    victory: 'La pierre bascule de l’autre côté dans un nuage de poussière. Praline passe la tête par le trou et broute aussitôt la plume du chapeau de Scotty. « Mademoiselle, cette plume n’est pas au menu ! »',
    build(api) {
      const svg = api.scene;
      drawDungeon(svg, 280);
      const ROW_HEIGHT = 44;
      const STONE_WIDTH = 56;
      const stones = [];
      svgGroup('<rect x="-300" y="44" width="900" height="236" fill="#16171f"/>', svg);
      for (let row = 0; row < 5; row += 1) {
        const y = 48 + row * ROW_HEIGHT;
        const shift = row % 2 === 0 ? -20 : 8;
        for (let col = -1; col < 7; col += 1) {
          const x = shift + col * STONE_WIDTH;
          const shade = 70 + Math.floor(api.random() * 16);
          const color = 'rgb(' + (shade - 8) + ',' + (shade - 4) + ',' + (shade + 22) + ')';
          const isInside = x >= 14 && x + STONE_WIDTH <= 286 && row >= 1 && row <= 3;
          stones.push({ x, y, color, isInside });
        }
      }

      const insideStones = stones.filter(stone => stone.isInside);
      const hollow = insideStones[Game.randomInt(api.random, 0, insideStones.length - 1)];
      // Derrière la pierre creuse : le trou, et Praline qui attend.
      svgGroup(`<rect x="${hollow.x + 3}" y="${hollow.y + 3}" width="${STONE_WIDTH - 6}" height="${ROW_HEIGHT - 6}" rx="4" fill="#07070b"/>`, svg);
      const goat = drawFigure(svg, GOAT_HEAD, hollow.x + STONE_WIDTH / 2, hollow.y + ROW_HEIGHT - 10, 1.05, 'figure');

      for (const stone of stones) {
        const hasCrack = api.random() < 0.35;
        const crack = hasCrack
          ? `<path d="M${stone.x + 14} ${stone.y + 6} l6 9 l-4 7 l7 8" stroke="#2a2c3a" stroke-width="1" fill="none"/>`
          : '';
        stone.group = svgGroup(`
          <rect x="${stone.x + 2}" y="${stone.y + 2}" width="${STONE_WIDTH - 4}" height="${ROW_HEIGHT - 4}" rx="6" fill="${stone.color}"/>
          <path d="M${stone.x + 6} ${stone.y + 4.5} H${stone.x + STONE_WIDTH - 8}" stroke="#9aa0bc" stroke-width="1.2" opacity="0.5"/>
          <path d="M${stone.x + 6} ${stone.y + ROW_HEIGHT - 4} H${stone.x + STONE_WIDTH - 8}" stroke="#101119" stroke-width="1.6" opacity="0.6"/>
          ${crack}`, svg, 'c5-stone');
      }

      // Quatre toiles d'araignée, une seule frémit : celle de la pierre creuse.
      const webStones = [hollow];
      while (webStones.length < 4) {
        const candidate = insideStones[Game.randomInt(api.random, 0, insideStones.length - 1)];
        if (!webStones.includes(candidate)) webStones.push(candidate);
      }
      let flutteringWeb = null;
      for (const stone of webStones) {
        const web = svgGroup(cobwebMarkup(stone.x + 4, stone.y + 4, 28), svg, 'c5-web');
        if (stone === hollow) {
          web.classList.add('c5-flutter');
          flutteringWeb = web;
          svgGroup(`
            <circle class="c5-dust" cx="${stone.x + 10}" cy="${stone.y + 12}" r="0.9" fill="#d8d4c8"/>
            <circle class="c5-dust slow" cx="${stone.x + 16}" cy="${stone.y + 8}" r="0.7" fill="#d8d4c8"/>
            <circle class="c5-dust later" cx="${stone.x + 8}" cy="${stone.y + 18}" r="0.8" fill="#d8d4c8"/>`, svg);
        }
      }

      svgGroup(`
        ${torchMarkup(26, 40)}
        ${torchMarkup(274, 40)}
        ${strawMarkup(api.random, 200, 300, 70)}
        ${dripMarkup(244, 46, 296, 0.6)}
        <rect x="36" y="290" width="38" height="22" rx="3" fill="#5c3c22"/><path d="M36 297 h38" stroke="#3a2614" stroke-width="2"/>
        <ellipse cx="55" cy="290" rx="19" ry="3" fill="#7a5230"/>`, svg);
      Game.drawCat(svg, 130, 346, 0.95);
      Game.drawMouse(svg, 166, 347, 1);
      drawLumignon(svg, 96, 300, 1.2).classList.add('c5-idle');

      // Il faut frapper la pierre creuse KNOCKS_TO_PUSH fois de suite : un coup ailleurs la fait ressortir.
      // Sinon, taper partout au hasard finirait par l'enfoncer sans qu'on l'ait cherchée.
      let knocks = 0;
      hollow.group.style.transition = 'transform 0.25s, filter 0.25s, opacity 0.35s';
      hollow.group.style.transformBox = 'fill-box';
      hollow.group.style.transformOrigin = 'center';

      function sinkHollowStone() {
        hollow.group.style.transform = 'scale(' + (1 - knocks * 0.05) + ')';
        hollow.group.style.filter = 'brightness(' + (1 - knocks * 0.15) + ')';
      }

      // La pierre creuse ressort d'un coup : elle dépasse un instant du mur, plus claire, puis reprend sa place.
      function popHollowStoneBack() {
        knocks = 0;
        hollow.group.style.transform = 'scale(1.12)';
        hollow.group.style.filter = 'brightness(1.4)';
        // Après l'éclat, sa taille suit le compte : si le joueur l'a déjà refrappée entre-temps, elle reste enfoncée.
        api.later(sinkHollowStone, 250);
      }

      for (const stone of stones) {
        tap(stone.group, () => {
          if (api.isSolved()) return;
          if (stone !== hollow) {
            // Du plein : la pierre frétille et refuse.
            Game.wiggle(stone.group);
            if (knocks > 0) popHollowStoneBack();
            return;
          }
          knocks += 1;
          Game.playTone(200, 140);
          // Praline répond derrière le mur : c'est bien creux ici.
          Game.emote(svg, hollow.x + STONE_WIDTH / 2, hollow.y + 6, '🐐');
          if (knocks < KNOCKS_TO_PUSH) {
            sinkHollowStone();
            return;
          }
          hollow.group.style.transform = 'scale(0.6)';
          hollow.group.style.opacity = '0';
          if (flutteringWeb) flutteringWeb.style.opacity = '0';
          goat.classList.add('c5-hop');
          Game.playTone(392, 300);
          api.later(() => api.solve(), 1000);
        });
      }

      return {
        showHint(level) {
          if (level === 2 && flutteringWeb) flutteringWeb.classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 4 : la ronde des gardes (logique, difficile). Nouvelle notion : le tour par tour
     ------------------------------------------------------------------ */

  // Grille 8 × 8 lue ligne par ligne. # pilier. Départ en bas à gauche, sortie en haut à droite.
  // Chaque garde fait l'aller-retour sur son chemin. Solution la plus courte : 25 tours
  // (dont 5 à attendre), vérifiée par ordinateur.
  const PATROL_SIZE = 8;
  const PATROL_MAP = [
    '....#...',
    '#......#',
    '#...###.',
    '..#...#.',
    '.......#',
    '.##.#.#.',
    '...#...#',
    '........',
  ];
  const PATROL_START = 56;
  const PATROL_EXIT = 7;
  const PATROL_GUARDS = [
    [34, 35, 36, 35],
    [59, 60, 61, 62, 63, 62, 61, 60],
    [2, 10, 18, 10],
  ];
  const PATROL_PERIOD = 8;
  const SIGHT_RANGE = 3;
  const PATROL_MOVES = {
    haut: { dx: 0, dy: -1, symbol: '▲', className: 'up' },
    bas: { dx: 0, dy: 1, symbol: '▼', className: 'down' },
    gauche: { dx: -1, dy: 0, symbol: '◀', className: 'left' },
    droite: { dx: 1, dy: 0, symbol: '▶', className: 'right' },
    attendre: { dx: 0, dy: 0, symbol: '⏳', className: 'wait' },
  };

  function isPatrolWall(cell) {
    return PATROL_MAP[Math.floor(cell / PATROL_SIZE)][cell % PATROL_SIZE] === '#';
  }

  function guardState(path, time) {
    const cell = path[time % path.length];
    const next = path[(time + 1) % path.length];
    return {
      cell,
      dx: (next % PATROL_SIZE) - (cell % PATROL_SIZE),
      dy: Math.floor(next / PATROL_SIZE) - Math.floor(cell / PATROL_SIZE),
    };
  }

  // Cases éclairées par les lanternes à un instant donné (la case du garde comprise).
  function litCells(time) {
    const cells = [];
    for (const path of PATROL_GUARDS) {
      const guard = guardState(path, time);
      cells.push(guard.cell);
      let x = guard.cell % PATROL_SIZE;
      let y = Math.floor(guard.cell / PATROL_SIZE);
      for (let step = 0; step < SIGHT_RANGE; step += 1) {
        x += guard.dx;
        y += guard.dy;
        const isOutside = x < 0 || y < 0 || x >= PATROL_SIZE || y >= PATROL_SIZE;
        if (isOutside || isPatrolWall(y * PATROL_SIZE + x)) break;
        cells.push(y * PATROL_SIZE + x);
      }
    }
    return cells;
  }

  function patrolStep(cell, moveName) {
    const move = PATROL_MOVES[moveName];
    const x = cell % PATROL_SIZE + move.dx;
    const y = Math.floor(cell / PATROL_SIZE) + move.dy;
    if (x < 0 || y < 0 || x >= PATROL_SIZE || y >= PATROL_SIZE) return null;
    const next = y * PATROL_SIZE + x;
    return isPatrolWall(next) ? null : next;
  }

  // Premier coup d'un chemin le plus court vers la sortie, depuis (case, tour).
  function firstPatrolMove(start, startTime) {
    const keyOf = (cell, time) => cell * 100 + (time % PATROL_PERIOD);
    const firstMove = new Map([[keyOf(start, startTime), null]]);
    const queue = [{ cell: start, time: startTime }];
    for (let index = 0; index < queue.length; index += 1) {
      const state = queue[index];
      for (const name of Object.keys(PATROL_MOVES)) {
        const next = patrolStep(state.cell, name);
        if (next === null) continue;
        if (litCells(state.time).includes(next)) continue;
        const first = firstMove.get(keyOf(state.cell, state.time)) || name;
        if (next === PATROL_EXIT) return first;
        if (litCells(state.time + 1).includes(next)) continue;
        const nextKey = keyOf(next, state.time + 1);
        if (firstMove.has(nextKey)) continue;
        firstMove.set(nextKey, first);
        queue.push({ cell: next, time: state.time + 1 });
      }
    }
    return null;
  }

  const patrolRoom = {
    id: 'c5-ronde',
    goal: 'Amène Scotty aux grenouilles, en haut à droite. Les gardes avancent à chacun de tes pas : n’entre jamais dans leur lumière.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 304',
    hints: [
      'À chaque pas de Scotty (ou chaque fois qu’il attend), les trois gardes avancent d’une case. Leur lanterne éclaire jusqu’à 3 cases devant eux : n’y mets jamais la patte, ni avant ni après leur pas.',
      'Laisse d’abord le garde du bas s’éloigner (attends ou piétine quelques tours). Ensuite longe le bas vers la droite, remonte par la colonne du milieu, et finis par le couloir du haut quand le garde de gauche tourne le dos.',
    ],
    victory: 'Les grenouilles applaudissent de leurs petites pattes palmées. « Croâ-bravo ! » La plus petite saute dans le chapeau de Scotty pour la suite du voyage.',
    build(api) {
      const svg = api.scene;
      const CELL = 34;
      const OFFSET_X = 14;
      const OFFSET_Y = 24;
      svgGroup(DUNGEON_DEFS + `
        <rect x="-300" y="-600" width="900" height="1200" fill="url(#stones)"/>
        <rect x="-300" y="-600" width="900" height="1200" fill="#05060c" opacity="0.7"/>
        <rect x="${OFFSET_X - 8}" y="${OFFSET_Y - 8}" width="${CELL * 8 + 16}" height="${CELL * 8 + 16}" rx="6" fill="#2a2d3c"/>
        <rect x="${OFFSET_X}" y="${OFFSET_Y}" width="${CELL * 8}" height="${CELL * 8}" fill="url(#c5-flags)"/>
        <rect x="${OFFSET_X}" y="${OFFSET_Y}" width="${CELL * 8}" height="${CELL * 8}" fill="#0a1020" opacity="0.5"/>`, svg);
      const cellCenter = cell => ({
        x: OFFSET_X + (cell % PATROL_SIZE) * CELL + CELL / 2,
        y: OFFSET_Y + Math.floor(cell / PATROL_SIZE) * CELL + CELL / 2,
      });
      let markup = '';
      for (let cell = 0; cell < PATROL_SIZE * PATROL_SIZE; cell += 1) {
        if (!isPatrolWall(cell)) continue;
        const center = cellCenter(cell);
        const left = center.x - CELL / 2 + 1;
        const top = center.y - CELL / 2 + 1;
        markup += `<rect x="${left}" y="${top + 4}" width="${CELL - 2}" height="${CELL - 2}" rx="4" fill="#000" opacity="0.35"/>` +
          `<rect x="${left}" y="${top}" width="${CELL - 2}" height="${CELL - 2}" rx="4" fill="#626b90"/>` +
          `<rect x="${left}" y="${top}" width="${CELL - 2}" height="${CELL - 2}" rx="4" fill="url(#stones)" opacity="0.55"/>` +
          `<path d="M${left + 3} ${top + 2} H${left + CELL - 5}" stroke="#8a91b0" stroke-width="1.4" opacity="0.6"/>`;
      }
      // Paille et gouttes entre les piliers.
      markup += strawMarkup(api.random, OFFSET_X + 4, OFFSET_Y + CELL * 3 + 28, 22);
      markup += strawMarkup(api.random, OFFSET_X + CELL * 5 + 4, OFFSET_Y + CELL * 7 + 28, 22);
      const exitCenter = cellCenter(PATROL_EXIT);
      markup += `<rect x="${exitCenter.x - 15}" y="${exitCenter.y - 15}" width="30" height="30" rx="3" fill="#0a0a10"/>`;
      svgGroup(markup, svg);
      drawFigure(svg, FROG, exitCenter.x - 6, exitCenter.y + 8, 0.6);
      drawFigure(svg, FROG, exitCenter.x + 7, exitCenter.y + 12, 0.5);
      svgGroup(barsMarkup(exitCenter.x - 15, exitCenter.y - 15, 30, 30), svg);
      const startCenter = cellCenter(PATROL_START);
      svgGroup(`<rect x="${startCenter.x - 15}" y="${startCenter.y - 15}" width="30" height="30" rx="3" fill="none" stroke="#c9a24a" stroke-width="1.4" stroke-dasharray="4 3"/>`, svg);
      svgGroup(torchMarkup(-14, 20) + torchMarkup(314, 140), svg);

      const lightLayer = svgGroup('', svg, 'c5-lantern-light');
      const guards = PATROL_GUARDS.map(() => {
        const holder = svgGroup('', svg, 'c5-guard');
        const body = svgGroup(GUARD_TOP, holder);
        return { holder, body };
      });
      const cat = Game.drawCat(svg, startCenter.x, startCenter.y + 13, 0.46);

      let player = PATROL_START;
      let time = 0;
      let steps = 0;
      let isBusy = false;

      const note = Game.el('div', 'panel-note', 'À chaque pas ou attente (⏳) de Scotty, chaque garde avance d’une case. Sa lanterne éclaire jusqu’à 3 cases devant lui.');
      const pad = Game.el('div', 'pad c5-pad');
      const stats = Game.el('div', 'stats');
      const buttons = {};
      for (const name of Object.keys(PATROL_MOVES)) {
        const button = Game.el('button', PATROL_MOVES[name].className, PATROL_MOVES[name].symbol);
        button.setAttribute('aria-label', name === 'attendre' ? 'Attendre un tour' : 'Aller vers le ' + name);
        button.addEventListener('click', () => move(name));
        buttons[name] = button;
        pad.appendChild(button);
      }
      api.panel.append(note, pad, stats);

      function renderGuards(durationMs) {
        let lightMarkup = '';
        for (const cell of litCells(time)) {
          const center = cellCenter(cell);
          lightMarkup += `<rect x="${center.x - CELL / 2 + 1}" y="${center.y - CELL / 2 + 1}" width="${CELL - 2}" height="${CELL - 2}" rx="3" fill="#ffd76a" opacity="0.28"/>`;
        }
        lightLayer.innerHTML = lightMarkup;
        PATROL_GUARDS.forEach((path, index) => {
          const state = guardState(path, time);
          const center = cellCenter(state.cell);
          const angle = Math.atan2(state.dy, state.dx) * 180 / Math.PI;
          Game.place(guards[index].holder, center.x, center.y, durationMs);
          guards[index].body.setAttribute('transform', 'rotate(' + angle + ')');
        });
      }

      function renderPlayer(durationMs) {
        const center = cellCenter(player);
        Game.moveCat(cat, center.x, center.y + 13, durationMs);
        stats.textContent = 'Tours : ' + steps;
      }

      function caught() {
        isBusy = true;
        api.shakeScene();
        Game.playTone(1568, 120);
        api.later(() => Game.playTone(1568, 120), 160);
        const seenAt = cellCenter(player);
        Game.emote(svg, seenAt.x, seenAt.y - 14, '❗');
        api.toast('Repéré ! Le garde siffle : retour au départ.');
        api.later(() => {
          player = PATROL_START;
          time = 0;
          steps = 0;
          isBusy = false;
          renderGuards(0);
          renderPlayer(0);
        }, 1000);
      }

      function move(name) {
        if (isBusy || api.isSolved()) return;
        const next = patrolStep(player, name);
        if (next === null) return;
        api.clearHints();
        player = next;
        steps += 1;
        renderPlayer(160);
        if (litCells(time).includes(player)) {
          caught();
          return;
        }
        if (player === PATROL_EXIT) {
          isBusy = true;
          api.later(() => api.solve(), 400);
          return;
        }
        time += 1;
        renderGuards(220);
        if (litCells(time).includes(player)) caught();
      }

      listenSwipes(svg, move);
      const keys = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite', Space: 'attendre' };
      api.listen(document, 'keydown', event => {
        const name = keys[event.key] || keys[event.code];
        if (name) {
          event.preventDefault();
          move(name);
        }
      });

      renderGuards(0);
      renderPlayer(0);

      return {
        showHint(level) {
          if (level !== 2) return '';
          const name = firstPatrolMove(player, time);
          if (name === null) return '';
          buttons[name].classList.add('hinted');
          return 'Le bouton qui brille est un bon prochain coup.';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 5 : le code frappé au mur (logique, moyen). On libère Caramel l'âne
     ------------------------------------------------------------------ */

  const TAP_GRID = ['ABCDE', 'FGHIJ', 'LMNOP', 'QRSTU', 'VWXYZ'];
  const TAP_WORD = 'CAROTTE';
  const KNOCK_GAP = 280;
  const GROUP_GAP = 750;
  const LETTER_GAP = 1500;

  function letterPosition(letter) {
    for (let row = 0; row < TAP_GRID.length; row += 1) {
      const col = TAP_GRID[row].indexOf(letter);
      if (col >= 0) return { row: row + 1, col: col + 1 };
    }
    return null;
  }

  const tapCodeRoom = {
    id: 'c5-coups',
    goal: 'Écris le mot que frappe Caramel. Pour chaque lettre, il frappe le numéro de sa ligne sur le clavier, puis de sa colonne.',
    type: 'logique',
    difficulty: 2,
    hints: [
      'C’est le code des prisonniers : chaque lettre se frappe en deux groupes de coups. Le premier groupe donne la ligne du tableau de lettres, le second la colonne.',
      'Le mot commence par 1 coup, puis 3 coups : première ligne, troisième colonne, c’est un C. Il a sept lettres, et Caramel en rêve la nuit.',
    ],
    victory: 'CAROTTE ! La serrure à lettres s’ouvre. Caramel pousse un hi-han de joie à réveiller tout le château… heureusement, le Baron a le sommeil lourd.',
    build(api) {
      const svg = api.scene;
      drawDungeon(svg, 292);
      svgGroup(`
        ${torchMarkup(34, 80)}
        <rect x="182" y="40" width="200" height="252" fill="#07080d" opacity="0.55"/>
        <rect x="132" y="40" width="40" height="252" fill="#262838"/>
        <rect x="132" y="40" width="40" height="252" fill="url(#stones)" opacity="0.9"/>
        <rect x="172" y="40" width="10" height="252" fill="#000" opacity="0.3"/>
        ${strawMarkup(api.random, 196, 300, 90)}
        ${strawMarkup(api.random, 16, 304, 60)}
        <text x="72" y="150" text-anchor="middle" font-size="12" fill="#e8e2d0" opacity="0.8" font-family="Georgia" transform="rotate(-4 72 150)">ligne, puis colonne</text>
        <path d="M30 164 h80 M38 170 l6 -10 M50 170 l6 -10 M62 170 l6 -10 M84 170 l6 -10 M96 170 l6 -10" stroke="#d8d4c8" stroke-width="1" opacity="0.55"/>
        ${cobwebMarkup(182, 40, 40)}
        ${dripMarkup(110, 50, 304, 0.4)}
      `, svg);
      const knockStone = svgGroup(`
        <rect x="136" y="166" width="32" height="24" rx="4" fill="#5a6182"/>
        <path d="M139 169 H165" stroke="#9aa0bc" stroke-width="1.2" opacity="0.6"/>`, svg, 'c5-knock-stone');
      const donkey = drawFigure(svg, DONKEY_HEAD, 240, 214, 1.6, 'figure');
      svgGroup(barsMarkup(196, 120, 100, 172), svg);
      Game.drawCat(svg, 84, 346, 0.95);
      Game.drawMouse(svg, 118, 347, 1);
      drawLumignon(svg, 62, 252, 1.2).classList.add('c5-idle');

      const listenButton = Game.el('button', 'button small', 'Écouter Caramel');
      const slots = Game.el('div', 'c5-slots');
      const keyboard = Game.el('div', 'c5-keyboard');
      const eraseButton = Game.el('button', 'button secondary small', 'Effacer');
      api.panel.append(listenButton, slots, keyboard, eraseButton);

      let entered = '';
      let knockToken = 0;
      const letterButtons = [];

      function renderSlots() {
        slots.replaceChildren();
        for (let i = 0; i < TAP_WORD.length; i += 1) {
          const isFilled = i < entered.length;
          slots.appendChild(Game.el('span', isFilled ? 'c5-slot filled' : 'c5-slot', isFilled ? entered[i] : ''));
        }
      }

      function typeLetter(letter) {
        if (api.isSolved() || entered.length >= TAP_WORD.length) return;
        entered += letter;
        renderSlots();
        if (entered.length < TAP_WORD.length) return;
        if (entered === TAP_WORD) {
          donkey.classList.add('c5-hop');
          api.later(() => api.solve(), 700);
          return;
        }
        api.shakeScene();
        Game.emote(svg, 240, 138, '😢');
        api.later(() => {
          entered = '';
          renderSlots();
        }, 900);
      }

      for (const row of TAP_GRID) {
        for (const letter of row) {
          const button = Game.el('button', 'c5-letter', letter);
          button.addEventListener('click', () => typeLetter(letter));
          letterButtons.push(button);
          keyboard.appendChild(button);
        }
      }

      function knock() {
        replayClass(knockStone, 'knocking');
        Game.playTone(150, 90);
      }

      function playWord() {
        knockToken += 1;
        const token = knockToken;
        let delay = 300;
        for (const letter of TAP_WORD) {
          const position = letterPosition(letter);
          for (const count of [position.row, position.col]) {
            for (let i = 0; i < count; i += 1) {
              api.later(() => {
                if (token === knockToken) knock();
              }, delay);
              delay += KNOCK_GAP;
            }
            delay += GROUP_GAP - KNOCK_GAP;
          }
          delay += LETTER_GAP - GROUP_GAP;
        }
      }

      listenButton.addEventListener('click', playWord);
      eraseButton.addEventListener('click', () => {
        entered = '';
        renderSlots();
      });
      renderSlots();
      api.later(playWord, 900);

      return {
        showHint(level) {
          if (level === 2) letterButtons[2].classList.add('hinted');
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 6 : le treuil (téléphone, moyen). On libère Hector le coq
     ------------------------------------------------------------------ */

  const WINCH_TURNS = 4;
  const WINCH_SLIP = 70;

  const winchRoom = {
    id: 'c5-treuil',
    goal: 'Remonte la cage en 4 tours, sans pause. Fais tourner le téléphone posé à plat, ou la manivelle du doigt.',
    type: 'capteur',
    difficulty: 2,
    hints: [
      'Pose le téléphone à plat et fais-le tourner sur lui-même, comme une manivelle. Sans capteur, tourne la manivelle du doigt (ou à la souris) en faisant des cercles autour de son axe.',
      'Quatre tours complets, sans t’arrêter : le cliquet est cassé, alors si tu fais une pause, la cage redescend doucement.',
    ],
    victory: 'La cage émerge de l’ombre. Hector bombe le torse et pousse un cocorico si puissant que trois chauves-souris tombent du plafond. « Gardez-le pour le lever du soleil, mon ami ! »',
    build(api) {
      const svg = api.scene;
      drawDungeon(svg, 250);
      svgGroup(`
        ${torchMarkup(30, 120)}
        <rect x="96" y="40" width="108" height="12" rx="3" fill="url(#wood)"/>
        <rect x="104" y="52" width="8" height="198" fill="url(#wood)"/>
        <rect x="188" y="52" width="8" height="198" fill="url(#wood)"/>
        <rect x="112" y="250" width="76" height="200" fill="#05060b"/>
        <path d="M112 250 H188" stroke="#3a3e52" stroke-width="4"/>
        <path d="M100 252 h-30 M200 252 h30" stroke="#0d0e16" stroke-width="3"/>
        ${strawMarkup(api.random, 14, 268, 60)}
        ${cobwebMarkup(-10, -20, 70)}
        ${dripMarkup(70, 60, 262, 0.8)}
      `, svg);
      const rope = svgGroup('', svg);
      svgGroup('<circle cx="150" cy="58" r="10" fill="#4a4f62"/><circle cx="150" cy="58" r="4" fill="#2a2d39"/>', svg);
      const cage = svgGroup(`
        <path d="M124 6 Q150 -14 176 6 Z" fill="#4a4f62"/>
        <rect x="124" y="6" width="52" height="52" fill="#120f0c" opacity="0.6"/>
        <rect x="122" y="56" width="56" height="5" fill="#4a4f62"/>`, svg, 'c5-cage');
      const rooster = drawFigure(cage, ROOSTER, 152, 56, 1.25, 'figure');
      svgGroup(barsMarkup(124, 4, 52, 54), cage);
      svgGroup('<rect x="112" y="252" width="76" height="200" fill="url(#c5-pit)"/>', svg);

      // Le treuil, à droite.
      svgGroup(`
        <rect x="222" y="214" width="56" height="40" rx="4" fill="url(#wood)"/>
        <rect x="226" y="246" width="8" height="16" fill="#4a2e1a"/><rect x="266" y="246" width="8" height="16" fill="#4a2e1a"/>
        <circle cx="250" cy="210" r="22" fill="#6b4226" stroke="#3a2614" stroke-width="3"/>
        <circle cx="250" cy="210" r="14" fill="none" stroke="#b9a06a" stroke-width="3"/>`, svg);
      const crank = svgGroup(`
        <path d="M250 210 L250 186" stroke="#8a8fa8" stroke-width="5" stroke-linecap="round"/>
        <rect x="244" y="176" width="12" height="16" rx="5" fill="#b8342f"/>
        <circle cx="250" cy="210" r="5" fill="#4a4f62"/>`, svg, 'c5-crank');
      const crankHit = Game.svgEl('circle', { cx: 250, cy: 210, r: 50, fill: 'transparent' }, svg);
      crankHit.classList.add('tap');
      Game.drawCat(svg, 236, 346, 0.95);
      Game.drawMouse(svg, 60, 347, 1);
      drawLumignon(svg, 150, 120, 1.2).classList.add('c5-idle');

      const progress = Game.el('div', 'progress');
      const progressFill = Game.el('div', 'progress-fill');
      progress.appendChild(progressFill);
      const note = Game.el('div', 'panel-note', 'Au doigt : fais des cercles autour de l’axe de la manivelle. Si tu t’arrêtes, la cage redescend.');
      api.panel.append(progress, note);
      Game.addSensorButton(api.panel, api.toast);

      let winding = 0;
      let idleTime = 0;
      let lastAngle = null;
      let lastAlpha = null;
      let isDone = false;

      function turn(degrees) {
        if (isDone) return;
        winding += degrees;
        idleTime = 0;
      }

      function angleAt(event) {
        const point = Game.toSvgPoint(svg, event);
        return Math.atan2(point.y - 210, point.x - 250);
      }

      crankHit.addEventListener('pointerdown', event => {
        event.preventDefault();
        Game.capturePointer(crankHit, event);
        lastAngle = angleAt(event);
      });
      crankHit.addEventListener('pointermove', event => {
        if (lastAngle === null) return;
        const angle = angleAt(event);
        let delta = angle - lastAngle;
        if (delta > Math.PI) delta -= 2 * Math.PI;
        if (delta < -Math.PI) delta += 2 * Math.PI;
        lastAngle = angle;
        turn(delta * 180 / Math.PI);
      });
      function release() {
        lastAngle = null;
      }
      crankHit.addEventListener('pointerup', release);
      crankHit.addEventListener('pointercancel', release);

      api.listen(window, 'deviceorientation', event => {
        if (event.alpha === null) return;
        if (lastAlpha !== null) {
          let delta = event.alpha - lastAlpha;
          if (delta > 180) delta -= 360;
          if (delta < -180) delta += 360;
          if (Math.abs(delta) > 0.4) turn(-delta);
        }
        lastAlpha = event.alpha;
      });

      api.onFrame(elapsed => {
        if (isDone) return;
        idleTime += elapsed;
        if (idleTime > 0.35 && winding !== 0) {
          const slip = Math.min(Math.abs(winding), WINCH_SLIP * elapsed);
          winding -= Math.sign(winding) * slip;
        }
        const ratio = Math.min(1, Math.abs(winding) / (WINCH_TURNS * 360));
        const cageTop = 330 - ratio * 150;
        cage.style.transform = 'translate(0px, ' + cageTop + 'px)';
        rope.innerHTML = `<path d="M150 58 V${cageTop - 8}" stroke="#b9a06a" stroke-width="2"/><path d="M158 54 Q210 64 240 200" stroke="#b9a06a" stroke-width="2" fill="none"/>`;
        crank.setAttribute('transform', 'rotate(' + (winding % 360) + ' 250 210)');
        progressFill.style.width = (ratio * 100) + '%';
        if (ratio >= 1) {
          isDone = true;
          rooster.classList.add('c5-hop');
          Game.playTone(660, 150);
          api.later(() => Game.playTone(880, 150), 170);
          api.later(() => Game.playTone(1175, 320), 340);
          api.later(() => api.solve(), 1000);
        }
      });
    },
  };

  /* ------------------------------------------------------------------
     Salle 7 : les bottes de paille (logique, difficile). On libère les porcelets
     ------------------------------------------------------------------ */

  // # mur, $ botte de paille, o dalle à ressort, @ Scotty. Minimum : 50 pas (vérifié par ordinateur).
  const STRAW_MAP = [
    '#######',
    '#..#..#',
    '#..$.o#',
    '#@..#.#',
    '#.$.#o#',
    '#.#...#',
    '#######',
  ];
  const STRAW_SIZE = 7;
  const STRAW_MINIMUM = 50;

  function parseStrawMap() {
    const level = { walls: [], bales: [], plates: [], player: 0 };
    for (let row = 0; row < STRAW_SIZE; row += 1) {
      for (let col = 0; col < STRAW_SIZE; col += 1) {
        const cell = row * STRAW_SIZE + col;
        const character = STRAW_MAP[row][col];
        level.walls.push(character === '#');
        if (character === '$') level.bales.push(cell);
        if (character === 'o') level.plates.push(cell);
        if (character === '@') level.player = cell;
      }
    }
    return level;
  }

  const STRAW_MOVES = {
    haut: { dx: 0, dy: -1, symbol: '▲', className: 'up' },
    bas: { dx: 0, dy: 1, symbol: '▼', className: 'down' },
    gauche: { dx: -1, dy: 0, symbol: '◀', className: 'left' },
    droite: { dx: 1, dy: 0, symbol: '▶', className: 'right' },
  };

  // Un pas de Scotty : il pousse la botte devant lui si la case derrière est libre.
  function strawStep(level, player, bales, name) {
    const move = STRAW_MOVES[name];
    const next = player + move.dx + move.dy * STRAW_SIZE;
    if (level.walls[next]) return null;
    const baleIndex = bales.indexOf(next);
    if (baleIndex < 0) return { player: next, bales };
    const beyond = next + move.dx + move.dy * STRAW_SIZE;
    if (level.walls[beyond] || bales.includes(beyond)) return null;
    const nextBales = bales.slice();
    nextBales[baleIndex] = beyond;
    return { player: next, bales: nextBales };
  }

  function strawKey(player, bales) {
    const sorted = bales.slice().sort((a, b) => a - b);
    return player + '|' + sorted.join(',');
  }

  function isStrawSolved(level, bales) {
    return bales.every(cell => level.plates.includes(cell));
  }

  // Premier pas d'une solution la plus courte, ou null si plus aucune solution.
  function firstStrawMove(level, player, bales) {
    const firstMove = new Map([[strawKey(player, bales), null]]);
    const queue = [{ player, bales }];
    for (let index = 0; index < queue.length; index += 1) {
      const state = queue[index];
      const key = strawKey(state.player, state.bales);
      if (isStrawSolved(level, state.bales)) return firstMove.get(key);
      for (const name of Object.keys(STRAW_MOVES)) {
        const next = strawStep(level, state.player, state.bales, name);
        if (next === null) continue;
        const nextKey = strawKey(next.player, next.bales);
        if (firstMove.has(nextKey)) continue;
        firstMove.set(nextKey, firstMove.get(key) || name);
        queue.push(next);
      }
    }
    return null;
  }

  const strawRoom = {
    id: 'c5-caisses',
    goal: 'Mets une botte sur chacune des 2 dalles dorées. Avec les flèches ou en glissant, Scotty peut pousser une botte, jamais la tirer.',
    type: 'logique',
    difficulty: 3,
    viewBox: '0 0 300 330',
    hints: [
      'Scotty pousse les bottes, mais ne peut pas les tirer. Une botte collée dans un coin ne s’en sortira plus : réfléchis avant de pousser.',
      'La dalle du bas ne s’atteint que par le haut, en descendant le long du mur de droite : remplis-la en premier. L’autre botte fait un détour par la droite avant de remonter.',
    ],
    victory: 'Les deux dalles s’enfoncent, la grille se lève, et trois porcelets roses déboulent en couinant de bonheur. Le plus petit s’endort aussitôt sur la paille.',
    build(api) {
      const svg = api.scene;
      const CELL = 38;
      const OFFSET_X = 17;
      const OFFSET_Y = 60;
      const level = parseStrawMap();
      svgGroup(DUNGEON_DEFS + `
        <rect x="-300" y="-600" width="900" height="1200" fill="url(#stones)"/>
        <rect x="-300" y="-600" width="900" height="1200" fill="#0a1020" opacity="0.35"/>
        <rect x="-300" y="-600" width="900" height="560" fill="#05060c"/>
        <rect x="-300" y="-41" width="900" height="90" fill="url(#c5-ceiling)"/>
        <rect x="108" y="4" width="84" height="52" fill="#0a0a10"/>`, svg);
      svgGroup(strawMarkup(api.random, 112, 54, 76), svg);
      drawFigure(svg, PIGLET, 130, 52, 1, 'figure c5-piglet');
      drawFigure(svg, PIGLET, 158, 54, 0.9, 'figure c5-piglet');
      drawFigure(svg, PIGLET, 178, 48, 0.75, 'figure c5-piglet');
      const grille = svgGroup(barsMarkup(108, 4, 84, 52), svg, 'c5-grille');
      svgGroup(torchMarkup(44, 34) + torchMarkup(258, 34), svg);

      let markup = '';
      for (let cell = 0; cell < STRAW_SIZE * STRAW_SIZE; cell += 1) {
        const x = OFFSET_X + (cell % STRAW_SIZE) * CELL;
        const y = OFFSET_Y + Math.floor(cell / STRAW_SIZE) * CELL;
        if (level.walls[cell]) {
          markup += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="#3e445e"/>` +
            `<rect x="${x + 1}" y="${y + 1}" width="${CELL - 2}" height="${CELL - 2}" rx="3" fill="url(#stones)"/>` +
            `<path d="M${x + 3} ${y + 2.5} H${x + CELL - 3}" stroke="#8a91b0" stroke-width="1" opacity="0.5"/>`;
        } else {
          markup += `<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" fill="url(#c5-flags)"/>`;
        }
        if (level.plates.includes(cell)) {
          markup += `<rect x="${x + 6}" y="${y + 6}" width="${CELL - 12}" height="${CELL - 12}" rx="3" fill="#5a4a2a" stroke="#c9a24a" stroke-width="2"/>` +
            `<path d="M${x + 12} ${y + CELL / 2} H${x + CELL - 12} M${x + CELL / 2} ${y + 12} V${y + CELL - 12}" stroke="#c9a24a" stroke-width="1.4" opacity="0.7"/>`;
        }
      }
      svgGroup(markup, svg);
      const baleElements = level.bales.map(() => svgGroup(`
        <rect x="-15" y="-11" width="30" height="27" rx="4" fill="#000" opacity="0.3"/>
        <rect x="-15" y="-14" width="30" height="27" rx="4" fill="#d6b04a"/>
        <path d="M-15 -7 H15 M-15 5 H15" stroke="#9a7a2a" stroke-width="1.2"/>
        <path d="M-6 -14 V13 M6 -14 V13" stroke="#7a5a1a" stroke-width="2"/>
        <path d="M-13 -12 l3 -3 M2 -13 l2 -3 M10 -12 l3 -2" stroke="#e8cc6a" stroke-width="1"/>`, svg, 'c5-bale'));
      const cat = Game.drawCat(svg, 0, 0, 0.5);
      Game.drawMouse(svg, 274, 328, 1);
      drawLumignon(svg, 28, 330, 1.1).classList.add('c5-idle');

      let player = level.player;
      let bales = level.bales.slice();
      let moveCount = 0;
      const history = [];

      const stats = Game.el('div', 'stats');
      const pad = Game.el('div', 'pad');
      const buttons = {};
      for (const name of Object.keys(STRAW_MOVES)) {
        const button = Game.el('button', STRAW_MOVES[name].className, STRAW_MOVES[name].symbol);
        button.setAttribute('aria-label', 'Aller vers le ' + name);
        button.addEventListener('click', () => move(name));
        buttons[name] = button;
        pad.appendChild(button);
      }
      const controls = Game.el('div', 'row');
      const undoButton = Game.el('button', 'button secondary small', 'Annuler');
      const restartButton = Game.el('button', 'button secondary small', 'Recommencer');
      controls.append(undoButton, restartButton);
      api.panel.append(stats, pad, controls);

      function cellCenter(cell) {
        return {
          x: OFFSET_X + (cell % STRAW_SIZE) * CELL + CELL / 2,
          y: OFFSET_Y + Math.floor(cell / STRAW_SIZE) * CELL + CELL / 2,
        };
      }

      function render(durationMs) {
        const center = cellCenter(player);
        Game.moveCat(cat, center.x, center.y + 15, durationMs);
        bales.forEach((cell, index) => {
          const baleCenter = cellCenter(cell);
          Game.place(baleElements[index], baleCenter.x, baleCenter.y, durationMs);
          baleElements[index].classList.toggle('on-plate', level.plates.includes(cell));
        });
        stats.textContent = 'Pas : ' + moveCount + ' · minimum possible : ' + STRAW_MINIMUM;
      }

      function move(name) {
        if (api.isSolved()) return;
        const next = strawStep(level, player, bales, name);
        if (next === null) return;
        api.clearHints();
        history.push({ player, bales, moveCount });
        player = next.player;
        bales = next.bales;
        moveCount += 1;
        render(130);
        if (isStrawSolved(level, bales)) {
          grille.classList.add('open');
          Game.playTone(784, 200);
          api.later(() => api.solve(), 900);
        }
      }

      undoButton.addEventListener('click', () => {
        if (history.length === 0 || api.isSolved()) return;
        const previous = history.pop();
        player = previous.player;
        bales = previous.bales;
        moveCount = previous.moveCount;
        render(0);
      });
      restartButton.addEventListener('click', () => {
        if (api.isSolved()) return;
        player = level.player;
        bales = level.bales.slice();
        moveCount = 0;
        history.length = 0;
        api.clearHints();
        render(0);
      });

      listenSwipes(svg, move);
      const keys = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite' };
      api.listen(document, 'keydown', event => {
        if (keys[event.key]) {
          event.preventDefault();
          move(keys[event.key]);
        }
      });
      render(0);

      return {
        showHint(hintLevel) {
          if (hintLevel !== 2) return '';
          const name = firstStrawMove(level, player, bales);
          if (name === null) {
            restartButton.classList.add('hinted');
            return 'Une botte est coincée pour de bon : annule ou recommence.';
          }
          buttons[name].classList.add('hinted');
          return 'La flèche qui brille est le bon prochain pas.';
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 8 : le couloir des rats (mini-jeu, moyen). On libère les canetons
     ------------------------------------------------------------------ */

  const LANES = [
    { y: 268, speed: 48, direction: 1, kind: 'rat', offsets: [0, 190] },
    { y: 224, speed: 66, direction: -1, kind: 'barrel', offsets: [40, 210] },
    { y: 180, speed: 84, direction: 1, kind: 'rat', offsets: [10, 140, 270] },
    { y: 136, speed: 58, direction: -1, kind: 'barrel', offsets: [90, 260] },
    { y: 92, speed: 100, direction: 1, kind: 'rat', offsets: [60, 240] },
  ];
  const LANE_WRAP = 380;
  const START_Y = 318;
  const GOAL_Y = 46;
  const CROSSINGS = 3;
  const CORRIDOR_X = 150;

  const corridorRoom = {
    id: 'c5-rats',
    goal: 'Fais traverser les 3 canetons jusqu’à leur maman. Touche « Avancer » pour sauter d’une rangée ; un choc, et retour au départ.',
    type: 'minijeu',
    difficulty: 2,
    hints: [
      'Touche « Avancer » (ou la scène, ou la flèche du haut) pour sauter d’une rangée. Tu peux aussi reculer. Attends qu’il y ait un trou devant toi.',
      'Ne te précipite pas : tu peux rester sur une rangée tant que rien n’arrive sur toi. Regarde la rangée suivante avant de sauter, pas celle où tu es.',
    ],
    victory: 'Les trois canetons retrouvent leur maman, qui les compte deux fois pour être sûre. Puis toute la famille défile derrière Scotty en file indienne, coin-coin.',
    build(api) {
      const svg = api.scene;
      drawDungeon(svg, 20);
      let markup = '';
      LANES.forEach((lane, index) => {
        const shade = index % 2 === 0 ? 0.18 : 0.06;
        markup += `<rect x="-300" y="${lane.y - 38}" width="900" height="44" fill="#000" opacity="${shade}"/>` +
          `<path d="M-300 ${lane.y + 6} H600" stroke="#0d0e16" stroke-width="2" opacity="0.7"/>`;
      });
      markup += `<rect x="-300" y="${GOAL_Y - 30}" width="900" height="36" fill="#3a2c1a" opacity="0.8"/>` +
        strawMarkup(api.random, 170, GOAL_Y + 2, 110) +
        `<rect x="-300" y="${START_Y - 26}" width="900" height="44" fill="#22252f" opacity="0.6"/>`;
      svgGroup(markup, svg);
      svgGroup(torchMarkup(14, 300) + torchMarkup(288, 60), svg);
      drawFigure(svg, DUCK, 240, GOAL_Y + 2, 1.2, 'figure');
      const lanes = LANES.map(lane => {
        const markupFor = lane.kind === 'rat' ? RAT_SIDE : BARREL_SIDE;
        return lane.offsets.map(offset => {
          const holder = svgGroup('', svg);
          const body = svgGroup(markupFor, holder);
          if (lane.direction < 0 && lane.kind === 'barrel') body.classList.add('c5-reverse');
          return { holder, offset };
        });
      });
      const ducklings = [
        drawFigure(svg, DUCKLING, CORRIDOR_X - 22, START_Y, 1.1, 'figure'),
        drawFigure(svg, DUCKLING, 60, START_Y + 4, 1, 'figure'),
        drawFigure(svg, DUCKLING, 40, START_Y + 6, 1, 'figure'),
      ];
      const cat = Game.drawCat(svg, CORRIDOR_X, START_Y, 0.62);
      drawLumignon(svg, 270, START_Y - 4, 1).classList.add('c5-idle');

      const status = Game.el('div', 'duel-status');
      const row = Game.el('div', 'row');
      const backButton = Game.el('button', 'button secondary small', 'Reculer');
      const forwardButton = Game.el('button', 'hold-button half', 'Avancer');
      row.append(backButton, forwardButton);
      api.panel.append(status, row);

      let lane = -1;
      let crossing = 0;
      let time = 0;
      let isBusy = false;

      function laneY(index) {
        if (index < 0) return START_Y;
        if (index >= LANES.length) return GOAL_Y;
        return LANES[index].y;
      }

      function obstacleX(laneIndex, offset) {
        const config = LANES[laneIndex];
        const speed = config.speed * (1 + crossing * 0.15);
        let x = (offset + config.direction * speed * time) % LANE_WRAP;
        if (x < 0) x += LANE_WRAP;
        return x - 40;
      }

      function updateStatus() {
        status.textContent = 'Canetons à l’abri : ' + crossing + ' / ' + CROSSINGS;
      }

      function place(durationMs) {
        Game.moveCat(cat, CORRIDOR_X, laneY(lane), durationMs);
        Game.moveCat(ducklings[crossing], CORRIDOR_X - 22, laneY(lane), durationMs);
      }

      function hop(direction) {
        if (isBusy || api.isSolved()) return;
        lane = clamp(lane + direction, -1, LANES.length);
        place(110);
        Game.playTone(direction > 0 ? 700 : 500, 50);
        if (lane === LANES.length) deliver();
      }

      function deliver() {
        isBusy = true;
        Game.moveCat(ducklings[crossing], 196 + crossing * 14, GOAL_Y + 4, 400);
        crossing += 1;
        updateStatus();
        Game.playTone(988, 120);
        // À droite de la maman cane : au-dessus d'elle, l'icône sortirait du haut de la scène.
        Game.emote(svg, 268, GOAL_Y - 4, '❤️');
        if (crossing >= CROSSINGS) {
          api.later(() => api.solve(), 800);
          return;
        }
        api.later(() => {
          lane = -1;
          Game.moveCat(cat, CORRIDOR_X, START_Y, 0);
          Game.moveCat(ducklings[crossing], CORRIDOR_X - 22, START_Y, 300);
          isBusy = false;
        }, 700);
      }

      function bump() {
        isBusy = true;
        api.shakeScene();
        Game.playTone(200, 180);
        Game.emote(svg, CORRIDOR_X, laneY(lane) - 34, '💫');
        api.later(() => {
          lane = -1;
          place(0);
          isBusy = false;
        }, 600);
      }

      forwardButton.addEventListener('pointerdown', event => {
        event.preventDefault();
        hop(1);
      });
      backButton.addEventListener('click', () => hop(-1));
      svg.addEventListener('pointerdown', () => hop(1));
      api.listen(document, 'keydown', event => {
        if (event.key === 'ArrowUp' || event.code === 'Space') {
          event.preventDefault();
          hop(1);
        }
        if (event.key === 'ArrowDown') {
          event.preventDefault();
          hop(-1);
        }
      });

      api.onFrame(elapsed => {
        if (api.isSolved()) return;
        time += elapsed;
        lanes.forEach((obstacles, laneIndex) => {
          const config = LANES[laneIndex];
          const reach = config.kind === 'rat' ? 22 : 20;
          for (const obstacle of obstacles) {
            const x = obstacleX(laneIndex, obstacle.offset);
            const flip = config.direction < 0 && config.kind === 'rat' ? ' scale(-1, 1)' : '';
            Game.place(obstacle.holder, x, config.y, 0, flip);
            const isHit = laneIndex === lane && !isBusy && Math.abs(x - CORRIDOR_X) < reach;
            if (isHit) bump();
          }
        });
      });
      updateStatus();
      place(0);
    },
  };

  /* ------------------------------------------------------------------
     Salle 9 : les trois pattes d'or (astuce d'interface, difficile). On libère Pompon le lapin
     ------------------------------------------------------------------ */

  const PAW_SOCKETS = [{ x: 118, y: 148 }, { x: 150, y: 140 }, { x: 182, y: 148 }];

  const pawRoom = {
    id: 'c5-pattes',
    goal: 'Pose trois pattes d’or dans les empreintes de la porte. Trouve-les, puis fais-les glisser du doigt jusqu’aux empreintes.',
    type: 'astuce',
    difficulty: 3,
    hints: [
      'Trois pattes d’or… Tu les as forcément déjà vues. Pas dans la salle : regarde plutôt autour.',
      'Juste au-dessus de l’objectif, la difficulté de la salle est indiquée par trois pattes dorées. Fais-les glisser une à une dans les empreintes de la porte.',
    ],
    victory: 'La troisième patte s’enfonce, la porte de pierre coulisse, et Pompon bondit dans les bras de Pépite. « Trois pattes d’or ? Je les avais sous le nez depuis le début », s’amuse Scotty.',
    build(api) {
      const svg = api.scene;
      drawDungeon(svg, 300);
      svgGroup(`
        ${torchMarkup(36, 120)}
        ${torchMarkup(264, 120)}
        <rect x="70" y="60" width="160" height="240" fill="#0c0d14"/>
        ${strawMarkup(api.random, 20, 312, 40)}
        ${chainMarkup(252, 0, 70)}
        ${dripMarkup(232, 50, 318, 1.1)}
      `, svg);
      const rabbit = drawFigure(svg, RABBIT, 150, 296, 1.4, 'figure c5-rabbit');
      const door = svgGroup(`
        <rect x="74" y="64" width="152" height="236" fill="#4b5270"/>
        <rect x="74" y="64" width="152" height="236" fill="url(#stones)" opacity="0.7"/>
        <rect x="94" y="114" width="112" height="62" rx="8" fill="#5c6384" stroke="#2a2d3c" stroke-width="2"/>
        <text x="150" y="200" text-anchor="middle" font-size="11" fill="#e8e2d0" font-family="Georgia">Trois pattes d’or</text>
        <text x="150" y="214" text-anchor="middle" font-size="11" fill="#e8e2d0" font-family="Georgia">ouvrent la voie</text>`, svg, 'c5-door');
      const sockets = PAW_SOCKETS.map(spot => {
        const group = svgGroup(`
          <g transform="translate(${spot.x - 12} ${spot.y - 12}) scale(1.2)">
            <ellipse cx="10" cy="13.5" rx="5" ry="4.2"/>
            <circle cx="4.2" cy="8" r="2.2"/><circle cx="7.8" cy="4.6" r="2.2"/>
            <circle cx="12.2" cy="4.6" r="2.2"/><circle cx="15.8" cy="8" r="2.2"/>
          </g>`, door, 'c5-socket');
        return { x: spot.x, y: spot.y, group, isFilled: false };
      });
      svgGroup(`
        <path d="M64 300 V92 Q150 30 236 92 V300" fill="none" stroke="#3a3e52" stroke-width="10"/>
        <path d="M64 300 V92 Q150 30 236 92 V300" fill="none" stroke="#5a6080" stroke-width="2" opacity="0.6"/>`, svg);
      const mat = svgGroup(`
        <ellipse cx="150" cy="318" rx="36" ry="8" fill="#6b3a2a"/>
        <path d="M140 318 q4 -4 8 0 M152 318 q4 -4 8 0" stroke="#8a5a3a" stroke-width="2" fill="none"/>`, svg);
      const cat = Game.drawCat(svg, 92, 348, 0.95);
      Game.drawMouse(svg, 214, 348, 1);
      const lumignon = drawLumignon(svg, 196, 254, 1.2);
      lumignon.classList.add('c5-idle');

      let filled = 0;
      let floating = null;
      let draggedPaw = null;
      const headerPaws = Array.from(document.querySelectorAll('#room-difficulty .paw.on'));

      function moveFloating(event) {
        floating.style.left = event.clientX + 'px';
        floating.style.top = event.clientY + 'px';
      }

      for (const paw of headerPaws) {
        paw.classList.add('c5-grab');
        paw.addEventListener('pointerdown', event => {
          const isTaken = paw.classList.contains('c5-taken');
          if (api.isSolved() || isTaken) return;
          event.preventDefault();
          draggedPaw = paw;
          floating = Game.el('div', 'c5-floating-paw');
          floating.innerHTML = paw.innerHTML;
          document.body.appendChild(floating);
          moveFloating(event);
          paw.classList.add('c5-lifted');
        });
      }

      api.listen(document, 'pointermove', event => {
        if (floating) moveFloating(event);
      });
      api.listen(document, 'pointerup', event => {
        if (!floating) return;
        floating.remove();
        floating = null;
        draggedPaw.classList.remove('c5-lifted');
        const point = Game.toSvgPoint(svg, event);
        let socket = null;
        for (const candidate of sockets) {
          const isNear = Math.hypot(point.x - candidate.x, point.y - candidate.y) < 30;
          if (!candidate.isFilled && isNear) socket = candidate;
        }
        if (socket === null) {
          draggedPaw = null;
          return;
        }
        api.clearHints();
        socket.isFilled = true;
        socket.group.classList.add('filled');
        draggedPaw.classList.add('c5-taken');
        draggedPaw = null;
        filled += 1;
        Game.playTone(700 + filled * 140, 160);
        if (filled === sockets.length) openDoor();
      });
      api.onLeave(() => {
        if (floating) floating.remove();
      });

      function openDoor() {
        door.classList.add('open');
        Game.playTone(330, 600);
        api.later(() => rabbit.classList.add('c5-hop'), 900);
        api.later(() => api.solve(), 1700);
      }

      for (const socket of sockets) {
        tap(socket.group, () => {
          if (!socket.isFilled) api.toast('Une empreinte de patte, creusée dans la pierre. Il lui faudrait une patte… dorée.');
        });
      }
      tap(mat, () => Game.wiggle(mat));
      tap(cat, () => api.toast('Scotty tend la patte vers l’empreinte. Grise, la patte. Pas dorée.'));
      tap(lumignon, () => api.toast('Lumignon brille de toutes ses forces : il est doré, mais il n’a pas de pattes à prêter.'));

      return {
        showHint(level) {
          if (level !== 2) return;
          for (const paw of headerPaws) {
            if (!paw.classList.contains('c5-taken')) paw.classList.add('hinted');
          }
        },
      };
    },
  };

  /* ------------------------------------------------------------------
     Salle 10 : boss, le Sergent Croûton et le jeu des clés
     ------------------------------------------------------------------ */

  // Chacun prend des clés à tour de rôle ; celui qui prend la dernière a perdu.
  // Le Sergent joue parfaitement dès qu'il le peut : seule la bonne méthode gagne.
  const KEY_ROUNDS = [
    { keys: 22, maxTake: 3 },
    { keys: 20, maxTake: 4 },
  ];

  const CROUTON_MARKUP = `
    <ellipse cx="0" cy="2" rx="46" ry="6" fill="#000" opacity="0.3"/>
    <path d="M30 -10 Q66 -6 60 -40 Q56 -58 44 -54" stroke="#e0a0a8" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="-40" rx="34" ry="38" fill="#7d6e63"/>
    <ellipse cx="0" cy="-30" rx="24" ry="26" fill="#b79a92"/>
    <rect x="-34" y="-34" width="68" height="8" fill="#4a2e1a"/>
    <rect x="-6" y="-36" width="12" height="12" rx="2" fill="#c9a24a"/>
    <g class="c5-key-ring">
      <circle cx="22" cy="-22" r="7" fill="none" stroke="#c9a24a" stroke-width="2"/>
      <path d="M22 -15 v10 h4 M18 -16 l-5 9 h3 M27 -17 l6 7 l2 -2" stroke="#e2b955" stroke-width="2" fill="none"/>
    </g>
    <ellipse cx="-30" cy="-50" rx="9" ry="14" fill="#7d6e63" transform="rotate(30 -30 -50)"/>
    <ellipse cx="30" cy="-50" rx="9" ry="14" fill="#7d6e63" transform="rotate(-30 30 -50)"/>
    <circle cx="-18" cy="-36" r="5" fill="#d9c6b8"/><circle cx="18" cy="-36" r="5" fill="#d9c6b8"/>
    <ellipse cx="0" cy="-90" rx="26" ry="24" fill="#8f8075"/>
    <circle cx="-24" cy="-108" r="12" fill="#8f8075"/><circle cx="-24" cy="-108" r="7" fill="#e4a8b2"/>
    <circle cx="24" cy="-108" r="12" fill="#8f8075"/><circle cx="24" cy="-108" r="7" fill="#e4a8b2"/>
    <path d="M-20 -110 Q0 -128 20 -110 L18 -102 H-18 Z" fill="#b8342f"/>
    <rect x="-20" y="-104" width="40" height="5" fill="#7a1f1b"/>
    <circle cx="0" cy="-112" r="3.5" fill="#e2b955"/>
    <path d="M-20 -101 Q-26 -100 -28 -96 H-14 Z" fill="#2a2d39"/>
    <path class="c5-brow" d="M-15 -94 L-5 -91 M15 -94 L5 -91" stroke="#3a2a22" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="-9" cy="-86" r="3" fill="#111"/><circle cx="9" cy="-86" r="3" fill="#111"/>
    <circle cx="-8" cy="-87" r="1" fill="#fff"/><circle cx="10" cy="-87" r="1" fill="#fff"/>
    <ellipse cx="0" cy="-74" rx="10" ry="8" fill="#b79a92"/>
    <circle cx="0" cy="-78" r="3.6" fill="#e48a9a"/>
    <path d="M-2 -74 Q-14 -76 -22 -68 Q-12 -72 -2 -71 Z M2 -74 Q14 -76 22 -68 Q12 -72 2 -71 Z" fill="#3a2a22"/>
    <path d="M-6 -66 h12" stroke="#5a3a30" stroke-width="1.4"/>
    <path d="M-12 -74 L-26 -78 M-12 -72 L-26 -70 M12 -74 L26 -78 M12 -72 L26 -70" stroke="#e8e0d8" stroke-width="0.7"/>`;

  const croutonRoom = {
    id: 'c5-crouton',
    goal: 'Chacun prend 1 à 3 clés à son tour (1 à 4 à la revanche). Celui qui prend la dernière perd : laisse-la au Sergent.',
    type: 'boss',
    difficulty: 3,
    hints: [
      'Pense à l’envers : si tu lui laisses exactement 1 clé, il est obligé de prendre la dernière. Et pour pouvoir lui laisser 1 clé, combien faut-il lui en laisser au tour d’avant ?',
      'Quand on prend de 1 à 3 clés, laisse-lui toujours 1, 5, 9, 13, 17 ou 21 clés : au premier tour, prends-en 1. Quand on prend de 1 à 4, laisse-lui 1, 6, 11 ou 16.',
    ],
    victory: 'Le Sergent Croûton jette son képi par terre. « Un chat qui sait compter, c’est de la triche ! » Il lance son trousseau, et toutes les cellules s’ouvrent dans un grand concert de cocoricos, d’aboiements et de hi-hans.',
    build(api) {
      const svg = api.scene;
      drawDungeon(svg, 270);
      svgGroup(`
        ${torchMarkup(34, 96)}
        ${torchMarkup(266, 96)}
        <rect x="-60" y="110" width="110" height="160" fill="#07080d" opacity="0.6"/>
        <rect x="250" y="110" width="110" height="160" fill="#07080d" opacity="0.6"/>
        ${barsMarkup(-60, 110, 110, 160)}
        ${barsMarkup(250, 110, 110, 160)}
        ${strawMarkup(api.random, -10, 276, 50)}
        ${strawMarkup(api.random, 258, 276, 50)}
        <rect x="214" y="190" width="40" height="80" rx="6" fill="#5c3c22"/>
        <path d="M214 204 H254 M214 256 H254" stroke="#3a2614" stroke-width="3"/>
        ${cobwebMarkup(-10, -10, 60)}
      `, svg);
      const crouton = drawFigure(svg, CROUTON_MARKUP, 234, 196, 0.72, 'figure c5-crouton');
      svgGroup(`
        <rect x="40" y="236" width="220" height="12" rx="3" fill="#7a5230"/>
        <rect x="40" y="236" width="220" height="12" rx="3" fill="url(#wood)" opacity="0.8"/>
        <rect x="56" y="248" width="10" height="56" fill="#4a2e1a"/><rect x="234" y="248" width="10" height="56" fill="#4a2e1a"/>
        <ellipse cx="150" cy="306" rx="110" ry="6" fill="#000" opacity="0.25"/>
        <path d="M204 222 h12 v14 h-12 Z" fill="#8a8fa8"/><path d="M216 226 q6 0 6 5 q0 5 -6 5" stroke="#8a8fa8" stroke-width="2" fill="none"/>`, svg);
      const keysLayer = svgGroup('', svg);
      Game.drawCat(svg, 64, 346, 1);
      Game.drawMouse(svg, 26, 347, 1);
      drawLumignon(svg, 110, 300, 1.2).classList.add('c5-idle');

      const status = Game.el('div', 'duel-status');
      const rule = Game.el('div', 'panel-note');
      const buttons = Game.el('div', 'row');
      api.panel.append(status, rule, buttons);

      let round = 0;
      let keysLeft = 0;
      let isPlayerTurn = true;
      let isBusy = false;

      function renderKeys() {
        let markup = '';
        for (let i = 0; i < keysLeft; i += 1) {
          const x = 50 + (i % 11) * 15;
          const y = 228 - Math.floor(i / 11) * 13;
          markup += `<g transform="translate(${x} ${y})"><circle cx="0" cy="0" r="3.4" fill="none" stroke="#e2b955" stroke-width="1.8"/><path d="M3.4 0 H12 M9 0 V3 M11.5 0 V2.5" stroke="#e2b955" stroke-width="1.8"/></g>`;
        }
        keysLayer.innerHTML = markup;
        const turnText = isPlayerTurn ? ' · À toi !' : ' · Au Sergent…';
        status.textContent = 'Clés sur la table : ' + keysLeft + turnText;
      }

      function renderButtons() {
        buttons.replaceChildren();
        const maxTake = KEY_ROUNDS[round].maxTake;
        for (let take = 1; take <= maxTake; take += 1) {
          const button = Game.el('button', 'button small c5-take', 'Prendre ' + take);
          button.addEventListener('click', () => playerTakes(take));
          buttons.appendChild(button);
        }
      }

      function startRound() {
        keysLeft = KEY_ROUNDS[round].keys;
        isPlayerTurn = true;
        isBusy = false;
        rule.textContent = 'Manche ' + (round + 1) + ' sur ' + KEY_ROUNDS.length + ' : à ton tour, prends de 1 à ' + KEY_ROUNDS[round].maxTake + ' clés. Celui qui prend la dernière perd.';
        renderButtons();
        renderKeys();
      }

      function croutonMove() {
        const maxTake = KEY_ROUNDS[round].maxTake;
        const winningTake = (keysLeft - 1) % (maxTake + 1);
        if (winningTake > 0) return winningTake;
        return Game.randomInt(api.random, 1, Math.min(maxTake, keysLeft));
      }

      function playerTakes(take) {
        if (isBusy || !isPlayerTurn || api.isSolved()) return;
        if (take > keysLeft) return;
        api.clearHints();
        keysLeft -= take;
        Game.playTone(660, 70);
        if (keysLeft === 0) {
          lose();
          return;
        }
        isPlayerTurn = false;
        isBusy = true;
        renderKeys();
        api.later(() => {
          const croutonTake = croutonMove();
          keysLeft -= croutonTake;
          replayClass(crouton, 'c5-grab-keys');
          Game.playTone(330, 90);
          if (keysLeft === 0) {
            winRound();
            return;
          }
          Game.emote(svg, 234, 96, '−' + croutonTake + ' 🔑');
          isPlayerTurn = true;
          isBusy = false;
          renderKeys();
        }, 1000);
      }

      function lose() {
        isBusy = true;
        renderKeys();
        api.shakeScene();
        api.toast('Tu as pris la dernière clé ! « Ha ha ! On recommence, minou, j’ai toute la nuit. »', 3500);
        api.later(startRound, 1800);
      }

      function winRound() {
        isBusy = true;
        renderKeys();
        if (round === KEY_ROUNDS.length - 1) {
          crouton.classList.add('c5-defeated');
          api.later(() => api.solve(), 1000);
          return;
        }
        api.toast('« Grrr… j’ai pris la dernière ! Revanche : cette fois, on peut prendre jusqu’à quatre clés. »', 4000);
        round += 1;
        api.later(startRound, 2000);
      }

      // Le Sergent refuse qu'on touche à son trousseau.
      tap(crouton, () => {
        Game.wiggle(crouton);
        Game.emote(svg, 234, 96, '😾');
      });
      startRound();
    },
  };

  Game.addRooms('chateau', 'c5', [
    torchRoom,
    lockpickRoom,
    draftRoom,
    patrolRoom,
    tapCodeRoom,
    winchRoom,
    strawRoom,
    corridorRoom,
    pawRoom,
    croutonRoom,
  ]);
})();
