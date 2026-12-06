import type { Help } from '../../help';

export const HIVE_HELP: Help = {
  // A new id when the rules change: the help opens once more.
  id: 'hive-v3',
  title: 'La Ruche',
  steps: [
    ['En bas, tu as 3 piles de tuiles. Fais-en glisser une sur une alvéole libre de la ruche (ou touche la pile, puis l’alvéole). Quand les 3 sont posées, 3 nouvelles arrivent.'],
    ['Seule la couleur du dessus d’une pile compte. Le chiffre blanc dit combien de tuiles de cette couleur se suivent en haut.'],
    ['Pose une pile à côté d’une autre qui a la même couleur dessus : toutes les piles de cette couleur qui se touchent viennent sur la pile que tu as posée (sauf si les rassembler ailleurs fait s’envoler plus de tuiles). Les couleurs cachées dessous apparaissent, et ça peut continuer en chaîne.'],
    ['Quand tu tiens une pile au-dessus d’une alvéole, toutes les piles qui vont se rassembler s’allument : tu vois à l’avance ce qui va se passer.'],
    ['10 tuiles de la même couleur en haut d’une pile s’envolent ! Fais-en s’envoler assez pour remplir l’objectif.'],
    ['Les alvéoles pleines de miel n’acceptent rien. Fais s’envoler des tuiles juste à côté pour faire fondre le miel.'],
    ['Plus une seule alvéole libre : perdu. Moins tu poses de piles pour finir, plus tu gagnes d’étoiles.'],
  ],
};
