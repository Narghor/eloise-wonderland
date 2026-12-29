import type { Help } from '../../help';

export const FACTORY_HELP: Help = {
  id: 'factory',
  title: "L'Usine Filante",
  steps: [
    ['Fais glisser une foreuse depuis le bas de l’écran jusqu’à la coque : elle extrait du minerai.'],
    ['Pose une fonderie et un sas de sortie, qui range en soute ce qu’il reçoit.'],
    ['Flèches orange : les objets entrent par là, de n’importe lequel de ces côtés. Grosse flèche verte : ils sortent par là. La foreuse n’a qu’une sortie.'],
    ['Glisse le doigt pour tracer un tapis, par exemple depuis une machine. Reviens en arrière pour raccourcir.'],
    ['Touche une case vide pour poser un seul tapis, puis touche-le encore pour le tourner.'],
    ['Touche une machine pour la choisir. Ensuite, tu peux la faire glisser, la tourner ou la ranger.'],
    ['Au centre d’une machine arrêtée : rond orange, il lui manque l’objet dessiné ; rond rouge, sa sortie est pleine.'],
    ['« Sélection » entoure plusieurs éléments pour les déplacer ensemble. Tout ce que tu fais s’annule.'],
  ],
};
