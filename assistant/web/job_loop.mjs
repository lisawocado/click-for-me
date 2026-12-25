// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import { errorOf } from './agent.mjs';
import { begun } from './job_begin.mjs';
import { canPress, check, finishes, isUnasked, targetsOf, whatIsBig } from './job_check.mjs';
import { examples } from './job_examples.mjs';
import { remember } from './job_facts.mjs';
import { isLeft } from './job_left.mjs';
import { addressOf, entriesOn } from './job_mail.mjs';
import { asSeen, checked, HEARD, HEARD_AND_CHANGED, HEARD_AND_WRITTEN, moment, namesOn } from './job_moment.mjs';
import {
  CUT_OFF,
  isAllDone,
  isInVain,
  isLost,
  isRestDone,
  isStuck,
  leaving,
  nobodyBy,
  NOT_KNOWN,
  NOT_THERE,
  NOT_TOLD,
  notAsked,
  NOTHING_DONE,
  notListed,
  notPressed,
  refused,
  UNREADABLE,
} from './job_replies.mjs';
import { pairing, pairsIn } from './job_pairs.mjs';
import { rules } from './job_rules.mjs';
import { digits, isOtherScript, missing, WRITE_DOWN, WRITE_DOWN_AS_SAID } from './job_spoken.mjs';
import { aimed, read, told, unsaid } from './job_steps.mjs';
import { inFull, inOwnWords, wantsAnswer, wantsStep } from './job_tell.mjs';
import { goesOn, joined, pointsBack, talk } from './job_talk.mjs';
import { agreement } from './web_loop.mjs';

export { sessionUpdate } from './list.mjs';

// The loop of a whole browser job: one sentence of the user, then as many steps as it takes. Before every step the model
// gets a question of its own with the recording, the picture and the list of the page as they are now, and answers with one
// step. Nothing of the last question stays, the steps so far are told in words.
//
// The screen has the page. `look` reads it and leaves the list in `controls`, `shown` is the picture for the model, and
// `take` carries out one step and says what came of it: `result` in words, and `over` when the page has ended the job.
// Every help has a switch in `task.fixes` (job.mjs).

const MOST_STEPS = 15;
const MOST_WHEN_LONG = 30;
const MOST_TOKENS = 220;
const TRIES = 2;
const ENDED = 'The page has ended the job.';
const FINISHED = 'Done, as far as I can see. Please look at the page.';
const moreLeft = (steps) => `I stopped here after ${steps} steps. Please say what is left to do.`;
const STOPPED = 'I stopped. Say “go on”, or what to do instead.';
const STUCK = 'I am stuck. The last steps did nothing. Please tell me what to do next.';
const NO_ANSWER = 'I stopped here because no answer came. Please say it again.';
// What stands for a job that the model could not write down.
const UNWRITTEN = 'Do something on this web page.';
const STEP = /\{\s*"/;
const MONEY = /\p{Sc}|\b(?:usd|eur|gbp|cny|rmb|jpy|krw)\b|[元円원]/iu;
const TYPED_YES = /^\W*(yes|yeah|yep|ok|okay|sure|go ahead|do it)( please)?\W*$/i;

const text = (words) => ({ type: 'text', text: words });
const picture = (url) => ({ type: 'image_url', image_url: { url } });
// `sound` is the recording of the job, which stays the same while the user answers questions of the page.
const newJob = (typed, sound) => ({
  typed,
  sound,
  written: '',
  // Whether the user has changed it since, and whether the last sentence was a part of it.
  changed: false,
  isLast: true,
  // running, done, stopped by the user or halted by the page, and what the user was told then.
  state: 'running',
  ending: '',
  past: [],
  // From which step on the page counts what does nothing.
  since: 0,
  seen: {},
  met: new Set(),
  // Which box belongs to which word (job_pairs.mjs). Undefined until the model was asked.
  pairs: undefined,
  entries: new Set(),
  asks: null,
  // What was pressed after a yes, as the question named it.
  pressed: [],
  acted: false,
  saidDone: false,
  // Why an answer was held already.
  told: [],
  checked: false,
  warned: false,
  // Whether a link to another website was held back already.
  left: false,
  // Whether the page has stopped already before a press that the job leaves to the user.
  waited: false,
});

// What a step presses, by name: a button, also with a key. Enter in a field sends the form.
function buttonOf(step, controls, { kind, name, of }) {
  if (step.do === 'click' || /^(button|link)/.test(kind)) return name || of || '';
  return canPress(step, controls) ? 'Submit' : (step.text ?? step.key);
}

// Is everything on the page as it was, apart from what changes by itself, such as a clock? A price and the thing that the
// user was asked about, whose id is `pressed`, always count.
function isSame(before, after, pressed) {
  const isClock = ({ id, restless, name, now, value }) => restless && id && id !== pressed && !MONEY.test(`${name} ${now} ${value}`);
  const restless = new Set([...before, ...after].filter(isClock).map(({ id }) => id));
  const [was, is] = [before, after].map((controls) =>
    JSON.stringify(
      controls.filter(({ id }) => !restless.has(id)).map(({ n, kind, name, of, now, value }) => [n, kind, name, of, now, value]),
    ),
  );
  return was === is;
}

export class Agent {
  #run = new AbortController();
  #running = null;
  #stopped = false;
  #job = null;
  // What was said since and isn't understood yet.
  #said = null;

  constructor({ screen, task, send, note, ask, recorded, end }) {
    Object.assign(this, { screen, task, send, note, ask, recorded, end });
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

  // What the user says when the page has asked is the answer, however soon it comes.
  continues(soon) {
    return soon && Boolean(this.#job?.isLast) && !this.#job.asks && !this.#job.typed;
  }

  // The user has finished a sentence. `continued` means that it belongs to the one before.
  said(continued) {
    return this.#begin('', this.recorded(), continued);
  }

  // The user has typed a job instead.
  typed(text) {
    const words = text.trim();
    if (!words) return undefined;
    this.#run.abort();
    this.screen.heard();
    this.note('typed', { text: words });
    return this.#begin(words, [], false);
  }

  async #begin(typed, sound, continued) {
    const { signal } = (this.#run = new AbortController());
    const asked = this.#job?.asks;
    const isTalk = this.task.fixes.talk && Boolean(this.#job);
    // An answer can come in pieces, such as “Not that one.” and then “Okay.” Then all of them count.
    if (asked) asked.heard.push(...sound);
    if (isTalk) this.#hear(typed, sound, continued);
    else if (!asked) {
      // A sentence that was cut off belongs to this one, with the steps that it had already.
      if (continued && this.#job) this.#job.sound = [...this.#job.sound, ...sound];
      else this.#job = newJob(typed, sound);
    }
    const job = this.#job;
    // A step that was on its way when the user spoke ends first. It still has to be told as done.
    await this.#running;
    if (signal.aborted) return;
    this.screen.heard();
    this.#running = (isTalk ? this.#listen(job, signal) : this.#follow(job, typed, signal)).catch((error) => {
      if (!signal.aborted) this.end(error.message);
    });
    const ending = await this.#running;
    if (!signal.aborted) this.note('waiting', { ending });
  }

  // Returns what the user is told at the end.
  async #follow(before, typed, signal) {
    let job = before;
    const asked = before.asks;
    if (asked) {
      const yes = await this.#agreed(asked, typed, signal);
      if (signal.aborted) return '';
      before.asks = null;
      if (yes) return this.#work(before, signal, { asked });
      job = this.#job = newJob(typed, typed ? [] : asked.heard);
    }
    return this.#start(job, signal);
  }

  // `written` is the job in writing if somebody has written it down already.
  async #start(job, signal, written = '') {
    Object.assign(job, { written, pairs: undefined, saidDone: false, told: [], checked: false, warned: false, left: false, waited: false });
    // The page is looked at meanwhile, so that the first step comes sooner.
    await Promise.all([!written && this.#writeDown(job, signal), this.screen.look()]);
    return signal.aborted ? '' : this.#work(job, signal, { isSeen: true });
  }

  // Several sentences can be waiting, since the user can speak again before the first one is understood.
  #hear(typed, sound, continued) {
    const { typed: before = '', sound: earlier = [], continued: belongs = continued } = this.#said ?? {};
    this.#said = { typed: [before, typed].filter(Boolean).join(' '), sound: [...earlier, ...sound], continued: belongs };
  }

  // What is said while a job is there (job_talk.mjs).
  async #listen(job, signal) {
    const said = this.#said;
    const { asks, state } = job;
    if (asks) {
      // A typed yes doesn't count if something else was said meanwhile.
      const yes = !(said.typed && said.sound.length) && (await this.#agreed(asks, said.typed, signal));
      if (signal.aborted) return '';
      if (yes) {
        [job.asks, job.isLast, this.#said] = [null, false, null];
        return this.#work(job, signal, { asked: asks });
      }
    }
    // What comes right after a sentence is a stop or belongs to it. Then all of it is written down together, meanwhile.
    const whole = said.continued && !said.typed && !job.changed ? [...job.sound, ...said.sound] : null;
    const [meant, words] = await Promise.all([this.#meant(job, said, signal), whole && this.#written(whole, signal)]);
    const isPart = said.continued && Boolean(meant) && (meant !== 'stop' || (whole && goesOn(job.written, words)));
    let kind = isPart ? 'change' : meant;
    // What was typed stands in no recording, so together with a recording it all goes on in writing.
    const isMixed = Boolean(said.typed && said.sound.length);
    const heard = kind === 'new' && said.sound.length ? await this.#written(said.sound, signal) : '';
    const itself = kind === 'new' ? [heard, said.typed].filter(Boolean).join(' ') : '';
    // “Save it as a file instead” can sound like a job of its own, but nobody knows then what “it” is.
    if (pointsBack(itself)) kind = 'change';
    // Without the job in writing nobody can say what it is after the change. Then both recordings are the job.
    const isUnwritten = kind === 'change' && !job.written && !said.typed;
    const both = whole ?? (isUnwritten ? [...job.sound, ...said.sound] : null);
    if (kind === 'change' && !job.written && said.typed) kind = 'new';
    // Until all of it is understood, whatever the user says next belongs to it.
    const now = kind === 'change' && !both ? await this.#changed(job, said, signal) : words;
    if (signal.aborted) return '';
    this.#said = null;
    job.isLast = kind === 'change';
    switch (kind) {
      case 'stop':
        return state === 'done' ? job.ending : this.#rest(job, STOPPED);
      case 'else':
        return asks ? asks.words : state === 'running' ? this.#work(job, signal) : job.ending;
      case 'go_on':
        // Nothing is pressed without a clear yes, and nothing is done twice.
        if (asks) asks.heard = [];
        if (asks || state === 'done') return asks ? asks.words : job.ending;
        job.since = job.past.length;
        return this.#work(job, signal);
      case 'change':
        if (both) job.sound = both;
        else if (!now) return this.#rest(job, NO_ANSWER);
        else {
          // Words that were typed stand in no recording, so the job then goes on in writing.
          if (job.typed || said.typed) Object.assign(job, { typed: now, sound: [] });
          else job.sound = [...job.sound, ...said.sound];
          // Its steps stay.
          Object.assign(job, { asks: null, changed: true, since: job.past.length });
        }
        return this.#start(job, signal, now);
      case 'new':
        this.#job = isMixed ? newJob(itself, []) : newJob(said.typed, said.sound);
        return this.#start(this.#job, signal, itself);
      default:
        return this.#rest(job, NO_ANSWER);
    }
  }

  // The job stays as it is until the user says what comes next. After a stop nothing waits for a yes either.
  #rest(job, ending) {
    Object.assign(job, { state: ending === STOPPED ? 'stopped' : 'halted', ending, asks: null });
    return ending;
  }

  // Returns undefined when no answer came.
  async #meant(job, said, signal) {
    job.written ||= job.typed || (await this.#written(job.sound, signal));
    if (signal.aborted) return undefined;
    const answer = await this.#put({ ...talk.question(this.#situation(job, said)), ...this.#as(said) }, signal);
    const kind = talk.read(answer);
    if (!signal.aborted) this.note('talk', { wants: kind, text: answer });
    return kind;
  }

  #situation({ written, asks, state, past }, { typed, continued }) {
    const isNew = state === 'running' && continued && !asks && !past.length;
    return { job: written || UNWRITTEN, asked: asks?.words, state: isNew ? 'new' : state, typed };
  }

  #as({ sound }) {
    return { sound, silent: !sound.length };
  }

  // What the whole job is after a change, in writing. Empty when no answer came.
  async #changed(job, said, signal) {
    const answer = await this.#put({ ...joined.question({ ...this.#situation(job, said), state: job.state }), ...this.#as(said) }, signal);
    const [words, now] = [answer?.trim(), digits(answer?.trim() ?? '')];
    if (!signal.aborted) this.note('written', { words, digits: now });
    return now;
  }

  // `asked` is a press that the user has just agreed to, and `isSeen` says that the page was looked at just now.
  async #work(job, signal, { asked, isSeen = false } = {}) {
    job.state = 'running';
    const ending = await this.#steps(job, signal, asked, isSeen);
    if (ending) Object.assign(job, { ending, state: job.state === 'done' ? 'done' : 'halted' });
    return ending;
  }

  async #steps(job, signal, asked, isSeen) {
    const { screen, task } = this;
    const { fixes } = task;
    const most = fixes.long ? MOST_WHEN_LONG : MOST_STEPS;
    for (let steps = 0; steps < most; steps += 1) {
      if (steps || !isSeen) await screen.look();
      if (signal.aborted) return '';
      const { controls } = screen;
      if (fixes.check) remember(job.seen, controls);
      for (const { name } of entriesOn(controls)) job.entries.add(name);
      // The yes is only for the page as it was when it was asked about.
      const agreed = steps === 0 && asked && isSame(asked.controls, controls, asked.pressed);
      if (fixes.pairs && !agreed && job.pairs === undefined) await this.#pair(job, signal);
      const step = agreed ? asked.step : await this.#next(job, signal);
      if (signal.aborted) return '';
      if (step === undefined) return NO_ANSWER;
      const said = told(step, controls, fixes);
      const held = agreed ? null : await this.#held(job, step, said, signal);
      if (signal.aborted) return '';
      if (held?.asks) {
        job.asks = held.asks;
        return held.asks.words;
      }
      if (held?.ends) {
        if (held.isDone) job.state = 'done';
        return held.ends;
      }
      if (!held) this.note('wish', { steps: [{ does: said }] });
      const { result, over } = held ?? (await this.#take(job, step, said));
      job.acted ||= !held && ['click', 'type', 'key'].includes(step.do);
      job.past.push({ said, result, held: Boolean(held) });
      if (agreed && result !== NOT_KNOWN && !/^nothing was done/.test(result)) job.pressed.push(asked.about);
      this.note(held ? 'held' : 'step', { does: `${said} (${result})` });
      if (over) {
        job.state = 'done';
        return ENDED;
      }
      if (signal.aborted) return '';
      if (fixes.stuck && isLost(job.past.slice(job.since))) return STUCK;
    }
    return moreLeft(most);
  }

  // A step that failed may have been carried out all the same.
  async #take(job, step, said) {
    try {
      return (await this.screen.take(step)) ?? { result: NOT_KNOWN };
    } catch (error) {
      job.past.push({ said, result: NOT_KNOWN });
      throw error;
    }
  }

  // Has the model say once which words are similar, if the job is about that.
  async #pair(job, signal) {
    const { controls } = this.screen;
    const question = pairing(job.written, controls);
    if (!question) return;
    const answer = await this.#put({ silent: true, before: [text(question)], maxTokens: MOST_TOKENS }, signal);
    if (signal.aborted) return;
    job.pairs = pairsIn(answer, job.written, controls);
    this.note('pairs', { pairs: job.pairs, text: answer });
  }

  // Asks for the next step. Returns null when the answer is no step, and undefined when no answer came.
  async #next(job, signal) {
    const { screen, task } = this;
    const { fixes } = task;
    const { past, seen, met, pairs, typed, written } = job;
    const inWriting = job.changed ? HEARD_AND_CHANGED : HEARD_AND_WRITTEN;
    const line = typed || (written && (fixes.shown || job.changed) ? inWriting(written) : HEARD);
    const now = moment({ job: line, written, spoken: !typed, past, controls: screen.controls, seen, met, pairs }, fixes);
    for (const name of namesOn(screen.controls)) met.add(name);
    const parts = {
      sound: job.sound,
      instructions: rules(fixes, fixes.tell && wantsAnswer(written)) + examples(fixes),
      after: [picture(screen.shown()), text(now)],
      maxTokens: MOST_TOKENS,
    };
    const begins = fixes.begin ? begun(checked({ written, controls: screen.controls, seen, past, pairs }, fixes), past) : '';
    const answer = await this.#put({ ...parts, silent: Boolean(typed), ...(begins && { begins }) }, signal);
    if (answer === undefined) return undefined;
    const step = read(answer, fixes, this.screen.controls);
    if (step?.why) this.note('text', { text: step.why });
    return step;
  }

  // What keeps a step from being carried out: a `result` that the model reads, a question to the user in `asks`, or the end.
  async #held(job, step, said, signal) {
    const { screen, task } = this;
    const { fixes } = task;
    const { controls } = screen;
    const about = { controls, past: job.past };
    if (!step) return { result: UNREADABLE };
    if (step.do === 'done') {
      const isUntold = fixes.tell && wantsAnswer(job.written);
      if ((fixes.sure || isUntold) && !job.saidDone) {
        job.saidDone = true;
        return { result: [isUntold && NOT_TOLD, fixes.sure && isAllDone(about, fixes)].filter(Boolean).join('; ') };
      }
      if (fixes.empty && !fixes.sure && !job.acted && !job.saidDone) {
        job.saidDone = true;
        return { result: NOTHING_DONE };
      }
      return { ends: FINISHED, isDone: true };
    }
    if (step.do === 'tell') {
      if (!wantsAnswer(job.written)) return { result: UNREADABLE };
      const words = inFull(step.text, controls);
      const names = missing(job.written, [...job.met, ...controls.flatMap(({ now, full }) => [now, full])]);
      const isEarly = !job.acted && wantsStep(job.written);
      const reasons = {
        nowhere: !words && NOT_THERE,
        nobody: names.length && nobodyBy(names),
        cut: /(\.\.|…)$/.test(words) && CUT_OFF,
        early: isEarly && isRestDone(about, fixes),
      };
      // Each of them once, so that an answer comes at some time.
      const why = Object.keys(reasons).find((one) => reasons[one] && !job.told.includes(one));
      if (why) {
        job.told = [...job.told, why];
        return { result: reasons[why] };
      }
      return { ends: words || inOwnWords(step.text), isDone: true };
    }
    const lately = job.past.slice(job.since);
    if (fixes.twice && isInVain(lately, said, fixes)) {
      return fixes.stuck && step.do !== 'wait' && isStuck(lately, said) ? { ends: STUCK } : { result: refused(step, about, fixes) };
    }
    if (typeof step.on === 'string') return { result: notListed(step.on, controls) };
    const target = aimed(controls, step);
    if (fixes.stays && !job.left && step.do === 'click' && target?.leaves) {
      job.left = true;
      return { result: leaving(target) };
    }
    const big = fixes.asks && whatIsBig(step, controls);
    if (big && fixes.unasked && !job.warned && isUnasked(big, job.written)) {
      job.warned = true;
      return { result: notAsked(big) };
    }
    const last = fixes.submit && (big || (finishes(step, controls, job.written) && targetsOf(step, controls)[0]));
    const reasons = last ? await this.#checked(job, last, signal) : [];
    if (signal.aborted) return null;
    if (reasons.length && fixes.mends && !job.checked) {
      job.checked = true;
      return { result: notPressed(reasons) };
    }
    // After that the user has said to go on, and is asked like everybody.
    if (last && fixes.leaves && !job.waited && isLeft(job.written, buttonOf(step, controls, last))) {
      job.waited = true;
      return { ends: this.#question(job, step, big, reasons, true).words };
    }
    return big || reasons.length ? { asks: this.#question(job, step, big, reasons) } : null;
  }

  async #checked(job, { name, of, asks }, signal) {
    const { screen } = this;
    const ask = async (parts) => (await this.#put(parts, signal)) ?? '';
    const reasons = await check({
      ...job,
      press: name || of,
      of,
      asks,
      more: this.task.fixes.finds,
      further: this.task.fixes.more,
      mail:
        this.task.fixes.whom &&
        (job.typed || !this.task.fixes.alike
          ? job.written
          : asSeen(job.written, [...namesOn(screen.controls), ...(this.task.fixes.met ? job.met : [])])),
      exact: this.task.fixes.almost ? job.typed : '',
      heard: this.task.fixes.spelled && !job.typed ? [...job.met] : null,
      controls: screen.controls,
      cutOut: (one) => screen.cutOut(one),
      wholePage: (width) => screen.wholePage(width),
      ask: this.task.fixes.looks ? ask : null,
    });
    if (!signal.aborted) this.note('checked', { reasons });
    return reasons;
  }

  // `big` is the thing that sends, pays or deletes. With `isTheirs` the user wants to press it themselves.
  #question(job, step, big, reasons, isTheirs) {
    const { past } = job;
    const { kind, name, of } = big || targetsOf(step, this.screen.controls)[0];
    const doubts = reasons.length ? `I am not sure about this: ${reasons.join(' ')} ` : '';
    // Many buttons of a page can have the same name.
    const thing = `“${name || of || kind}”${name && of ? ` for “${of}”` : ''}`;
    const isChoice = step.do === 'type' && /^(dropdown|list)$/.test(kind);
    const what = step.do === 'click' ? thing : `“${isChoice ? step.text : (step.key ?? 'Enter')}” for ${thing}`;
    const { whom } = (this.task.fixes.whom && addressOf({ controls: this.screen.controls, past, press: name || of || '' })) || {};
    const to = whom ? `It goes to “${whom}”. ` : '';
    const filledIn = this.task.fixes.unsaid ? unsaid(job, this.screen.controls).filter(({ words }) => words !== whom) : [];
    const made = filledIn.map((one) => `I filled in “${one.words}”${one.name && ` for “${one.name}”`}. `).join('');
    // Every yes can lead to the same press again, such as one more bottle in the basket.
    const about = to + what;
    const times = job.pressed.filter((one) => one === about).length;
    const again = times ? `This was already ${isChoice ? 'chosen' : 'pressed'} ${times === 1 ? 'once' : `${times} times`}. ` : '';
    const asks = isTheirs ? `I stopped before ${what}, as you said.` : `Say yes if ${what} should be ${isChoice ? 'chosen' : 'pressed'}`;
    return {
      step,
      about,
      words: `${again}${doubts}${to}${made}${asks}`,
      heard: [],
      controls: this.screen.controls,
      pressed: (big || targetsOf(step, this.screen.controls)[0]).id,
    };
  }

  async #agreed(asked, typed, signal) {
    if (typed) return TYPED_YES.test(typed);
    const { instructions, ...parts } = agreement.question({ asked: asked.words });
    const answer = await this.#put({ sound: asked.heard, instructions, ...parts }, signal);
    this.note('agreed', { answer });
    return answer?.trim() === 'yes';
  }

  // The model writes down once what it has heard, for the page's own checks. This question goes out alone: together with the
  // rules the model answers with its first step instead of the sentence. Then the checks go without it.
  async #writeDown(job, signal) {
    const { fixes } = this.task;
    if (job.typed) job.written = job.typed;
    else if (fixes.written || fixes.shown) job.written = await this.#written(job.sound, signal);
  }

  async #written(sound, signal) {
    const ask = (words) => this.#put({ sound, after: [text(words)], maxTokens: MOST_TOKENS }, signal);
    const [inEnglish, asSaid] = await Promise.all([ask(WRITE_DOWN), this.task.fixes.tongue ? ask(WRITE_DOWN_AS_SAID) : '']);
    const words = isOtherScript(asSaid) && !STEP.test(asSaid) ? asSaid : inEnglish;
    const written = STEP.test(words ?? '') ? '' : digits((words ?? '').trim());
    if (!signal.aborted) this.note('written', { words, digits: written });
    return written;
  }

  // Returns undefined when no answer came. The log then says why.
  async #put(parts, signal) {
    for (let tries = 0; tries < TRIES && !signal.aborted; tries += 1) {
      try {
        return await this.ask(parts, signal);
      } catch (error) {
        if (!signal.aborted) this.note('error', { code: 'no_answer', message: error.message });
      }
    }
    return undefined;
  }
}
