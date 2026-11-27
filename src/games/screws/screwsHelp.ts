import type { Help } from '../../help';

export const SCREWS_HELP: Help = {
  // A new id when the rules change: the help opens once more.
  id: 'screws-v1',
  title: 'Vis à vis',
  steps: [
    ['Des plaques de couleur sont empilées et tenues par des vis. Touche une vis pour la dévisser.'],
    ['Seule une vis que rien ne recouvre peut sortir. Les plaques sont transparentes : tu vois les vis cachées dessous.'],
    ['Une vis file dans la boîte ouverte de sa couleur. Une boîte pleine (3 vis) s’en va et la suivante arrive.'],
    ['Sans boîte de sa couleur, la vis attend dans la réserve. Quand sa boîte arrive, elle y saute toute seule.'],
    ['Une plaque sans vis tombe et libère ce qu’elle cachait. Toutes les boîtes remplies : gagné !'],
    ['Réserve pleine et plus aucune vis pour les boîtes ouvertes : perdu. Moins tu remplis la réserve, plus tu gagnes d’étoiles.'],
  ],
};
