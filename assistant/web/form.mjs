// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import { onTheList } from './listed_names.mjs';
import { alike as spelledAlike, WIDTH } from './screen.mjs';
import { belonging, belongingNews } from './text_belonging.mjs';
import { changing } from './text_change.mjs';
import { entering } from './text_entry.mjs';
import { form as onForm } from './text_live.mjs';
import { finishing, replying, sending } from './text_send.mjs';
import { reallyStopping, stopping } from './text_stop.mjs';
import { recalling } from './text_values.mjs';
import { recallingAgain } from './text_values_again.mjs';
import { hasMore, holds, isRather, plain, transcribing } from './text_words.mjs';

export const SETTLE_MS = 400;
const QUESTIONS = { Name: null, City: null, Size: ['Small', 'Medium', 'Large'] };
const TEXTS = Object.keys(QUESTIONS).filter((name) => !QUESTIONS[name]);
const TOP = 72;
const ROW = 98;
const LEFT = 40;
const BOX = { height: 46, y: 30 };
const GAP = 16;
const BLUE = 'rgb(40, 90, 230)';
const RED = 'rgb(190, 30, 30)';
const INK = 'rgb(30, 34, 42)';
const LINE = 'rgb(140, 146, 158)';

const isLatin = (text) => /^[\p{Script=Latin}\P{L}]*$/u.test(text);
const alike = (one, other) => {
  const [first, second] = [plain(one ?? ''), plain(other ?? '')];
  return Boolean(first && second) && (holds(first, second) || holds(second, first));
};
const isWord = (one, other) => Boolean(plain(one ?? '')) && plain(one) === plain(other ?? '');
const near = (one, other) => alike(one, other) || (Boolean(plain(one) && plain(other)) && spelledAlike(plain(one), plain(other)));

export class Form {
  constructor({ onMoved = () => {} } = {}) {
    this.onMoved = onMoved;
    this.layout = 0;
    this.moving = false;
    this.values = { Name: '', City: '', Size: '' };
    this.settled = new Set();
    this.fixed = {};
    this.names = [];
    this.forget();
    this.refusal = '';
    this.already = false;
    this.wasFixed = false;
    this.ready = false;
    this.sent = false;
    this.order = Object.keys(QUESTIONS);
    for (let index = this.order.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [this.order[index], this.order[other]] = [this.order[other], this.order[index]];
    }
    this.boxes = this.order.flatMap((question, row) => {
      const y = TOP + row * ROW + BOX.y;
      const names = QUESTIONS[question] ?? [question];
      const width = (WIDTH - 2 * LEFT - (names.length - 1) * GAP) / names.length;
      return names.map((name, column) => ({ name, question, x: LEFT + column * (width + GAP), y, width }));
    });
    this.boxes.push({ name: 'Send', x: LEFT, y: TOP + this.order.length * ROW + 10, width: 170 });
  }

  // What was said, asked, guessed or clicked for one request doesn't count for the next.
  forget() {
    this.said = {};
    this.sentences = [];
    this.step = '';
    this.clears = this.clearsLast = true;
    this.unsorted = [];
    this.either = [];
    this.asked = [];
    this.asking = null;
    this.answered = null;
    this.question = '';
    this.before = {};
    this.replaced = {};
    this.clicked = null;
    this.confirmed = {};
    this.transcripts = null;
  }

  #boxAt(x, y) {
    return this.boxes.find((at) => x >= at.x && x <= at.x + at.width && y >= at.y && y <= at.y + BOX.height);
  }

  sends({ x, y }) {
    return this.#boxAt(x, y)?.name === 'Send';
  }

  isChosen(x, y) {
    const { name, question } = this.#boxAt(x, y) ?? {};
    return question !== name && this.values[question] === name;
  }

  // The words have the size that the form has, but it isn't what they ask for.
  namesSize(words = '', written = {}) {
    const size = plain(this.values.Size);
    return Boolean(size) && holds(plain(words), size) && !plain(written.Size ?? '');
  }

  get complete() {
    return Object.values(this.values).every(Boolean);
  }

  // What counts for a field that has this value: a later sentence outdoes an earlier one, and the last size always counts.
  // A reply to the page's question means nothing by itself, so the sentences before it change nothing here. But a size
  // from before a click only comes back if the user says it again.
  #latest(name, value) {
    const reply = this.sentences.lastIndexOf(null);
    const values = this.sentences.slice(reply + 1).flatMap((one) => one[name] ?? []);
    const before = this.sentences.slice(0, reply + 1).filter((one) => one?.[name]);
    if (!values.length && before.at(-1)?.isClick && before.some((one) => alike(one[name], value))) return before.at(-1)[name];
    const isEarlier = values.slice(0, -1).some((one) => alike(one, value)) && !alike(values.at(-1), value);
    return values.length && (QUESTIONS[name] || isEarlier) ? values.at(-1) : value;
  }

  // "One size up" names no size, and what is written down then is a guess: from small it was large. So the page counts from
  // the size that was said just before, or that the form had. It holds until a later sentence, reply or click has a size.
  counted(opinions) {
    let last = '';
    this.step = '';
    return opinions.map((one) => {
      const { first, held, sizes } = one;
      const at = sizes ? QUESTIONS.Size.findIndex((size) => plain(size) === plain(last || (held?.Size ?? ''))) : -1;
      const counted = at < 0 ? null : QUESTIONS.Size[at + sizes] ?? QUESTIONS.Size[at];
      const size = counted ?? first?.Size ?? one.size ?? '';
      if (plain(size)) [last, this.step] = [size, counted ?? ''];
      return counted && first ? { ...one, first: { ...first, Size: counted } } : one;
    });
  }

  // Several sentences written down together can lose a value, or keep one that a later sentence has changed. So a field
  // without one keeps what was `said` before, and what each sentence says alone shows the change. But a word that all of
  // them together put into another field belongs there.
  #gathered(written, alone) {
    const isElsewhere = (name, value) => this.order.some((other) => other !== name && alike(written[other], value));
    const own = (one) => Object.fromEntries(this.order.filter((name) => plain(one[name] ?? '') && !isElsewhere(name, one[name])).map((name) => [name, one[name]]));
    this.sentences = alone.map((one) => one && { ...own(one), ...(one.isClick && { isClick: true }) });
    this.unsorted = alone.flatMap((one) => (one?.unclear ?? '').split(', ').filter(plain).map((word) => this.spelled(word)));
    const held = own(this.said);
    const heard = (name) => (plain(written[name] ?? '') ? written[name] : QUESTIONS[name] && held[name]);
    const latest = this.order.filter(heard).map((name) => [name, this.#latest(name, heard(name))]);
    return { ...written, ...held, ...Object.fromEntries(latest), ...(this.step && { Size: this.step }) };
  }

  // “No, Chelsea is the city”, while the form has Chelsea as the name: then the other word is the name.
  #exchanged(said) {
    const [there, here] = [TEXTS, TEXTS.toReversed()].find(([to, from]) => {
      const isFree = !plain(said[from] ?? '') && !(from in this.before);
      return isFree && isWord(said[to], this.values[from]) && !alike(said[to], this.before[to] ?? this.values[to]);
    }) ?? [];
    return there && { [here]: this.before[there] ?? this.values[there] };
  }

  // The page asked which of two words is the name. Once one of them has its field, the other one belongs into the other.
  #leftOver(said) {
    const [there, here] = [TEXTS, TEXTS.toReversed()].find(([to, from]) => !plain(said[from] ?? '') && this.either.some((word) => alike(word, said[to]))) ?? [];
    return there && { [here]: this.spelled(this.either.find((word) => !alike(word, said[there]))) };
  }

  // The word of this field belongs into the other one.
  isMoved(name, field, value) {
    return field !== name && isWord(value, this.values[name]);
  }

  // The question about a change names only one field. If it names the size that is written down, it has heard the same
  // sentence and says nothing about the rest: “Take a medium, and Seattle.” kept the city that was there before. A size
  // that the page has counted can't be compared, that question guesses it too.
  isSizeOf(said, field, value) {
    return field === 'Size' && (Boolean(this.step) || plain(value) === plain(said.Size ?? ''));
  }

  saysSize(said) {
    return Boolean(plain(said.Size ?? ''));
  }

  // A word that can be the name as well as the city goes into the only one of the two that is open. Else the page asks.
  // A size is never unclear, even if the model writes it down there. What the model has already filled in is its answer.
  sorted(written, alone = []) {
    const gathered = this.#gathered(written, alone);
    const words = (written.unclear ?? '').split(', ').filter(plain);
    const isSize = (word) => QUESTIONS.Size.some((size) => plain(size) === plain(word));
    const size = plain(gathered.Size ?? '') ? null : words.find(isSize);
    const said = { ...gathered, ...(size && { Size: size }), ...this.#exchanged(gathered), ...this.#leftOver(gathered) };
    const [one, other] = words.filter((word) => !isSize(word));
    const open = TEXTS.filter((name) => !plain(said[name] ?? ''));
    const isKnown = !other && TEXTS.some((name) => alike(one, said[name]));
    if (!one || !open.length || isKnown || open.some((name) => name in this.before)) return said;
    const empty = open.length > 1 ? open.filter((name) => !(this.before[name] ?? this.values[name])) : open;
    if (!other && empty.length === 1) return { ...said, [empty[0]]: this.spelled(one) };
    this.either = other ? [one, other] : [];
    return { ...said, question: other ? `Which one is the name, ${one} or ${other}?` : `Is ${one} the name or the city?` };
  }

  // A name from the list is written as it stands there.
  spelled(text) {
    return onTheList(this.names, text) ?? text;
  }

  #spelledAll(said) {
    return { ...said, ...Object.fromEntries(TEXTS.map((name) => [name, this.spelled(said[name])])) };
  }

  // The name from the list that the two questions hear for a field, or only one of them. Then the other one may have no
  // word left over and not the same name in more words. What was there `before` can be just what the user wants changed.
  #fromTheList(name, first, second, before) {
    const [one, other] = [first, second].map((heard) => onTheList(this.names, heard[name]));
    if (one === other) return one;
    const found = one ?? other;
    const without = one ? second : first;
    const elsewhere = TEXTS.filter((field) => field !== name).map((field) => without[field]);
    const isOpen = (one && other) || plain(without.unclear ?? '') || alike(first[name], second[name]);
    return isOpen || [...before, ...elsewhere].some((value) => alike(value, found)) ? null : found;
  }

  // The user can list names that may come up. If only one of the two questions about a sentence hears one of them, the
  // page takes that one for what was said, until a later sentence or a reply names another. What the first question had
  // heard instead, or something near it, can come again in what is written down for all sentences together. After a reply
  // that decides alone, so a name near the old one counts only if the reply names one by itself, and not if the second
  // question hears the listed one in it `again`.
  listed(written, opinions) {
    if (!written || !this.names.length) return { said: written, opinions };
    const said = { ...written };
    const instead = {};
    const named = [];
    const settled = opinions.map(({ first, second, held, ...more }) => {
      const both = [first, second].map((heard) => heard && this.#spelledAll(heard));
      const before = [...TEXTS.map((name) => held?.[name]), ...named];
      for (const name of TEXTS) {
        const found = first && second && this.#fromTheList(name, ...both, before);
        const isRepeated = [instead[name], said[name]].some((known) => near(written[name] ?? '', known ?? ''));
        const isAnswer = plain(more.reply?.[name] ?? '') && onTheList(this.names, more.again?.[name]) !== said[name];
        const isReplied = more.answers && plain(written[name] ?? '') && (isAnswer || !isRepeated);
        if (found) {
          for (const heard of both) heard[name] = found;
          said[name] = found;
          instead[name] = first[name];
        } else {
          const isAnother = [first, second].some((heard) => plain(heard?.[name] ?? '') && !alike(heard[name], said[name]));
          if (isReplied || plain(first?.[name] ?? '')) said[name] = written[name];
          if (isAnother) delete instead[name];
        }
      }
      named.push(...TEXTS.map((name) => both[0]?.[name]));
      return { ...more, held, first: both[0], second: both[1] };
    });
    return { said: this.#spelledAll(said), opinions: settled };
  }

  // What the page asks if two questions about one sentence hear different things for a field. They agree if both heard the
  // word and only one could sort it, or if only one repeats what the form already held. The second one was only tried with
  // English, and it writes names from other languages in Latin letters.
  #doubt(name, first, second, held, said) {
    const [one, other] = [first[name] ?? '', second[name] ?? ''];
    if (alike(one, other) || !isLatin(one)) return null;
    if (plain(one) && plain(other)) return `Is the ${name.toLowerCase()} ${one} or ${other}?`;
    const [value, without] = plain(one) ? [one, second] : [other, first];
    const isKnown = [without.unclear, held[name], without === first && said[name]].some((known) => known && alike(known, value));
    if (!plain(value) || isKnown) return null;
    const isElsewhere = TEXTS.includes(name) && TEXTS.some((field) => field !== name && alike(without[field], value));
    return isElsewhere ? `Is ${value} the name or the city?` : `Is the ${name.toLowerCase()} ${value}?`;
  }

  // What two questions hear differently in a sentence isn't written down, the page asks about it. A later sentence that
  // both hear alike settles it, and so does a click, or the reply if the page has asked about just that. Those have no
  // second question. A wish to send needs both.
  weighed(said, opinions) {
    const doubts = new Map();
    const emptied = new Set();
    const known = {};
    const sentences = opinions.filter(({ first }) => !first?.isClick);
    // Did the longer answer about any of them, or about the last one, say that something has to go?
    this.clears = sentences.some(({ clears }) => clears !== false);
    this.clearsLast = sentences.at(-1)?.clears !== false;
    for (const { first, second, held = {}, answers, empties = [] } of opinions) {
      for (const [name, question] of doubts) if (question === answers) doubts.delete(name);
      for (const name of emptied) if (answers?.includes(name.toLowerCase())) emptied.delete(name);
      for (const name of this.order) {
        // "Take Dallas out again" names what has to go, "clear the city, it's Leeds" what comes instead.
        const value = (first ?? said)[name];
        const shown = [known[name], held[name], ...(answers ? this.either : [])];
        if (empties.includes(name) && (!plain(value ?? '') || shown.some((one) => isWord(value, one)))) {
          emptied.add(name);
          doubts.delete(name);
          continue;
        }
        if (!first) continue;
        const doubt = second && this.#doubt(name, first, second, held, said);
        if (doubt) doubts.set(name, doubt);
        if (!plain(value ?? '')) continue;
        if (!doubt) doubts.delete(name);
        emptied.delete(name);
        known[name] = value;
      }
    }
    const wishes = opinions.filter(({ first }) => first?.send === 'yes');
    const send = wishes.length && wishes.every(({ second }) => second?.send === 'no') ? 'no' : said.send;
    const names = [...doubts.keys()];
    const open = Object.fromEntries([...names, ...emptied].map((name) => [name, '-']));
    const asks = names.length && { doubts: names, question: said.question ?? doubts.get(names[0]) };
    return { ...said, send, ...open, ...asks, ...(emptied.size && { emptied: [...emptied] }) };
  }

  // What the user said and the form doesn't show, as pairs of field and value, '' for a box to empty. A name or city typed
  // since then counts as shown, however the model heard it, but not one from before a change or one that belongs into the
  // other field. A value in another field also counts. A size that the user has clicked since then counts more than what
  // they said.
  lacks(said) {
    return this.order.flatMap((name) => {
      if (said.emptied?.includes(name) && !this.clicked?.[name]) return this.values[name] ? [[name, '']] : [];
      if (this.#isCleared(name)) return [];
      const wanted = plain(this.clicked?.[name] ?? said[name] ?? '');
      const value = QUESTIONS[name] ? QUESTIONS[name].find((option) => plain(option) === wanted) : said[name];
      const isDoubted = this.transcripts && this.doubts(said).includes(name);
      const isShown = () => (isDoubted ? this.#isConfirmed(name, said) : this.#isTyped(name, said) || holds(plain(this.values[name]), wanted));
      if (!wanted || !value || isShown()) return [];
      return this.order.some((other) => !plain(said[other] ?? '') && isWord(value, this.values[other])) ? [] : [[name, value]];
    });
  }

  // The box has been emptied since the user spoke, and nothing they said belongs into it: "Clear the city, it's Leeds"
  // has something for it, also if "and a large" follows.
  #isCleared(name) {
    if (this.values[name] || !this.settled.has(name)) return false;
    const last = this.sentences.findLast((one) => one?.[name])?.[name];
    return !last || alike(last, this.before[name]) || (this.clearsLast && !this.sentences.at(-1)?.[name]);
  }

  // This name or city belongs into the other one of the two fields.
  #isMisplaced(name, said) {
    const value = this.values[name];
    return !near(value, said[name] ?? '') && TEXTS.some((other) => near(value, said[other] ?? ''));
  }

  // The user has said a name from the list, and the form shows one that isn't there.
  #isListed(name, said) {
    return onTheList(this.names, said[name]) && !onTheList(this.names, this.values[name]);
  }

  // The model has typed this name or city since the user spoke, and into the right field. It doesn't stand against a name
  // from the list.
  #isTyped(name, said) {
    const value = this.values[name];
    const isSettled = this.settled.has(name) || this.confirmed[name] === value;
    const isRight = !this.#isMisplaced(name, said) && !this.#isListed(name, said);
    return Boolean(value) && TEXTS.includes(name) && isSettled && this.#latest(name, value) === value && isRight;
  }

  // Where the transcripts have neither word, what the model has just typed stays, and what was there before is replaced. A
  // listed name that the model has typed stays too, because the model doesn't know the list either. But once the page has
  // asked, what is written down counts, because the reply was heard together with the question.
  #isConfirmed(name, said) {
    const [value, written] = [this.values[name], said[name]];
    const isTyped = this.#isTyped(name, said);
    if (isTyped && onTheList(this.names, value) && !onTheList(this.names, written)) return true;
    if (holds(plain(value), plain(written))) return this.#mayAdd(name, value, said);
    if (this.asked.includes(name) && !this.#isHeard(value)) return false;
    return isTyped ? !isRather(written, value, this.transcripts, true) : isRather(value, written, this.transcripts);
  }

  // What the form had before stays. The model can add to that, or add what a transcript has too. But “Penelope Lisbon” is a
  // name and a city.
  #mayAdd(name, value, said) {
    const before = plain(this.replaced[name] ?? this.before[name] ?? this.values[name]);
    if (before === plain(value)) return true;
    const rest = plain(` ${plain(value)} `.replace(` ${plain(said[name])} `, ' '));
    const others = this.order.filter((other) => other !== name).flatMap((other) => [said, ...this.sentences].map((one) => plain(one?.[other] ?? '')));
    if (others.some((other) => other && holds(rest, other))) return false;
    return (before && holds(plain(value), before)) || !this.#isHeard(said[name]) || this.transcripts.some((sentence) => hasMore(value, said[name], sentence));
  }

  // The names and cities that the form has and the page has written down differently. A transcript decides.
  doubts(said) {
    const isOther = (name) => plain(said[name] ?? '') && !isWord(said[name], this.values[name]);
    return TEXTS.filter((name) => this.values[name] && isOther(name) && !this.#isMisplaced(name, said) && !this.#isListed(name, said));
  }

  // Chinese has no spaces between its words.
  #isHeard(value) {
    const has = isLatin(value) ? holds : (text, part) => text.includes(part);
    return this.transcripts.some((sentence) => has(plain(sentence), plain(value)));
  }

  // The name or city that is typed one way and written down another way, while the transcripts have neither word. Then all
  // three may be wrong. The page asks only once for each, and not about one letter, which a voice can't settle.
  unsure(said) {
    if (!this.transcripts?.some(Boolean)) return undefined;
    const isKnown = (value) => onTheList(this.names, value) || this.#isHeard(value);
    const isOpen = (name) => !this.asked.includes(name) && !near(this.values[name], said[name]);
    return this.doubts(said).find((name) => isOpen(name) && !isKnown(this.values[name]) && !isKnown(said[name]));
  }

  // The question stays until the user says something.
  ask(said) {
    this.asking = said.question ? null : this.unsure(said);
    const name = this.asking;
    this.question = said.question ?? (name ? `Is the ${name.toLowerCase()} ${this.values[name]} or ${said[name]}?` : '');
    return this.question;
  }

  // What the transcript of each sentence confirms stays, also when the next sentence comes before the form is compared.
  // Where one is missing, the user may have changed what was said before it.
  transcribed(transcripts, said) {
    this.transcripts = transcripts.slice(transcripts.lastIndexOf(null) + 1);
    const right = this.doubts(said).filter((name) => this.#isConfirmed(name, said));
    Object.assign(this.confirmed, Object.fromEntries(right.map((name) => [name, this.values[name]])));
  }

  // Fills in what the user said and a transcript has word for word. Only the last sentence can change a field that is full.
  fillSure(said) {
    const heard = (name) => (this.values[name] ? this.transcripts.slice(-1) : this.transcripts);
    const isHeard = ([name, value]) => value && heard(name).some((sentence) => holds(plain(sentence), plain(value)));
    const isUnclear = ([, value]) => holds(plain(said.unclear ?? ''), plain(value));
    const sure = this.transcripts ? this.lacks(said).filter((pair) => isHeard(pair) && !isUnclear(pair)) : [];
    if (!sure.length) return [];
    this.replaced = { ...Object.fromEntries(sure.map(([name]) => [name, this.before[name] ?? this.values[name]])), ...this.replaced };
    this.#put(sure);
    this.#settle();
    for (const held of [this.confirmed, this.fixed]) Object.assign(held, Object.fromEntries(sure));
    return sure;
  }

  // The page has filled in this field for the last sentence before the model could. The model can only add to it or empty it.
  #isFixed(name, value) {
    const fixed = this.fixed[name];
    if (!fixed || !value || this.values[name] !== fixed) return false;
    return isWord(value, fixed) || !holds(plain(value), plain(fixed)) || !this.#mayAdd(name, value, { ...this.said, [name]: fixed });
  }

  // What the model filled in although the user said nothing like it, as pairs of field and the value before. While a word
  // is still unclear, the model may have filled in just that one, often spelled better. If the user then talks about
  // something else, that word still counts as said. A box that the model has emptied needs no word, only a sentence for
  // the form of which the longer answer didn't hear something else.
  unheard(said) {
    if (plain(said.unclear ?? '')) return [];
    const isEmptied = (name) => !this.values[name] && this.clears && this.sentences.some((one) => !one?.isClick);
    const isUnsorted = (name) => TEXTS.includes(name) && this.unsorted.some((word) => this.isSame(word, this.values[name]));
    const isSaid = (name) => isUnsorted(name) || this.sentences.some((one) => alike(one?.[name], this.values[name]));
    const isHeard = (name) => plain(said[name] ?? '') || said.doubts?.includes(name) || isSaid(name) || isEmptied(name);
    return Object.entries(this.before).filter(([name]) => !isHeard(name));
  }

  // The names and cities in the form that differ from what the user said, if no later sentence has clearly changed them
  // and the model hasn't made them up. One that the model has just changed counts if the same sentence gave both: in “It goes
  // to Arthur in Barcelona” the name can be typed before the page compares, and then it would look like the only one asked for.
  // The reply to the page's own question about one is no remark.
  differs(said) {
    const isMadeUp = (name) => name in this.before && this.sentences.length && !this.sentences.some((one) => !one || alike(one[name], this.values[name]));
    const isOpen = (name) => name !== this.answered && this.values[name] && !QUESTIONS[name] && !isMadeUp(name) && this.#latest(name, this.values[name]) === this.values[name];
    const open = this.lacks(said).flatMap(([name, value]) => (value && isOpen(name) ? [name] : []));
    const gives = (one, name) => plain(said[name] ?? '') && alike(one?.[name], said[name]);
    const isBoth = open.length === 1 && this.sentences.some((one) => TEXTS.every((name) => gives(one, name)));
    return isBoth ? [...open, ...TEXTS.filter((name) => !open.includes(name) && this.before[name] && this.#isNew(name, said[name]))] : open;
  }

  // A name or city that differs can come from a remark, or belong into the other field. So a second question decides, but
  // not for a field that the page is about to ask the user about, and not against a name from the list with one that isn't
  // there. About a size it says less than the sentences one by one: after “A large. Oops, the small one.” it said large.
  // It names one field only. After “City Oxford. Just write Mark.” that can be the one that the model has typed already, and
  // then it says nothing about the other.
  changed(name, said, { field, value: heard }) {
    const value = TEXTS.includes(field) ? this.spelled(heard) : heard;
    const isMisheard = field === name && onTheList(this.names, said[name]) && !onTheList(this.names, value) && !alike(said[name], value);
    const isSure = TEXTS.includes(field) && !said.doubts?.includes(field);
    const isOther = field && (this.isMoved(name, field, value) || (field !== name && this.#isNew(field, value)));
    const kept = isOther ? {} : { [name]: this.values[name] };
    return { ...said, ...kept, ...(isSure && { [field]: isMisheard ? said[name] : value }) };
  }

  get state() {
    return { values: { ...this.values }, ready: this.ready, sent: this.sent };
  }

  get message() {
    if (this.sent) return 'The form is sent. Nothing is left to do.';
    if (this.ready) return 'The form is ready, but not sent. Only the user can send it now.';
    return this.refusal && `Not sent. ${this.refusal}.`;
  }

  get prompt() {
    if (this.sent) return 'The order is sent';
    if (this.question) return this.question;
    return this.ready ? 'Check the name and city, then press Send or say what to change' : '';
  }

  get turn() {
    return this.sent || this.ready || this.refusal ? 'user' : null;
  }

  heard() {
    this.settled.clear();
    this.fixed = {};
    this.clicked = null;
    this.question = '';
    this.answered = this.asking;
    if (this.asking) this.asked.push(this.asking);
    this.asking = null;
    if (!this.ready) return;
    this.ready = false;
    if (this.moving) return;
    this.layout += 1;
    this.onMoved();
  }

  click(x, y, by = 'model') {
    this.already = false;
    this.wasFixed = false;
    if (this.moving || this.sent) return null;
    const { name, question } = this.#boxAt(x, y) ?? {};
    if (name === 'Send') return this.#press(by);
    // A text names its field, so a click into a text field has nothing to do.
    this.already = question === name ? Boolean(name) : this.values[question] === name;
    if (question === name) return null;
    this.wasFixed = by === 'model' && this.#isFixed(question, name);
    if (by === 'model') return this.already ? null : this.#guess(question, name) && name;
    this.clicked = { [question]: name };
    if (this.said.doubts?.includes(question)) this.question = '';
    delete this.before[question];
    if (this.already) return null;
    this.write([[question, name]]);
    return name;
  }

  #press(by) {
    const missing = this.order.filter((key) => !this.values[key]);
    this.refusal = missing.length ? `Still empty: ${missing.join(', ')}` : '';
    this.sent = by === 'user' && !this.refusal;
    this.already = by === 'model' && this.ready;
    if (this.already) return null;
    this.ready = by === 'model' && !this.refusal;
    return this.#changed('Send');
  }

  // The page presses Send as the model does: the form gets ready, and only the user can send it.
  prepare() {
    return this.#press('model');
  }

  type(label, text) {
    const question = this.order.find((name) => plain(name) === plain(label));
    const value = QUESTIONS[question]?.find((name) => plain(name) === plain(text)) ?? this.spelled(text);
    this.already = Boolean(question) && this.values[question] === value;
    this.wasFixed = this.#isFixed(question, value);
    return this.already ? null : this.#guess(question, value);
  }

  // What the model fills in can turn out to be made up, so the page keeps what was there before.
  #guess(question, value) {
    this.already = this.wasFixed;
    if (this.already) return null;
    const before = this.before[question] ?? this.values[question];
    const filled = value ? this.fill(question, value) : this.#empty(question);
    if (filled) this.before[question] = before;
    return filled;
  }

  #empty(question) {
    if (this.moving || this.sent || !this.values[question]) return null;
    this.write([[question, '']]);
    return question;
  }

  // How many of name, city and size somebody gave. Two or more make an order.
  given(said) {
    return this.order.filter((name) => plain(said?.[name] ?? '')).length;
  }

  // The model has typed this name or city, not as a repetition of what was there.
  #isNew(name, value) {
    return TEXTS.includes(name) && name in this.before && !alike(this.before[name], this.values[name]) && this.isSame(this.values[name], value);
  }

  // The model has typed a name or city that one sentence gives. A size is easily guessed, so it doesn't count.
  hasTyped(said) {
    return TEXTS.some((name) => TEXTS.some((other) => this.#isNew(name, said?.[other])));
  }

  // One value heard twice, perhaps with another letter.
  isSame(one, other = '') {
    return Boolean(plain(other)) && (alike(one, other) || spelledAlike(one, other));
  }

  fill(question, text) {
    const typed = text.replace(/\s+/g, ' ').trim();
    const value = TEXTS.includes(question) ? this.spelled(typed) : typed;
    if (this.moving || this.sent || !value || !Object.hasOwn(QUESTIONS, question)) return null;
    if (this.values[question] === value || QUESTIONS[question]?.includes(value) === false) return null;
    this.write([[question, value]]);
    return question;
  }

  write(values) {
    this.#put(values);
    this.#changed();
  }

  #put(values) {
    for (const [name, value] of values) {
      this.values[name] = value;
      this.settled.add(name);
      delete this.before[name];
    }
    this.ready = false;
    this.already = false;
    this.refusal = '';
  }

  draw(context) {
    const write = (text, x, y, font, colour = INK) => {
      context.font = `${font} sans-serif`;
      context.fillStyle = colour;
      context.fillText(text, x, y, WIDTH - x - LEFT);
    };
    context.fillStyle = 'rgb(245, 245, 245)';
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
    context.textBaseline = 'middle';
    write('T-shirt order', LEFT, 40, 'bold 28px');
    this.order.forEach((question, row) => write(question, LEFT, TOP + row * ROW + 14, '20px'));
    for (const { name, question, x, y, width } of this.boxes) {
      const isText = question && !QUESTIONS[question];
      const chosen = name === 'Send' ? !this.sent : this.values[question] === name;
      const filled = chosen && !isText;
      context.fillStyle = filled ? BLUE : 'rgb(255, 255, 255)';
      context.fillRect(x, y, width, BOX.height);
      context.strokeStyle = LINE;
      context.lineWidth = 2;
      context.strokeRect(x, y, width, BOX.height);
      write(isText ? this.values[name] : name, x + 14, y + BOX.height / 2, '22px', filled ? 'rgb(255, 255, 255)' : INK);
    }
    const { x, y, width } = this.boxes.at(-1);
    if (this.sent) write('Order sent', x + width + 20, y + BOX.height / 2, 'bold 22px');
    else if (this.ready) write('Ready. Press Send to confirm.', x + width + 20, y + BOX.height / 2, 'bold 22px');
    else if (this.refusal) write(this.refusal, x + width + 20, y + BOX.height / 2, '22px', RED);
  }

  #changed(name) {
    this.layout += 1;
    this.#settle();
    return name;
  }

  #settle() {
    this.moving = true;
    setTimeout(() => {
      this.moving = false;
      this.onMoved();
    }, SETTLE_MS);
  }
}

export const form = {
  Screen: Form,
  actions: ['click', 'type_text'],
  plans: true,
  asksStop: stopping,
  asksAgain: reallyStopping,
  asksBelonging: belonging,
  startsWhenSure: true,
  asksBelongingAgain: belongingNews,
  asksChange: changing,
  asksEntry: entering,
  goesOnAfterChange: true,
  asksSend: sending,
  // Without this “that's a wrap” can get the form ready. It costs one more short question for every sentence.
  asksFinished: finishing,
  // With the shorter `agreeing` the question is gone after an “um”.
  asksReply: replying,
  keepsSteps: true,
  // Only for a model that answers in about 0.3 seconds, and only here: a step that comes too early can be undone, waits if
  // the user goes on, and is never a Send without a question.
  startsEarly: false,
  asksRecall: recalling,
  // A second question can write every sentence down too, and where the two differ the page asks. On 167 recorded orders
  // that was no better than the first question alone, and the page knew later what was said.
  hearsTwice: false,
  asksRecallAgain: recallingAgain,
  asksWords: transcribing,
  fillsSure: true,
  maxSteps: 20,
  stopsWhenStuck: true,
  target: 'target',
  hint:
    'Press Start and say “My name is Ada, I live in Paris and I want a large. Then send it.” ' +
    'The model gets the form ready, and only you can send it, by clicking Send.',
  label: 'A T-shirt order form with a name, a city, three sizes and a Send button',
  changed: 'the form changed',
  ...onForm,
  outcomes: {
    hit: ({ kind, target, text }) => (kind === 'click' ? `clicked ${target}` : text ? `typed “${text}” into ${target}` : `emptied ${target}`),
    empty: ({ kind }) => `${kind === 'click' ? 'clicked' : 'typed'}, but nothing changed`,
    stale: ({ kind }) => `${kind === 'click' ? 'click' : 'text'} not applied, the form had changed`,
    finished: ({ kind }) => `${kind === 'click' ? 'click' : 'text'} not applied, you had said stop`,
  },
};
