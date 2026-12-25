// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// How the list is asked for on a web site. `question` builds the question, `read` reads the answer or throws.
// A step can name a page that is not open: the page finds the way there itself (known.mjs, web.mjs).
import { HEARD, listOf, mayAsk, NOT_THE_USER, picture, remembered, said, TEXT } from './web_loop.mjs';
import { plain } from './known.mjs';

const escaped = (name) => JSON.stringify(name).replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
const oneName = (names) => `(${names.map(escaped).join('|')})`;
const formOf = (names) => {
  const step =
    `\\{("open": ${TEXT}|"on": ${oneName(names)}, ` +
    `("write": ${TEXT}, "into": ${TEXT}|"choose": ${TEXT}, "from": ${TEXT}|"press": ${TEXT}))\\}`;
  return (
    `\\{"heard": ${TEXT}(, "not_meant": ${TEXT})?(, "found": ${TEXT})?, "wish": ${TEXT}(, "tell": true)?` +
    `(, "steps": \\[${step}(, ${step})*\\])?(, "then": ${TEXT})?(, "also_fits": ${listOf(TEXT)})?\\}`
  );
};

const LIST =
  'A user talks to an assistant that operates a web site. You see the page that is open now, and you hear what the user said. ' +
  'Do not answer the user. Write down in one JSON object what the assistant has to do:\n' +
  `“heard”: ${HEARD} All of them, also those that are corrected later.\n` +
  '“not_meant”: only if the user takes something back, says it as a joke or says it to somebody else in the room: these words.\n' +
  '“found”: only if the user does not say a name or a value itself but only which one it is, such as “the same”, “two more”, “her number”, “the old one”, “that one”, ' +
  '“how many we have” or “which day it was”: find it in what has happened in this conversation, last things first, or on the pages, and write down where it stands and what it is, like “Globe, Shelf: C2”. If there are two of them, write down both.\n' +
  '“wish”: what is left after that, in one short sentence: what the user wants from the assistant in the end. If the user corrects ' +
  'themselves, only the last version counts. Write out every name and value, also those that you have just found. ' +
  'If the user only names a page or a person, they want to see it. If the user says how something on the site is now or has to be, they want it written there. ' +
  '“nothing” for a remark, for thinking aloud, for something to remember (the assistant remembers everything by itself), and if the user says stop, wants to wait or takes everything back.\n' +
  '“tell”: true if the user asks something. The assistant answers it in words when the steps are done. Otherwise leave it out.\n' +
  '“steps”: what this wish needs, in order. Leave it out if it needs nothing. Each step is one of these:\n' +
  '{"open": a page or a person}\n' +
  '{"on": the page that it belongs to, "write": the new text, "into": the text field}\n' +
  '{"on": the page that it belongs to, "choose": the option, "from": the list}\n' +
  '{"on": the page that it belongs to, "press": the button}\n' +
  'What is written replaces what is in the field, and an empty text empties it: for “take it out” or “delete that number” write "" and not 0. ' +
  'What the user talks about is often on another page than the one that is open. Name that page in “on”, the assistant goes there by itself. ' +
  'Do exactly what the user has asked for and nothing after it: other fields stay as they are, and nothing is sent off unless the user says so. ' +
  'To answer a question, open the page on which the answer is, if it is not on this page and was not said before. ' +
  'If the user wants something back the way it was, write what was there before. ' +
  'If the user only describes what is to be written, and it has to be found, counted or compared first, put these words into “write”, such as “the book we have fewest of”. The assistant finds out what it is. ' +
  'If a value was never said and is not on the page, do not guess: leave that step out. ' +
  'If the page has just asked for a yes and the user agrees, list that step again.\n' +
  '“then”: only if something can not be decided before the next page is open: what is to be done there. You will be asked again. Leave it out for what is only read there and told to the user, “tell” is enough for that.\n' +
  '“also_fits”: only if you press a button: every other button that the words of the user fit just as well.\n' +
  NOT_THE_USER;

const BEFORE =
  '1. The user said “Ana’s number is five oh six, I need that later.”.\n' +
  '2. The user said “Globe has moved to C two.”. The page did this: write “C2” into Shelf on “Globe”, where “B1” was.\n' +
  '3. The user said “A loan for two weeks, on Friday.”. The page did this: write “2” into Weeks on “Loans”, where nothing was; write “Friday” into Day on “Loans”, where nothing was.\n';
const EXAMPLES = [
  ['Write nine copies, uh, no, seven.', { not_meant: 'nine copies', wish: 'have 7 copies of the atlas', steps: [{ on: 'Atlas', write: '7', into: 'Copies' }] }],
  ['Worn, and it stands on shelf B four now.', { wish: 'set the state of the atlas to worn and its shelf to B4', steps: [{ on: 'Atlas', choose: 'worn', from: 'State' }, { on: 'Atlas', write: 'B4', into: 'Shelf' }] }],
  ['That makes three copies, with mine.', { wish: 'have 3 copies of the atlas', steps: [{ on: 'Atlas', write: '3', into: 'Copies' }] }],
  ['Which shelf is it on?', { wish: 'know the shelf of the atlas', tell: true }],
  ['Take the shelf out.', { wish: 'have no shelf entered for the atlas', steps: [{ on: 'Atlas', write: '', into: 'Shelf' }] }],
  ['In the note, put which shelf the globe is on.', { found: 'Globe, Shelf: C2', wish: 'write C2, the shelf of the globe, into the note of the atlas', steps: [{ on: 'Atlas', write: 'C2', into: 'Note' }] }],
  ['Note: the book we have fewest of.', { wish: 'write the book we have fewest of into the note of the atlas', steps: [{ on: 'Atlas', write: 'the book we have fewest of', into: 'Note' }] }],
  ['Note: the globe is broken.', { wish: 'write “the globe is broken” into the note of the atlas', steps: [{ on: 'Atlas', write: 'the globe is broken', into: 'Note' }] }],
  ['Note, how many weeks that loan was for.', { found: 'Loans, Weeks: 2', wish: 'write 2, the weeks of the loan, into the note of the atlas', steps: [{ on: 'Atlas', write: '2', into: 'Note' }] }],
  ['Leave the shelf alone, just make it four copies.', { wish: 'have 4 copies of the atlas', steps: [{ on: 'Atlas', write: '4', into: 'Copies' }] }],
  ['Loans.', { wish: 'see the loans', steps: [{ open: 'Loans' }] }],
  ['Could you get me the globe, please?', { wish: 'see the globe', steps: [{ open: 'Globe' }] }],
  ['The globe has six copies now, by the way.', { wish: 'have 6 copies of the globe', steps: [{ on: 'Globe', write: '6', into: 'Copies' }] }],
  ['We need no shelf for the globe any more, so take that out again.', { found: 'Globe, Shelf: C2', wish: 'have no shelf entered for the globe', steps: [{ on: 'Globe', write: '', into: 'Shelf' }] }],
  ['And the globe goes back to its old shelf.', { found: 'Globe, Shelf before: B1', wish: 'have the shelf of the globe at B1 again', steps: [{ on: 'Globe', write: 'B1', into: 'Shelf' }] }],
  ['The same shelf as the globe.', { found: 'Globe, Shelf: C2', wish: 'have the shelf of the atlas at C2', steps: [{ on: 'Atlas', write: 'C2', into: 'Shelf' }] }],
  ['Another loan for just as many weeks, but on Sunday.', { found: 'Loans, Weeks: 2', wish: 'enter 2 weeks and Sunday on the loans page', steps: [{ on: 'Loans', write: '2', into: 'Weeks' }, { on: 'Loans', choose: 'Sunday', from: 'Day' }] }],
  ['Go to the loans. Who has the atlas?', { wish: 'see the loans and know who has the atlas', tell: true, steps: [{ open: 'Loans' }] }],
  ['Go to the loans and put Sunday and three weeks.', { wish: 'enter Sunday and 3 weeks on the loans page', steps: [{ on: 'Loans', choose: 'Sunday', from: 'Day' }, { on: 'Loans', write: '3', into: 'Weeks' }] }],
  ['Open the oldest member.', { wish: 'see the oldest member', steps: [{ open: 'Members' }], then: 'open the oldest member' }],
  ['Open the members, or no, stay here.', { not_meant: 'Open the members', wish: 'nothing' }],
  ['Order it, please.', { wish: 'order the atlas', steps: [{ on: 'Atlas', press: 'Order' }] }],
  ['It would be nice if this one could be ordered, too.', { wish: 'order the atlas', steps: [{ on: 'Atlas', press: 'Order' }] }],
  ['The atlas can be ordered now.', { wish: 'order the atlas', steps: [{ on: 'Atlas', press: 'Order' }] }],
  ['Maya comes back on Monday at ten, keep that in mind for me.', { wish: 'nothing' }],
  ['I ordered a pizza an hour ago.', { wish: 'nothing' }],
  ['The members are so loud today.', { wish: 'nothing' }],
  ['Leo, can you open the door? Somebody is there.', { not_meant: 'Leo, can you open the door? Somebody is there.', wish: 'nothing' }],
  ['Write Ana’s number into the shelf.', { found: 'Ana’s number: 506', wish: 'write 506, the number of Ana, into the shelf of the atlas', steps: [{ on: 'Atlas', write: '506', into: 'Shelf' }] }],
  ['Write Tim’s number into the shelf.', { wish: 'write the number of Tim into the shelf, but nobody has said it' }],
  ['What was Ana’s number again?', { wish: 'know the number of Ana that was said before', tell: true }],
];
const shown = ([heard, answer]) => `“${heard}” is ${JSON.stringify({ heard, ...answer }).replaceAll('":', '": ').replaceAll(',"', ', "').replaceAll('},{', '}, {')}`;
const YES = [
    ['Yes, please.', { wish: 'order the atlas', steps: [{ on: 'Atlas', press: 'Order' }] }],
    ['Yes, but two copies first.', { wish: 'have 2 copies and then order the atlas', steps: [{ on: 'Atlas', write: '2', into: 'Copies' }, { on: 'Atlas', press: 'Order' }] }],
    ['Yes, Leo, I am coming!', { not_meant: 'Yes, Leo, I am coming!', wish: 'nothing' }],
    ['No, two copies first.', { wish: 'have 2 copies and not order yet', steps: [{ on: 'Atlas', write: '2', into: 'Copies' }] }],
  ];
const BACK = ['No, put it back.', { found: 'Atlas, Shelf before: A1', wish: 'have the shelf of the atlas at A1 again', steps: [{ on: 'Atlas', write: 'A1', into: 'Shelf' }] }];
const SHOWN =
  '\nExamples from another web site, a library. The page “Atlas” is open, with the text field “Shelf” with “A1”, the empty text fields “Copies” and “Note”, the list “State” with new, good and worn, ' +
  `and the button “Order”. Other pages are “Books”, “Members”, “Loans” and “Globe”. Before that, this has happened:\n${BEFORE}${EXAMPLES.map(shown).join('\n')}\n` +
  'If the page has just told the user “Say yes if “Order” should be pressed”:\n' +
  YES.map(shown).join('\n') +
  '\nIf the page has just written “C3” into Shelf on “Atlas”, where “A1” was:\n' +
  shown(['No, put it back.', { found: 'Atlas, Shelf before: A1', wish: 'have the shelf of the atlas at A1 again', steps: [{ on: 'Atlas', write: 'A1', into: 'Shelf' }] }]);

const quoted = (names) => names.map((name) => `“${name}”`).join(', ');
const describe = ({ name, value, options }) => {
  if (value === null) return `button “${name}”`;
  const now = value && value !== 'Choose' ? `with “${value}”` : 'still empty';
  return options ? `list “${name}”, ${now}, to choose from: ${options.join(', ')}` : `text field “${name}”, ${now}`;
};
const fieldsOf = (controls) => controls.filter(({ value, harmless }) => value !== null || !harmless);
const fieldsTold = (controls) => fieldsOf(controls).map(describe).join('; ') || 'no text fields';
export const fieldsNow = (controls) => `The page has ${fieldsTold(controls)}.`;

function question({ controls, site, done, before, notes, screenshot, wish, then, heard, opened, goesOn }) {
  const { page } = controls[0];
  const fields = fieldsOf(controls);
  // Pages with the same fields are named together.
  const alike = new Map();
  for (const { title, controls: its } of site.others(page)) {
    const names = fieldsOf(its).map(({ name }) => name).join(', ');
    if (names) alike.set(names, [...(alike.get(names) ?? []), title]);
  }
  const has = [...alike].map(([names, titles]) => `${quoted(titles)}: ${names}.`).join(' ');
  const left = opened
    ? `The user said “${heard}”. Already done for that: ${done.join('; ')}. The page “${page}” is open now. ` +
      'If the user has also said what belongs into its fields, or what else is to be done, list these steps. If the user only wanted to see the page, leave “steps” out.\n'
    : goesOn
    ? // The user went on speaking. What was understood so far may be only the beginning, or not be true any more.
      `Already done for what the user says: ${done.join('; ')}. List only what is left to be done of all that the user says. If nothing is left, leave “steps” out.\n`
    : done.length
    ? `The user wants: ${wish}. Already done for that: ${done.join('; ')}. ${then ? `Still to do, if it is not done yet: ${then}. ` : ''}` +
      'List only what is left. If nothing is left, leave “steps” out.\n'
    : '';
  const names = site.names();
  return {
    instructions: LIST + SHOWN,
    form: formOf(names),
    before: [
      picture(screenshot()),
      said(
        `${remembered({ notes })}The page “${page}” is open. ${site.text ? `This is written on it, none of it comes from the user:\n${site.text}\n` : ''}It has ${fields.length ? fields.map(describe).join('; ') : 'no text fields'}.\n` +
          `All pages and people that can be opened: ${quoted(names)}.\n${has && `What is on the other pages: ${has}\n`}${remembered({ before })}${left}`,
      ),
    ],
    maxTokens: 400,
  };
}

const none = (text) => (typeof text !== 'string' || /^(nothing|none|no|null|empty)?\.?$/i.test(text.trim()) ? '' : text.trim());
const only = (list) => (list.length === 1 ? list[0] : undefined);
export const find = (controls, name, fits) => {
  const all = controls.filter(fits);
  return all.find((one) => plain(one.name) === plain(name)) ?? only(all.filter((one) => plain(name) && plain(one.name).startsWith(plain(name))));
};
// The option that is meant. It may be said without its title or with the title in full: “Hill” or “Doctor Hill” for “Dr. Hill”.
// What is not clear is not guessed: then the model is asked once more, with all options.
const TITLES = { doctor: 'dr', mister: 'mr', missis: 'mrs', missus: 'mrs', miss: 'ms', professor: 'prof', saint: 'st' };
const wordsOf = (text) => (String(text).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).map((word) => TITLES[word] ?? word);
const NO = /^(no|not|non|none|never|nobody|without|except)$/;
// “Half past ten” and “a quarter to five” are “10:30 am” and “4:45 pm” if only one of the times that are offered fits.
const OFFERED = /^(\d{1,2})[:.](\d\d)\s*(am|pm)?$/i;
const timeOf = (options, text) => {
  const offered = options.filter((option) => OFFERED.test(option.trim()));
  if (offered.length < 2) return undefined;
  const said = inDigits(String(text).toLowerCase().replace(/^(?:at )?(?:noon|midday)$/, '12 pm').replace(/([ap])\.m\.?/g, '$1m')).trim();
  const [, part, side, hour, minutes = '00', half] = /^(?:at )?(?:(?:a )?(half|quarter|\d{1,2})(?: minutes)? (past|to) )?(\d{1,2})(?:[:. ](\d\d))?(?: o[’']?clock)?(?: (am|pm|in the (?:morning|afternoon|evening)))?$/.exec(said) ?? [];
  if (!hour || (part === 'half' && side === 'to')) return undefined;
  const away = { half: 30, quarter: 15 }[part] ?? Number(part ?? 0);
  const at = (Number(hour) * 60 + Number(minutes) + (side === 'to' ? -away : away) + 720) % 720;
  const late = half && !/am|morning/.test(half);
  return only(offered.filter((option) => {
    const [, h, m, its] = OFFERED.exec(option.trim());
    return (Number(h) * 60 + Number(m)) % 720 === at && (!half || (its ? /pm/i.test(its) : Number(h) >= 12) === late);
  }));
};
export const optionOf = (options, text) => {
  // “A-” and “A+”, “1.5 kg” and “15 kg” are the same without their signs.
  const same = options.find((option) => option.trim() === String(text).trim()) ?? only(options.filter((option) => plain(option) === plain(text)));
  if (same || options.some((option) => plain(option) === plain(text))) return same;
  const time = timeOf(options, text);
  if (time) return time;
  // “the studio, please” is “Studio”, but in “Room A” the “a” is a name.
  const isName = (word) => !['a', 'an', 'the', 'please'].includes(word) || options.some((option) => wordsOf(option).includes(word));
  const said = wordsOf(text).filter(isName);
  // All words that were said are in the option, in the same order. Only one option may have them all.
  const has = (option) => {
    let at = -1;
    const words = wordsOf(option);
    return said.length > 0 && said.every((word) => (at = words.indexOf(word, at + 1)) >= 0);
  };
  const option = only(options.filter(has));
  if (!option) return undefined;
  // What was left out is a title, or a word that another option has too: “Garden” for “Garden Room”.
  const others = options.filter((other) => other !== option).flatMap(wordsOf);
  const usual = (word) => Object.values(TITLES).includes(word) || (!NO.test(word) && !/\p{N}/u.test(word) && others.includes(word));
  return wordsOf(option).every((word) => said.includes(word) || usual(word)) ? option : undefined;
};
// “Doctor Ray” for “Dr. Reyes”: only when the model has been asked once more, and only if no other option comes near.
const far = (a, b) => {
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i += 1) row = row.reduce((now, up, j) => [...now, j ? Math.min(up + 1, now[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) : i], []);
  return row.at(-1);
};
const DATE = /\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(january|february|march|april|may|june|july|august|september|october|november|december)\b/i;
const soundsLike = (options, text) => {
  const bare = (one) => wordsOf(one).filter((word) => !Object.values(TITLES).includes(word)).join('');
  const said = bare(text).replace(/s$/, '');
  if (said.length < 3 || /\p{N}/u.test(said) || DATE.test(text)) return undefined;
  const titled = (one) => wordsOf(one).some((word) => Object.values(TITLES).includes(word));
  const near = options.map((option) => [option, bare(option).replace(/s$/, '')]).filter(([, one]) => one && !/\p{N}/u.test(one)).map(([option, one]) => [option, one[0] === said[0] ? 1 - far(one, said) / Math.max(one.length, said.length) : 0]).sort((a, b) => b[1] - a[1]);
  return near.length && near[0][1] >= (titled(text) && titled(near[0][0]) ? 0.5 : 0.7) && near[0][1] - (near[1]?.[1] ?? 0) >= 0.25 ? near[0][0] : undefined;
};
// What can be changed instead of a field that is not there. A field in a table is called “row, column”.
const instead = (field, fields) => {
  const row = (name) => (name.includes(',') ? plain(name.split(',')[0]) : undefined);
  const own = fields.filter(({ value }) => value !== null);
  const same = own.filter(({ name }) => row(field) && row(name) === row(field));
  const names = quoted((same.length ? same : own).map(({ name }) => name));
  if (same.length) return `In this row only this can be changed: ${names}. Take it only if the user means that, otherwise leave this step out`;
  return own.length ? `What can be changed there: ${names}` : 'It has no fields';
};
// “Miss Hale” is “Ms. Hale” in the list of the teachers.
const optionNamed = (options, name) => (plain(name) ? options?.find((option) => option !== 'Choose' && (plain(option) === plain(name) || wordsOf(option).join(' ') === wordsOf(name).join(' '))) : undefined);
const listsWith = (name, site, controls) => [...controls, ...site.others(controls[0].page).flatMap((page) => page.controls)].filter(({ options }) => optionNamed(options, name));
// The page or person that is meant. A name is never forced onto one of them: “Library” may be a room to choose.
const openable = (name, site, controls) => {
  const same = (one) => plain(one) === plain(name);
  const names = plain(name) ? site.names() : [];
  const exact = names.find(same);
  if (exact) return exact;
  const [list] = listsWith(name, site, controls);
  if (list) throw new Error(`“${name}” is no page or person that can be opened, but it can be chosen from the list “${list.name}” on “${list.page}”`);
  const begins = names.filter((one) => plain(one).startsWith(plain(name)));
  const part = begins.length ? begins : names.filter((one) => one.split(' ').some(same));
  if (part.length === 1) return part[0];
  if (part.length) throw new Error(`“${name}” fits more than one: ${quoted(part)}. If you do not know which one is meant, leave “steps” out, then the user is asked`);
  throw new Error(`“${name}” has not been seen on this site. If it may be on another page, open that page and write into “then” what is to be done there. If not, leave “steps” out`);
};

// “Two pets” is 2 pets.
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const inDigits = (text) =>
  String(text)
    .replace(new RegExp(`\\b(${TENS.join('|')})[- ](${ONES.slice(1, 10).join('|')})\\b`, 'gi'), (all, ten, one) => String((TENS.indexOf(ten.toLowerCase()) + 2) * 10 + ONES.indexOf(one.toLowerCase())))
    .replace(new RegExp(`\\b(${[...TENS, ...ONES].join('|')})\\b`, 'gi'), (word) => String(TENS.includes(word.toLowerCase()) ? (TENS.indexOf(word.toLowerCase()) + 2) * 10 : ONES.indexOf(word.toLowerCase())));

const DESCRIBES = /^(what|which|when|who|whose|where|how|whoever|the|my|our|his|her|their|same|as (many|much)|(earliest|latest|first|last|next)\b.+|\p{L}+[’']s \p{L}+)\b/iu;

// The page keeps everything the user says. A wish that is only to remember something needs no step.
const KEEP = /^remember (?!to\b)(?!.*\b(and|then) (write|put|set|enter|type|choose|change|open|press|send)\b)/i;
// “have 9 people, but then decides to leave it as it is” is given up. “…, but decides to leave the day as it is” is not.
const GIVEN_UP = /, but (?:then )?(?:has )?decide[ds]? (?:to (?:leave|keep) (?:it|them|that|this|everything|all)(?: (?:as (?:it is|they are|is)|alone|that way|like that|there))?|not to(?: do (?:it|that|so))?)\.?$/i;

// “Line two, the day for the studio.” and “Earliest time they have.”: which empty field the sentence begins with, and what is said for it. The page that is open comes first.
const beganWith = (heard, controls, others = []) => {
  const said = inDigits(heard);
  const begin = '^[^\\p{L}\\p{N}]*((?:(?:and|so|um|uh|oh|ok|okay|right|well|then|now|in|into|on|onto|for|under|the|my|our)[^\\p{L}\\p{N}]+)*)';
  const from = (list) => list.filter(({ name, value }) => ['', 'Choose'].includes(value) && !name.includes(',') && wordsOf(name).length).map((control) => {
    const name = control.name.replace(/[^\p{L}\p{N}]+/gu, '[^\\p{L}\\p{N}]+');
    const [, before, after, rest] = new RegExp(`${begin}${name}((?:[^\\p{L}\\p{N}]+(?:line|field|box))?)[^\\p{L}\\p{N}]+([^]+)$`, 'iu').exec(said) ?? [];
    const ranked = new RegExp(`${begin}(?:earliest|latest|first|last|next)[^\\p{L}\\p{N}]+${name}(?![\\p{L}\\p{N}])`, 'iu').test(said) ? said : '';
    return { control, placed: /\b(in|into|on|onto|under)\b/i.test(before ?? '') && (!/^[^\p{L}]*(?:wh|how)/iu.test(rest ?? '') || /(?:^|[^\p{L}])(?:line|field|box)(?:$|[^\p{L}])/iu.test(`${control.name} ${/^[^\p{L}\p{N}]*(line|field|box)(?![\p{L}\p{N}])/iu.exec(after ?? '')?.[1] ?? ''}`)), rest: (rest ?? ranked).replace(/[^\p{L}\p{N}]+$/u, '').trim() };
  });
  const [here, there] = [controls, others].map((list) => from(list).filter(({ rest }) => rest));
  return only(here.length ? here : there);
};
// “How many tapes do we have” asks, “how many tapes we have” says what is to be written.
const DIRECT = /^(?:what|which|when|who|whose|where|why|how)\b[^,.;]*?\b(?:is|are|was|were|do|does|did|have|has|had|can|could|will|would|should)(?:n[’']t)? (?:i|we|you|they|he|she|it|there|that|this|these|those|the|my|our|his|her|their|\p{Lu}\p{L}+)\b|\b(?:it|this|that) (?:say|says|stand|stands)\b/u;
const lookedUp = ({ page, name, options }, words) => ({ on: page, name, text: words, wish: words, find: true, options: options?.filter((option) => option !== 'Choose') ?? null, does: `write “${words}” into ${name} on “${page}”` });

// What does not fit together in a list that could be carried out. The model is told once and may stay with it.
// Only the page can see this: what stands in the field already, and what stands beside it.
const AGAIN = /\b(old|back|again|before|earlier|previous|previously)\b/i;
// `stays` gets the steps that are taken when the model is told and stays with an answer that the page knows better.
function odd({ heard, not_meant, found, wish, tell, steps }, { controls, site, notes, before }, stays) {
  const asksMe = /\b(did|have|had|do|was|were|am|are) (i|we)\b/i.test(heard);
  const aboutThis = () => site.names().some((name) => !/^(home|back|next|help|menu|start|more|close)$/i.test(name) && wordsOf(name).length && ` ${wordsOf(heard).join(' ')} `.includes(` ${wordsOf(name).join(' ')} `));
  if (/[?\uff1f]/.test(heard) && !tell && !steps.length && none(wish) === '' && (!none(not_meant) || (asksMe && (plain(not_meant) !== plain(heard) || aboutThis())))) {
    if (!none(not_meant) || (!/\byour?s?\b/i.test(heard) && site.names().some((name) => wordsOf(name).length && new RegExp(`(?<![\\p{L}\\p{N}])${name.replace(/[^\p{L}\p{N}]+/gu, '[^\\p{L}\\p{N}]+')}[^\\p{L}\\p{N}]+(?:did|have|had|do|was|were|am|are) (?:i|we)\\b`, 'iu').test(heard)))) stays.tell = heard;
    return 'The user asks something. If it is you who is asked, “tell” is true and “wish” says what the user wants to know';
  }
  // “Line two, the day for the studio.” and “The earliest time they have.” ask for nothing. They say what is to be written or chosen.
  const asks = mayAsk(heard) || /\b(say|read|show|check|look|remember|recall)\b/i.test(heard);
  const names = controls.filter(({ value }) => value !== null).map(({ name }) => plain(name));
  const others = site.others(controls[0].page).flatMap((page) => page.controls), began = beganWith(heard, controls, others);
  // “The latest slot in the morning.” is for the only list of times.
  const times = only([...controls, ...others].filter(({ value, options }) => value === 'Choose' && options?.length > 2 && options.slice(1).every((option) => /^\d{1,2}(:\d\d)? ?([ap]\.?m\.?)?$/i.test(option.trim()))));
  const slot = times && /^[^\p{L}\p{N}]*(?:(?:and|so|um|uh|well|then|the|at)[^\p{L}\p{N}]+)*(?:earliest|latest|first|last|next)\b.*\b(?:slot|appointment|opening|available|possible|free)\b/iu.test(heard) && !/\b(?:has|had|was|were)\b/i.test(heard) && ![...controls, ...others].some(({ name, value }) => value !== null && !name.includes(',') && name !== times.name && !/^(?:morning|noon|evening|night)$/i.test(name) && ` ${wordsOf(heard).join(' ')} `.includes(` ${wordsOf(name).join(' ')} `)) ? { control: times, rest: heard.replace(/[^\p{L}\p{N}]+$/u, '').trim() } : undefined;
  if (tell && heard.trim() && !asks && !steps.length && (slot || began || names.some((name) => name && plain(inDigits(heard)).includes(name)))) {
    const about = began ?? slot;
    if (about) {
      const { control: field, rest } = about;
      stays.tell = '';
      stays.steps = [lookedUp(field, rest)];
    }
    return 'The user has not asked a question. If these words say what is to be written into a field or chosen from a list, do that';
  }
  // “In the office line, which teacher we have reserved” is no question, and “Morning, the vet for Wednesday” is not for another page.
  const elsewhere = began && steps.length > 0 && steps.every(({ on, text }) => typeof text === 'string' && plain(on) !== plain(began.control.page) && !` ${wordsOf(heard).join(' ')} `.includes(` ${wordsOf(on).join(' ')} `));
  const first = !/[?\uff1f]/.test(heard) && ((tell && !steps.length && (began?.placed || controls.includes(began?.control))) || elsewhere) && began;
  if (first && !DIRECT.test(first.rest[0].toLowerCase() + first.rest.slice(1)) && (first.placed || !/^what[’']s\b/i.test(first.rest)) && DESCRIBES.test(first.rest)) {
    if (first.placed || (elsewhere && (/^(?:wh|how)/i.test(first.rest) || (site.others(first.control.page).concat({ controls }).flatMap((one) => one.controls).some(({ name, value, page }) => value !== null && page !== first.control.page && !name.includes(',') && ` ${wordsOf(first.rest).join(' ')} `.includes(` ${wordsOf(name).join(' ')} `) && !steps.some((step) => step.name === name)) && !/\b(?:is|are|was|were|has|have|had|needs?|goes|gets?|wants?|should|must|can|will|to|please)\b|[’']s now\b/i.test(first.rest))))) Object.assign(stays, { tell: '', steps: [lookedUp(first.control, first.rest)] });
    return `“${first.control.name}” is a field on “${first.control.page}”. If the user says what belongs into it, write that there`;
  }
  const its = (on) => (plain(on) === plain(controls[0].page) ? controls : (site.others(controls[0].page).find(({ title }) => title === on)?.controls ?? []));
  const fields = steps.filter(({ text, find: described }) => typeof text === 'string' && !described).map((step) => ({ ...step, control: its(step.on).find(({ name, value }) => name === step.name && value !== null) }));
  const now = ({ control }) => (control.value === 'Choose' ? '' : control.value);
  if (fields.length && fields.length === steps.length && (AGAIN.test(heard) || !none(not_meant) || fields.some(({ text }) => text.trim())) && fields.every((one) => one.control && (plain(one.on) === plain(controls[0].page) || AGAIN.test(heard)) && now(one).trim() === one.text.trim())) {
    const [{ name, on, text }] = fields;
    return `Nothing would change: ${text ? `“${text}” is in ${name} on “${on}” already` : `${name} on “${on}” is empty already`}. If the user wants back what was there before, look for it in what has happened. If the user wants something else, do that`;
  }
  // “Thirty, no, twenty.” is twenty.
  const taken = none(not_meant) && wordsOf(not_meant).length <= 3 && plain(heard).endsWith(plain(not_meant)) && plain(heard) !== plain(not_meant) && /(^|[^\p{L}])(no|sorry|wait|rather|actually|i mean|make that)[^\p{L}\p{N}]*$/iu.test(heard.replace(/[^\p{L}\p{N}]+$/u, '').slice(0, -not_meant.replace(/[^\p{L}\p{N}]+$/u, '').length)) && fields.some(({ text }) => text);
  // “25 headphones, or, no, let’s not.” The model has marked it as not meant and writes it down all the same.
  const inside = (text, whole) => ` ${wordsOf(inDigits(whole)).join(' ')} `.includes(` ${wordsOf(inDigits(text)).join(' ')} `);
  if (none(not_meant) && fields.length && fields.length === steps.length && !taken && fields.every(({ name, on, text }) => text.trim() && inside(text, not_meant) && !inside(text, heard.replace(not_meant, ' ')) && ![name.split(',')[0], on].some((one) => inside(one, heard.replace(not_meant, ' ')) && !inside(one, not_meant)))) {
    return `“${fields[0].text}” is only in what you have marked as not meant. If the user has taken it back, write “nothing” as the wish and leave “steps” out. If it is meant after all, leave “not_meant” out`;
  }
  // “Evening” is not what belongs into the field “Evening”.
  const itself = fields.find(({ name, text, control }) => control && !control.options && !name.includes(',') && plain(text) && plain(text) === plain(name));
  if (itself) {
    if (began?.control === itself.control && !DIRECT.test(began.rest[0].toLowerCase() + began.rest.slice(1)) && DESCRIBES.test(began.rest)) stays.steps = steps.map((step) => (step.name === itself.name && step.on === itself.on ? lookedUp(began.control, began.rest) : step));
    return `“${itself.text}” is the name of the field on “${itself.on}”. Write into it what the user says for it`;
  }
  // “The same for the maps” is not the number that stands beside the maps.
  const beside = none(found) && /\b(same|too|also|as well|ditto)\b/i.test(heard) && fields.find(({ name, on, text }) => {
    if (!name.includes(',') || !text || wordsOf(inDigits(heard)).includes(plain(text)) || plain(on) !== plain(controls[0].page)) return false;
    const cells = (site.text ?? '').split('\n').map((line) => line.split('; ').map((cell) => plain(cell.split(': ').at(-1))));
    return cells.some((row) => row.includes(plain(name.split(',')[0])) && row.includes(plain(text)));
  });
  // “Many” for a column that holds numbers was “ninety”.
  const isNumber = (text) => /^\d+([.,]\d+)?$/.test(String(text ?? '').trim());
  const column = (name) => (name.includes(',') ? plain(name.split(',').at(-1)) : plain(name));
  const past = [...(notes ?? []), before].flatMap((one) => one?.done ?? []).map((one) => /^write “([^”]*)” into ([^”]*?) on “/.exec(one)).filter(Boolean);
  const word = fields.find(({ name, on, text, control }) => {
    if (!name.includes(',') || !text.trim() || /\p{N}/u.test(text) || !control || control.options) return false;
    const held = [...its(on).filter((one) => typeof one.value === 'string' && column(one.name) === column(name)).map(({ value }) => value), ...past.filter(([, , into]) => column(into) === column(name)).map(([, wrote]) => wrote)].filter((one) => one.trim());
    return held.length > 0 && held.every(isNumber);
  });
  // Nobody writes “few” into a form.
  const vague = fields.find(({ name, text, control }) => {
    const [, vagueWord, noun] = /^(few|many|some|several|lots|any)(?: (\p{L}+))?$/iu.exec(text.trim().replace(/^a /i, '').replace(/ of$/i, '')) ?? [];
    return vagueWord && (!noun || plain(name).includes(plain(noun))) && !control?.options;
  });
  const listen = (step) => (stays.steps = steps.map((one) => (one.name === step.name && one.on === step.on ? { ...one, sounds: true } : one)));
  const counts = (step) => isNumber(step.control?.value) || step === word || new RegExp(`(?:few|many) (?:${[step.name, step.name.split(',')[0]].map((one) => one.replace(/[^\p{L}\p{N} ]/gu, '.')).join('|')})(?![\\p{L}\\p{N}])`, 'iu').test(heard);
  const heardWrong = [vague, word].find((step) => step && /^(few|many)\b/i.test(step.text) && counts(step));
  if (heardWrong) listen(heardWrong);
  if (vague) return `“${vague.text}” says no number. It may be misheard. Listen once more to whether a number was said, such as “three” for “few” or “ninety” for “many”`;
  if (word) return `“${word.text}” is no number, but only numbers stand in ${word.name.split(',').at(-1).trim()}. It may be misheard. Listen once more to how the number sounds, such as “ninety” for “many”`;
  // “Duck, no, turkey.” is turkey, also when nothing was marked as taken back.
  const said = inDigits(heard.replace(/\bno one\b/gi, 'nobody')).replace(/[^\p{L}\p{N}]+$/u, '');
  const [, later] = /[^\p{L}\p{N}](?:no|sorry|rather|i mean)[^\p{L}\p{N}]+((?:[\p{L}\p{N}.’'-]+ ?){1,3})$/iu.exec(said) ?? [];
  // A number counts only as a whole word: 5 is not in 15.
  const where = (text) => (isNumber(text) ? ` ${wordsOf(said.slice(0, -later.length)).join(' ')} `.lastIndexOf(` ${wordsOf(text).join(' ')} `) : plain(said.slice(0, -later.length)).includes(plain(text)) ? said.toLowerCase().lastIndexOf(wordsOf(text)[0]) : -1);
  const [older] = !later ? [] : fields.filter(({ text }) => text && !plain(later).includes(plain(text)) && where(text) >= 0).sort((a, b) => where(b.text) - where(a.text));
  // The list has the last version already.
  const has = fields.map(({ text, name }) => wordsOf(inDigits(`${text} ${name}`))).flat();
  const taking = later && wordsOf(later).filter((one) => /\p{N}|\p{L}{3}/u.test(one)).every((one) => has.includes(one));
  // What was corrected is what was said last: in “three guests at nine, no, ten” that is the time.
  const said2 = later ? inDigits(said.slice(0, -later.length)).replace(/[^\p{L}\p{N}]+(?:no|sorry|rather|i mean)[^\p{L}\p{N}]*$/iu, '') : inDigits(heard);
  const isLast = (step) => (isNumber(step.text) ? /\p{N}+(?:[.,:]\p{N}+)*(?!.*\p{N})/u.exec(said2)?.[0] === step.text : ` ${wordsOf(said2).join(' ')} `.includes(` ${wordsOf(step.text).join(' ')} `));
  const corrects = (step, by) => {
    const change = (more) => (stays.steps = steps.map((one) => (one.name === step.name && one.on === step.on ? { ...one, ...more } : one)));
    const entry = step.control?.options ? optionOf(step.control.options, by) : isNumber(by) && isNumber(step.text) ? by : '';
    if (entry) change({ text: entry, does: step.does.replace(`“${step.text}”`, () => `“${entry}”`) });
    else if (!step.control?.options && /^\p{L}+$/u.test(step.text) && /^\p{L}+$/u.test(by)) change({ either: [step.text, /^\p{Lu}/u.test(step.text) ? by[0].toUpperCase() + by.slice(1) : by] });
  };
  if (older && !taking && isLast(older)) corrects(older, later.trim());
  else if (!older && taken && fields.length === 1 && isNumber(inDigits(none(not_meant)).replace(/[^\p{L}\p{N}]+$/u, ''))) corrects(fields[0], inDigits(none(not_meant)).replace(/[^\p{L}\p{N}]+$/u, ''));
  if (older && !taking) return `The user said “${later.trim()}” after “no”. If that is a correction, the last version counts and “${older.text}” is not meant`;
  if (taken) return `“${not_meant}” is what the user said last, after a correction. The last version counts, and what was said before it is not meant`;
  const last = beside && [...(notes ?? []), before].flatMap((one) => one?.done ?? []).findLast((one) => one.startsWith('write') && one.includes(`, ${beside.name.split(',').at(-1).trim()} on “`) && !one.includes(`into ${beside.name} on “`));
  // If the model stays with its answer, the page takes what was done just before, unless the user has named the column beside it.
  const [, before1] = /^write “([^”]*)”/.exec(last ?? '') ?? [];
  const cell = beside && (site.text ?? '').split('\n').find((line) => plain(line.split('; ')[0].split(': ').at(-1)) === plain(beside.name.split(',')[0]))?.split('; ').map((one) => one.split(': ')).find(([, value]) => plain(value ?? '') === plain(beside.text));
  const named = cell && wordsOf(cell[0]).some((word) => wordsOf(heard).includes(word));
  if (before1 && !named && /\b(same|ditto)\b/i.test(heard)) stays.steps = steps.map((step) => (step.name === beside.name && step.on === beside.on ? { ...step, text: before1, does: step.does.replace(`“${beside.text}”`, `“${before1}”`) } : step));
  if (beside) return `“${beside.text}” only stands beside “${beside.name.split(',')[0]}” on the page. “The same” is what was done just before for something else${last ? `: ${last}. Take the value from there` : ', so take the value from there'}`;
  const pages = new Set(steps.map(({ on }) => on).filter(Boolean));
  const words = ` ${wordsOf(wish).join(' ')} `;
  const missing = !tell && steps.every(({ text }) => text !== null) && [...pages].flatMap((on) => its(on)).find(({ name, value }) => value !== null && !name.includes(',') && wordsOf(name).length && words.includes(` ${wordsOf(name).join(' ')} to `) && !steps.some((step) => step.name === name));
  if (missing) {
    // “The time to the same as last time” can be looked up, also when the model lists no step for it again.
    const phrase = new RegExp(`\\b${missing.name.replace(/[^\p{L}\p{N} ]/gu, '.')} to (.+?)(?:, | and |[.]?$)`, 'iu').exec(wish)?.[1];
    if (phrase && /^(the |his |her |their )?same\b/i.test(phrase)) stays.steps = [...steps, { on: missing.page, name: missing.name, text: phrase, wish: `the ${missing.name}: ${phrase}`, find: true, options: missing.options?.filter((option) => option !== 'Choose') ?? null, does: `write “${phrase}” into ${missing.name} on “${missing.page}”` }];
  }
  const wrote = !tell && !missing && steps.length > 0 && steps.every(({ text, find: described }) => typeof text === 'string' && !described) && [...pages].flatMap((on) => its(on)).find(({ name, options }) => {
    const value = options && !name.includes(',') && !steps.some((step) => step.name === name) && new RegExp(`(?:^|, )${name.replace(/[^\p{L}\p{N} ]/gu, '.')}: ([^,;]+)`, 'iu').exec(none(found))?.[1];
    return value && options.includes(value.trim()) && wish.includes(value.trim()) && !steps.some(({ text }) => plain(text).includes(plain(value)));
  });
  if (wrote) {
    const value = new RegExp(`(?:^|, )${wrote.name.replace(/[^\p{L}\p{N} ]/gu, '.')}: ([^,;]+)`, 'iu').exec(none(found))?.[1].trim();
    if (value && wrote.value !== value) {
      stays.steps = [...steps, { on: wrote.page, name: wrote.name, text: value, options: wrote.options, does: `write “${value}” into ${wrote.name} on “${wrote.page}”` }];
      return `The wish says something about “${wrote.name}”, but no step like {"on": "${wrote.page}", "choose": …, "from": "${wrote.name}"}. List it too, or leave it out of the wish`;
    }
  }
  if (missing?.options && !stays.steps) {
    const value = missing.options.find((option) => option !== 'Choose' && new RegExp(`\\b${missing.name.replace(/[^\p{L}\p{N} ]/gu, '.')} to “?${option.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}(?![\\p{L}\\p{N}]|[:.]\\p{N})`, 'iu').test(wish) && !steps.some(({ text }) => plain(text) === plain(option)));
    if (value) stays.steps = [...steps, { on: missing.page, name: missing.name, text: value, options: missing.options, does: `write “${value}” into ${missing.name} on “${missing.page}”` }];
  }
  if (missing) return `The wish says something about “${missing.name}”, but no step like {"on": "${missing.page}", "${missing.options ? 'choose' : 'write'}": …, "${missing.options ? 'from' : 'into'}": "${missing.name}"}. List it too, or leave it out of the wish`;
  return '';
}

// “Lucky, Food: Rice”, although nobody has said or seen what Lucky eats.
// Whom a first or last name means, if it is only one of them.
const named = (words, names) => only(names.filter((name) => wordsOf(name).length > 1 && wordsOf(words).length === 1 && wordsOf(name).includes(wordsOf(words)[0])));
// A field that holds something else can not be where the value was found: “Scissors, need: 13” while nothing stands there.
function notFromHere(found, heard, steps, { controls, notes, before }) {
  const [, where, value] = /^(.+): ([^:;]+)$/.exec(none(found)) ?? [];
  if (!where || plain(inDigits(heard)).includes(plain(value)) || !steps.some(({ text }) => typeof text === 'string' && plain(text) === plain(value))) return '';
  const field = only(controls.filter(({ name, value: now, options }) => now !== null && !options && wordsOf(name).length > 1 && ` ${wordsOf(where).join(' ')}`.endsWith(` ${wordsOf(name).join(' ')}`)));
  if (!field || plain(field.value) === plain(value) || remembered({ notes, before }).includes(`“${value}” into ${field.name}`)) return '';
  return `${field.value ? `“${field.value}” stands` : 'nothing stands'} in “${field.name}” now, so ${value} was not found there. Write into “found” where the value that the user means stands${mayAsk(heard) ? '. If the user only asks something, write nothing into a field and put “tell” on the list' : ''}`;
}

// What is said about somebody whose page nobody has looked at yet was made up, unless it stands somewhere else. That page has to be looked at first.
const UNKNOWN = /\b(?:not mentioned|unknown|not known|do(?:es)? not know|don[’']t know)\b/i;
function notRead({ found: facts, words = '', value }, { controls, site, text, notes, before, heard = '', step }, unseen) {
  const found = typeof facts === 'string' ? facts : '';
  const names = unseen.filter((name) => wordsOf(name).length);
  const seen = site.names().filter((name) => wordsOf(name).length > 1 && !unseen.includes(name));
  const about = (part) => names.find((name) => ` ${wordsOf(part).join(' ')} `.includes(` ${wordsOf(name).join(' ')} `)) ?? names.find((name) => (part.match(/\p{Lu}[\p{L}\p{N}]+/gu) ?? []).some((word) => name.includes(word) && !/^(the|what|which|who|when|where|how|and|for|out|about)$/i.test(word) && named(word, site.names()) === name));
  // “The same food as the cat in ward 4” is not “Shadow”.
  const shared = step && site.others(step.on).concat({ title: controls[0].page, controls }).some(({ title, controls: its }) => plain(title) !== plain(step.on) && its.some(({ name, value: now }) => now !== null && plain(name) === plain(step.name)));
  const who = value && shared && !step.options?.includes(value) && !plain(found).includes(plain(`${step.name}${value}`)) && !/\b(?:who|whoever|name)\b/i.test(`${step.text} ${heard}`) && names.find((name) => plain(name) === plain(value) && plain(name) !== plain(step.on));
  if (who) return who;
  // What was done stands in the conversation, on no other page.
  if (/\b(?:did|have|has|had) (?:i|we|you)\b/i.test(heard)) return undefined;
  const lines = `${text ?? ''}\n${remembered({ notes, before })}\n${heard}`.split('\n').map((line) => ` ${wordsOf(line).join(' ')} `);
  // On a page with cards the name stands a few lines above the value.
  const above = (at) => { for (let i = at; i >= Math.max(at - 5, 0); i -= 1) { const one = site.names().find((name) => wordsOf(name).length > 1 && lines[i].includes(` ${wordsOf(name).join(' ')} `)); if (one) return one; } return undefined; };
  const told = (said, name) => lines.some((line, at) => line.includes(` ${wordsOf(said).join(' ')} `) && above(at) === name) || /^\d{3,}$/.test(plain(said)) && lines.some((line) => plain(inDigits(line)).includes(plain(said)) && wordsOf(name).some((word) => line.includes(` ${word} `)));
  const fields = [{ controls }, ...site.others(controls[0].page)].flatMap(({ controls: its }) => its).filter(({ name, value: now }) => now !== null && !name.includes(',')).map(({ name }) => ` ${wordsOf(name).join(' ')} `);
  const asked = (part) => fields.some((name) => ` ${wordsOf(part).join(' ')} `.includes(name));
  for (const part of found.split(/;|\. |\n/)) {
    const name = about(part), said = part.split(':').at(-1).trim();
    if (!name || !part.includes(':') || !said || told(said, name) || seen.some((one) => plain(part).startsWith(plain(one)))) continue;
    if (UNKNOWN.test(said) || /^empty$/i.test(said)) {
      if (asked(part)) return name;
    } else if (asked(part) && !lines.some((line) => line.includes(` ${wordsOf(said).join(' ')} `) && wordsOf(name).some((word) => line.includes(` ${word} `)))) return name;
  }
  return UNKNOWN.test(`${found} ${words}`) && asked(`${heard} ${found}`) ? about(heard) : undefined;
}

function guessed(found, heard, { controls, site, notes, before }) {
  // “Animals, Ward: 3, Dog: Lucky” has more than one thing that has to fit.
  const [, where, what, value] = /^([^,:;]+), ([^:;]+): (\d+:\d\d ?\w*|[^:;]+)$/.exec(none(found)) ?? /^([^,:;]+), ([^;]+, [^:;,]+): ([^:;]+)$/.exec(none(found)) ?? [];
  if (/, (?:count|number|total|how many)$/i.test(what ?? '')) return null;
  const page = where && (site.names().find((name) => plain(name) === plain(where)) ?? named(where, site.names()));
  if (!page || plain(page) === plain(controls[0].page) || (what.includes(':') && site.names().some((name) => wordsOf(name).length > 1 && plain(what).includes(plain(name))))) return null;
  const raw = `${remembered({ notes, before })}\n${heard}\n${site.text ?? ''}`.split('\n');
  if (plain(value).length > 2 && (/\d/.test(value) ? plain(inDigits(heard)).includes(plain(value)) : ` ${wordsOf(heard).join(' ')} `.includes(` ${wordsOf(value).join(' ')} `))) return null;
  const fit = [...what.matchAll(/: ([^,:]+)/g)].map(([, one]) => plain(one));
  const lines = raw.map((line) => plain(line.replaceAll(':00', '')));
  const row = what.includes(',') ? plain(what.split(',')[0]) : '';
  return lines.some((line, index) => line.includes(plain(value)) && fit.every((one) => line.includes(one)) && (line.includes(plain(where)) || (row.length > 2 && line.includes(row) && ` ${wordsOf(raw[index]).join(' ')} `.includes(` ${wordsOf(value).join(' ')} `)))) ? null : { where: page, what: `${where}, ${what}`, value };
}

// “The thing we have the fewest of” is compared by the page's own sorted rows and not in passing.
const RANKED = /\b(fewest|least|most|lowest|highest|smallest|biggest|largest|oldest|youngest|newest|earliest|latest|cheapest|longest|shortest|nearest|closest|emptiest|fullest)\b/i;
function ranked(heard, steps) {
  const at = RANKED.exec(heard)?.index;
  const fields = steps.filter(({ text, find: described }) => typeof text === 'string' && text && !described);
  if (at === undefined || /\bat (the )?(least|most|latest|earliest)\b/i.test(heard)) return null;
  // “Into the lowest line” says where, not what.
  if (/\b(into|onto|on) (the |my |our |her |his |their )?$|(?<!\b(put|write|enter|fill) )\bin (the )?$/i.test(heard.slice(0, at))) return null;
  const guess = only(fields.filter(({ text }) => !plain(heard).includes(plain(text)) && !plain(inDigits(heard)).includes(plain(text))));
  if (!guess) return null;
  const from = Math.max(...[...heard.slice(0, at).matchAll(/[,.;:?!]|\b(put|write|enter|take|choose|pick|set|note|down|is|be|to|into|in|get)\b/gi)].map((one) => one.index + one[0].length), 0);
  const to = /[.;?!]|, /.exec(heard.slice(at));
  return { what: heard.slice(from, to ? at + to.index : undefined).trim(), value: guess.text };
}

function read(text, about) {
  const { controls, site, done, refused, opened, notes = [], before, goesOn } = about;
  const { heard, not_meant, found, wish, tell, steps: listed = [], then, also_fits } = JSON.parse(text.replace(/<\/?tool_call>/g, ''));
  if (typeof heard !== 'string' || typeof wish !== 'string' || !Array.isArray(listed)) throw new Error('“heard”, “wish” or “steps” is missing');
  if (KEEP.test(wish) && !tell) return { heard, not_meant: '', wish: 'nothing', tell: '', steps: [], then: '', follow: '', others: [], ending: '', kept: wish };
  const givenUp = GIVEN_UP.test(wish);
  const named = givenUp && refused ? [] : listed;
  if (givenUp && named.length && !refused) throw new Error('The wish says that the user has decided against it. If that is so, leave “steps” out. If the user still wants it, write only that into the wish');
  if (givenUp && !tell) return { heard, not_meant: '', wish: 'nothing', tell: '', steps: [], then: '', follow: '', others: [], ending: '', kept: wish };
  // Nothing is left to do, says the model, but the step before could not be done. The user hears it.
  const [, notThere] = (!listed.length && done.length && (/^(“[^”]*”) (?:can not be changed|is not (?:on|in))/.exec(refused) ?? /\((“[^”]*”) is not (?:on|in) /.exec(about.then ?? ''))) || [];
  const { page } = controls[0];
  // A page that is open already needs no step, if something else comes after it or came before it.
  const here = named[0]?.open !== undefined && plain(site.titleOf(named[0].open, page)) === plain(page);
  const needed = here && (named.length > 1 || done.length) ? named.slice(1) : named;
  // What is left to do on a page that is open, without a step for it, can only be told.
  const told = tell || Boolean(here && !needed.length && !opened && none(then));
  let moved = false;
  const stepOf = ({ open, on: place, write, into, choose, from, press }) => {
    let on = place === undefined ? page : site.titleOf(place, page);
    if (open !== undefined) {
      // The model has been told that this is no page, and stays with it. The user wants this one, so it is chosen where it stands.
      const list = refused?.includes(`“${open}” is no page`) && only(listsWith(open, site, controls));
      if (list && ['', 'Choose'].includes(list.value)) return stepOf({ on: list.page, choose: open, from: list.name });
      const known = openable(open, site, controls);
      return { open: known, does: `open “${known}”` };
    }
    // The model has been told that the field is not there. If only one page has it, that page is meant.
    const wanted = into ?? from;
    if (wanted !== undefined && refused?.includes(`“${wanted}” can not be changed on the page “${on}”`) && !` ${wordsOf(heard).join(' ')} `.includes(` ${wordsOf(on).join(' ')} `)) {
      const all = [{ title: page, controls }, ...site.others(page)].filter(({ title }) => plain(title) !== plain(on));
      const has = only(all.flatMap(({ title, controls: its }) => its.filter(({ name, value }) => value !== null && plain(name) === plain(wanted)).map((one) => ({ ...one, title }))));
      if (has && ['', 'Choose'].includes(has.value)) [on, moved] = [has.title, true];
    }
    const where = ` on “${on}”`;
    // What is on the page that is open can be checked now. A name that is not there may be on a page that has not been seen yet.
    const its = plain(on) === plain(page) ? controls : site.others(page).find(({ title }) => title === on)?.controls;
    if (press !== undefined) {
      const button = its && find(its, press, ({ value }) => value === null);
      if (its && !button) throw new Error(`“${press}” is not on the page “${on}”`);
      if (button?.harmless) return { open: button.name, does: `open “${button.name}”` };
      const name = button?.name ?? press;
      return { on, name, text: null, big: [name], does: `press “${name}”${where}` };
    }
    const field = into ?? from;
    const control = its && find(its, field, ({ value }) => value !== null);
    // “Evening, whoever comes on Saturday”: “Evening” can be chosen somewhere else, but on this page it is a field.
    const itself = its && !control && choose !== undefined && its.find(({ name, value, options }) => value !== null && !options && plain(name) === plain(choose));
    const forIt = itself && refused && plain(on) === plain(page) && beganWith(heard, controls);
    if (forIt && forIt.control === itself && DESCRIBES.test(forIt.rest)) return lookedUp(itself, forIt.rest);
    if (itself) throw new Error(`“${field}” can not be changed on the page “${on}”. “${itself.name}” is a field there: write into it what the user says for it`);
    if (its && !control) throw new Error(`“${field}” can not be changed on the page “${on}”. ${instead(field, fieldsOf(its))}`);
    // “2 guests” for the field “Guests” is 2, but “12 Main” for “Main address” is not 12.
    const counted = /^(\d+) (\p{L}{3,})$/u.exec(/^one /i.test(write) ? '' : inDigits(write ?? ''));
    let entry = counted && plain(wordsOf(control?.name ?? field).at(-1)).replace(/s$/, '') === plain(counted[2]).replace(/s$/, '') ? counted[1] : String(choose ?? write ?? '');
    // “which day it is” or “the vet for Friday” instead of the day or the name. The loop looks it up. The user may also want these very words.
    // What Julia Porter has a field for is hers. Her birthday may be a note.
    const owned = [...controls, ...site.others(page).flatMap((one) => one.controls)].some(({ name, value }) => value !== null && plain(name) === plain(wordsOf(entry).at(-1))) && site.names().some((one) => wordsOf(one).length > 1 && new RegExp(`^${one.replace(/[^\p{L}\p{N}]+/gu, '[^\\p{L}\\p{N}]+')}[’']s \\p{L}+$`, 'iu').test(entry.trim()));
    if ((owned || DESCRIBES.test(entry)) && !(control?.options && optionOf(control.options, entry))) {
      const name = control?.name ?? field;
      return { on, name, text: entry, find: true, options: control?.options?.filter((option) => option !== 'Choose') ?? null, does: `write “${entry}” into ${name}${where}` };
    }
    if (control?.options && plain(entry)) {
      entry = optionOf(control.options, entry) ?? (refused?.includes(`“${choose ?? write}” is not in the list “${control.name}”`) ? soundsLike(control.options.filter((option) => option !== 'Choose'), entry) : undefined);
      if (!entry) throw new Error(`“${choose ?? write}” is not in the list “${control.name}”. If it was misheard, listen once more and take what it is in the list: ${control.options.join(', ')}. If the user means none of them, leave this step out`);
    }
    const name = control?.name ?? field, meant = String(choose ?? write ?? '');
    return { on, name, text: entry, ...(control?.options && { options: control.options }), ...(entry !== meant && { meant }), does: `${entry ? `write “${entry}” into ${name}` : `empty ${name}`}${where}` };
  };
  let steps = [], dropped = '', rest = false, answers = false;
  const failed = [];
  for (const one of needed) {
    try {
      steps.push(stepOf(one));
    } catch (error) {
      dropped ||= error.message;
      // What comes after a page that is opened first may only make sense there. The list is asked for again when it is open.
      rest = !opened && !failed.length && Boolean(steps.at(-1)?.open);
      if (rest) break;
      if (!refused) throw error;
      failed.push(one.choose ?? one.write ?? one.press ?? one.open ?? '');
    }
  }
  if (failed.length) {
    // It was asked for again in vain. What can be done is done, and the user hears what is missing. Nothing is sent then.
    steps = steps.filter(({ big }) => !big);
    answers = !steps.length && !tell && /[?\uff1f]/.test(heard) && !/\b(can|could|would|will) you\b/i.test(heard);
    if (!steps.length && !tell && !answers) throw new Error(dropped);
  }
  // Where a field was taken from another page, a button may belong to the wrong form.
  const unsure = moved ? steps.filter(({ big }) => big).flatMap(({ big }) => big) : [];
  if (unsure.length) steps = steps.filter(({ big }) => !big);
  // A wish without a step may be one that was not carried through. It is asked for once more.
  if (!steps.length && !told && !answers && none(wish) && !done.length && !refused) {
    throw new Error(`you have listed no step for “${wish}”. If nothing is to be done, write “nothing” as the wish. If the user has to say more first, leave “steps” out again`);
  }
  // A page that was opened changes nothing. After anything else the list has only what is left.
  // What stands on a page that is not open can be known only from the conversation. A value that is not there was guessed, so it is looked up.
  const guess = guessed(found, heard, { controls, site, notes, before }) ?? ranked(heard, steps);
  const same = steps.filter((step) => guess && typeof step.text === 'string' && !step.find && plain(step.text) === plain(guess.value));
  const from = same.find(({ name }) => plain(guess.what).endsWith(plain(name))) ?? same[0];
  if (guess) steps = steps.map((step) => (step === from ? { ...step, text: guess.what, wish: guess.what, does: step.does.replace(`“${step.text}”`, `“${guess.what}”`), ...(guess.where && { where: guess.where }), find: true, options: step.options?.filter((option) => option !== 'Choose') ?? null } : step));
  const wants = /^(?:see|check|look at|find|read) (?:the |his |her |their )?(.+?) of (.+?)\.?$/i.exec(none(wish));
  const inside = !told && steps.length === 1 && steps[0].open && wants && plain(site.titleOf(wants[2], page)) === plain(site.titleOf(steps[0].open, page)) && new RegExp(`\\b(?:which|what|whose|when|where|how)\\b(?:[^\\p{L}\\p{N}.!?]+[\\p{L}\\p{N}]+){0,2}?[^\\p{L}\\p{N}.!?]+${wordsOf(wants[1]).at(-1)}\\b`, 'iu').test(heard) && !/\b(?:pages?|records?|profiles?|details|data|entry|entries|list|overview|all|everybody|everyone)\b/i.test(wants[1]);
  const settled = guess ? wish.replace(new RegExp(`(?<![\\p{L}\\p{N}:.])${guess.value.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}(?![\\p{L}\\p{N}]|[:.]\\p{N})`, 'gu'), () => guess.what) : wish;
  const stays = {};
  const isOdd = !opened && done.every((one) => one.startsWith('open ')) && odd({ heard, not_meant, found, wish, tell, steps }, { controls, site, notes, before }, stays);
  // “Open the board. The code goes on the night line.” The board is open now, and the model has listed nothing for “Night”.
  const leftOut =
    opened && !told && !mayAsk(heard) && done.every((one) => one.startsWith('open ')) && steps.every(({ open }) => open && plain(open) === plain(opened)) &&
    controls.find(({ name, value }) => value !== null && !name.includes(',') && plain(name).length > 2 && !plain(opened).includes(plain(name)) && ` ${wordsOf(heard.replace(none(not_meant), ' ')).join(' ')} `.includes(` ${wordsOf(name).join(' ')} `));
  const wrong = !refused && (isOdd || notFromHere(found, heard, steps, { controls, notes, before }) || (leftOut && `“${opened}” is open already, and “${leftOut.name}” is a field on it. If the user says what belongs into it, write that there`));
  // “Duck” the second time is still the “duck” of the first one.
  const bare = (words) => words.replace(/“[^”]*”/g, '“”');
  const stayed = isOdd && bare(refused).startsWith(bare(isOdd));
  if (stayed && stays.steps) steps = stays.steps;
  const list = { heard, not_meant: not_meant ?? '', ...(found && { found }), wish: stayed && stays.tell ? `know the answer to “${heard}”` : settled, tell: stayed && stays.tell !== undefined ? stays.tell : told || answers || inside ? none(wish) || heard : '', steps, then: steps.length ? none(then) : '', follow: '', others: also_fits ?? [], ending: unsure.length ? `${quoted(unsure)} was not pressed. Please say that again.` : failed.length ? `I could not find ${quoted(failed)}. Please say that again.` : notThere ? `I could not find ${notThere}. Please say that again.` : '', ...(rest && { rest }), ...(dropped && { dropped }) };
  if (wrong) throw Object.assign(new Error(`${wrong}. If your answer was right all the same, give it again`), { list });
  // A sentence from before is sometimes written down again in the place of the new one that begins like it. For a big step the user is asked anyway.
  const long = wordsOf(heard).length > 2 || /\p{Script=Han}{4}/u.test(heard);
  if (!refused && !done.length && !goesOn && long && !steps.some(({ big }) => big) && [...notes, ...(before ? [before] : [])].some((one) => plain(one.heard) === plain(heard))) {
    throw Object.assign(new Error(`“${heard}” is what the user has said before. Listen to the new recording once more, and write down what is said there. If the user has said the same again, give the same answer again`), { list });
  }
  return list;
}

// “Open Miss Hale” was left for a page that had to be opened first. If the model finds nothing to do there after all, and she stands in a list and the user has said nothing else for this page, she is chosen.
function carryOn({ then, heard, wish, controls, site }) {
  const [, name] = /^(?:open|see|choose|pick|select|take) (?:the )?([^,;]+?)\.?$/iu.exec(then) ?? [];
  if (!name || wordsOf(name).length > 3 || site.names().some((one) => plain(one) === plain(name))) return null;
  const has = only(controls.filter(({ options }) => options).map((control) => ({ control, option: optionNamed(control.options, name) ?? (Object.values(TITLES).includes(wordsOf(name)[0]) ? soundsLike(control.options.filter((option) => option !== 'Choose'), name) : undefined) })).filter(({ option }) => option));
  if (!has || !['', 'Choose'].includes(has.control.value)) return null;
  const words = ` ${wordsOf(inDigits(heard)).join(' ')} `;
  if (/\p{N}/u.test(words) || controls.some(({ options, name: field, value }) => (value !== null && field !== has.control.name && words.includes(` ${wordsOf(field).join(' ')} `)) || options?.some((option) => option !== 'Choose' && option !== has.option && words.includes(` ${wordsOf(option).join(' ')} `)))) return null;
  const { control, option } = has;
  return { heard, not_meant: '', wish, tell: '', steps: [{ on: control.page, name: control.name, text: option, options: control.options, does: `write “${option}” into ${control.name} on “${control.page}”` }], then: '', follow: '', others: [], ending: '' };
}

const CAN = 'You can open the pages of this site, press their buttons, write into their text fields and choose from their lists.';
export const list = { question, read, carryOn, notRead, can: CAN };
