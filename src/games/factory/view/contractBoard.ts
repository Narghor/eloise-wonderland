import { el } from '../../../dom';
import { ITEMS, type ItemId } from '../data/items';
import { canDeliver, contractCredits, type Contract, type FactoryState } from '../logic/progress';
import { credits, itemIcon, number, setText } from './icons';

interface Row {
  contract: Contract;
  button: HTMLButtonElement;
  counts: { item: ItemId; needed: number; text: HTMLElement }[];
}

/** The three contracts, always in view outside the building mode. */
export class ContractBoard {
  readonly element = el('div', { class: 'factory-contracts' });
  private rows: Row[] = [];

  constructor(private readonly onDeliver: (id: number) => void, private readonly onReplace: (id: number) => void) {}

  refresh(state: FactoryState): void {
    if (state.contracts.length !== this.rows.length || state.contracts.some((contract, i) => this.rows[i].contract !== contract)) {
      this.rows = state.contracts.map((contract) => this.row(contract));
      this.element.replaceChildren(...this.rows.map((row) => row.button.parentElement!));
    }
    for (const { contract, button, counts } of this.rows) {
      const ready = canDeliver(state, contract);
      button.disabled = !ready;
      for (const { item, needed, text } of counts) {
        setText(text, `${number(Math.min(state.hold[item], needed))}/${number(needed)}`);
        text.classList.toggle('is-ready', state.hold[item] >= needed);
      }
    }
  }

  private row(contract: Contract): Row {
    const counts: Row['counts'] = [];
    const items = el('span', { class: 'factory-contract-items' });
    for (const [item, needed] of Object.entries(contract.items) as [ItemId, number][]) {
      const text = el('span', { class: 'factory-count' });
      counts.push({ item, needed, text });
      items.append(el('span', { class: 'factory-contract-item', title: ITEMS[item].name }, itemIcon(item), text));
    }
    const button = el('button', { class: 'factory-chip factory-deliver', type: 'button' }, el('span', { text: 'Livrer' }), el('small', { text: `+${credits(contractCredits(contract))}` }));
    button.addEventListener('click', () => this.onDeliver(contract.id));
    const other = el('button', { class: 'factory-chip factory-replace', type: 'button', 'aria-label': 'Proposer un autre contrat' }, '↻');
    other.addEventListener('click', () => this.onReplace(contract.id));
    el('div', { class: 'factory-contract' }, items, button, other);
    return { contract, button, counts };
  }
}
