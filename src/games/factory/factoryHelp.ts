import type { Help } from '../../help';

export const FACTORY_HELP: Help = {
  id: 'factory-v2',
  title: "L'Usine Filante",
  steps: [
    ['Ton vaisseau fabrique tout seul, même sans toi (10 h au plus). Touche une salle pour y construire.'],
    ['Glisse une machine du bas de l’écran dans la salle. Glisse le doigt d’une machine à une autre : ça trace un tapis.'],
    ['Flèches orange : les entrées d’une machine. Flèche verte : sa sortie.'],
    ['Les cases violettes mènent à la soute : « Vers la soute » y range ce qu’il reçoit, « Depuis la soute » en sort l’objet choisi.'],
    ['Touche une pièce pour la tourner, la retirer ou changer sa recette. Orange : il lui manque un objet. Rouge : c’est bloqué, touche pour savoir pourquoi.'],
    ['Chaque machine prend de l’énergie ⚡ au réacteur. Pour en poser plus, améliore-le dans Projets, Énergie.'],
    ['Contrats : des objets contre des crédits. Projets : donne des objets de la soute, puis paie, pour débloquer la suite.'],
  ],
};
