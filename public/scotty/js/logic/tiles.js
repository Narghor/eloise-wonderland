'use strict';

/* Énigme de logique : passer sur toutes les dalles, une seule fois chacune.
   Les dalles sont les cases d'un chemin tiré au hasard : il y a toujours une solution. */

(function (Game) {
  Game.logic = Game.logic || {};

  // Voisines libres, d'abord celles qui ont peu de sorties, avec un peu de hasard.
  function orderFreeNeighbors(cell, visited, width, height, random) {
    const options = [];
    for (const next of Game.neighborCells(cell, width, height)) {
      if (visited[next]) continue;
      let exits = 0;
      for (const after of Game.neighborCells(next, width, height)) {
        if (!visited[after]) exits += 1;
      }
      options.push({ cell: next, score: exits + random() * 1.5 });
    }
    options.sort((a, b) => a.score - b.score);
    return options.map(option => option.cell);
  }

  // Cherche un chemin de targetLength cases depuis start, sans repasser ni toucher une case bloquée.
  function searchPath(start, targetLength, blocked, width, height, random, budget) {
    const visited = blocked.slice();
    const path = [start];
    visited[start] = true;
    let longest = [start];
    let steps = 0;
    let isOverBudget = false;

    function explore(cell) {
      if (path.length === targetLength) return true;
      steps += 1;
      if (steps > budget) {
        isOverBudget = true;
        return false;
      }
      for (const next of orderFreeNeighbors(cell, visited, width, height, random)) {
        visited[next] = true;
        path.push(next);
        if (path.length > longest.length) {
          longest = path.slice();
        }
        if (explore(next)) return true;
        path.pop();
        visited[next] = false;
        if (isOverBudget) return false;
      }
      return false;
    }

    const isFound = explore(start);
    return { path: isFound ? path.slice() : longest, isFound, isOverBudget };
  }

  function cropPath(path, width, height) {
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    for (const cell of path) {
      const x = cell % width;
      const y = Math.floor(cell / width);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const croppedWidth = maxX - minX + 1;
    const croppedHeight = maxY - minY + 1;
    const croppedPath = path.map(cell => (Math.floor(cell / width) - minY) * croppedWidth + (cell % width) - minX);
    return { path: croppedPath, width: croppedWidth, height: croppedHeight };
  }

  // settings : { width, height, length }
  function generateTilePuzzle(settings, random) {
    const cellCount = settings.width * settings.height;
    const blocked = new Array(cellCount).fill(false);
    let bestPath = [];
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const start = Game.randomInt(random, 0, cellCount - 1);
      const result = searchPath(start, settings.length, blocked, settings.width, settings.height, random, 4000);
      if (result.isFound) {
        bestPath = result.path;
        break;
      }
      if (result.path.length > bestPath.length) {
        bestPath = result.path;
      }
    }
    return cropPath(bestPath, settings.width, settings.height);
  }

  // Affiche les dalles et les boutons dans container.
  function renderTiles(container, settings, random, callbacks) {
    const board = generateTilePuzzle(settings, random);
    const width = board.width;
    const height = board.height;
    const solution = board.path;
    const isTile = new Array(width * height).fill(false);
    for (const cell of solution) {
      isTile[cell] = true;
    }
    let walk = [solution[0]];
    let isFinished = false;

    const grid = Game.el('div', 'tile-grid');
    grid.style.gridTemplateColumns = 'repeat(' + width + ', 1fr)';
    grid.style.setProperty('--cols', width);
    const tileButtons = [];
    for (let cell = 0; cell < width * height; cell += 1) {
      const holder = Game.el('div', 'tile-cell');
      if (isTile[cell]) {
        const tile = Game.el('button', 'tile');
        tile.setAttribute('aria-label', 'Dalle');
        tile.addEventListener('click', () => stepTo(cell));
        tileButtons[cell] = tile;
        holder.appendChild(tile);
      }
      grid.appendChild(holder);
    }

    const controls = Game.el('div', 'row');
    const undoButton = Game.el('button', 'button secondary small', 'Annuler');
    const restartButton = Game.el('button', 'button secondary small', 'Recommencer');
    undoButton.addEventListener('click', undoStep);
    restartButton.addEventListener('click', () => {
      walk = [solution[0]];
      callbacks.onChange();
      refresh();
    });
    controls.append(undoButton, restartButton);
    container.append(grid, controls);
    refresh();

    function currentCell() {
      return walk[walk.length - 1];
    }

    function refresh() {
      for (let cell = 0; cell < tileButtons.length; cell += 1) {
        const tile = tileButtons[cell];
        if (!tile) continue;
        tile.classList.toggle('visited', walk.includes(cell));
        tile.classList.toggle('current', cell === currentCell());
      }
    }

    function hasFreeNeighbor() {
      for (const next of Game.neighborCells(currentCell(), width, height)) {
        if (isTile[next] && !walk.includes(next)) return true;
      }
      return false;
    }

    function undoStep() {
      if (walk.length > 1 && !isFinished) {
        walk.pop();
        callbacks.onChange();
        refresh();
      }
    }

    function stepTo(cell) {
      if (isFinished) return;
      if (walk.length > 1 && cell === walk[walk.length - 2]) {
        undoStep();
        return;
      }
      const isNeighbor = Game.neighborCells(currentCell(), width, height).includes(cell);
      if (!isNeighbor || walk.includes(cell)) return;
      walk.push(cell);
      callbacks.onChange();
      refresh();
      if (walk.length === solution.length) {
        isFinished = true;
        callbacks.onSolved();
      } else if (!hasFreeNeighbor()) {
        callbacks.onStuck();
      }
    }

    function searchFromCurrentCell() {
      const blocked = isTile.map(value => !value);
      for (const cell of walk) {
        blocked[cell] = true;
      }
      const remaining = solution.length - walk.length + 1;
      return searchPath(currentCell(), remaining, blocked, width, height, Game.createRandom(walk.length), 150000);
    }

    return {
      // Met en évidence la prochaine bonne dalle, en reculant si le chemin actuel est sans issue.
      highlightNextStep() {
        let result = searchFromCurrentCell();
        let hasStepBack = false;
        while (!result.isFound && !result.isOverBudget && walk.length > 1) {
          walk.pop();
          hasStepBack = true;
          result = searchFromCurrentCell();
        }
        if (result.isFound) {
          refresh();
          tileButtons[result.path[1]].classList.add('hinted');
          return hasStepBack ? 'Ce chemin menait à une impasse : retour au dernier bon pas.' : '';
        }
        walk = [solution[0]];
        refresh();
        tileButtons[solution[1]].classList.add('hinted');
        return 'Recommence depuis le début.';
      },
    };
  }

  Game.logic.tiles = {
    generate: generateTilePuzzle,
    render: renderTiles,
  };
})(window.Game);
