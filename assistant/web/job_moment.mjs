// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// What the model is told at every step of a whole browser job, after the recording and the picture: the job, the steps so
// far, everything on the page as a list, how far the page goes on, and what the page has checked itself.
import { factsOf } from './job_facts.mjs';
import { closedEntry } from './job_mail.mjs';
import { alike } from './job_spoken.mjs';
import { called, letterFor, marked } from './job_steps.mjs';
import { bare, isMarked } from './job_words.mjs';

// The job line when the job was spoken.
export const HEARD = 'what the person says in the recording';
export const HEARD_AND_WRITTEN = (written) => `${HEARD}. Written down from it, where a name may be spelled differently: ${written}`;
export const HEARD_AND_CHANGED = (written) =>
  `${HEARD}, first the job and then what they changed. The job as it is now, where a name may be spelled differently: ${written}`;

const MOST_STEPS = 20;
// A text with more words than this beside a name is something to read.
const BESIDE_A_NAME = 3;
const isDrawing = ({ kind }) => /drawn|corners/.test(kind);

// A colour in words, as people say it: its plain name where it has one, otherwise the hue with light or dark.
const PLAIN = {
  '0,0,0': 'black',
  '255,255,255': 'white',
  '0,255,0': 'lime',
  '128,128,0': 'olive',
  '0,255,255': 'cyan',
  '255,0,255': 'magenta',
  '0,0,128': 'navy',
  '0,128,128': 'teal',
  '128,0,0': 'maroon',
  '192,192,192': 'silver',
  '255,0,0': 'red',
  '0,0,255': 'blue',
  '255,255,0': 'yellow',
  '0,128,0': 'green',
  '128,0,128': 'purple',
  '255,165,0': 'orange',
  '255,192,203': 'pink',
  '165,42,42': 'brown',
  '128,128,128': 'grey',
};
const HUES = [
  [15, 'red'],
  [40, 'orange'],
  [70, 'yellow'],
  [165, 'green'],
  [195, 'cyan'],
  [255, 'blue'],
  [290, 'purple'],
  [345, 'pink'],
  [360, 'red'],
];

// `hue` is the colour without light or dark, so that “light red” still is a red.
export function colourOf(css) {
  const parts = String(css)
    .match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/)
    ?.slice(1)
    .map(Number);
  if (!parts) return { name: css, hue: css };
  const [r, g, b] = parts.map((part) => part / 255);
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const range = most - least;
  const light = (most + least) / 2;
  const strength = range === 0 ? 0 : range / (1 - Math.abs(2 * light - 1));
  const turn = most === r ? (g - b) / range : most === g ? 2 + (b - r) / range : 4 + (r - g) / range;
  const angle = range === 0 ? 0 : (60 * turn + 360) % 360;
  const hue = strength < 0.12 ? 'grey' : HUES.find(([end]) => angle < end)[1];
  const tone = light < 0.35 ? 'dark ' : light > 0.7 ? 'light ' : '';
  return { name: PLAIN[parts] ?? tone + hue, hue };
}

// The names of buttons and links that the job tells to click or press: what stands in quotation marks after the verb, or
// also one single word at the end of the sentence. A page may use another word for that, so such a word only counts where
// more of the page is out of sight.
export function wantedIn(job, onlyQuoted) {
  const pressed =
    /\b(?:click|press|hit|push|tap)(?: on)?(?: the)?(?: (?:button|link|item|tab|folder or file))?(?: (?:named|labeled|called))? (?:"([^"]+)"|(\w+)(?= button\b|[.,]? when done|[.,]|$))/gim;
  const noName = /^(on|the|it|them|their|any|all|one|here|below|above|button|link|enter)$/i;
  return [...job.matchAll(pressed)]
    .map(([, inQuotes, word]) => inQuotes ?? (onlyQuoted ? '' : word))
    .filter((name) => name && !noName.test(name));
}

const wordsIn = (text) => bare(text).split(' ').length;
const them = ({ length }) => (length > 1 ? 'them' : 'it');
const they = ({ length }) => (length > 1 ? 'they' : 'it');
const are = ({ length }) => (length > 1 ? 'are' : 'is');
const joined = (names, word) => names.map((name) => `"${name}"`).join(` ${word} `);

// How far one part of the page goes on.
function reach(box, isOnly, fixes) {
  const now = box.now ?? '';
  const down = now.match(/more below \(dy (\d+)/)?.[1];
  const up = /more above/.test(now);
  const plain = isOnly ? 'The page' : `Scroll area ${box.tag ?? box.n} (at ${box.x},${box.y})`;
  const name = box.name ? `The ${box.name}${isOnly ? '' : `, ${marked(box.n, fixes)},`}` : plain;
  if (down) return `${name} goes on below, ${down} more to the end${up ? ', and above' : ''}.`;
  return `${name} ${up ? 'ends here, it only goes on above' : 'is all in sight'}.`;
}

// How far the page goes on, and whether what the job names is in sight. Only what the page itself shows: a scroll bar, and
// the words that can be seen.
function around({ controls, job }, fixes) {
  const boxes = controls.filter(({ kind }) => kind === 'scroll area');
  const inner = controls.filter(({ kind, now }) => kind !== 'scroll area' && /more (below|above)/.test(now));
  const far = boxes.length
    ? boxes.map((box) => reach(box, boxes.length === 1, fixes)).join(' ')
    : inner.length
      ? ''
      : 'Nothing here can be scrolled.';
  const drawing =
    fixes.point && controls.some(({ kind }) => /^drawn|corners/.test(kind))
      ? 'This is a drawing. A click on a free place of it is also a step, with the place in the same numbers as "at" above: {"do": "click", "at": [x, y]}'
      : '';

  // While something can still be opened, a word of a running text is no button and no link.
  const texts =
    fixes.finds && controls.some(({ opens, now }) => opens || /\bclosed\b/.test(now))
      ? controls.filter(({ n }) => !n).map(({ name }) => name)
      : [];
  const isPart = (text, name) => texts.includes(text) && wordsIn(text) > wordsIn(name) + BESIDE_A_NAME;
  const stands = (texts, name) => texts.some((text) => bare(text).includes(bare(name)) && !isPart(text, name));
  const missing = [...new Set(wantedIn(job, !boxes.length))].filter(
    (name) => !controls.some((one) => (one.n ? bare(one.name).includes(bare(name)) : stands([one.name], name))),
  );
  // Three cases, as the page itself tells them apart: it stands further down or up, so a scroll brings it. It is nowhere yet,
  // like a choice of a closed menu. Or it is there, but something lies over it.
  const written = controls.find((one) => one.drawn)?.drawn;
  const held = boxes.flatMap(({ holds }) => holds ?? []);
  const away = missing.filter((name) => (boxes.length || inner.length) && (!written || !boxes.length || stands(held, name)));
  const nowhere = missing.filter((name) => !away.includes(name) && written && !stands(written, name));
  const covered = missing.filter((name) => !away.includes(name) && !nowhere.includes(name));
  const sign = fixes.letters ? 'letter' : 'number';
  return [
    far,
    drawing,
    away.length &&
      `None of the ${sign}s above is ${joined(away, 'or')}: ${they(away)} ${are(away)} out of sight. ` +
        `Do first what the job asks before ${them(away)}. Then scroll to ${them(away)}.`,
    nowhere.length &&
      `${joined(nowhere, 'and')} ${are(nowhere)} not on the page yet${boxes.length ? ', not further down either' : ''}: something has to be opened first.`,
    covered.length && `${joined(covered, 'and')} from the job ${are(covered)} not in sight now, so no ${sign} stands for ${them(covered)}.`,
  ]
    .filter(Boolean)
    .join(' ');
}

// One thing on the page. `at` and sizes are places in the picture as it was made.
function line(one, fixes) {
  const { n, tag, now, opens, colour, out, x, y, w, h, down } = one;
  const round = (...place) => place.map(Math.round).join(',');
  const size =
    fixes.point && down !== undefined
      ? `from ${round(x - w / 2, y + ((down ? -1 : 1) * h) / 2)} to ${round(x + w / 2, y + ((down ? 1 : -1) * h) / 2)}`
      : `size ${w}x${h}`;
  return [
    `${n ? `${tag ?? n}.` : '-'} ${called(one)}`,
    now && `now: ${now}`,
    fixes.opens && opens && 'it opens more',
    colour && `colour ${fixes.colour ? colourOf(colour).name : colour}`,
    !out && `at ${x},${y}`,
    !out && isDrawing(one) && size,
  ]
    .filter(Boolean)
    .join(', ');
}

// Coloured things without a name that are chosen by a click.
export const tilesOf = (controls) => controls.filter(({ n, kind, name, colour }) => n && kind === 'item' && !name && colour);

// Which tiles are marked and which aren't, with their colours.
function tiles(controls) {
  const all = tilesOf(controls);
  const on = all.filter(isMarked);
  if (!on.length) return [];
  const off = all.filter((one) => !on.includes(one));
  const listed = (some) => some.map(({ tag, n, colour }) => `${tag ?? letterFor(n)} ${colourOf(colour).name}`).join(', ') || 'none';
  return [`Marked now, ${on.length}: ${listed(on)}. Not marked, ${off.length}: ${listed(off)}.`];
}

// The same step with the same result is told once, with how often it was done.
function stepsSoFar(past) {
  const steps = [];
  for (const { said, result } of past) {
    const last = steps.at(-1);
    if (last?.said === said && last.result === result) last.times += 1;
    else steps.push({ said, result, times: 1 });
  }
  const shown = steps.slice(-MOST_STEPS);
  const lines = shown.map(({ said, result, times }) => `- ${times > 1 ? `${times} times: ` : ''}${said} (${result})`);
  return `Steps so far${steps.length > shown.length ? ` (the last ${shown.length})` : ''}:\n${lines.join('\n') || 'none'}`;
}

// What the page finds out itself about the job, as sentences for the model.
export const checked = ({ written, controls, seen, past, pairs }, fixes) =>
  fixes.check && written
    ? factsOf({ job: written, controls, seen, past, pairs, more: fixes.finds, further: fixes.more }).map(({ text }) => text)
    : [];

// Every name on the page, also those inside of its drawings and boxes.
export const namesOn = (controls) =>
  controls.flatMap(({ name, of, drawn, holds }) => [name, of, ...(drawn ?? []), ...(holds ?? [])]).filter(Boolean);

// The job with its names as these pages write them. With two that sound alike nobody knows which one is meant.
export const asSeen = (written, names) =>
  alike(written, names)
    .filter(([, there]) => there.length === 1)
    .reduce((text, [name, [first]]) => text.replaceAll(new RegExp(`(?<!\\p{L})${name}(?!\\p{L})`, 'gu'), () => first), written);

// `job` is the line that the model reads. `written` is the job in writing for the page's own checks, empty as long as nobody
// has written down what was said, and `spoken` says that it was heard and not typed. `seen`: see `remember` in job_facts.mjs.
// `met` holds the names on the pages before this one, and `pairs` what the model has said about similar words.
export function moment({ job, written = '', spoken = true, past, controls, seen, pairs, met = [] }, fixes) {
  const side = (place) =>
    controls
      .filter(({ kind, out }) => kind !== 'scroll area' && (out ?? '') === place)
      .map((one) => line(one, fixes))
      .join('\n');
  const [below, above] = [side('below'), side('above')];

  const names = namesOn(controls);
  const similar = fixes.alike && spoken && written ? alike(written, names) : [];
  const earlier =
    fixes.alike && fixes.met && spoken && written
      ? alike(written, [...names, ...met]).filter(([name]) => !similar.some(([one]) => one === name))
      : [];
  const asOnPage = similar.length ? asSeen(written, names) : written;
  const facts = [
    ...(fixes.begin ? [] : checked({ written, controls, seen, past, pairs }, fixes)),
    ...(fixes.closed && written ? closedEntry({ job: asOnPage, controls }) : []),
    ...similar.map(
      ([name, there]) =>
        `"${name}" is heard in the recording, but is not written on the page. ${joined(there, 'and')} ${there.length > 1 ? 'sound' : 'sounds'} alike.`,
    ),
    ...earlier.map(
      ([name, there]) =>
        `"${name}" is heard in the recording, but is not written on the page. ${joined(there, 'and')} on an earlier page ${there.length > 1 ? 'sound' : 'sounds'} alike.`,
    ),
    ...(fixes.marks ? tiles(controls) : []),
  ];

  return [
    `The job: ${job}`,
    stepsSoFar(past),
    `What can be seen now:\n${side('') || '(nothing)'}`,
    below && `Further down on the page, out of sight now:\n${below}`,
    above && `Further up on the page, out of sight now:\n${above}`,
    around({ controls, job: asOnPage }, fixes),
    facts.length && `Checked by the page${written ? ' against the job' : ''}:\n${facts.map((fact) => `- ${fact}`).join('\n')}`,
    `The picture shows the page now. The small red ${fixes.letters ? 'letters' : 'numbers'} are ours, as in the list.`,
    'What is the next step?',
  ]
    .filter(Boolean)
    .join('\n\n');
}
