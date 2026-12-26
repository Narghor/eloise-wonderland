'use strict';

/* Outils de base partagés par tout le jeu : registre des aventures, hasard
   reproductible, création d'éléments HTML et SVG, sauvegarde. */

window.Game = window.Game || {};

(function (Game) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const STORAGE_KEY = 'scotty-v1';

  /* ---------- Registre des aventures ---------- */

  Game.adventures = [];

  Game.registerAdventure = function (adventure) {
    for (const chapter of adventure.chapters) {
      if (!chapter.rooms) chapter.rooms = [];
    }
    Game.adventures.push(adventure);
  };

  Game.findAdventure = function (adventureId) {
    return Game.adventures.find(adventure => adventure.id === adventureId);
  };

  // Chaque fichier de chapitre ajoute ses salles à l'aventure déjà déclarée.
  Game.addRooms = function (adventureId, chapterId, rooms) {
    const adventure = Game.findAdventure(adventureId);
    const chapter = adventure.chapters.find(item => item.id === chapterId);
    for (const room of rooms) {
      chapter.rooms.push(room);
    }
  };

  // Un fichier de chapitre peut aussi déclarer ses propres objets du sac (même format que dans adventure.js).
  Game.addItems = function (adventureId, items) {
    const adventure = Game.findAdventure(adventureId);
    for (const itemId of Object.keys(items)) {
      adventure.items[itemId] = items[itemId];
    }
  };

  /* ---------- Hasard reproductible ---------- */

  Game.createRandom = function (seed) {
    let state = seed >>> 0;
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Transforme un texte (l'identifiant d'une salle) en nombre, pour que la salle soit toujours la même.
  Game.hashText = function (text) {
    let hash = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  };

  Game.randomInt = function (random, min, max) {
    return min + Math.floor(random() * (max - min + 1));
  };

  Game.shuffle = function (random, list) {
    const copy = list.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const temporary = copy[i];
      copy[i] = copy[j];
      copy[j] = temporary;
    }
    return copy;
  };

  Game.range = function (count) {
    const list = [];
    for (let i = 0; i < count; i += 1) {
      list.push(i);
    }
    return list;
  };

  Game.neighborCells = function (cell, width, height) {
    const x = cell % width;
    const y = Math.floor(cell / width);
    const result = [];
    if (x > 0) result.push(cell - 1);
    if (x < width - 1) result.push(cell + 1);
    if (y > 0) result.push(cell - width);
    if (y < height - 1) result.push(cell + width);
    return result;
  };

  /* ---------- Éléments HTML et SVG ---------- */

  Game.el = function (tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  Game.svgEl = function (tag, attributes, parent) {
    const element = document.createElementNS(SVG_NS, tag);
    for (const name of Object.keys(attributes || {})) {
      element.setAttribute(name, attributes[name]);
    }
    if (parent) parent.appendChild(element);
    return element;
  };

  // Crée un groupe SVG à partir d'un morceau de dessin écrit en texte.
  Game.svgGroup = function (markup, parent, className) {
    const group = document.createElementNS(SVG_NS, 'g');
    group.innerHTML = markup;
    if (className) group.setAttribute('class', className);
    if (parent) parent.appendChild(group);
    return group;
  };

  // Place un élément SVG par une transformation CSS (en unités du dessin).
  Game.place = function (element, x, y, durationMs, extra) {
    element.style.transition = durationMs ? 'transform ' + durationMs + 'ms ease-in-out' : 'none';
    element.style.transform = 'translate(' + x + 'px, ' + y + 'px)' + (extra ? ' ' + extra : '');
  };

  /* ---------- Sauvegarde ---------- */

  Game.storage = {
    load() {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved && saved.adventures) return saved;
      } catch (error) {
        // Sauvegarde illisible : on repart de zéro.
      }
      return { adventures: {} };
    },
    save(progress) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
      } catch (error) {
        // Navigation privée : la progression ne sera pas gardée.
      }
    },
  };
})(window.Game);
