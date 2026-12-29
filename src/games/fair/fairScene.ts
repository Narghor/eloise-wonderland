import { el } from '../../dom';
import { STANDS, STAND_IDS, type StandId } from './config';
import { robotCapacity, robotStockValue, type FairState } from './logic/state';
import { GHOST_SVG, ROBOT_SVG, symbolSvg } from './symbols';

// -----------------------------------------------
// THE FAIR SEEN FROM ABOVE: the waste ground filling up with stands
// -----------------------------------------------
// One plot per stand: bare ground until the stand opens, then the stand itself. The robot works at its stand with
// a bubble that shows what it earned: touching the bubble collects it. The golden gauge runs along the bottom once
// there is a robot to fill it.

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
  /** Updates what moves while the page is open: the robot's bubble and stock, the gauge. */
  update: (state: FairState) => void;
}

export function fairScene(state: FairState, onCollect: () => void): SceneParts {
  const plots = el('div', { class: 'fair-plots' });
  const robot = state.season.robot;
  const stockBar = el('span', { class: 'fair-stock-fill' });
  const bubble = el('button', { class: 'fair-bubble', type: 'button', 'aria-label': 'Encaisser les gains du robot' });
  bubble.addEventListener('click', onCollect);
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
      plot.append(bot, bubble, el('span', { class: 'fair-stock' }, stockBar));
    }
    plots.append(plot);
  }
  const scene = el('div', { class: 'fair-scene' }, plots);
  const gaugeFill = el('span', { class: 'fair-gauge-fill' });
  if (robot) {
    const ticketMark = el('span', { class: 'fair-gauge-ticket', 'aria-hidden': 'true', text: 'DORÉ' });
    scene.append(el('div', { class: 'fair-gauge', 'aria-label': 'Jauge du prochain ticket doré' }, gaugeFill, ticketMark));
    scene.classList.add('has-gauge');
  }
  const update = (current: FairState): void => {
    const season = current.season;
    if (!season.robot) return;
    const capacity = robotCapacity(current);
    const share = Math.min(1, season.robot.stock / capacity);
    stockBar.style.transform = `scaleX(${share})`;
    const full = share >= 0.999;
    stockBar.classList.toggle('is-full', full);
    gaugeFill.style.transform = `scaleX(${season.gauge})`;
    const tickets = Math.floor(season.robot.stock);
    const value = robotStockValue(current);
    bubble.hidden = tickets === 0;
    bubble.textContent = `+${value.toLocaleString('fr-FR')}`;
    bubble.classList.toggle('is-full', full);
  };
  update(state);
  return { scene, update };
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
