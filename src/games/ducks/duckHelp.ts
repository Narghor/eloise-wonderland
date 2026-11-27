import type { Help } from '../../help';

export const DUCK_HELP: Help = {
  // A new id when the rules change: the help opens once more.
  id: 'ducks-v3',
  title: 'Les canetons pressés',
  steps: [
    ['Le pré est plein de familles de canards : une maman avec un nœud, suivie de ses canetons en file indienne. Toutes veulent aller à la mare, tout autour.'],
    ['Touche une famille : la maman part tout droit, dans la direction de son bec (la petite flèche devant elle), et ses canetons suivent exactement son chemin.'],
    ['Si la voie est libre jusqu’au bord, toute la famille plonge dans la mare. Sinon, elle avance jusqu’au canard qui lui barre la route… et s’arrête là. Elle ne peut jamais reculer !'],
    ['Avancer libère les cases derrière la famille, mais en bloque d’autres devant elle. Choisis bien qui avance, et quand : on peut se retrouver coincé.'],
    ['Personne ne te dira si tu t’es coincée : à toi de le voir ! « Annuler » reprend le dernier coup, « Recommencer » remet tout le monde au départ.'],
    ['Chaque retour en arrière (Annuler ou Recommencer) coûte une étoile : 3 étoiles sans aucun, 2 avec un seul, 1 au-delà.'],
  ],
};
