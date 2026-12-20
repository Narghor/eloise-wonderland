import type { Help } from '../../help';

export const HIVE_HELP: Help = {
  // A new id when the rules change: the help opens once more.
  id: 'hive-v4',
  title: 'La Ruche',
  steps: [
    ['En bas, tu as 3 piles de tuiles. Fais-en glisser une sur une alvéole libre de la ruche (ou touche la pile, puis l’alvéole). Quand les 3 sont posées, 3 nouvelles arrivent.'],
    ['Seule la couleur du dessus d’une pile compte. Le chiffre blanc dit combien de tuiles de cette couleur se suivent en haut.'],
    ['Les piles qui se touchent avec la même couleur dessus se rassemblent, toujours de la façon qui fait le plus d’enchaînements : les couleurs cachées dessous apparaissent et se rassemblent à leur tour.'],
    ['Quand tu tiens une pile au-dessus d’une alvéole, les piles qui vont se rassembler s’allument.'],
    ['Quand tous les enchaînements sont finis, 10 tuiles ou plus de la même couleur en haut d’une pile s’envolent ! Ce qu’elles découvrent peut repartir en chaîne.'],
    ['Une nouvelle couleur arrive toutes les 40 piles. La partie s’arrête quand il n’y a plus une seule alvéole libre : fais s’envoler le plus de tuiles possible, et bats ton record !'],
  ],
};
