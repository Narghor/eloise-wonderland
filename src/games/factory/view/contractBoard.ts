import { el } from '../../../dom';
import { ITEMS, type ItemId } from '../data/items';
import { canDeliver, contractCredits, isTierDone, knownTiers, type Contract, type FactoryState } from '../logic/progress';
import { creditsTag, itemIcon, number, setText } from './icons';

interface Card {
  contract: Contract;
  button: HTMLButtonElement;
  counts: { item: ItemId; needed: number; text: HTMLElement; bar: HTMLElement }[];
}

/** The Contracts tab: three short orders to earn credits, and the automation bonuses. */
export class ContractsPage {
  readonly element: HTMLElement;
  private readonly list = el('div', { class: 'factory-contract-list' });
  private readonly goals = el('div');
  private cards: Card[] = [];
  private goalsKey = '';
  /** The guide glows on the contracts that can be delivered. */
  private guided = false;

  constructor(private readonly onDeliver: (id: number) => void, private readonly onReplace: (id: number) => void) {
    this.element = el('div', { class: 'factory-page factory-scroll' },
      el('p', { class: 'factory-page-intro', text: 'Des objets de ta soute contre des crédits. ↻ : un autre contrat.' }),
      this.list,
      el('h3', { text: 'Primes d’automatisation' }),
      el('p', { class: 'factory-page-intro', text: 'Gagnées une fois, quand assez d’objets entrent seuls en soute chaque minute.' }),
      this.goals);
  }

  guide(on: boolean): void {
    this.guided = on;
  }

  /** Whether one of them can be delivered now. */
  static anyReady(state: FactoryState): boolean {
    return state.contracts.some((contract) => canDeliver(state, contract));
  }

  refresh(state: FactoryState): void {
    if (state.contracts.length !== this.cards.length || state.contracts.some((contract, i) => this.cards[i].contract !== contract)) {
      this.cards = state.contracts.map((contract) => this.card(contract));
      this.list.replaceChildren(...this.cards.map((card) => card.button.closest('.factory-contract')!));
    }
    for (const { contract, button, counts } of this.cards) {
      button.disabled = !canDeliver(state, contract);
      button.classList.toggle('is-guide', this.guided && !button.disabled);
      for (const { item, needed, text, bar } of counts) {
        const have = Math.min(state.hold[item], needed);
        setText(text, `${number(have)} / ${number(needed)}`);
        text.classList.toggle('is-ready', have >= needed);
        bar.style.width = `${(have / needed) * 100}%`;
      }
    }
    this.refreshGoals(state);
  }

  private refreshGoals(state: FactoryState): void {
    // Those still to win first: the ones won only grow the list.
    const shown = [...knownTiers(state)].sort((a, b) => Number(isTierDone(state, a)) - Number(isTierDone(state, b)));
    const key = shown.map((tier) => `${tier.id}${isTierDone(state, tier)}`).join();
    if (key === this.goalsKey) return;
    this.goalsKey = key;
    this.goals.replaceChildren(...shown.map((tier) => {
      const done = isTierDone(state, tier);
      return el('div', { class: `factory-line factory-card${done ? ' is-done' : ''}` }, itemIcon(tier.item, 30), el('span', { class: 'factory-line-text' },
        el('strong', { text: `${done ? '✓ ' : ''}${tier.name}` }),
        el('small', { text: `${tier.perMinute} ${ITEMS[tier.item].plural} / min` })),
      el('span', { class: 'factory-line-rate' }, ...(done ? [] : [creditsTag(tier.credits, '+')])));
    }));
  }

  private card(contract: Contract): Card {
    const counts: Card['counts'] = [];
    const items = el('div', { class: 'factory-contract-items' });
    for (const [item, needed] of Object.entries(contract.items) as [ItemId, number][]) {
      const text = el('span', { class: 'factory-count' });
      const bar = el('span');
      counts.push({ item, needed, text, bar });
      items.append(el('div', { class: 'factory-contract-item' }, itemIcon(item, 30),
        el('span', { class: 'factory-line-text' }, el('strong', { text: ITEMS[item].name }), el('span', { class: 'factory-gauge' }, bar), text)));
    }
    const button = el('button', { class: 'factory-chip factory-deliver', type: 'button' }, el('span', { text: 'Livrer' }), el('small', {}, creditsTag(contractCredits(contract), '+')));
    button.addEventListener('click', () => this.onDeliver(contract.id));
    const other = el('button', { class: 'factory-chip factory-replace', type: 'button', 'aria-label': 'Un autre contrat' }, '↻');
    other.addEventListener('click', () => this.onReplace(contract.id));
    el('div', { class: 'factory-contract factory-card' }, items, el('div', { class: 'factory-contract-actions' }, other, button));
    return { contract, button, counts };
  }
}
