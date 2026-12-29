import { el } from '../../dom';
import { STANDS, STAND_IDS, type StandId } from './config';
import type { FairState, RobotWork } from './logic/state';
import { GHOST_SVG, ROBOT_SVG, symbolSvg } from './symbols';

// -----------------------------------------------
// THE FAIR SEEN FROM ABOVE: the waste ground filling up with stands
// -----------------------------------------------
// One plot per stand: bare ground until the stand opens, then the stand itself. The robot works at its stand while
// the game is played; a bubble pops up with each ticket it scratches. The golden gauge runs along the bottom once
// the first ticket has been scratched (every ticket fills it).

interface BoothLook {
  roof: string;
  stripe: string;
  emblem: string;
}

const LOOKS: Record<StandId, BoothLook> = {
  trio: { roof: '#e5484d', stripe: '#fff4dc', emblem: symbolSvg('lantern') },
  mult: { roof: '#2fb39f', stripe: '#ffd166', emblem: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="#ffd166" stroke="#b7791f" stroke-width="3"/><text x="24" y="31" text-anchor="middle" font-size="20" font-weight="900" fill="#7a3e00" font-family="system-ui">×</text></svg>' },
  train: { roof: '#7b4fd0', stripe: '#2b1a4a', emblem: GHOST_SVG },
};

export interface SceneParts {
  scene: HTMLElement;
  /** Updates the golden gauge. */
  update: (state: FairState) => void;
  /** The robot's bubble: what its last ticket gave, or that it waits for confettis. */
  robotSays: (work: RobotWork) => void;
}

export function fairScene(state: FairState): SceneParts {
  const plots = el('div', { class: 'fair-plots' });
  const robot = state.season.robot;
  const bubble = el('span', { class: 'fair-bubble', 'aria-live': 'polite' });
  bubble.hidden = true;
  for (const id of STAND_IDS) {
    const open = state.season.stands.includes(id);
    const plot = el('div', { class: `fair-plot${open ? ' is-open' : ''}` });
    if (open) {
      const booth = el('div', { class: 'fair-booth', 'aria-hidden': 'true' });
      booth.innerHTML = boothSvg(LOOKS[id]);
      plot.append(booth, el('span', { class: 'fair-plot-name', text: shortName(id) }));
    }
    if (robot && robot.stand === id) {
      const bot = el('div', { class: 'fair-robot', 'aria-hidden': 'true' });
      bot.innerHTML = ROBOT_SVG;
      plot.append(bot, bubble);
    }
    plots.append(plot);
  }
  const scene = el('div', { class: 'fair-scene' }, plots);
  const gaugeFill = el('span', { class: 'fair-gauge-fill' });
  if (state.stats.handTickets > 0 || robot) {
    const ticketMark = el('span', { class: 'fair-gauge-ticket', 'aria-hidden': 'true', text: 'DORÉ' });
    scene.append(el('div', { class: 'fair-gauge', 'aria-label': 'Jauge du prochain ticket doré' }, gaugeFill, ticketMark));
    scene.classList.add('has-gauge');
  }
  let bubbleTimer = 0;
  const update = (current: FairState): void => {
    gaugeFill.style.transform = `scaleX(${current.season.gauge})`;
  };
  const robotSays = (work: RobotWork): void => {
    const last = work.tickets[work.tickets.length - 1];
    if (!last && !work.waiting) return;
    bubble.hidden = false;
    bubble.className = 'fair-bubble';
    if (!last) {
      bubble.textContent = '…';
      bubble.classList.add('is-waiting');
    } else if (last.stolen > 0) {
      bubble.textContent = `−${last.stolen.toLocaleString('fr-FR')}`;
      bubble.classList.add('is-bad');
    } else if (last.thrown) {
      bubble.textContent = 'jeté';
    } else {
      bubble.textContent = last.payout > 0 ? `+${last.payout.toLocaleString('fr-FR')}` : '0';
      if (last.payout > STANDS[last.stand].ticketPrice) bubble.classList.add('is-good');
    }
    // Restart the pop animation for each ticket.
    void bubble.offsetWidth;
    bubble.classList.add('is-pop');
    window.clearTimeout(bubbleTimer);
    if (!work.waiting) bubbleTimer = window.setTimeout(() => (bubble.hidden = true), 1600);
  };
  update(state);
  return { scene, update, robotSays };
}

export function shortName(id: StandId): string {
  return STANDS[id].name.replace(/^(Le|La|Les) /, '');
}

function boothSvg(look: BoothLook): string {
  let stripes = '';
  for (let i = 0; i < 5; i++) stripes += `<rect x="${10 + i * 16}" y="22" width="8" height="16" fill="${look.stripe}"/>`;
  let scallops = '';
  for (let i = 0; i < 5; i++) scallops += `<circle cx="${18 + i * 16}" cy="38" r="8" fill="${i % 2 === 0 ? look.roof : look.stripe}"/>`;
  let bulbs = '';
  for (let i = 0; i < 9; i++) bulbs += `<circle cx="${14 + i * 9}" cy="21" r="1.8" fill="#ffe08a"/>`;
  return (
    '<svg viewBox="0 0 100 90">' +
    '<rect x="16" y="38" width="68" height="44" rx="3" fill="#3a2450"/>' +
    `<rect x="10" y="22" width="80" height="16" fill="${look.roof}"/>${stripes}${scallops}` +
    `<polygon points="8,22 50,5 92,22" fill="${look.roof}"/>${bulbs}` +
    `<svg x="36" y="46" width="28" height="24" viewBox="0 0 48 48">${look.emblem.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>` +
    `<rect x="12" y="74" width="76" height="8" rx="2" fill="${look.stripe}"/>` +
    '</svg>'
  );
}
