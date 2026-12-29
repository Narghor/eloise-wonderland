import type { Help } from '../../help';

export const FACTORY_HELP: Help = {
  id: 'factory',
  title: "L'Usine Filante",
  steps: [
    ['Monte des chaînes de machines : elles fabriquent toutes seules, même quand tu n’es pas là (10 h au plus). Livre des contrats pour gagner des crédits ◆ et monter de niveau. ↻ remplace un contrat, gratuitement.'],
    ['Touche « Aménager », puis fais glisser les pièces du bas de l’écran dans la salle. La foreuse et les sas se posent contre le bord. Le sas de sortie envoie dans la soute ce qu’il reçoit, le sas d’entrée en ressort l’objet choisi.'],
    ['Avec l’outil Tapis, glisse le doigt d’une machine à l’autre pour les relier. Sans lever le doigt, reviens en arrière pour raccourcir. Traverse un tapis tout droit pour le croiser.'],
    ['Flèches orange : les objets peuvent entrer par n’importe lequel de ces côtés. Grosse flèche verte : ils sortent seulement par là.'],
    ['Touche une case vide pour poser un seul tapis. Touche une machine pour la choisir : tu peux alors la faire glisser ailleurs, la tourner, la retirer ou changer ce qu’elle fabrique.'],
    ['Au centre d’une machine arrêtée : rond orange, il lui manque l’objet dessiné ; rond rouge, ses objets ne peuvent pas partir (rien au bout de sa flèche verte, ou la suite est pleine).'],
    ['Chaque machine posée occupe une part des ⚡ du réacteur. Une machine retirée n’en occupe plus et reste à toi, et les objets qu’elle contenait vont en soute : tu peux changer toute la salle quand tu veux.'],
  ],
};
