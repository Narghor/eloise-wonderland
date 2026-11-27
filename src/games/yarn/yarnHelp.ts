import type { Help } from '../../help';

export const YARN_HELP: Help = {
  // A new id when the rules change: the help opens once more.
  id: 'yarn-v3',
  title: 'Pelotes emmêlées',
  steps: [
    ['Les pelotes de laine sont reliées par des fils, et tout est emmêlé ! Les petits nœuds rouges montrent où deux fils se croisent.'],
    ['Fais glisser les pelotes avec le doigt pour démêler les fils. Il y a toujours une solution où plus aucun fil n’en croise un autre.'],
    ['Une pelote sourit quand tous ses fils sont libres. Un fil qui passe sous une autre pelote compte aussi comme un nœud.'],
    ['Plus de nœud du tout : c’est démêlé ! Le chrono part quand tu touches ta première pelote : plus tu es rapide, plus tu gagnes d’étoiles. Prends ton temps pour bouger et ajuster, aucun coup n’est compté. « Annuler » reprend le dernier déplacement.'],
    ['Astuce : commence par une pelote et ses voisines, range-les en un petit groupe sans croisement, puis ajoute les autres une à une autour.'],
  ],
};
