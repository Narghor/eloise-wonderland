import { readGame, writeGame } from '../../save';
import { addCoins } from '../../companion/companionSave';
import { showGiftToast } from '../casino/casinoScreen';

// -----------------------------------------------
// SCOTTY'S COINS FOR THE COMPANION
// -----------------------------------------------
// Scotty is a separate page (public/scotty/) with its own save: it never writes in the site's save. It counts the
// coins of every room solved for the first time in its save (`coinsEarned` under 'scotty-v1'); the home page pays the
// companion what it has not paid yet and remembers how much it paid. A reset Scotty save pays nothing until it has
// earned more than what was already paid, so replaying from scratch cannot be farmed.

const SCOTTY_STORAGE_KEY = 'scotty-v1';
const GAME_ID = 'scotty';

/** Pays the companion the coins earned in Scotty since the last visit of the home page, with a toast. */
export function grantScottyCoins(): void {
  const earned = readScottyCoinsEarned();
  const paid = readCoinsPaid();
  if (earned <= paid) return;
  const coins = earned - paid;
  addCoins(coins);
  writeGame(GAME_ID, { coinsPaid: earned });
  // After the casino's gift toast when there is one, so that both can be read.
  const delayMs = document.querySelector('.casino-gift-toast') ? 4000 : 0;
  window.setTimeout(() => showGiftToast(`Scotty t’a rapporté +${coins} pièces !`), delayMs);
}

function readScottyCoinsEarned(): number {
  try {
    const progress = JSON.parse(localStorage.getItem(SCOTTY_STORAGE_KEY) ?? 'null') as { coinsEarned?: unknown } | null;
    return isCount(progress?.coinsEarned) ? progress.coinsEarned : 0;
  } catch {
    return 0;
  }
}

function readCoinsPaid(): number {
  const block = readGame(GAME_ID) as { coinsPaid?: unknown } | undefined;
  return isCount(block?.coinsPaid) ? block.coinsPaid : 0;
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}
