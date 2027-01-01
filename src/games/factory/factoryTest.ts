import { el, topBar } from '../../dom';
import { readGame, writeGame } from '../../save';
import type { ItemId } from './data/items';
import type { MachineId } from './data/machines';
import { PROJECT_BY_ID } from './data/projects';
import { FACTORY_HELP } from './factoryHelp';
import { saveFactory } from './factorySave';
import { capacityOf, grantProject, newFactory, replaceContract, type FactoryState } from './logic/progress';

// For trying the game out, at the hidden address #/usine/test: starts a new game at a chosen stage, rooms empty,
// with credits, machines and items enough to build at once. Each erases the game in progress.
// To be taken away before the game opens to everyone.

interface Stage {
  name: string;
  /** What to look at and judge, for the one trying it out. */
  look: string[];
  /** Projects done, with all they need. */
  done: string[];
  /** Projects whose items are all given: only the credits are left to pay. */
  given?: string[];
  credits: number;
  owned?: Partial<Record<MachineId, number>>;
  hold?: Partial<Record<ItemId, number>>;
}

const STAGES: Stage[] = [
  {
    name: '1. Début de partie',
    look: [
      'Suis le guide jaune : te fait-il passer partout (contrat, projet, soute, énergie, nouveau minerai) sans te perdre ?',
      'Sa durée (5 à 8 minutes) : une attente te paraît-elle trop longue ?',
      'Les cases violettes « Vers la soute » et « Depuis la soute » : le principe de la soute est-il clair ?',
      'Sous la salle, rien de choisi : Entre, Fabrique, Sort. Lisible ?',
      'La salle carrée, plus petite : trop serrée, ou juste ?',
    ],
    done: [], credits: 0,
  },
  {
    name: '2. Deuxième salle et tréfileuse',
    look: [
      'Le vaisseau : chaque carte de salle se lit-elle d’un coup d’œil (état, débit) ?',
      'Renommer une salle, passer d’une salle à l’autre.',
      '« Depuis la soute » : faire venir des lingots de cuprine dans la salle longue, pour faire des fils.',
      'Onglet Projets : le menu se lit-il d’un coup d’œil (Prêt !, ce qui attend) ? Dans une rubrique, comprends-tu « Donner », puis payer ?',
      'Le répartiteur : débloque-le dans Projets, Découvertes, puis partage une ligne de minerai entre deux fonderies.',
    ],
    done: ['press', 'room:long', 'reactor:2', 'cuprine', 'drawer', 'grow:square:1'], credits: 1500,
    owned: { drill: 3, smelter: 3 }, hold: { ferriteIngot: 600, cuprineIngot: 600, plate: 200 },
  },
  {
    name: '3. Assembleuse et salle en L',
    look: [
      'Équilibrer plaques et fils pour les circuits : la fiche d’une machine (il manque…, par minute) t’aide-t-elle ?',
      'Le croisement : compris sans aide ?',
      'Agrandir encore la salle carrée (déjà payé en objets) : les pièces bougent-elles comme tu t’y attends ?',
      'Onglet Soute : la production et le détail par salle sont-ils utiles ?',
    ],
    done: ['assembler', 'room:ell', 'junctions', 'hold4', 'reactor:5', 'grow:square:2', 'grow:long:1'], given: ['grow:square:3'], credits: 6000,
    owned: { drill: 4, smelter: 4, press: 2, drawer: 2 }, hold: { ferriteIngot: 2000, cuprineIngot: 2000, plate: 600, wire: 1200 },
  },
  {
    name: '4. La comète : la glace',
    look: [
      'Projets, Le voyage, « Partir » : l’histoire et la règle de la glace sont-elles claires ?',
      'Mine de la glace : tapis rouges après 8 cases, « Vers la soute » qui la refuse. Le comprends-tu en touchant ?',
      'Fais des cartouches froides : la contrainte est-elle amusante, ou pénible ?',
    ],
    done: ['motor', 'room:tee', 'reactor:8', 'hold7', 'grow:square:4', 'grow:long:3', 'grow:ell:2'], given: ['trip:comet'], credits: 15_000,
    owned: { drill: 6, smelter: 5, press: 3, drawer: 3, assembler: 3 },
    hold: { ferriteIngot: 3000, cuprineIngot: 3000, plate: 2000, wire: 3000, rod: 1000, circuit: 500, motor: 200 },
  },
  {
    name: '5. L’orage : la voltite',
    look: [
      '« Partir », puis une ligne de voltite collée à une autre ligne : le cadre et le trait rouges se comprennent-ils ?',
      'Le stabilisateur : trouver la place d’un couloir à part.',
      'Trop dur, trop facile, ou juste bien ?',
    ],
    done: ['trip:market', 'room:wide', 'room:u', 'reactor:11', 'hold9', 'grow:square:4', 'grow:long:4', 'grow:ell:3', 'grow:tee:2', 'grow:wide:1', 'grow:u:2'], given: ['trip:storm'], credits: 80_000,
    owned: { drill: 8, smelter: 6, press: 4, drawer: 4, assembler: 4 },
    hold: { ferriteIngot: 5000, cuprineIngot: 5000, plate: 4000, wire: 6000, rod: 2000, circuit: 1500, motor: 600, coldCell: 1000 },
  },
  {
    name: '6. Fin du voyage',
    look: [
      'Le vaisseau à 8 salles : lisible ? Les alertes aident-elles ?',
      'La salle anneau : le bord du trou compte comme la coque.',
      'Plans de recettes : choisir une recette dans l’assembleuse (7 au choix).',
      'Propulseurs : une machine à 3 entrées. Onglets Projets et Contrats (défis) : bien rangés ?',
    ],
    done: ['room:u', 'room:ring', 'alt:thin', 'alt:coil', 'alt:cold', 'alt:rods', 'reactor:17', 'hold11', 'grow:square:4', 'grow:long:4', 'grow:ell:4', 'grow:tee:4', 'grow:wide:2', 'grow:u:3', 'grow:cross:2', 'grow:ring:1'], credits: 300_000,
    owned: { drill: 12, smelter: 10, press: 6, drawer: 6, assembler: 8, stabilizer: 3 },
    hold: { ferriteIngot: 8000, cuprineIngot: 8000, plate: 6000, wire: 9000, rod: 6000, circuit: 4000, motor: 2000, crystal: 3000, coldCell: 3000, battery: 2000, processor: 1000 },
  },
];

function stageState(stage: Stage, now: number): FactoryState {
  const state = newFactory(now);
  const grant = (id: string): void => {
    if (state.done.includes(id)) return;
    const project = PROJECT_BY_ID.get(id)!;
    project.needs.forEach(grant);
    grantProject(state, project, now);
  };
  // The long room comes first in a real game, though nothing asks for it.
  if (stage.done.length > 0) grant('room:long');
  stage.done.forEach(grant);
  for (const id of stage.given ?? []) state.given[id] = { ...PROJECT_BY_ID.get(id)!.items };
  state.credits = stage.credits;
  for (const [id, count] of Object.entries(stage.owned ?? {}) as [MachineId, number][]) state.owned[id] = Math.max(state.owned[id], count);
  // Never more than the hold keeps.
  const capacity = capacityOf(state);
  for (const [item, count] of Object.entries(stage.hold ?? {}) as [ItemId, number][]) state.hold[item] = Math.min(count, capacity[item]);
  if (stage.done.length > 0) {
    state.milestones.contract1 = now;
    state.milestones.guideDone = now;
    // Contracts of the stage reached, not those of the very start.
    for (const contract of [...state.contracts]) replaceContract(state, contract.id, Math.random);
  }
  return state;
}

export function renderFactoryTest(root: HTMLElement): () => void {
  const cards = STAGES.map((stage) => {
    const start = el('button', { class: 'factory-chip factory-main', type: 'button' }, 'Lancer (efface la partie)');
    start.addEventListener('click', () => {
      saveFactory(stageState(stage, Date.now()));
      // The very start shows the help again, as a new player sees it.
      if (stage.done.length === 0) {
        const seen = readGame('helpSeen');
        if (Array.isArray(seen)) writeGame('helpSeen', seen.filter((id) => id !== FACTORY_HELP.id));
      }
      location.hash = '#/usine';
    });
    return el('div', { class: 'factory-card' }, el('h3', { text: stage.name }), el('ul', { class: 'factory-test-look' }, ...stage.look.map((text) => el('li', { text }))),
      el('div', { class: 'factory-card-buttons' }, start));
  });
  root.append(el('div', { class: 'factory factory-test' }, topBar('Usine : essais', undefined, { href: '#/usine', label: 'Usine' }),
    el('div', { class: 'factory-page factory-scroll' },
      el('p', { class: 'factory-page-intro', text: 'Chaque bouton efface la partie et en démarre une à cette étape : salles vides, avec de quoi construire tout de suite.' }),
      ...cards)));
  return () => {};
}
