// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import { squares } from './screen.mjs';
import { parseCoordinate, parsePoint, Steps, toolsOf } from './steps.mjs';
import { HOW_TO_ACT, notApplied } from './text_live.mjs';

const REPROMPT_MS = 1000;
const AFTER_SPEECH_MS = 2000;
const UNANSWERED_MS = 3000;
export const MAX_HOLD_MS = 3000;
// What the server waits for by itself, and what an early start asks for.
const SILENCE_MS = 500;
const SHORT_SILENCE_MS = 300;
const MAX_FRUITLESS = 3;
const SAME_SPOT = 12;
const ONE_COLOUR = 0.9;
const A_FEW = 5;
const SESSION_FULL = 'The server cannot take more input in this session. Press Start for a new one.';

export const FATAL_ERRORS = {
  input_backpressure: SESSION_FULL,
  input_capacity_exceeded: SESSION_FULL,
  server_vad_unavailable: 'The server cannot detect speech. Install vLLM-Omni with the server-vad extra.',
};

// The silence after which the server takes a sentence as finished.
export const silenceOf = (task) => (task.startsEarly ? SHORT_SILENCE_MS : SILENCE_MS);

export function sessionUpdate(model, sampleRate, task = squares) {
  return {
    type: 'session.update',
    session: {
      model,
      modalities: ['text'],
      instructions: `${task.instructions} ${HOW_TO_ACT}`,
      tools: toolsOf(task),
      temperature: 0,
      input_audio_format: 'pcm16',
      sample_rate_hz: sampleRate,
      turn_detection: { type: 'server_vad', ...(task.startsEarly && { silence_duration_ms: silenceOf(task) }) },
      overlap_policy: 'barge_in_on_speech',
      extra_body: { auto_response: false, ...(task.keepsSteps && { function_call_interrupt_policy: 'keep' }) },
    },
  };
}

export function errorOf(event) {
  if (typeof event.error === 'string') return { code: event.code, message: event.error };
  return { code: event.error?.code ?? event.code, message: event.error?.message ?? event.message };
}

export class Agent {
  #timer = null;
  #screenshots = new Map();
  #steps;
  #plan = null;
  #calls = new Set();
  #asked = false;
  #askWhenMoved = false;
  #busy = false;
  #called = false;
  #waited = false;
  #fruitless = 0;
  #shownLayout = null;
  #last = null;
  #pressed = [];
  #hits = 0;
  #request = null;
  #send = null;
  #endless = false;
  #before = [];
  #goesOn = false;
  #replayedMs = 0;
  #replayed = false;
  #restart = false;
  #passedOver = false;
  #askedAgain = false;
  #replay = null;
  #admittedLayout = null;
  #meant = null;
  #undecided = false;
  #patience = null;
  #held = [];
  #kept = [];
  #recalled = null;
  #transcribing = false;
  #lacked = Infinity;
  #comparing = false;
  #done = false;
  #settled = true;

  constructor({ screen, task = squares, send, screenshot, note, end, restart, askSend, askRecall, askWords }) {
    Object.assign(this, { screen, task, send, screenshot, note, end, restart, askSend, askRecall, askWords });
    this.active = true;
    this.last = null;
    this.#steps = new Steps({
      screen,
      task,
      note,
      refuses: () => (this.#finished() ? 'finished' : this.#waited && 'waiting'),
      allows: (input) => this.#allows(input),
      meant: () => this.#meant,
      onStep: (step) => this.#stepped(step),
      onEnd: () => this.active && this.#released(),
    });
  }

  start() {
    this.#refresh();
  }

  restarted(replay) {
    this.#replay = replay;
    if (!this.screen.moving) this.#resume();
  }

  #resume() {
    const replay = this.#replay;
    this.#replay = null;
    this.#busy = false;
    this.#calls.clear();
    const isEarlier = this.#request?.goesOn && !this.#steps.done.length;
    const clicked = isEarlier ? this.#before : this.#goesOn ? this.#steps.done : [];
    this.#show(clicked.length ? this.task.goOn(clicked) : this.#meant && this.task.means(this.#meant));
    this.#replayedMs = replay();
    this.note('restarted');
    this.#askIn(2 * AFTER_SPEECH_MS);
  }

  stop() {
    this.active = false;
    clearTimeout(this.#timer);
    this.screen.forget?.();
    this.#steps.stop();
    this.waitFor(0);
    this.#decided();
  }

  get clicksOn() {
    return this.#endless;
  }

  // A square without a number means one click. While the clicking goes on without an end, another square goes on like
  // that, and a remark changes nothing.
  inContext({ kind, ...rest }) {
    if (kind === 'click') return this.#endless ? { kind: 'no_end' } : { kind: 'number', times: 1 };
    if (kind !== 'remark') return { kind, ...rest };
    return { ...(this.#endless ? { kind: 'no_end', goesOn: true } : { kind: 'stop' }), isRemark: true };
  }

  understood(request) {
    const ended = this.#finished();
    this.#request = request;
    this.#fillSure();
    this.#steps.release();
    if (this.#comparing) return this.#goOn();
    if (request.kind !== 'unclear') this.#endless = request.kind === 'no_end';
    if (request.which && this.#isIdle()) this.#askIn(0);
    else if (this.task.asksKind && !this.#passedOver && this.#isIdle() && !this.#asked) this.#carryOn(ended);
    else this.#reconsider();
  }

  // The answer can come after the clicking has paused.
  #carryOn(ended) {
    if (this.#waited && this.#stillStands()) this.#startOver('wait', true);
    else if (ended && !this.#waited && !this.#finished()) this.#askIn(0);
  }

  // The sentence with the stop word asked for a change, and the page has made it. So the rest of the request goes on.
  changed() {
    this.#request = { kind: 'change' };
    this.#settled = false;
    this.#done = true;
    this.#comparing = true;
  }

  hold(ms) {
    this.#steps.hold(ms);
  }

  holdLonger(ms) {
    this.#steps.holdLonger(ms);
  }

  forgetKept() {
    this.#kept = [];
    this.#steps.dropTold();
  }

  // With `isFinished` the user has only said that they are finished, whatever kind it sounded like. With `isOpen` the reply
  // said nothing, as an “um” does, so the question of the page is still open.
  understoodSend({ kind, isReply, isFinished, isOpen }) {
    this.#send = { kind, isReply, isFinished, isOpen };
    this.#steps.moved();
    if (this.#comparing) this.#goOn();
  }

  recalled(said) {
    this.#recalled = { said };
    this.#fillSure();
    this.#steps.moved();
    if (this.#comparing) this.#goOn();
  }

  // What a plain transcript has for each of the sentences.
  transcribed(sentences) {
    this.#transcribing = false;
    this.screen.transcribed(sentences, this.#recalled?.said ?? {});
    this.#fillSure();
    this.#steps.moved();
    if (this.#comparing) this.#goOn();
  }

  // The model has typed a name or a city that the page has written down differently. So the page asks for a transcript.
  #waitsForWords(said) {
    if (!this.askWords || !said) return false;
    if (this.screen.doubts(said).length) this.#transcribe();
    return this.#transcribing;
  }

  #transcribe() {
    if (this.#transcribing || this.screen.transcripts) return;
    this.#transcribing = true;
    this.askWords();
  }

  // The model fills in one field after the other, and the next sentence can cut it short. So what the page has written down
  // and a transcript has too is filled in at once. The fields stay where they are, so the model's steps still fit, but the
  // model has to see the form again before it is asked for more.
  #fillSure() {
    const isWish = this.#request?.kind === 'go_on' && !this.#steps.speaking;
    if (!this.task.fillsSure || !this.askWords || !isWish || this.screen.moving || this.screen.sent) return;
    const { said } = this.#recall();
    if (!said || !this.screen.lacks(said).length) return;
    this.#transcribe();
    const sure = this.screen.fillSure(said);
    if (sure.length) this.#shownLayout = null;
    for (const [target, text] of sure) this.note('filled', { by: 'page', target, text });
  }

  #wantsToSend() {
    if (!this.#send) {
      this.#send = { kind: 'asking' };
      this.askSend();
    }
    return this.#send;
  }

  // Two questions have to hear a wish to send. If only one does, or if the user has only said that they are finished, the
  // page asks the user, and the reply decides alone.
  #settleSend(said) {
    const { kind, isReply, isFinished, isOpen } = this.#wantsToSend();
    if (kind === 'asking') return 'compare';
    const heard = [kind === 'send', isReply ? kind === 'send' : said.send === 'yes'];
    const isAsked = this.screen.complete && isFinished;
    if (heard.every(Boolean) && !isAsked) {
      this.note('prepared', { by: 'page', target: this.screen.prepare() });
      return 'compare';
    }
    if ((heard.some(Boolean) || isAsked || isOpen) && this.screen.complete && this.task.asksReply) this.screen.question = this.task.asksReply.to;
    return 'pause';
  }

  // A Send waits until the form shows what the user said and nothing else, so that it never gets ready with a wrong value.
  #allows(input) {
    if (!this.askSend || !this.screen.sends(input)) return true;
    const { kind, isReply, isFinished } = this.#wantsToSend();
    const { asking, said } = this.askRecall ? this.#recall() : {};
    if (kind === 'not_send' || isFinished) return 'unasked';
    if (kind === 'asking' || asking || this.#waitsForWords(said)) return null;
    if (said?.send === 'no' && !isReply) return 'unasked';
    return said && (said.question || this.screen.unsure(said) || this.screen.unheard(said).length || this.screen.lacks(said).length) ? 'early' : true;
  }

  #goOn() {
    const next = this.#next();
    this.#comparing = next === 'compare';
    if (next === 'pause') this.#pause();
    else if (next === 'ask') this.#askIn(0);
  }

  // The model goes on as long as each answer brings the form nearer to what the user said, else the page writes the rest.
  // With nothing missing the page asks no more, because the model would then send the form or make something up.
  #next() {
    if (this.#finished() || this.screen.ready || this.screen.sent) return 'pause';
    const withoutRecall = this.#done ? 'pause' : 'ask';
    if (!this.askRecall) return withoutRecall;
    const { asking, said } = this.#recall();
    if (asking || this.screen.moving) return 'compare';
    if (!said) return withoutRecall;
    const waits = this.#waitsForWords(said);
    const unheard = this.screen.unheard(said);
    if (unheard.length && this.#request) return this.#write(unheard, 'taken_back');
    const lacks = this.screen.lacks(said);
    // The model empties a box less often than it is asked to, so the page doesn't wait for it.
    const emptied = lacks.filter(([, value]) => !value);
    if (emptied.length && this.#request) return this.#write(emptied, 'emptied');
    const nearer = lacks.length < this.#lacked;
    this.#lacked = lacks.length;
    if (lacks.length && nearer && !this.#done && !this.screen.complete) return 'ask';
    if (!this.#request || waits) return 'compare';
    if (lacks.length) return this.#write(lacks, 'filled');
    if (this.screen.ask(said)) return 'pause';
    const mayBeSent = said.send === 'yes' || this.screen.complete;
    return this.askSend && mayBeSent && !this.screen.refusal ? this.#settleSend(said) : 'pause';
  }

  #write(values, kind) {
    this.screen.write(values);
    for (const [target, text] of values) this.note(kind, { by: 'page', target, text });
    return 'compare';
  }

  #recall() {
    if (!this.#recalled) {
      this.#recalled = { asking: true };
      this.askRecall();
    }
    return this.#recalled;
  }

  // The page works out which square the words mean. Until it knows, the model's calls wait.
  deciding() {
    this.#undecided = this.active;
  }

  // The words mean this square. With null the model decides.
  means(colour) {
    const finished = this.#finished();
    this.#meant = colour;
    this.#decided();
    if (finished && !this.#finished() && this.#isIdle()) this.#askIn(0);
    else this.#reconsider();
  }

  #isIdle() {
    return this.active && !this.#steps.speaking && !this.#busy;
  }

  #decided() {
    this.#undecided = false;
    this.#letGo();
  }

  waitFor(ms) {
    clearTimeout(this.#patience);
    this.#patience = ms > 0 && !this.#hits ? setTimeout(() => this.waitFor(0), ms) : null;
    this.#letGo();
    return Boolean(this.#patience);
  }

  #later(go) {
    const waits = this.#undecided || this.#patience;
    if (waits) this.#held.push(go);
    return waits;
  }

  #letGo() {
    if (this.#undecided || this.#patience) return;
    for (const go of this.#held.splice(0)) go();
  }

  #reconsider() {
    if (this.#passedOver && this.#isIdle()) this.#askAgain();
  }

  screenMoved() {
    if (!this.active) return;
    if (!this.screen.unchanged) this.#pressed = [];
    if (this.#replay) return this.#resume();
    this.#fillSure();
    if (this.#steps.running) return this.#steps.moved();
    if (this.#askWhenMoved) return this.#ask();
    this.#refresh();
    if (this.#comparing) this.#goOn();
  }

  handle(event) {
    if (event.type === 'response.output_item.done' && event.item?.type === 'function_call') {
      this.#call(event.item);
    } else if (this.active) {
      this.#follow(event);
    }
  }

  #follow(event) {
    switch (event.type) {
      case 'conversation.item.created':
        this.#admittedLayout = this.#screenshots.get(event.item?.id) ?? this.#admittedLayout;
        break;
      case 'input_audio_buffer.speech_started':
        this.#replayed = event.audio_start_ms < this.#replayedMs;
        this.#askWhenMoved = false;
        this.#comparing = false;
        clearTimeout(this.#timer);
        this.note('speech_started', { ms: event.audio_start_ms, replayed: this.#replayed });
        this.#steps.speechStarted();
        if (!this.#replayed) this.waitFor(0);
        this.#decided();
        break;
      case 'input_audio_buffer.speech_stopped': {
        const leftOver = !this.#replayed && !this.#settled;
        if (!this.#replayed) {
          this.#keepLast();
          this.#keepBefore();
          this.#request = null;
          this.#send = null;
          this.#recalled = null;
          this.#transcribing = false;
          this.screen.transcripts = null;
          this.#lacked = Infinity;
          if (!leftOver) this.screen.forget?.();
          this.#settled = false;
          this.#meant = null;
          this.#hits = 0;
          this.#askedAgain = false;
        }
        this.#steps.speechStopped({ sameRequest: this.#replayed });
        this.#passedOver = false;
        this.#waited = false;
        this.#fruitless = 0;
        this.#restart = false;
        this.#last = null;
        this.#pressed = [];
        if (this.task.asksStop) this.hold(MAX_HOLD_MS);
        this.note('speech_stopped', { ms: event.audio_end_ms, replayed: this.#replayed, ...(leftOver && { leftOver }) });
        this.#askIn(AFTER_SPEECH_MS);
        break;
      }
      case 'response.created':
        clearTimeout(this.#timer);
        this.#asked = false;
        this.#askWhenMoved = false;
        this.#busy = true;
        this.#plan += 1;
        this.#steps.begin(this.#plan, this.#admittedLayout);
        this.#called = false;
        this.#held = [];
        this.note('response_started', { layout: this.#admittedLayout });
        break;
      case 'response.output_item.done':
        for (const { text, transcript } of event.item?.content ?? []) {
          const said = (text ?? transcript ?? '').trim();
          if (said) this.note('text', { text: said });
        }
        break;
      case 'response.done':
        this.note('response_done', { status: event.response?.status });
        this.#steps.end(this.#plan);
        break;
      case 'error':
        this.#fail(errorOf(event));
        break;
    }
  }

  #call(item) {
    if (this.#later(() => this.#call(item))) return;
    if (this.#calls.has(item.call_id)) return;
    this.#calls.add(item.call_id);
    if (item.name !== 'wait' && !this.#steps.cut) {
      this.#takeUp();
      if (this.askRecall && !this.#finished()) this.#recall();
    }
    this.#steps.add(this.#plan, item);
  }

  #takeUp() {
    const kept = this.#kept.splice(0).filter(({ layout }) => layout === this.#admittedLayout);
    for (const step of kept) this.#steps.add(this.#plan, step);
  }

  #mayWait({ name, arguments: input }) {
    return this.task.keepsSteps && name !== 'wait' && !this.screen.sends(parsePoint(input) ?? {});
  }

  #stepped({ step, outcome, output }) {
    if (step.name === 'wait') {
      if (outcome === 'ok') this.#waited = true;
      if (!this.#called) this.forgetKept();
    } else {
      this.#called = true;
      if (outcome === 'hit') {
        this.#fruitless = 0;
        this.#hits += 1;
      } else if (!['stale', 'replaced', 'speaking', 'spoken', 'dropped'].includes(outcome) && !this.screen.wasFixed) this.#fruitless += 1;
      const missed = !this.task.plans && ['empty', 'another'].includes(outcome);
      if (missed && step.arguments === this.#last && this.#hits > 0) this.#restart = true;
      this.#last = step.arguments;
      // A kept step is older than the last sentence, so it doesn't settle what that sentence says.
      if (step.told && outcome === 'hit') this.screen.settled.delete(this.#steps.done.at(-1));
      const pressed = step.name === 'click' && ['hit', 'empty'].includes(outcome);
      if (pressed) this.#pressed.push(parsePoint(step.arguments) ?? parseCoordinate(step.arguments));
    }
    const kept = outcome === 'spoken' && this.#mayWait(step);
    if (kept) this.#kept.push({ ...step, told: true, layout: this.screen.layout });
    if (!this.active || step.told) return;
    this.send({
      type: 'conversation.item.create',
      item: { type: 'function_call_output', call_id: step.call_id, output: kept ? notApplied('kept') : output },
    });
  }

  #fail({ code, message }) {
    this.note('error', { code, message });
    if (FATAL_ERRORS[code]) this.end(FATAL_ERRORS[code]);
    else if (this.#asked) this.#released();
  }

  #released() {
    if (this.#later(() => this.active && this.#released())) return;
    const { cut, handedBack } = this.#steps;
    const answered = this.#busy;
    if (cut !== 'spoken') this.#kept = [];
    this.#asked = false;
    this.#busy = false;
    if (!this.#called) this.#fruitless += 1;
    const isOver = this.#waited || this.#fruitless >= MAX_FRUITLESS || this.#steps.done.length >= this.task.maxSteps;
    this.#done = isOver || handedBack || (Boolean(this.askRecall) && this.#fruitless > 0);
    const goesOn = this.#waited && this.#stillStands();
    this.#passedOver = !this.#counted().length && (this.#waited || this.#fruitless >= MAX_FRUITLESS);
    if (this.#steps.speaking) this.#refresh();
    else if (this.#finished()) this.#pause();
    else if (goesOn || (this.#restart && !this.#waited)) this.#startOver(goesOn ? 'wait' : 'miss', goesOn);
    else if (this.#askAgain()) return;
    else if (isOver || (this.askRecall ? answered : this.#called || this.#done)) this.#goOn();
    else {
      this.#refresh();
      this.#askIn(REPROMPT_MS);
    }
  }

  #askAgain() {
    if (!this.#passedOver || this.#askedAgain || !this.#wantsClicks()) return false;
    this.#askedAgain = true;
    this.#fruitless = 0;
    this.#startOver('passed_over', false);
    return true;
  }

  #startOver(after, goesOn) {
    this.#goesOn = goesOn;
    this.#restart = false;
    this.#passedOver = false;
    this.#waited = false;
    this.#hits = 0;
    this.#last = null;
    this.#pressed = [];
    this.note('restart', { after });
    clearTimeout(this.#timer);
    this.#askWhenMoved = false;
    this.#busy = true;
    this.restart();
  }

  #keepLast() {
    const { kind, times, which } = this.#request ?? {};
    if (which || (kind !== 'number' && !this.#counted().length)) return;
    const colour = this.#mostlyClicked() ?? null;
    this.last = { times: kind === 'number' && colour ? times : null, colour };
  }

  #keepBefore() {
    const clicked = this.#counted();
    if (clicked.length) this.#before = clicked;
  }

  #wantsClicks() {
    if (this.#finished()) return false;
    return Boolean(this.#meant) || (!this.#request?.unsure && ['no_end', 'number'].includes(this.#request?.kind));
  }

  #finished() {
    const { kind, error, times = A_FEW } = this.#request ?? {};
    const counts = kind === 'number' || (kind === 'unclear' && !error && !this.#endless);
    const ends = counts && !this.task.plans;
    return kind === 'stop' || (ends && this.#counted().length >= times);
  }

  #stillStands() {
    return this.#request?.kind === 'no_end' && this.#hits > 1 && this.#mostlyClicked() !== undefined;
  }

  // A click on another square, from before the page knew which one the words mean, does not count.
  #counted() {
    return this.#steps.done.filter((colour) => !this.#meant || colour === this.#meant);
  }

  #mostlyClicked() {
    const clicked = this.#counted();
    return clicked.find((colour) => clicked.filter((one) => one === colour).length / clicked.length >= ONE_COLOUR);
  }

  get #stuck() {
    if (!this.task.stopsWhenStuck || this.screen.moving) return false;
    const last = this.#pressed.at(-1);
    return this.#pressed.filter(({ x, y }) => Math.hypot(x - last.x, y - last.y) <= SAME_SPOT).length >= MAX_FRUITLESS;
  }

  #pause() {
    this.#settled = this.#request?.kind !== 'stop' && !this.screen.question;
    this.#refresh();
    const { unsure, which } = (this.#finished() && this.#request) || {};
    const colour = this.#mostlyClicked() ?? unsure?.colour;
    const { isOpen } = this.#send ?? {};
    const how = { ...(which && { which }), ...(isOpen && { isOpen }), ...(this.#stuck && { stuck: true }) };
    this.note('waiting', { ...(unsure && { unsure: { ...unsure, colour } }), ...how });
  }

  #askIn(delay) {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#ask(), delay);
  }

  #ask() {
    this.#askWhenMoved = this.screen.moving;
    if (this.#askWhenMoved || this.#busy) return;
    if (this.#finished() || this.#stuck) return this.#pause();
    this.#show();
    this.#asked = true;
    this.#called = false;
    this.send({ type: 'response.create' });
    this.note('asked');
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.note('unanswered');
      this.#released();
    }, UNANSWERED_MS);
  }

  #refresh() {
    const idle = !this.#asked && !this.#busy && !this.screen.moving;
    if (idle && this.#shownLayout !== this.screen.layout) this.#show();
  }

  #show(text = null) {
    const id = `screen_${this.#screenshots.size + 1}`;
    this.#shownLayout = this.screen.layout;
    this.#screenshots.set(id, this.#shownLayout);
    this.send({
      type: 'conversation.item.create',
      item: {
        id,
        type: 'message',
        role: 'user',
        content: [
          { type: 'input_image', image_url: this.screenshot() },
          ...(text ? [{ type: 'input_text', text }] : []),
        ],
      },
    });
    this.note('screenshot', { id, layout: this.screen.layout });
  }
}
