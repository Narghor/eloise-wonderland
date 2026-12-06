import './balance.css';
import { chips, formatChips } from './chips';

// -----------------------------------------------
// BALANCE IN A TOP BAR
// -----------------------------------------------
// The count on top, "jetons" small under it: a million chips stays narrow enough for the
// game's title to keep its line on a phone.

/** Writes the current balance into a top bar's balance element. */
export function showBalance(target: HTMLElement): void {
  const count = formatChips(chips());
  if (target.dataset.count === count) return;
  target.dataset.count = count;
  target.classList.add('casino-top-balance');
  target.setAttribute('aria-label', `${count} jetons`);
  const number = document.createElement('span');
  number.className = 'casino-top-balance-count';
  number.textContent = count;
  const unit = document.createElement('span');
  unit.className = 'casino-top-balance-unit';
  unit.textContent = 'jetons';
  target.replaceChildren(number, unit);
}
