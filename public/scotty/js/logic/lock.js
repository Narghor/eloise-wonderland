'use strict';

/* Énigme de logique : un code à deviner grâce à des essais déjà notés
   (« un chiffre bien placé », « un chiffre mal placé »...).
   Le générateur garantit qu'un seul code respecte tous les indices. */

(function (Game) {
  Game.logic = Game.logic || {};

  const COUNT_WORDS = ['zéro', 'un', 'deux', 'trois', 'quatre'];

  function listDistinctCodes(digitCount) {
    const codes = [];
    function extend(prefix) {
      if (prefix.length === digitCount) {
        codes.push(prefix);
        return;
      }
      for (let digit = 0; digit <= 9; digit += 1) {
        const character = String(digit);
        if (!prefix.includes(character)) {
          extend(prefix + character);
        }
      }
    }
    extend('');
    return codes;
  }

  function compareCodes(guess, code) {
    let wellPlaced = 0;
    let present = 0;
    for (let i = 0; i < guess.length; i += 1) {
      if (guess[i] === code[i]) wellPlaced += 1;
      if (code.includes(guess[i])) present += 1;
    }
    return { wellPlaced, misplaced: present - wellPlaced };
  }

  function matchesClue(code, clue) {
    const result = compareCodes(clue.guess, code);
    return result.wellPlaced === clue.wellPlaced && result.misplaced === clue.misplaced;
  }

  function countCodesMatchingAll(codes, clues) {
    let count = 0;
    for (const code of codes) {
      if (clues.every(clue => matchesClue(code, clue))) count += 1;
    }
    return count;
  }

  function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function describeClue(clue) {
    const well = clue.wellPlaced;
    const misplaced = clue.misplaced;
    if (well === 0 && misplaced === 0) {
      return 'Aucun chiffre n’est correct.';
    }
    if (misplaced === 0) {
      if (well === 1) return 'Un chiffre est correct et bien placé.';
      return capitalize(COUNT_WORDS[well]) + ' chiffres sont corrects et bien placés.';
    }
    if (well === 0) {
      if (misplaced === 1) return 'Un chiffre est correct mais mal placé.';
      return capitalize(COUNT_WORDS[misplaced]) + ' chiffres sont corrects mais mal placés.';
    }
    const wellPart = well === 1 ? 'Un chiffre est bien placé' : capitalize(COUNT_WORDS[well]) + ' chiffres sont bien placés';
    const misplacedPart = misplaced === 1 ? 'un autre est correct mais mal placé' : COUNT_WORDS[misplaced] + ' autres sont corrects mais mal placés';
    return wellPart + ', ' + misplacedPart + '.';
  }

  // settings : { digitCount: 3 ou 4, isHardPick: indices moins révélateurs, isPruned: retirer les indices inutiles }
  function generateLockPuzzle(settings, random) {
    const allCodes = listDistinctCodes(settings.digitCount);
    let isHardPick = settings.isHardPick;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      if (attempt === 30) isHardPick = false;
      const secret = allCodes[Game.randomInt(random, 0, allCodes.length - 1)];
      let candidates = allCodes;
      let clues = [];
      while (candidates.length > 1 && clues.length < 12) {
        const options = [];
        for (let sample = 0; sample < 30; sample += 1) {
          const guess = allCodes[Game.randomInt(random, 0, allCodes.length - 1)];
          const result = compareCodes(guess, secret);
          if (result.wellPlaced === settings.digitCount) continue;
          const clue = { guess, wellPlaced: result.wellPlaced, misplaced: result.misplaced };
          const remaining = candidates.filter(code => matchesClue(code, clue));
          if (remaining.length < candidates.length) {
            options.push({ clue, remaining });
          }
        }
        if (options.length === 0) break;
        options.sort((a, b) => a.remaining.length - b.remaining.length);
        const position = isHardPick ? Math.floor(options.length * 0.6) : 0;
        clues.push(options[position].clue);
        candidates = options[position].remaining;
      }
      if (candidates.length !== 1) continue;
      if (settings.isPruned) {
        for (const clue of Game.shuffle(random, clues)) {
          const withoutClue = clues.filter(other => other !== clue);
          if (countCodesMatchingAll(allCodes, withoutClue) === 1) {
            clues = withoutClue;
          }
        }
      }
      return { secret, clues };
    }
    throw new Error('Cadenas impossible à générer');
  }

  // Affiche les indices et le cadenas dans container. onSolved est appelé quand le code est bon.
  function renderLock(container, settings, random, callbacks) {
    const puzzle = generateLockPuzzle(settings, random);
    const list = Game.el('div', 'clues');
    for (const clue of puzzle.clues) {
      const row = Game.el('div', 'clue');
      const digits = Game.el('div', 'clue-digits');
      for (const character of clue.guess) {
        digits.appendChild(Game.el('span', 'clue-digit', character));
      }
      row.append(digits, Game.el('div', 'clue-text', describeClue(clue)));
      list.appendChild(row);
    }
    container.appendChild(list);

    const lock = Game.createWheelLock(container, settings.digitCount, code => {
      if (code === puzzle.secret) {
        callbacks.onSolved();
        return true;
      }
      callbacks.onWrong();
      return false;
    });

    let revealedCount = 0;
    return {
      secret: puzzle.secret,
      revealNextDigit() {
        if (revealedCount >= settings.digitCount - 1) return false;
        lock.reveal(revealedCount, Number(puzzle.secret[revealedCount]));
        revealedCount += 1;
        return true;
      },
    };
  }

  Game.logic.lock = {
    generate: generateLockPuzzle,
    render: renderLock,
    describeClue,
    compareCodes,
    listDistinctCodes,
    countCodesMatchingAll,
  };
})(window.Game);
