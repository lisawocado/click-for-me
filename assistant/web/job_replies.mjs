// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// What the model reads as the result of a step that the page did not simply carry out. Where a step was carried out, the
// result comes from whatever has the tab.
import { offers } from './job_finds.mjs';
import { aimed, called, told } from './job_steps.mjs';
import { bare, contentOf, isMarked } from './job_words.mjs';

const MOST_UNUSED = 8;
const MOST_IN_VAIN = 5;
const MANY = 30;

// A field that something was typed into, or that holds a text, has been used.
const isFilled = (one, past) =>
  /field/.test(one.kind) && (contentOf(one) || past.some(({ said }) => said.startsWith('type ') && said.endsWith(` into ${called(one)}`)));

// What can be used on this page and hasn't been yet.
function unused({ controls, past }, fixes) {
  const did = new Set(past.map(({ said }) => said));
  const left = controls.filter((one) => one.n && !did.has(told({ do: 'click', on: one.n }, controls, fixes)) && !isFilled(one, past));
  // On an ordinary page most things have nothing to do with the job.
  if (!left.length || left.length > MANY) return '';
  const names = left
    .slice(0, MOST_UNUSED)
    .map(({ n, tag, kind, name, of }) => `${tag ?? n} (${kind}${name ? ` "${name}"` : ''}${of ? ` for "${of}"` : ''})`);
  return ` Not used yet on this page: ${names.join(', ')}${left.length > MOST_UNUSED ? ` and ${left.length - MOST_UNUSED} more` : ''}`;
}

export const UNREADABLE = 'the answer could not be read';

// After a fault of whatever has the tab.
export const NOT_KNOWN = 'it is not known whether this was done, look at the page';

// To a name in place of a letter, if it isn't on the list just once.
export function notListed(name, controls) {
  const { length } = controls.filter((one) => one.n && bare(one.name) === bare(name));
  if (length) return `nothing was done: ${length} things are called "${name}", so the letter is needed`;
  const isClosed = controls[0]?.isClosed ? '. It can be inside something that is still closed' : '';
  return `nothing was done: nothing on the list is called "${name}"${isClosed}`;
}

// To the first press of a link that leaves the website.
export const leaving = (target) =>
  `not pressed yet: ${called(target)} leads to another website, and the job ends there. Look on this page first`;

// To the first “done” of the switch `sure`.
export const isAllDone = (about, fixes) => `the page asks first: is everything done that the job asks for?${unused(about, fixes)}`;

// To the first “done” of a job that wants an answer.
export const NOT_TOLD = 'the job asks to be told something, and nothing was told yet';

// To an answer that comes before anything was done, if the job also asks for a step, and to one that stands nowhere.
export const isRestDone = (about, fixes) =>
  `not told yet, the page asks first: nothing was clicked, typed or chosen so far, is everything else done that the job asks for?${unused(about, fixes)}`;
export const NOT_THERE = 'not told yet, these words do not stand on the page like this';
export const CUT_OFF = 'not told yet, this text is cut off here, and the whole text can only be seen after its entry is opened';
export const nobodyBy = (names) =>
  `not told yet, the page checked first: the job names ${names.map((name) => `"${name}"`).join(' and ')}, and no page so far has shown that name`;

// To the first “done” of the switch `empty`, if nothing was done at all.
export const NOTHING_DONE =
  'nothing was clicked, typed or chosen on this page yet, so the job is not done: what the job asks for has to be done or chosen on the page';

// Why a step does nothing, where the page can tell.
function reason(step, { controls, past }, fixes) {
  const target = aimed(controls, step);
  if (step.do !== 'click' || !target || !isMarked(target)) {
    const offered = fixes.finds ? offers({ things: controls, past, further: fixes.more, ref: ({ tag, n }) => tag ?? n }) : [];
    return offered.length
      ? `. ${offered
          .map(({ text }) => text)
          .join(' ')
          .replace(/\.$/, '')}`
      : '';
  }
  const isOpen = /number of a page/.test(target.place ?? '');
  return `: ${target.kind} "${target.name}" is marked already${isOpen ? ', that page is open now' : ''}`;
}

// Whether the last two steps took each other back, such as the star of a mail.
function isSwitched(past) {
  const [on, off] = [/: it is (marked|on|open) now/, /: it is (no longer marked|(off|closed) now)/].map((state) =>
    past.slice(-2).filter(({ result }) => state.test(result)),
  );
  return on.length === 1 && off.length === 1;
}

// Whether the last steps went the same round twice, such as into a page and back again, and this one would begin the third.
function isRound(past, said) {
  const [into, back, ...again] = past.filter(({ held }) => !held).slice(-4);
  const isSame = (one, other) => one.said === other.said && one.result === other.result;
  return again.length === 2 && said === into.said && said !== back.said && isSame(into, again[0]) && isSame(back, again[1]);
}

// Whether this scroll has been to its end before, with nothing but scrolls since then.
function hasSeenAll(past, said) {
  const since = past.slice(past.findLastIndex((step) => !step.said.startsWith('scroll ')) + 1);
  return since.some((step) => step.said === said && /the (end|top) is reached/.test(step.result));
}

// To a step of the switch `twice`, or of `scrolled`.
export function refused(step, about, fixes) {
  const left = unused(about, fixes);
  const said = told(step, about.controls, fixes);
  const [why] = [
    [fixes.scrolled && hasSeenAll(about.past, said), 'has been to the end already, and all of the page was on the list'],
    [isRound(about.past, said), 'and the one after it only go round in a circle'],
    [isSwitched(about.past), 'only switches it on and off again'],
    [true, 'did nothing twice'],
  ].flatMap(([isSo, words]) => (isSo ? [words] : []));
  return `refused, this step ${why}${reason(step, about, fixes)}${left && `.${left}`}`;
}

// To the first press of a button that deletes something, if the job says nothing about that.
export const notAsked = ({ name, of }) =>
  `not pressed: "${name || of}"${name && of ? ` for "${of}"` : ''} deletes, and the job says nothing about deleting`;

// To the press that would finish the job, if the page has found something (job_check.mjs).
export const notPressed = (reasons) => `not pressed yet, the page checked first: ${reasons.join(' ')}`;

const isRefused = ({ result }) => result.startsWith('refused');

// Whether the same step did nothing the last two times, one after the other, or only switched something on and off again. If the
// model insists on it right after a refusal, it gets it once more.
export function isInVain(past, said, fixes) {
  if ((fixes.scrolled && hasSeenAll(past, said)) || isRound(past, said)) return true;
  if (past.length < 2 || isRefused(past.at(-1))) return false;
  if (!past.slice(-2).every((step) => step.said === said)) return false;
  return isSwitched(past) || past.slice(-2).every(({ result }) => /^(nothing changed|nothing was done|refused)/.test(result));
}

// Whether it did nothing after that either. What was refused before another step changed something doesn't count.
export function isStuck(past, said) {
  const since = past.findLastIndex((step) => step.said !== said && !step.held && !step.result.startsWith('nothing'));
  return !isSwitched(past) && past.slice(since + 1).some((step) => step.said === said && isRefused(step));
}

// Whether nothing has come of the last steps, whatever they were.
export const isLost = (past) =>
  past.length >= MOST_IN_VAIN &&
  past.slice(-MOST_IN_VAIN).every(({ result }) => /^(nothing|refused|not (pressed|told))/.test(result) || result === UNREADABLE);
