import type { Help } from '../../help';

export const FACTORY_HELP: Help = {
  id: 'factory-v2',
  title: "L'Usine Filante",
  steps: [
    ['Ton vaisseau fabrique tout seul, même quand tu n’es pas là (10 h au plus). Touche une salle pour y construire.'],
    ['Fais glisser une machine du bas de l’écran dans la salle. Pour relier deux machines, glisse le doigt de l’une à l’autre : ça trace un tapis.'],
    ['Sur une machine, les petites flèches orange sont ses entrées et la grosse flèche verte sa sortie. Sur un tapis, les objets suivent les flèches.'],
    ['Le quai d’envoi, contre un bord, envoie en soute ce qu’il reçoit. Le quai d’arrivée fait entrer un objet de la soute : une salle peut ainsi utiliser ce qu’une autre a fabriqué.'],
    ['Touche une pièce pour la tourner, la retirer ou choisir ce qu’elle fabrique. Une machine retirée reste à toi.'],
    ['Rond orange au centre d’une machine : il lui manque l’objet dessiné. Rond rouge : ses objets ne peuvent pas sortir.'],
    ['Un tapis rouge ou un trait rouge : touche-le, il te dit ce qui ne va pas.'],
    ['Toutes les salles partagent les ⚡ du réacteur, et la soute. Chaque nouvelle salle et chaque agrandissement ajoutent des ⚡.'],
    ['Contrats : des objets contre des crédits ◆. Projets : de nouvelles machines, des salles, des agrandissements et des améliorations. « Donner » prend dans la soute ce qu’il faut, en plusieurs fois si besoin, puis tu paies.'],
  ],
};
