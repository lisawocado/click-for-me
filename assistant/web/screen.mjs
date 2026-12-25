// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import { halting } from './text_halt.mjs';
import { squares as onSquares } from './text_live.mjs';

export const WIDTH = 640;
export const HEIGHT = 480;
export const HOLD_MS = 800;
const LATE_MS = 250;
const COLOURS = {
  blue: 'rgb(40, 90, 230)',
  red: 'rgb(215, 40, 40)',
  green: 'rgb(30, 150, 70)',
  yellow: 'rgb(240, 200, 30)',
};

const CELL = 160;
const HALF_SIDE = 44;
const JITTER = CELL / 2 - HALF_SIDE - 4;
const CELLS = Array.from({ length: (WIDTH / CELL) * (HEIGHT / CELL) }, (_, index) => index);

export class Screen {
  constructor({ onMoved = () => {} } = {}) {
    this.onMoved = onMoved;
    this.layout = 0;
    this.moving = false;
    this.squares = {};
    this.before = null;
    this.#deal();
  }

  squareAt(x, y, margin = 0, squares = this.squares) {
    const reach = HALF_SIDE + margin;
    const near = Object.entries(squares).filter(
      ([, square]) => Math.abs(x - square.x) <= reach && Math.abs(y - square.y) <= reach,
    );
    return near.length === 1 ? near[0][0] : null;
  }

  click(x, y) {
    const colour = this.moving ? null : this.squareAt(x, y);
    if (!colour) return null;
    this.layout += 1;
    this.moving = true;
    setTimeout(() => {
      this.before = this.squares;
      setTimeout(() => (this.before = null), LATE_MS);
      this.#deal();
      this.moving = false;
      this.onMoved();
    }, HOLD_MS);
    return colour;
  }

  draw(context) {
    context.fillStyle = 'rgb(245, 245, 245)';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    for (const [colour, { x, y }] of Object.entries(this.squares)) {
      context.fillStyle = COLOURS[colour];
      context.fillRect(x - HALF_SIDE, y - HALF_SIDE, 2 * HALF_SIDE, 2 * HALF_SIDE);
    }
  }

  #deal() {
    const free = [...CELLS];
    const squares = {};
    for (const colour of Object.keys(COLOURS)) {
      const choices = free.filter((cell) => cell !== this.squares[colour]?.cell);
      const cell = choices[Math.floor(Math.random() * choices.length)];
      free.splice(free.indexOf(cell), 1);
      const jitter = () => Math.round((2 * Math.random() - 1) * JITTER);
      squares[colour] = {
        cell,
        x: (cell % (WIDTH / CELL)) * CELL + CELL / 2 + jitter(),
        y: Math.floor(cell / (WIDTH / CELL)) * CELL + CELL / 2 + jitter(),
      };
    }
    this.squares = squares;
  }
}

// One letter more, less or different, so perhaps the same word heard twice.
export function alike(one, other) {
  const [short, long] = [one.toLowerCase(), other.toLowerCase()].sort((a, b) => a.length - b.length);
  let from = 0;
  while (from < short.length && short[from] === long[from]) from += 1;
  const rest = long.slice(from + 1);
  return rest === short.slice(from) || rest === short.slice(from + 1);
}

const count = (clicked, colour) => clicked.filter((hit) => hit === colour).length;
const total = (clicked) => `${clicked.length} square${clicked.length > 1 ? 's' : ''}`;
const colours = (clicked) => [...new Set(clicked)].map((colour) => `${count(clicked, colour)} ${colour}`).join(', ');

export const squares = {
  Screen,
  actions: ['click_point'],
  target: 'colour',
  hint:
    'Press Start and say “Keep clicking the blue square every time it moves.” You can also move the mouse onto a square ' +
    'and say “this one”, or click a square yourself.',
  label: 'Four coloured squares that move when one is clicked',
  changed: 'the squares moved',
  ...onSquares,
  asksKind: true,
  // One more question for what is said while the page clicks without an end.
  asksHalt: halting,
  wordRule: true,
  stopsWhenStuck: true,
  automatic: { givesTime: true },
  hitResult: (clicked) => onSquares.hit(clicked.at(-1), total(clicked), colours(clicked)),
  goOn: (clicked) => onSquares.again(total(clicked), colours(clicked)),
  outcomes: {
    hit: ({ colour }) => `clicked the ${colour} square`,
    empty: () => 'clicked, but no square was there',
    stale: () => 'click not applied, the squares had moved',
    another: ({ meant }) => `click not applied, you meant the ${meant} square`,
  },
};
