import { el } from '../dom';
import type { Difficulty } from '../difficulty';
import { UNGRADED_CHALLENGE_STARS, completeChallenge } from '../daily/daily';
import { rollCasinoTicket } from '../games/casino/ticket';
import { booster } from '../games/farm/data/boosters';
import { rollGameBooster } from '../games/farm/farmBoosters';
import { companionCanvas } from './companionArt';
import { UNGRADED_STARS, addCoins, earnCoins, loadCompanion } from './companionSave';

/**
 * Pays a finished level and returns the banner of its win screen.
 * `stars` is null for games without a grade; `challenge` is the day of a daily challenge.
 */
export function levelReward(stars: number | null, difficulty: Difficulty, challenge?: string): HTMLElement {
  return withDrops(companionReward(stars, difficulty, challenge), difficulty);
}

/**
 * Pays coins a game counts itself (La Ruche: from the tiles flown) and returns the banner of its end
 * screen. The casino ticket and the farm booster may drop only when `drops` (a real game, not a quick loss).
 */
export function coinsReward(coins: number, difficulty: Difficulty, drops: boolean): HTMLElement {
  addCoins(coins);
  const banner = rewardBanner(coins);
  return drops ? withDrops(banner, difficulty) : banner;
}

/** The casino ticket and the farm booster a finished level may drop, under its banner. */
function withDrops(banner: HTMLElement, difficulty: Difficulty): HTMLElement {
  const ticket = rollCasinoTicket(difficulty);
  const farm = rollGameBooster();
  const extras = [
    ...(ticket ? [ticket] : []),
    ...(farm ? [el('a', { class: 'farm-drop', href: '#/ferme' }, `🧺 Pour ta ferme : 1 ${booster(farm).name} !`)] : []),
  ];
  return extras.length > 0 ? el('div', { class: 'reward-stack' }, banner, ...extras) : banner;
}

function companionReward(stars: number | null, difficulty: Difficulty, challenge?: string): HTMLElement {
  if (challenge) {
    const pay = completeChallenge(challenge, stars ?? UNGRADED_CHALLENGE_STARS);
    if (pay) {
      addCoins(pay.coins);
      const extra = pay.streakBonus > 0 ? ` Une semaine sans rater un défi : +${pay.streakBonus} en bonus !` : '';
      return rewardBanner(pay.coins, `Défi du jour réussi !${extra}`);
    }
  }
  return rewardBanner(earnCoins(stars ?? UNGRADED_STARS, difficulty));
}

/** The companion cheers, or sulks when the level paid nothing. */
export function rewardBanner(coins: number, message?: string): HTMLElement {
  const companion = loadCompanion();
  const text =
    message ??
    (coins === 0 ? `${companion.name} n'a rien gagné cette fois…` : `${companion.name} ramasse ${coins} pièce${coins > 1 ? 's' : ''} !`);
  return el(
    'a',
    { class: `reward-banner${coins === 0 ? ' is-empty' : ''}`, href: '#/compagnon' },
    companionCanvas(companion.look, 52),
    el('span', { class: 'reward-text' }, el('strong', { text: coins === 0 ? '0 🪙' : `+${coins} 🪙` }), el('span', { text })),
  );
}
