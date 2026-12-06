import type { Help } from '../../help';

/** Built when opened: the companion's name goes into the text. */
export function duoHelp(pet: string): Help {
  return {
    // A new id when the rules change: the help opens once more.
    id: 'duo-v4',
    title: 'Duo',
    steps: [
      [`Remplis la grille avec deux jetons : Eloise et ${pet}. Quelques jetons sont déjà posés au départ, ils ne bougent pas.`],
      ['Jamais trois jetons pareils à la suite, ni en ligne, ni en colonne.'],
      [`Autant d’Eloise que de ${pet} dans chaque ligne et dans chaque colonne.`],
      ['Deux lignes ne sont jamais exactement pareilles, et deux colonnes non plus.'],
      [`Touche une case vide : Eloise apparaît. Touche-la encore : c’est ${pet}. Une 3e fois, la case se vide. Tu peux hésiter aussi longtemps que tu veux. Sur PC, le clic droit fait le tour dans l’autre sens.`],
      ['Ta case se valide toute seule après 1,5 seconde sans la toucher (un petit contour se remplit autour d’elle pendant ce temps), ou dès que tu touches ailleurs. Un jeton juste reste en place. Un jeton qui n’a rien à faire là est refusé : la case clignote en rouge, se vide, et tu perds un cœur ♥. Si la toute dernière case est juste, la grille se termine tout de suite.'],
      ['Tu préfères choisir ton jeton d’abord ? Dans le menu du jeu, prends l’option « Choisir un crayon » : tu choisis Eloise ou ' + pet + ' en bas, puis chaque case touchée est vérifiée aussitôt.'],
      ['Tu as 3 cœurs. À la 3e erreur, la grille recommence à zéro.'],
      ['Bloquée ? Le bouton 💡 Indice pose un jeton juste et t’explique pourquoi il va là : la ligne est éclairée, et les cases qui le prouvent sont entourées. Il coûte un cœur, comme une erreur (jamais le dernier).'],
      ['Pas besoin de deviner : chaque grille se résout par la logique. Zéro erreur = 3 étoiles, une erreur = 2 étoiles, deux erreurs = 1 étoile.'],
    ],
  };
}
