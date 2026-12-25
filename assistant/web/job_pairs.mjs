// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// For “Select words similar to old, large and click Submit”: which box belongs to which word. The page can't tell which words are
// alike. The model can, but while it looks, counts and clicks it takes any word to make up the number. So it is asked once,
// without the picture and before the first click, and the page then carries its answer along. With this the small model finished
// 79 of 80 new practice jobs, 64 without.
import { wordsOf } from './job_finds.mjs';
import { bare, escaped } from './job_words.mjs';

const boxesIn = (controls) => controls.filter(({ kind, name, now }) => kind === 'checkbox' && name && /^(on|off)\b/.test(now ?? ''));
const quoted = (name) => `"${name}"`;
const listed = (words) => (words.length > 2 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words.join(' and '));

// The question, or undefined for any other job or page.
export function pairing(job, controls) {
  const [words, boxes] = [wordsOf(job) ?? [], boxesIn(controls)];
  if (!words.length || boxes.length < 2) return undefined;
  const which =
    words.length === 1
      ? `Which of these words is similar to ${quoted(words[0])}?`
      : 'For each word of the job, which of these words is similar to it?';
  return (
    `The job: Select words similar to ${words.join(', ')}.\n` +
    `The words that can be selected: ${boxes.map(({ name }) => name).join(', ')}.\n\n${which}\n` +
    'Each word of the job has exactly one, and a word can be similar to itself.\n' +
    'Answer with one line for each word of the job, for example: "big" is similar to "large".'
  );
}

// The answer as [word, box] pairs. It counts only if every word has a box of its own that is really there, and a word that is a
// box itself stands for itself. Otherwise null.
export function pairsIn(answer, job, controls) {
  const [words, boxes] = [wordsOf(job) ?? [], boxesIn(controls).map(({ name }) => name)];
  const same = (list, word) => list.find((one) => bare(one) === bare(word));
  const pairs = new Map();
  const line = /^[\s\-*\d.]*["“”*]*(.+?)["“”*]* is similar to ["“”*]*(.+?)["“”*]*\s*\.?\s*$/gim;
  for (const [, one, other] of String(answer ?? '').matchAll(line)) {
    const [word, box] =
      [
        [one, other],
        [other, one],
      ]
        .map(([a, b]) => [same(words, a), same(boxes, b)])
        .find(([a, b]) => a && b) ?? [];
    if (!word || pairs.has(word) || (same(boxes, word) ?? box) !== box) return null;
    pairs.set(word, box);
  }
  const isWhole = pairs.size === words.length && new Set(pairs.values()).size === words.length;
  return words.length && isWhole ? words.map((word) => [word, pairs.get(word)]) : null;
}

// What of it is still to be done, or null if the boxes of the answer aren't on this page.
export function pairsLeft(pairs, { job, things, ref }) {
  const boxes = boxesIn(things);
  const found = (pairs ?? []).map(([word, name]) => [word, boxes.find((box) => box.name === name)]);
  if (!found.length || found.some(([, box]) => !box)) return null;
  const called = (one) => `${quoted(one.name)} (${ref(one)})`;
  const isOn = ({ now }) => /^on\b/.test(now);
  const missing = found.map(([, box]) => box).filter((box) => !isOn(box));
  const extra = boxes.filter((box) => isOn(box) && !found.some(([, one]) => one === box));
  const pressed = ({ kind, n, name }) =>
    kind === 'button' && n && name && new RegExp(`\\b(?:click|press|hit) ["“]?${escaped(name)}`, 'i').test(job);
  const last = things.find(pressed);
  const text = [
    `You said: ${found.map(([word, box]) => `${quoted(word)} is similar to ${called(box)}`).join(', ')}.`,
    missing.length && `Not selected yet: ${listed(missing.map(called))}.`,
    extra.length &&
      `${listed(extra.map(called))} ${extra.length > 1 ? 'are on, but belong' : 'is on, but belongs'} to none of these words: ` +
        `${extra.length > 1 ? 'they have' : 'it has'} to go off again.`,
    !missing.length && !extra.length && `All of them are on.${last ? ` ${called(last)} is not clicked yet.` : ''}`,
  ];
  return { text: text.filter(Boolean).join(' '), differs: missing.length + extra.length > 0 };
}
