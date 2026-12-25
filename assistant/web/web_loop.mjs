// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import { errorOf } from './agent.mjs';
import { context as said, NOT_THE_USER, picture } from './list_question.mjs';

export { NOT_THE_USER, picture, said };
export { sessionUpdate } from './list.mjs';

// The loop of a task in which the page asks the model once which steps the user wants, and carries out only these.
//
// The task brings the question for the list: `question` builds it, `read` reads the answer or throws. Every step says in
// `does` what it does. A small step may be a guess, because the user sees it and can speak up. A step that can not be taken
// back is big: `big` names what it is about. The answer also says in `others` what the words of the user fit just as well.
// If a big step has others, the user is asked which one is meant. Only the user can confirm a big step, on the screen.
// A screen that also takes a spoken yes says so with `spokenYes`, and in `asksWith` what the form held when it asked. A list that has the step again is no yes yet: a smaller
// model also lists it after “No, not yet”. The model is asked for the yes alone, and without a clear one nothing is taken.
// `follow` names a text that has to be opened before the list can be made. The model is then asked once more.
// `then` says in words what is left for after the last step, when that step opens another page. The model is asked again only
// if there is something. A list without `then` is asked for again when something new can be used.
// Only a page that is open shows what can be done there. If the user has said more than its name, the model is asked once more when the page is open.
// `tell` is what the user wants to know. It is answered in words when the steps are done.
// `ending` is what the user has to know about the list when it is done.
//
// Every question to the model stands alone, so the page remembers: `notes` holds what the user said and what came of it.

const MOST_QUESTIONS = 5;
const MOST_NOTES = 100;
const NOTHING = /^nothing\.?$/i;
const NOT_UNDERSTOOD = 'Not finished: I could not find out what you want. Please say it again.';
const MORE_LEFT = 'I stopped here. Please say what is left to do.';
const NO_ANSWER = 'I could not find an answer. Please ask it again.';
export const HEARD = 'The exact words of the user.';
// The same call as a regular expression for `form`. Without it a smaller model forgets a closing bracket now and then.
// A name in a step stays free text: what is not on the page can belong to the next one, so `read` decides about it.
export const TEXT = '"([^"\\\\\\x00-\\x1f]|\\\\["\\\\/nt])*"';
export const listOf = (item) => `\\[(${item}(, ${item})*)?\\]`;

// What the model is told about the sentences before this one, and about what is already done for this one.
const cameOf = ({ done, doing, told }) =>
  (done.length ? ` The page did this: ${done.join('; ')}.` : '') +
  (doing && ` The page was about to ${doing}. That was not done.`) +
  (told && ` The page told the user: “${told}”`);
const justBefore = (before) =>
  before ? `Just before, the user said “${before.heard}”.${cameOf(before)} The user may correct that now, or want something new.\n` : '';
const earlier = (notes) =>
  notes.length
    ? 'What has happened in this conversation, oldest first. It is only there to look something up, do none of it again:\n' +
      `${notes.map((note, index) => `${index + 1}. The user said “${note.heard}”.${cameOf(note)}\n`).join('')}`
    : '';
export const remembered = ({ notes = [], before }) => earlier(notes) + justBefore(before);

// “Did I order any?” The model takes a list without it for one that may have gaps.
const NOTHING_ELSE = 'That is all that was done. What is not listed there and not shown on a page was not entered, changed or sent in this conversation.\n';
// What the answer needs is written down first, so that it is not made up. Only `answer` is told to the user.
// What it needs may be on a page that nobody has looked at yet. Then the page opens it and asks again.
const MOST_LOOKS = 2;
const oneOfThese = (names) => `(${names.map((one) => JSON.stringify(one).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`;
// Either the page to look on or the answer. A model that may write both also makes up an answer, and nobody looks.
const foundThen = (last, form, unseen) => `\\{"found": ${TEXT}, ${unseen.length ? `("look_on": ${oneOfThese(unseen)}|"${last}": ${form})` : `"${last}": ${form}`}\\}`;
const LOOK_ON = (last) =>
  `If what is needed is not there and may be on a page that has not been looked at yet, write the name of that page into “look_on” in the place of “${last}”. It will be opened, and you will be asked again. `;
const notSeen = (unseen) => (unseen.length ? `Not looked at yet: ${unseen.map((name) => `“${name}”`).join(', ')}.\n` : '');
const MISHEARD = 'What was written down of the words of the user may be misheard, such as “sea two” for “C2” or “the shelves” for “the A shelves”. Listen once more, and take what fits the page. ';
const answer = (can) => ({
  question: ({ screenshot, first, done, heard, wish, tell, before, notes, text, unseen = [] }) => ({
    instructions:
      'A user talks to you. You operate the screen that you see, and you hear what the user said. ' +
      `${can} ` +
      'Answer with one JSON object. Write into “found” what the answer needs: the names and values as they stand on the screen or in this conversation, ' +
      'and nothing else. Look on the page that is open and on the other pages. If you have to compare, count or choose, first write down every one that it is about, with its value, like “Atlas 4, Globe 6, Rhymes 2, Maps 9” for ' +
      '“Which book have we got fewest of?”, and only then decide. If two things have to fit, write down both for every one, like “Atlas A1 4, Maps A3 9” for “What have we got most of on the A shelves?”. ' +
      'If the user asks what or who else there is, or leaves some out, first go through all of them and write down every one that fits, like “A1 Atlas, A3 Maps, A4 Rhymes” for “What else is on the A shelves, apart from the atlas?”. ' +
      'It is empty if there is nothing to find. ' +
      (unseen.length ? LOOK_ON('answer') : '') +
      MISHEARD +
      'Then write into “answer” what you say to the user, in one or two plain sentences, in the language of the user. ' +
      'Name the value itself. If what the user wants to know is neither on the screen nor in this conversation, write that into “found”, like “Globe, price: not mentioned”, and say that you do not know it. Never make up a value, and never take something else for it. ' +
      'If the user asks whether something was done, changed, ordered, written or sent, look for it in what has happened in this conversation and in the fields. All that was done is listed there. ' +
      'If it is not there, it was not done, and the answer is no: say “No, the globe was not changed.” and not that you do not know it. ' +
      'If the user wants something done and you do not know which one or what exactly, ask for it. ' +
      'If it is something that you can not do, say that you can not do it. ' +
      'Never say that you have done more than what is done so far. ' +
      NOT_THE_USER,
    form: foundThen('answer', TEXT, unseen),
    before: [
      ...(first ? [picture(first)] : []),
      picture(screenshot()),
      said(
        `${first ? 'The first picture shows the screen before anything was done for this request, the second one shows it now.\n' : ''}` +
          `${text ? `What is written on the screen:\n${text}\n` : ''}${remembered({ notes, before })}${(notes?.length || before) && !(notes?.length >= MOST_NOTES) ? NOTHING_ELSE : ''}` +
          `${notSeen(unseen)}Done for this request so far: ${done.join('; ') || 'nothing'}.\n${heard ? `The user said “${heard}”. ` : ''}${tell ? `The user wants to know: ${tell}\n` : `The user wants: ${wish}\n`}`,
      ),
    ],
    // Enough to write down a long table.
    maxTokens: 600,
  }),
  read: (text, { heard = '', refused, site, controls = [] } = {}) => {
    // A server that does not hold the model to the form may send the words alone.
    const { found, answer: words, look_on: look } = text.trim().startsWith('{') ? JSON.parse(text) : { answer: text };
    if (look && !words?.trim()) return { look };
    if (!words?.trim()) throw new Error('“answer” is empty');
    // “Did I order any?” is known: all that was done is listed.
    const ours = () => [...(site?.names() ?? []), ...controls.map(({ name }) => name)].map((name) => name.split(',')[0].trim().toLowerCase()).some((name) => name.length > 2 && heard.toLowerCase().includes(name));
    if (!refused && /\b(?:did|have|had) (?:i|we)\b(?! (?:got|any|enough|a|the)\b)/i.test(heard) && /\bdo(?:es)? not know (?:if|whether)\b/i.test(words) && ours()) {
      throw new Error('all that the user has had done stands in this conversation and in the fields. If it is not there, it was not done, and the answer is no');
    }
    return { words: words.trim(), found };
  },
});

// Looks up what the user has only described, like “the vet for Friday”. As for an answer, what is found is written down first. It also shows whether there is anything to look up:
// “the vet comes on Friday” is what the note has to say.
const lookUp = {
  question: ({ step, heard, wish, screenshot, notes, before, text, unseen = [] }) => ({
    instructions:
      'A user talks to an assistant that works on a web site for them. Something is to be written into a field, and the user has only said which one it is, not the value itself. Find the value. ' +
      'Answer with one JSON object. Write into “found” everything on the page, on the other pages and in this conversation that it is about, with the names and values as they stand there. ' +
      'If two things have to fit, write down both for every one. If you have to compare, first write down every one with its value. ' +
      'Write into “value” only what belongs into the field: the name, the day, the number or the word itself. ' +
      (unseen.length ? LOOK_ON('value') : '') +
      MISHEARD +
      'If the words say something by themselves, such as “the globe is broken” or “the printer comes at four”, there is nothing to look up: leave “found” empty and write these words into “value”. ' +
      'If it can not be found, “value” is empty. Never make up a value.\n' +
      'Examples from a library, where Ana has the atlas and the globe is on shelf C2:\n' +
      '“who has the atlas” is {"found": "Atlas: Ana", "value": "Ana"}\n' +
      '“the shelf of the globe” is {"found": "Globe: shelf C2", "value": "C2"}\n' +
      '“the globe is broken” is {"found": "", "value": "the globe is broken"}\n' +
      '“our stock of globes” is {"found": "Globe: 6 left", "value": "6"}\n' +
      '“the book we have fewest of” is {"found": "Atlas 4, Globe 6, Rhymes 2, Maps 9", "value": "Rhymes"}\n' +
      (unseen.length ? '“whoever is back on Monday”, if only the page “Members” can say that and nobody has looked at it yet, is {"found": "", "look_on": "Members"}\n' : ''),
    form: foundThen('value', step.options ? oneOfThese(['', ...step.options]) : TEXT, unseen),
    before: [
      picture(screenshot()),
      said(
        `${text ? `What is written on the screen:\n${text}\n` : ''}${remembered({ notes, before })}` +
          `The user said “${heard}”. This is what the user wants: ${wish}\nTo find: what belongs into the field “${step.name}” on “${step.on}” for “${step.text}”.` +
          `${step.options ? ` It has to be one of ${step.options.join(', ')}.` : ''}\n${notSeen(unseen)}`,
      ),
    ],
    maxTokens: 400,
  }),
  read: (text, { step, refused }) => {
    const { found, value, look_on: look } = JSON.parse(text);
    if (look && !value?.trim()) return { look };
    const same = (one) => one.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (same(value) && same(value) === same(step.text)) {
      // Nothing on the site belongs to these words, or the model stays with them: they are the note itself.
      if (refused || !found.trim()) return { found, value: step.text };
      throw new Error(`“${value}” is only what the user has called it. Write what it is, as it stands on a page or in this conversation`);
    }
    return { found, value };
  },
};

// “Fifty” and “fifteen” sound nearly the same. Whenever one of them is to be written, the smaller question listens once more.
const WORD = { 3: 'thir', 4: 'for', 5: 'fif', 6: 'six', 7: 'seven', 8: 'eigh', 9: 'nine' };
export const twinOf = (entry) => {
  const number = /^(1[3-9]|[3-9]0)$/.exec(String(entry).trim())?.[0];
  if (!number) return null;
  const digit = number.endsWith('0') ? number[0] : number[1];
  return { teen: [`1${digit}`, `${digit === '4' ? 'four' : WORD[digit]}teen`], ty: [`${digit}0`, `${WORD[digit]}ty`] };
};
const number = {
  question: ({ twin: { teen, ty } }) => ({
    instructions: `You hear what a user says. In it is one of two numbers that sound nearly the same: ${teen[1]} or ${ty[1]}. Listen to how the word ends. Answer with ${teen[0]} for ${teen[1]} and with ${ty[0]} for ${ty[1]}.`,
    form: `(${teen[0]}|${ty[0]})`,
    before: [],
    maxTokens: 4,
  }),
  read: (text) => text.trim(),
};

// The question mark of a spoken question often gets lost when it is written down, but none is ever added. Without one the words count, and in a language that is not known here nobody can tell.
const ASKING = 'what|which|who|whose|where|when|how|why|whether|is|are|am|do|does|did|have|has|had|can|could|would|will|was|were|should|shall|might|may|any';
const ASKS = new RegExp(`(?:^|[,.;:!…-]|\\b(?:and|so|or|but|um|uh|oh|ok|okay|well|now|then|right|please|hey|dear))[^\\p{L}\\p{N}]*(?:(?:on|in|at|for|of|to|with|from|by) )?(?:${ASKING})(?![\\p{L}\\p{N}])|\\b(?:tell|know|remind|wonder|wondering|ask|asking|question|forgot|forgotten|sure)\\b`, 'iu');
const ENGLISH = /\b(?:the|and|for|with|my|our|his|their|they|please|put|write|set|of|to|at|have|got|go|choose)\b/i;
const ASKS_ZH = /[\u5417\u5462\u54ea\u8c01\u51e0]|\u4ec0\u4e48|\u591a\u5c11|\u591a\u4e45|\u600e\u4e48|\u4e3a\u4f55|(.)[\u4e0d\u6ca1]\1/u;
export const mayAsk = (heard) => /[?\uff1f]/.test(heard) || (/\p{Script=Han}/u.test(heard) ? ASKS_ZH.test(heard) : ASKS.test(heard) || !ENGLISH.test(heard));

// “Few pets” in a field for a number was “three pets”. The words alone do not help any more, so only the number is asked for.
const digits = {
  question: ({ name, on }) => ({
    instructions: `You hear what a user says. A number belongs into the field “${name}” on “${on}”, and the user says it. It may sound like another word, such as “three” like “few” or “ninety” like “many”. Answer with the number in digits, or with none if no number was said.`,
    form: '([1-9][0-9]{0,3}|none)',
    before: [],
    maxTokens: 6,
  }),
  read: (text) => text.trim(),
};

// “Duck, no, turkey” or “duck, no turkey”? Only the recording can tell.
const WHICH = ([was, now]) => `If they take “${was}” back and want “${now}” in its place, answer ${now}. If they want “${was}” and no “${now}” with it, answer ${was}.`;
export const eitherForm = (said) => `(${said.map((one) => one.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')).join('|')})`;
const either = {
  question: ({ name, said }) => ({
    instructions: `You hear what a user says for the field “${name}”: first “${said[0]}”, then “no” and “${said[1]}”. ${WHICH(said)}`,
    form: eitherForm(said),
    before: [],
    maxTokens: 24,
  }),
  read: (text) => text.trim(),
};

// Whether the user has agreed to a big step. It is asked by itself, only right before the step would be taken.
const AGREED = {
  yes: [
    'Yes, please.',
    'Mm-hm, order it.',
    'Sure, let’s have it then.',
    'Right, off with it, thank you.',
    'Go for it.',
    'S\u00ed, adelante.',
    '\u597d\u7684\uff0c\u4e0b\u5355\u5427\u3002',
  ],
  not_yes: [
    'No, leave it.',
    'I’d rather keep it for now, thanks.',
    'Maya should have a look at it before.',
    'Yes, in a minute.',
    'Yes. Uh, no, wait.',
    'Yes, but two copies.',
    'Make it three copies.',
    'Which one was that again?',
    'Yes, Leo, I am coming!',
    'Yes? Who is there?',
    'I ordered a pizza an hour ago.',
    '\u7b49\u4e00\u4e0b\uff0c\u8fd8\u6ca1\u597d\u3002',
  ],
};
export const agreement = {
  question: ({ asked, asksWith }) => ({
    instructions:
      'A page has asked the user for a yes, and you hear what the user says next, in any language. Do not carry it out. ' +
      'Only decide whether the user has agreed. Go by what the user means, not by single words.\n' +
      'yes: the user tells the page to go ahead now with just what it has asked about.\n' +
      'not_yes: anything else. The user refuses, also politely, wants to wait, to check something or to ask somebody first, ' +
      'wants something changed, asks something back, remarks something, or talks to somebody else. Also when you are not sure.\n' +
      '\nExamples for “Say yes if “Order” should be pressed”:\n' +
      Object.entries(AGREED)
        .flatMap(([kind, sentences]) => sentences.map((sentence) => `“${sentence}” is ${kind}`))
        .join('\n'),
    form: `(${Object.keys(AGREED).join('|')})`,
    before: [said(`${asksWith ? `The form holds ${asksWith}. ` : ''}The page has just told the user: “${asked}”.\n`)],
    maxTokens: 8,
  }),
  read: (text) => text.trim(),
};

export class Agent {
  #run = new AbortController();
  #running = null;
  #stopped = false;
  #request = null;

  constructor({ screen, task, notes = [], send, screenshot, note, ask, end }) {
    Object.assign(this, { screen, task, notes, send, screenshot, note, ask, end });
    // A yes is only for the session in which the page has asked for it.
    if (notes.length) notes.at(-1).agreesTo = '';
  }

  stop() {
    this.#stopped = true;
    this.#run.abort();
  }

  handle(event) {
    if (this.#stopped) return;
    switch (event.type) {
      case 'input_audio_buffer.speech_started':
        this.#run.abort();
        this.screen.heard();
        this.note('speech_started', { ms: event.audio_start_ms });
        break;
      case 'input_audio_buffer.speech_stopped':
        this.note('speech_stopped', { ms: event.audio_end_ms });
        // Without this the server keeps all speech that nobody answers, until it takes no more.
        this.send({ type: 'input_audio_buffer.clear' });
        break;
      case 'error':
        this.end(errorOf(event).message);
        break;
    }
  }

  // Whether what the user says now belongs to the sentence before. `soon` says that it came right after it.
  // A sentence that the user cut off with this one before it was understood is heard together with it, or it would be lost.
  // What the user says when the page has asked is the answer, however soon it comes.
  continues(soon) {
    if (!this.#request) return false;
    const { heard, told, agreesTo, offered } = this.#request;
    return !agreesTo && !offered.length && (soon || !(heard || told));
  }

  // The user has finished a sentence. `continued` means that it belongs to the one before.
  async said(continued) {
    const { signal } = (this.#run = new AbortController());
    if (!continued || !this.#request) {
      this.#request = { heard: '', wish: '', done: [], last: {}, doing: '', offered: [], agreesTo: '', told: '' };
      this.notes.push(this.#request);
    }
    const request = this.#request;
    // A step that was on its way when the user spoke ends first. It may still have to be noted as done.
    await this.#running;
    if (signal.aborted) return;
    this.screen.heard();
    this.#running = this.#follow(request, signal).catch((error) => this.end(error.message));
    const ending = await this.#running;
    if (signal.aborted) return;
    request.told ||= ending;
    this.note('waiting', { ending });
  }

  // Returns null when no answer came that can be used. The log then says why.
  async #put({ question, read }, about, signal, refused = '', last = '') {
    let answer;
    try {
      const { instructions, ...parts } = question({ ...about, refused, last });
      const again = refused && !parts.turns ? `\nYour last answer could not be used: ${refused}. Answer again.` : '';
      answer = await this.ask({ ...parts, instructions: instructions + again }, signal);
      return read(answer, { ...about, refused });
    } catch (error) {
      if (signal.aborted) return null;
      this.note('wish', { error: error.message });
      // An answer that can not be used is asked for once more, with what was wrong.
      if (!answer || refused) return null;
      const again = await this.#put({ question, read }, about, signal, error.message, answer);
      // An answer that only looked odd is still better than none.
      return signal.aborted ? null : (again ?? error.list ?? null);
    }
  }

  // Returns what the user is told at the end. It is empty when everything on the list is done.
  async #follow(request, signal) {
    const { screen, screenshot, task } = this;
    const known = this.notes.filter((one) => one !== request && one.heard).slice(-MOST_NOTES - 1);
    const before = known.pop();
    // A yes counts only right after the page has asked.
    const asksFor = this.notes.at(-2) === before ? before?.agreesTo : '';
    let [follow, then, tell, first] = ['', '', '', null];
    // `came` is the page that the last step has opened, `opened` is the one that the model is asked about once more.
    let [came, opened, again] = ['', '', false];
    Object.assign(request, { doing: '', told: '' });
    for (let asked = 1; asked <= MOST_QUESTIONS; asked += 1) {
      const controls = await screen.controls();
      const about = { controls, site: screen.site, screenshot, done: request.done, before, notes: known, follow, then, wish: request.wish, heard: request.heard, opened, goesOn: asked === 1 && request.done.length > 0, last: request.last };
      let list = await this.#put(task.list, about, signal);
      // The model has left something to choose for this page and now finds nothing to do on it.
      if (list && came && then && !follow && !opened && !list.steps.length && !signal.aborted && !((tell || list.tell) && (mayAsk(request.heard) || /\p{Script=Han}|\b(?:if|when|what|which|who|where|how|check|read|hear|look|find out)\b/iu.test(request.heard)))) {
        const left = task.list.carryOn?.({ ...about, heard: request.heard });
        if (left) [list, tell] = [left, ''];
      }
      if (signal.aborted) request.doing = then || (opened && `look what else the user wanted on “${opened}”`);
      if (!list && opened) {
        if (signal.aborted) return '';
        return tell ? this.#answer(request, { ...about, tell, first }, signal) : `“${opened}” is open. I could not find out what else you want there. Please say it again.`;
      }
      if (!list) return NOT_UNDERSTOOD;
      const { heard, others } = list;
      // A big step that is on the list twice is meant once.
      const steps = list.steps.filter(({ big, does }, index) => !big || list.steps.findIndex((one) => one.does === does) === index);
      // A list that has only what is done already would come again and again.
      if (steps.length && steps.every((step) => !step.big && request.last[targetOf(step)] === step.does)) {
        steps.length = 0;
        list.then = '';
      }
      this.note('wish', list);
      if (!opened) request.heard = heard;
      // What the user wants is settled once. The next questions are only about how to do the rest of it.
      if (asked === 1 || (opened && steps.length)) request.wish = list.wish;
      // What was taken for a question may be something to do on the page that is open now.
      if (opened && steps.length && !list.tell && !mayAsk(request.heard)) tell = '';
      if (!tell && list.tell) {
        tell = list.tell;
        // What the user wants to know may be on the page that the steps leave.
        if (steps.length) first = screenshot();
      }
      const answered = () => this.#answer(request, { ...about, heard: request.heard, wish: request.wish, tell, first }, signal);
      if (!steps.length && (asked === 1 || follow)) {
        // The smaller question also hears a yes that the list takes for a remark, such as “Go on then.”. As the two disagree, nothing is pressed and the user is asked again.
        if (screen.spokenYes && asksFor && asked === 1 && !list.not_meant && !list.tell && (await this.#agreed(before.told, signal))) {
          request.agreesTo = request.doing = asksFor;
          return before.told;
        }
        if (list.ending && !list.tell) return list.ending;
        // A remark needs no answer. A list without `tell` does not say whether it was one.
        return list.tell === '' && NOTHING.test(list.wish) ? '' : answered();
      }
      // What the page has said could not be done does not get better by asking again.
      if (!steps.length && list.ending && !tell) return list.ending;
      ({ follow, then } = list);
      for (const [index, step] of steps.entries()) {
        const left = steps.slice(index + 1);
        const options = step.big ? this.#options(step, steps, others, before) : [];
        if (options.length) {
          request.offered = [...step.big, ...options];
          return notFinished(`Which one do you mean: ${request.offered.join(' or ')}?`, left);
        }
        // It counts only if the user wants nothing else than what the page has named, and takes nothing back.
        const agreed =
          Boolean(screen.spokenYes && step.big) &&
          asksFor === step.does &&
          !request.done.length &&
          // “Yes, but with Doctor Lane” or “Yes, and who has the globe?” is asked about again.
          !list.tell &&
          !list.then &&
          left.every(({ does }) => before.told.includes(does));
        request.doing = step.does;
        if (!step.big && step.text) Object.assign(step, await this.#sure(step, { ...about, heard, wish: request.wish }, signal));
        if (signal.aborted) {
          request.doing = listed([step, ...left]);
          return '';
        }
        if (step.find) {
          request.doing = '';
          return notFinished(`I could not find out what “${step.text}” is.`, left);
        }
        request.doing = step.does;
        if (agreed && (list.not_meant || NOTHING.test(list.wish) || !(await this.#agreed(before.told, signal)))) {
          return signal.aborted ? '' : notFinished(`${step.big.map((name) => `“${name}”`).join(' or ')} was not pressed.`, left);
        }
        const taken = await screen.take({ ...step, agreed, signal });
        if (!taken) {
          // What the user said before the page has asked is no yes. The screen may know better than the list what it has asked for.
          // It asks again after a yes, too, when something has changed since.
          if (step.big && (!agreed || screen.asks) && !signal.aborted) request.agreesTo = request.doing = screen.asks || step.does;
          return notFinished(screen.prompt, left);
        }
        request.doing = '';
        // The screen may know better than the list what was done, or that the model has to look at the page that is open now.
        if (taken.again) {
          if (signal.aborted) {
            request.doing = listed([step, ...left]);
            return '';
          }
          then = [`${step.does} (${taken.again})`, ...(left.length ? [listed(left)] : []), ...(list.then ? [list.then] : [])].join('; ');
          break;
        }
        request.done.push(taken.does ?? step.does);
        // Only the last thing that was done to a field counts: “Six. No, five after all.” is five again. A page that was left can be opened again.
        if (targetOf(step) !== 'page' && request.last.page !== `open “${step.on}”`) request.last.page = '';
        request.last[targetOf(step)] = step.does;
        came = step.open ?? '';
        this.note('step', { does: request.done.at(-1) });
        if (signal.aborted) {
          request.doing = listed(left) || (list.then ?? '');
          return '';
        }
      }
      const isNew = ({ name }) => !controls.some((known) => known.name === name);
      const goesOn = follow || (then ?? (await screen.controls()).some(isNew));
      opened = '';
      if (goesOn) continue;
      const now = came && !again ? await screen.controls() : [];
      // `rest` says that the list had more, which could not be read before this page was open.
      const more = list.rest || (now.some(({ value }) => value !== null) && saidMore(request.heard, came));
      opened = came && !again && more ? came : '';
      if (!opened) return tell ? answered() : list.ending;
      again = true;
    }
    return MORE_LEFT;
  }

  // The entry of a step as it is to be written: a description is looked up, a number that sounds like another is listened to again.
  async #sure(step, about, signal) {
    const written = (text) => ({ find: false, text, does: `write “${text}” into ${step.name}${step.on ? ` on “${step.on}”` : ''}`, meant: step.text });
    if (step.find) {
      const { found, value } = (await this.#lookedFor(this.task.list.lookUp ?? lookUp, { ...about, wish: step.wish ?? about.wish, step }, signal)) ?? {};
      this.note('looked_up', { for: step.text, found, value });
      // “The tap drips” was to be written word for word, and what came back belongs to the step before: “15”.
      const quoted = [`"${step.text}"`, `“${step.text}”`].some((one) => (about.wish ?? '').includes(one));
      if (quoted && value?.trim() && about.done.some((one) => one.startsWith(`write “${value.trim()}” into`))) return written(step.text);
      return value?.trim() ? written(value.trim()) : {};
    }
    if (step.sounds) {
      const heard = await this.#put(this.task.list.digits ?? digits, { name: step.name, on: step.on }, signal);
      this.note('listened', { for: step.text, heard });
      return heard && heard !== 'none' ? written(heard) : { find: true };
    }
    if (step.either) {
      const heard = await this.#put(this.task.list.either ?? either, { name: step.name, said: step.either }, signal);
      this.note('listened', { for: step.text, heard });
      return heard ? written(heard) : {};
    }
    // Only a number that was said can be misheard. “As many as last time” has none.
    const twin = twinOf(step.text);
    const words = about.heard.toLowerCase().split(/[^\p{L}\p{N}]+/u);
    // If both were said, the list has told them apart, and the question could not say which of them it is about.
    const wasSaid = (pair) => pair.some((one) => words.includes(one));
    if (!twin || wasSaid(twin.teen) === wasSaid(twin.ty)) return {};
    const heard = await this.#put(this.task.list.number ?? number, { twin }, signal);
    this.note('listened', { for: step.text, heard });
    // In a list there may be only one of the two.
    return heard && heard !== step.text && (!step.options || step.options.includes(heard)) ? written(heard) : {};
  }

  // Asks a question that needs something from the site. If it is on a page that nobody has looked at yet, that page is opened first.
  async #lookedFor(what, about, signal) {
    const { screen } = this;
    let kept = null;
    for (let looks = 0; ; looks += 1) {
      await screen.look?.();
      const unseen = looks < MOST_LOOKS ? (screen.unseen?.() ?? []) : [];
      // The page that the value was said to be on is opened without asking.
      const where = !looks && unseen.find((name) => name === about.step?.where);
      const got = where ? { look: where } : ((await this.#put(what, { ...about, text: screen.text, unseen }, signal)) ?? (signal.aborted ? null : kept));
      if (got && !got.look) kept = got;
      // A server that does not hold the model to the form may send a page that can not be opened.
      const page = got?.look ?? (got && !signal.aborted && this.task.list.notRead?.(got, { ...about, controls: await screen.controls(), site: screen.site, text: screen.text }, unseen));
      if (!page || !unseen.includes(page)) return got;
      if (signal.aborted) return null;
      const opened = await screen.take({ open: page, signal });
      this.note('looked_on', { page, opened: opened === true });
      if (opened !== true) looks = MOST_LOOKS;
      else {
        about.done.push(`open “${page}”`);
        about.last.page = about.done.at(-1);
      }
    }
  }

  async #agreed(asked, signal) {
    const answer = await this.#put(this.task.list.agreement ?? agreement, { asked, asksWith: this.screen.asksWith }, signal);
    this.note('agreed', { answer });
    return answer === 'yes' && !signal.aborted;
  }

  // What else could be meant. If the page has just asked which of them it is, this sentence is the answer.
  #options(step, steps, others, before) {
    const known = [...steps.flatMap(({ big = [] }) => big), ...(before?.offered ?? [])];
    return others.filter((name) => !known.includes(name));
  }

  async #answer(request, about, signal) {
    const { screen } = this;
    const there = await screen.controls();
    const from = there[0]?.page;
    let lost = [];
    const { words: text } = (await this.#lookedFor((this.task.list.answer ?? answer)(this.task.list.can), about, signal)) ?? {};
    if (text) this.note('text', { text });
    if (text) request.told = text;
    // The page went to look somewhere else by itself. The user is still where they asked.
    if (from && !signal.aborted && (await screen.controls())[0]?.page !== from && (await screen.take({ open: from, signal })) === true) {
      request.done.push(`open “${from}”`);
      request.last.page = request.done.at(-1);
      // Some sites forget what was written when the page is left.
      const now = await screen.controls();
      lost = there.filter(({ name, value }) => value && !now.some((one) => one.name === name && one.value === value)).map(({ name }) => name);
    }
    if (signal.aborted) return '';
    return [!text && NO_ANSWER, lost.length && `“${from}” has forgotten what was in ${lost.join(', ')}.`].filter(Boolean).join(' ');
  }
}

// Whether the user has said more than which page to open. “Visits, Hill” is only one word more.
const WORDS = /[\p{L}\p{N}]+/gu;
const saidMore = (heard, title) => {
  const name = title.toLowerCase().match(WORDS) ?? [];
  return (heard.toLowerCase().match(WORDS) ?? []).filter((word) => !name.includes(word)).length > 0;
};
// What a step changes: a field, or which page is open.
const targetOf = ({ open, on, name, text }) => (open !== undefined || text === null ? 'page' : `${name} on ${on}`);
const listed = (steps) => steps.map(({ does }) => does).join('; ');
// `reason` is about the step that was not done, `left` is what would have come after it.
const notFinished = (reason, left) => (left.length ? `${reason} Still to do: ${listed(left)}.` : reason);
