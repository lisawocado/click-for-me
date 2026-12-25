// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// The newest plain facts, in the form of job_facts.mjs, for what was still lost with the others: a link that has to be opened
// first, how often a thing is there, which dishes carry a picture. With these words and a few more the small model finished 88
// of 92 practice jobs, 74 without. On an ordinary page the same words can stand by accident, so every fact here wants more than
// one sign and otherwise says nothing.
import { wordsOf } from './job_finds.mjs';
import { bare, escaped, isMarked, namedWordForWord } from './job_words.mjs';

const MARKS = { '.': 'period', ',': 'comma', ';': 'semicolon', ':': 'colon', '!': 'exclamation mark', '?': 'question mark' };
const CLICKS = ['click', 'press', 'hit', 'push', 'tap', 'open', 'choose', 'select'];
const VERB = new RegExp(`\\b(${CLICKS.join('|')}|type|enter|write|fill|put|search|look|say|send|reply|answer)\\b`, 'gi');

const TO_CLICK = /\b(?:link|button|item|tab|file|folder|option)s?(?: (?:named|labell?ed|called|that says))? "([^"]+)"/gi;
// “Expand the sections below” and “switch between the tabs”. Without such words a link can also be on another page.
const SECTIONS = /\b(?:expand|unfold|open)\b[^.]*\bsections\b/i;
const TABS = /\b(?:between|through) (?:all )?(?:the |these )?tabs\b/i;

// Only a plain “the number of blocks”. Of “the small blocks” or “the blocks that are blue” the page would count too many.
const HOW_MANY =
  /\b(?:number of|how many) (?:(?:all|the|these|total) )*(\p{L}{3,}?)s(?= ?(?:[?.,]|$)| (?:into|below|above|here|are (?:there|shown|here|below|above)|there are|(?:on|in) (?:the|this) (?:page|picture)|and (?:press|click|hit|submit|type|enter|then))\b)/iu;
const TO_TYPE = /\b(type|enter|write|fill in|put)\b/i;

const ORDER = '(?:order|buy|add|get|choose|select|pick|take)';
const DISH = '(?:item|dish|thing|piece)(?:e?s)?';
const HOW_MUCH = '(?: (?:\\d+|one|two|three|four|five|six|some|any|a|an|the|exactly|just))*';
// What may come behind the wish. In “that are nut-free” or “vegan and cheap” the word alone means something else.
const ENDS = '(?= ?(?:[.;!?]|$)| (?:on|from) (?:the|this) (?:menu|page|list)\\b|,? (?:and |then |and then )?(?:press|click|hit|submit)\\b)';
// Verbs for ordering, but not the button of that name.
const ORDERS = new RegExp(`(?<!\\b(?:press|click|hit|push|tap)(?: on)?(?: the)? )\\b${ORDER}\\b`, 'gi');
// “2 items that are not vegan”, “remove the vegan dish”.
const NOT_WANTED = /\b(no|not|non|never|without|except|avoid|remove|delete|cancel|instead of|other than|free of)\b|n['\u2019]t\b/i;

// A question that begins with leaving: “Exit to home page?”, “Are you sure you want to log out?”. Not “Leave a comment?”.
const WANT = '(?:(?:are you sure (?:that )?you want to|do you (?:really )?want to) )?';
const ASKS_TO_LEAVE = new RegExp(
  `^(?!.*\\bor\\b)${WANT}(?:(?:exit|quit|log ?out|sign ?out)\\b|leave(?: (?:(?:this|the) )?(?:page|site|website))?\\b(?= ?\\?| now| without))[^?]*\\?$`,
  'i',
);
const LEAVES = /\b(exit|leav(?:e|ing)|quit|(?:log|sign)(?:ging|ing)?(?: \w+)?[ -]?(?:out|off)|go back|go to|close|cancel)\b/i;
const YES = /^(ok|yes|leave|exit)$/i;
const NO = /^(cancel|no|stay)$/i;

const NAME = '\\p{Lu}[\\p{L}-]*';
// “Forward Ann Ben's latest email”: for Ann, and by Ben.
const TWO_PEOPLE = new RegExp(
  `\\b(?:[Ff]orward|[Ss]end|[Pp]ass|[Gg]ive)(?: to)? (${NAME}) (${NAME})['\u2019]s (?:[\\p{L}-]+ ){0,2}(?:[Ee]-?mail|[Mm]ail|[Mm]essage)s?\\b`,
  'u',
);
const TITLE = /^(mr|mrs|ms|miss|dr|prof|sir|aunt|uncle)$/i;

const quoted = (name) => `"${name}"`;
const joined = (words) => words.map(quoted).join(' and ');
const holds = (words, word) => ` ${bare(words)} `.includes(` ${bare(word)} `);
const beginsWith = (words, name) => `${bare(words)} `.startsWith(`${bare(name)} `);
// A step that was carried out and did something.
const didChange = ({ result, held }) => !held && /^(the page|something) changed/.test(result);
const nameIn = ({ said }) => said.match(/^click [^"]*"([^"]*)"/)?.[1] ?? '';
const isClicked = (past, name, of) =>
  past.some((step) => didChange(step) && nameIn(step) === name && (!of || step.said.includes(`" for "${of}"`)));

// For “Select words similar to old, large”: a listed word that is a box itself, and which boxes are too many. How many words are
// listed and how many boxes are on is told before. How many are missing isn't told: the model filled up with any word then.
export function similarBoxes({ job, ref }, all, on) {
  const words = /\bwords similar to\b/i.test(job) ? (wordsOf(job) ?? []) : [];
  const boxOf = (word) => all.find(({ name }) => bare(name) === bare(word));
  const pointedAt = (box, called = box.name) => `${quoted(called)} (${ref(box)})`;
  const here = words.filter(boxOf);
  const others = words.filter((word) => !boxOf(word));
  const off = here.filter((word) => !on.includes(boxOf(word)));
  const told = [];
  if (here.length && (others.length || off.length)) {
    const stands = others.length > 1 ? "aren't, so a similar word stands for each of them" : "isn't, so a similar word stands for it";
    const boxes = here.map((word) => pointedAt(boxOf(word), word)).join(' and ');
    told.push(`${boxes} ${here.length > 1 ? 'are boxes' : 'is a box'} here${others.length ? `, ${joined(others)} ${stands}` : ''}.`);
  }
  if (off.length) told.push(`${joined(off)} ${off.length > 1 ? 'are' : 'is'} still off.`);
  const over = on.length - words.length;
  // For a single word there can well be several similar ones.
  if (words.length > 1 && over > 0) {
    const rest = on.filter((box) => !here.some((word) => boxOf(word) === box));
    told.push(
      `On ${over > 1 ? 'are' : 'is'} ${over} more than the job lists, so ${over} ${over > 1 ? 'have' : 'has'} to go off again: ` +
        `${rest.map((box) => pointedAt(box)).join(' or ')}.`,
    );
  }
  return told.length ? [{ text: told.join(' ') }] : [];
}

// Which link leads to a page of results that isn't open.
export function wayTo(page, { things, ref }) {
  const link = things.find(({ n, name, place }) => n && name === String(page) && /number of a page/.test(place ?? ''));
  return link ? ` ${ref(link)} opens page ${page}.` : '';
}

// Whether a tab or a section was open before: it was clicked, or the page has told that it isn't the open one any more.
const wasOpen = (past, name) =>
  isClicked(past, name) ||
  past.some(({ result }) => ['no longer marked', 'closed now'].some((state) => result.includes(`"${name}" is ${state}`)));

// How the spelling of the job and another one differ, in words: by a mark at the end, or by capital letters.
function difference(words, other) {
  const [mark, another] = [MARKS[words.at(-1)], MARKS[other.at(-1)]];
  if (mark && words.slice(0, -1) === other) return [`with a ${mark} at the end`, `without the ${mark}`];
  if (another && other.slice(0, -1) === words) return [`without a ${another} at the end`, `with a ${another}`];
  return words.toLowerCase() === other.toLowerCase() ? ['in just these capital and small letters', 'in others'] : null;
}

// A name that is there in two spellings, if it is something to click. What has to be typed can stand on the page by accident.
export function inTheseLetters({ job, ref }, words, like) {
  const verb = [...job.slice(0, job.indexOf(`"${words}"`)).matchAll(VERB)].at(-1)?.[1].toLowerCase();
  if (!CLICKS.includes(verb)) return '';
  const same = like
    .filter(({ name }) => name === words)
    .map(ref)
    .join(', ');
  const others = like.filter(({ name }) => name !== words);
  return others
    .map((one) => {
      const [so, otherwise] = difference(words, one.name) ?? [];
      return so
        ? `The job says ${quoted(words)} ${so}, that is ${same}. ${ref(one)} is ${quoted(one.name)} ${otherwise}, another one.`
        : `${same} is written exactly like the job, ${quoted(words)}. ${ref(one)} is not, it says ${quoted(one.name)}.`;
    })
    .join(' ');
}

// A link that isn't there yet, and the sections or tabs that haven't been opened. Only for a job that says itself that it has to
// be looked for there.
function notOpened({ job, controls, things, past, ref }) {
  const [inSections, inTabs] = [SECTIONS.test(job), TABS.test(job)];
  if (!inSections && !inTabs) return [];
  // What lies under something else or can be scrolled to is there already.
  const written = controls.flatMap((one) => [...(one.drawn ?? []), ...(one.holds ?? [])]);
  const usable = things.filter(({ n }) => n);
  const isThere = (name) =>
    written.includes(name) ||
    isClicked(past, name) ||
    usable.some((one) => one.name === name || (holds(one.name, name) && (one.kind !== 'link' || bare(one.name) !== bare(name))));
  const wanted = [...job.matchAll(TO_CLICK)].map(([, name]) => name).filter((name) => !isThere(name));
  if (!wanted.length) return [];
  // Sections stand under each other, all as wide. A closed menu or a choice of languages doesn't.
  const closable = usable.filter(({ now }) => /^(open|closed)\b/.test(now ?? ''));
  const isInRow = (one) => closable.some((other) => other !== one && other.x === one.x && other.w === one.w);
  const sections = inSections ? closable.filter((one) => isInRow(one) && /^closed\b/.test(one.now)) : [];
  const tabs = inTabs ? usable.filter(({ kind, name, place }) => kind === 'link' && /^\d+$/.test(name) && !/page/.test(place ?? '')) : [];
  const others = tabs.some(isMarked) ? tabs.filter((tab) => !isMarked(tab)) : [];
  const shut = [...sections, ...others].filter(({ name }) => !wasOpen(past, name));
  if (!shut.length) return [];
  const places = shut.map((one) => `${quoted(one.name)} (${ref(one)})`).join(', ');
  return [
    {
      text:
        `Nothing to click here is called ${wanted.map(quoted).join(' or ')}. ` +
        `It can only be in what hasn't been opened yet: ${places}.`,
    },
  ];
}

// How often a thing stands on the page that the job wants counted, and what the field says. Things that nobody can click and that
// have no words of their own are there to be counted.
function howOften({ job, things, ref }) {
  const noun = job.match(HOW_MANY)?.[1].toLowerCase();
  if (!noun) return [];
  const names = things
    .filter(({ n, kind, name }) => !n && kind === 'item' && bare(name).split(' ').at(-1) === noun)
    .map(({ name }) => name);
  // With “red block” and “blue block” it isn't clear which of them count.
  if (names.length < 2 || new Set(names).size > 1) return [];
  const fields = things.filter(({ n, kind }) => n && /field/.test(kind));
  const [field] = fields.length === 1 && TO_TYPE.test(job) ? fields : [];
  const says = /^\d+$/.test(field?.value ?? '')
    ? ` The ${field.kind} (${ref(field)}) says ${field.value}, ${Number(field.value) === names.length ? 'the same number' : 'not the same number'}.`
    : '';
  return [{ text: `${quoted(names[0])} is there ${names.length} times on the page.${says}` }];
}

// The one picture that the job asks for, such as “vegan” in “Order 2 items that are vegan”. Nothing if the job names two of them,
// or wants something else about it.
function pictureOf({ job, things }) {
  const pictures = things.filter(({ kind, name, of }) => kind === 'picture' && name && of);
  // A photo of the thing itself carries its name.
  const named = namedWordForWord(
    job,
    pictures.filter(({ name, of }) => !holds(of, name)).map(({ name }) => name),
  );
  if (named.length !== 1 || NOT_WANTED.test(job)) return null;
  const [name] = named;
  const word = escaped(name);
  const wish = `(?:${DISH} (?:that|which) (?:is|are|has|have) ${word}|${word} ${DISH})${ENDS}`;
  if (!new RegExp(`\\b${ORDER}(?: me| us)?${HOW_MUCH} ${wish}`, 'i').test(job)) return null;
  // “Order a drink. Then order 2 vegan items” wants something else too, and the page can't tell what belongs to that.
  if (job.replace(/"[^"]*"/g, '').match(ORDERS)?.length !== 1) return null;
  return { name, at: [...new Set(pictures.filter((one) => one.name === name).map(({ of }) => of))] };
}

// Which entries carry the picture that the job asks for.
function pictures(about) {
  const { things, ref } = about;
  const picture = pictureOf(about);
  const plusOf = (dish) => things.find(({ n, name, of }) => n && name === '+' && of === dish);
  if (!picture?.at.every(plusOf)) return [];
  const { name, at } = picture;
  const isEverywhere = things.every(({ n, name: sign, of }) => !n || sign !== '+' || at.includes(of));
  const places = at.map((dish) => `${quoted(dish)}, its "+" is ${ref(plusOf(dish))}`).join('; ');
  return [
    {
      text:
        `The picture ${quoted(name)} stands at ${at.length === 1 ? 'one name' : `${at.length} names`}: ${places}.` +
        (isEverywhere ? '' : " The others don't have it."),
    },
  ];
}

// What was ordered without the picture that the job asks for: it doesn't count. `some` holds the name and the amount of all that
// is ordered now. What was there before this job began is left alone.
export function withoutPicture(about, some) {
  const { job, things, past, ref } = about;
  const picture = pictureOf(about);
  const wrong = picture ? some.filter(({ name }) => !picture.at.includes(name)) : [];
  const isNamed = namedWordForWord(
    job,
    some.map(({ name }) => name),
  ).length;
  if (!wrong.length || isNamed) return null;
  const counts = some.filter((one) => !wrong.includes(one)).reduce((sum, { amount }) => sum + amount, 0);
  const minusOf = (dish) => ref(things.find(({ name, of }) => name === '-' && of === dish));
  const again = wrong
    .filter(({ name }) => isClicked(past, '+', name))
    .map(({ name }) => `${quoted(name)} has to go again with its "-" (${minusOf(name)})`);
  const text =
    `, but ${joined(wrong.map(({ name }) => name))} ${wrong.length > 1 ? "don't" : "doesn't"} have the picture ${quoted(picture.name)}, ` +
    `so ${counts} ${counts === 1 ? 'counts' : 'count'}${again.length ? ` and ${again.join(', ')}` : ''}`;
  return { text, counts, isSure: again.length > 0 };
}

// A message that would leave the page, with the two buttons right behind it.
function asksToLeave({ job, things, ref }) {
  const at = things.findIndex(({ n, name }) => !n && ASKS_TO_LEAVE.test(name.trim()));
  if (at < 0) return [];
  const buttons = things.slice(at + 1, at + 3).filter(({ n, kind }) => n && kind === 'button');
  const yes = buttons.find(({ name }) => YES.test(name));
  const no = buttons.find(({ name }) => NO.test(name));
  const question = things[at].name.trim();
  // Where the job names the same place, such as the home page, it may well ask for that.
  const isWanted =
    LEAVES.test(job) ||
    bare(question)
      .split(' ')
      .slice(1)
      .some((word) => word.length > 3 && holds(job, word));
  if (!yes || !no || isWanted) return [];
  const asks = `The page asks ${quoted(question)}. The job doesn't ask for that. `;
  return [{ text: `${asks}${quoted(yes.name)} (${ref(yes)}) would do it, ${quoted(no.name)} (${ref(no)}) stays on this page.` }];
}

export const moreOf = (about) => [notOpened, howOften, pictures, asksToLeave].flatMap((check) => check(about));

// “Forward Ann Ben's latest email”: two people, not one with two names. Both have a mail of their own in the list.
export function twoPeople({ job, things }) {
  const [words, first, second] = job.match(TWO_PEOPLE) ?? [];
  // “Forward Ann Lee's email to Ben” says itself who gets it.
  if (!words || TITLE.test(first) || /\bto\b/i.test(job.slice(job.indexOf(words) + words.length))) return [];
  const owners = new Set(things.map(({ of }) => of));
  const entries = things.filter(({ n, name }) => n && name && owners.has(name)).map(({ name }) => name);
  if (entries.some((entry) => holds(entry, first) && holds(entry, second))) return [];
  const isBy = (name) => entries.some((entry) => beginsWith(entry, name));
  return isBy(first) && isBy(second) ? [{ text: `${quoted(first)} and ${quoted(second)} are two people here, not one.` }] : [];
}
