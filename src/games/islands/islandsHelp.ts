import type { Help } from '../../help';

export const ISLANDS_HELP: Help = {
  // A new id when the rules change: the help opens once more.
  id: 'islands-v1',
  title: 'Archipel',
  steps: [
    ['Chaque île porte un chiffre : c’est le nombre de ponts qui doivent partir d’elle.'],
    ['Glisse le doigt d’une île vers une voisine pour poser un pont. Recommence pour en mettre un deuxième : jamais plus de 2 ponts entre deux îles.'],
    ['Tu peux aussi toucher une île, puis sa voisine. Les ponts vont tout droit, en ligne ou en colonne, et ne se croisent jamais.'],
    ['À la fin, toutes les îles doivent être reliées entre elles. Une île qui a tous ses ponts devient verte.'],
    ['Chaque archipel n’a qu’une seule solution. Un pont qui n’en fait pas partie est une erreur : 3 cœurs, et à la 3e erreur, l’archipel est remis à zéro. Pas d’erreur = 3 étoiles.'],
    ['Astuce : commence par les îles qui n’ont pas le choix. Un 4 dans un coin n’a que deux voisines : il lui faut 2 ponts vers chacune.'],
  ],
};
