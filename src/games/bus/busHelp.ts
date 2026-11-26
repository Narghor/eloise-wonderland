import type { Help } from '../../help';

export const BUS_HELP: Help = {
  // A new id when the rules change: the help opens once more.
  id: 'bus-crowd-v3',
  title: 'Bus Bazar',
  steps: [
    ['Une foule de petites boules de couleur forme un dessin ou un joli motif. Fais-les toutes monter dans les bus pour vider l’image.'],
    ['Touche le premier bus d’une file : il monte sur la route et en fait le tour encore et encore. La route change de forme d’un niveau à l’autre : dessous, tout autour, ou même dans l’image.'],
    ['En roulant, il fait monter la première personne de chaque rangée en face de lui, si elle porte sa couleur. Celles de derrière se resserrent contre la route. Les autres couleurs bloquent la rangée !'],
    ['Le nombre sur le bus, ce sont ses places libres. À 0, il est plein : il finit son tour jusqu’à la sortie, en bas.'],
    ['La route n’a que quelques places. Trois bus de la même couleur sur la route fusionnent en un seul, avec toutes leurs places.'],
    ['Rien ne presse : avant d’envoyer un bus, regarde si sa couleur est au bord de la foule, face à la route. Un bus qui ne trouve personne prend une place pour rien.'],
    ['En Difficile et en Expert, certains bus sont des bus mystère « ? » : tu ne découvres leur couleur que quand ils arrivent en tête de leur file.'],
    ['Si la route est pleine et que plus personne ne monte pendant un tour entier : embouteillage ! Tu perds une vie ♥ et la route gagne une place. Au 3e embouteillage, le niveau recommence à zéro.'],
    ['Aucun embouteillage = 3 étoiles, un = 2 étoiles, deux = 1 étoile. Le bouton ×2 fait rouler les bus deux fois plus vite.'],
    ['Chaque niveau gagné te rapproche d’un nouveau bus : rayé, fleuri, chat… Choisis ton préféré dans le menu, sous « Mon bus ».'],
  ],
};
