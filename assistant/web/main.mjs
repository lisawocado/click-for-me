// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import * as clickLoop from './agent.mjs';
import { computer } from './computer_task.mjs';
import { form, SETTLE_MS } from './form.mjs';
import { job } from './job.mjs';
import { namesFrom } from './listed_names.mjs';
import { CAREFUL_MS, timeAfter } from './pace.mjs';
import { Pointer } from './pointer.mjs';
import { clicks, leadsOf, meaning, parseRequest, question, requestQuestion, sortedWish } from './request.mjs';
import { HEIGHT, squares, WIDTH } from './screen.mjs';
import { tab } from './tab.mjs';
import { clicking } from './text_clicks.mjs';
import { secondQuestion, secondWish } from './text_nickname.mjs';
import { pointing } from './text_pointing.mjs';
import { transcribing } from './text_words.mjs';
import { web } from './web.mjs';
import { Website } from './website.mjs';

const SAMPLE_RATE = 16_000;
const MAX_UNSENT_BYTES = 256 * 1024;
const OPEN_TIMEOUT_MS = 30_000;
const CLOSE_TIMEOUT_MS = 1000;
const QUESTION_TIMEOUT_MS = 10_000;
const LIST_TIMEOUT_MS = 30_000; // A small card with several users needs more than ten seconds for a list of steps.
const CHUNK_MS = 32;
const KEPT_SILENCE_CHUNKS = 4;
const RECENT_CHUNKS = 32;
const KEPT_CHUNKS = 320;
const SAME_REQUEST_GAP = 62;
const ONE_WORD = 50;
const A_MINUTE = 1875;
const MAX_OPEN = 20;
// How much surer than of anything else the model has to be, chosen on 876 recorded sentences. A Send is easier to hold
// back, because it costs the user one more sentence and not a value.
const HEARS_A_STOP = 1;
const SURELY_A_STOP = 3;
const NOT_FOR_THE_FORM = 4;
// 1 of 238 stops came further than that on the full model, 4 came further than 3. It costs 1 of 183 orders its early start.
const FOR_THE_FORM = 4;
// No stop came further than this on either model, so a stop in the longer answer counts no more.
const NO_STOP = 7;
const NOT_A_WISH_TO_SEND = 3;
// "Send it to Grandma!" between friends can come close to that. From here on the page asks "Shall I send the order now?".
const MAYBE_NO_WISH_TO_SEND = 0;
// The steps wait 3 seconds for the question about a stop, so the one beside it has to be faster. Its second look, only at
// words that are most likely for somebody else, has as long again.
const BELONGING_TIMEOUT_MS = 2000;
const OVERRULING_TIMEOUT_MS = clickLoop.MAX_HOLD_MS - 200;
// What has to go again comes with the longer answer, on an L4 after 3.1 s in half of all sentences and at most 4.3 s.
const WANTS_TIMEOUT_MS = clickLoop.MAX_HOLD_MS + 1000;
const AGAIN_TIMEOUT_MS = 3000;
const NOTHING = { send: 'no' };
const after = (ms, value) => new Promise((resolve) => setTimeout(resolve, ms, value));
const PAUSE = Array(22).fill(new ArrayBuffer(1024));
const SERVER_BUSY = 'The server is busy with another session. Close that one, or press Start again in a minute.';
// What the browser calls it when there is no microphone to be had, and what to do then.
const NO_MICROPHONE = {
  NotAllowedError: 'The microphone is not allowed. Allow the microphone in the settings of this website, at the left of its address, and press Start again.',
  NotFoundError: 'No microphone was found. Connect one and press Start again.',
};
const TASKS = { squares, form, computer, tab, web, job };
const tabId = globalThis.chrome?.sidePanel && Number(new URLSearchParams(location.search).get('tab'));
const NOUNS = { click: 'click', type_text: 'text' };
const OUTCOMES = {
  empty: ({ kind }) => `${kind === 'click' ? 'clicked' : 'typed'}, but nothing changed`,
  stale: ({ kind }) => `${NOUNS[kind]} not applied, the screen had changed`,
  speaking: ({ kind }) => `${NOUNS[kind]} not applied, you were speaking`,
  finished: ({ kind }) => `${NOUNS[kind]} not applied, your request was finished`,
  waiting: ({ kind }) => `${NOUNS[kind]} not applied, the model had chosen to wait`,
  invalid: ({ kind }) => `${NOUNS[kind]} not applied, no valid ${kind === 'click' ? 'x and y' : 'text'}`,
  spoken: ({ kind }) => `${NOUNS[kind]} not applied, you had started to speak`,
  unasked: ({ kind }) => `${NOUNS[kind]} not applied, you had not asked to send the form`,
  early: ({ kind }) => `${NOUNS[kind]} not applied, the form did not show yet what you said`,
  replaced: ({ kind }) => `${NOUNS[kind]} not applied, a newer plan had started`,
  dropped: ({ kind }) => `${NOUNS[kind]} not applied, the plan had stopped before it`,
  after_stop: ({ kind }) => `${NOUNS[kind]} not applied, the session had stopped`,
};

const WAITING = 'Waiting for you to speak';
const STUCK = 'The model is stuck. It clicked the same spot three times and nothing changed. Tell it what to do next.';
const STOPPED = 'I heard a stop. Say “go on” or what to change';

// The silence that the server has waited for stays out of a recording, apart from its beginning.
const trimmed = () => Math.ceil(clickLoop.silenceOf(task) / CHUNK_MS) - KEPT_SILENCE_CHUNKS;

// A sentence that puts nothing into the form.
const isEmpty = (said) => Boolean(said) && [...screen.order, 'unclear'].every((name) => said[name] === '-');

// The user has said this while the page was asking whether it should send.
const isAboutSend = ({ answers }) => Boolean(answers) && answers === task.asksReply?.to;
const byId = (id) => document.getElementById(id);
const canvas = byId('screen');
const context = canvas.getContext('2d');
let task;
let screen;
let pointer;
let session = null;
// What was said and done since the task was chosen. It stays when the session ends.
let notes = [];
let trace = [];
let changedAt = null;
let prompted = '';
let stopped = false;
let mouse;
let pressed = null;

if (globalThis.tabCall) byId('task').add(new Option('Web page', 'web'));
if (globalThis.tabCall) byId('task').add(new Option('Browser job', 'job'));
if (tabId) {
  const website = new Website(tabId, (reason) => session?.end(reason));
  globalThis.tabCall = (method, arg) => website[method](arg);
  byId('task').add(new Option('Browser job', 'job', true, true));
  byId('task').add(new Option('Practice page in this tab', 'tab'));
}
showTask();

function showTask() {
  task = TASKS[byId('task').value];
  const made = new task.Screen({
    tabId,
    onMoved: () => made === screen && screenMoved(),
    onEnd: (reason) => made === screen && session?.end(reason),
  });
  screen = made;
  notes = [];
  Object.assign(canvas, task.size ?? { width: WIDTH, height: HEIGHT });
  pointer = task.means ? new Pointer(screen) : null;
  pointer?.shifted(mouse && placeOf(mouse));
  screen.draw(context);
  canvas.setAttribute('aria-label', task.label);
  byId('hint').textContent = task.hint;
  byId('names').disabled = !task.asksRecallAgain;
  byId('pacing').hidden = !task.automatic;
  byId('dictating').hidden = !task.dictation;
  byId('typing').hidden = !task.typed;
  byId('marker').hidden = true;
}

// The side panel of an extension can't ask for the microphone itself.
async function needMicrophone() {
  const { state } = await navigator.permissions.query({ name: 'microphone' });
  if (state === 'granted') return;
  await chrome.tabs.create({ url: 'microphone.html' });
  throw new Error('allow the microphone in the new tab, then come back and press Start again.');
}

function clearLog() {
  trace = [];
  changedAt = null;
  byId('marker').hidden = true;
  byId('log').replaceChildren();
}

function status(text) {
  byId('status').textContent = text;
}

function waiting({ unsure, which }) {
  if (which) return 'Which square do you mean?';
  return unsure ? `Do you want ${clicks(unsure.times, 'more ')} on ${unsure.colour}?` : WAITING;
}

function note(kind, fields = {}) {
  const row = { at_ms: Math.round(performance.now() * 10) / 10, kind, ...fields };
  if (kind === 'waiting' && (screen.question || row.which || row.unsure)) row.question = screen.question || waiting(row);
  trace.push(row);
  if (kind === 'speech_started') status('Hearing you…');
  else if (kind === 'speech_stopped') {
    changedAt = { at: row.at_ms, what: 'the server heard you stop' };
    status('Working…');
  } else if (kind === 'restart') status('Working…');
  else if (kind === 'waiting' && row.stuck && !stopped) status(STUCK);
  else if (kind === 'waiting') status(row.ending || (!screen.moving && screen.prompt) || (stopped ? STOPPED : waiting(row)));
  else if (kind === 'pointed') addLine('You', `pointed at the ${row.colour} square`);
  else if (kind in NOUNS) showAction(row);
  else if (kind === 'change' && row.target) addLine('Page', `wrote “${row.value}” into ${row.target}, as you said${task.goesOnAfterChange ? '' : ', and stopped'}`);
  else if (kind === 'prepared') addLine('Page', 'got the form ready to send, as you said');
  else if (kind === 'emptied') addLine('Page', `emptied ${row.target}, as you said`);
  else if (kind === 'emptied_late') addLine('Page', `understood too late that ${row.targets.join(' and ')} should be empty. Please say it again.`);
  else if (kind === 'filled') addLine('Page', `wrote “${row.text}” into ${row.target}, as you said`);
  else if (kind === 'gives_time' && row.wait > CAREFUL_MS) addLine('Page', `waits, because “${row.heard}” sounds unfinished`);
  else if (kind === 'elsewhere') addLine('Page', 'took that as not meant for the form. If it was, please say it again.');
  else if (kind === 'text') addLine('Model', `said “${row.text}”`);
  else if (kind === 'wish' && row.error) addLine('Page', `could not find out what you want: ${row.error}`);
  else if (kind === 'wish' && row.steps?.length) addLine('Page', `is going to ${row.steps.map(({ does }) => does).join(', then ')}`);
  else if (kind === 'step') addLine('Page', `did it: ${row.does}`);
  else if (kind === 'held') addLine('Page', `did not do it: ${row.does}`);
  else if (kind === 'typed') {
    addLine('You', `wrote “${row.text}”`);
    status('Working…');
  } else if (kind === 'request' && row.error) addLine('Page', `could not ask what kind of request that was: ${row.error}`);
  else if (['recalled', 'transcribed'].includes(kind) && row.error) addLine('Page', `could not ask what you said: ${row.error}`);
  else if (kind === 'error') addLine('Server', row.message ?? row.code ?? 'unknown error');
}

function addLine(who, text) {
  const line = document.createElement('li');
  const name = document.createElement('b');
  name.textContent = who;
  line.append(name, ` ${text}`);
  byId('log').prepend(line);
}

function showAction(row) {
  const applied = row.outcome === 'hit' || row.outcome === 'empty';
  let text = (task.outcomes[row.outcome] ?? OUTCOMES[row.outcome])(row);
  if (applied) {
    if (screen.message) text += ` (${screen.message.replace(/\.$/, '')})`;
    if (row.kind === 'click') {
      const marker = byId('marker');
      marker.style.left = `${(100 * row.x) / canvas.width}%`;
      marker.style.top = `${(100 * row.y) / canvas.height}%`;
      marker.dataset.by = row.by;
      marker.hidden = false;
    }
    if (row.by === 'model' && changedAt) {
      row.since_change_ms = Math.round(row.at_ms - changedAt.at);
      const seconds = (row.since_change_ms / 1000).toFixed(2);
      if (seconds !== '0.00') text += `, ${seconds} s after ${changedAt.what}`;
    }
  }
  addLine(row.by === 'model' ? 'Model' : 'You', text);
}

function screenMoved() {
  screen.draw(context);
  pointer?.shifted(mouse && placeOf(mouse));
  byId('marker').hidden = true;
  note('moved', { layout: screen.layout, ...screen.state });
  changedAt = { at: trace.at(-1).at_ms, what: task.changed };
  showPrompt();
  if (session?.ready) session.agent.screenMoved?.();
}

function placeOf({ clientX, clientY }) {
  const box = canvas.getBoundingClientRect();
  return { x: ((clientX - box.x) * canvas.width) / box.width, y: ((clientY - box.y) * canvas.height) / box.height };
}

function showPrompt() {
  if (session && screen.prompt) status(screen.prompt);
  else if (session && prompted && byId('status').textContent === prompted) status(stopped ? STOPPED : WAITING);
  prompted = screen.prompt;
}

function clicked({ x, y }, stale = false) {
  const { layout, moving } = screen;
  if (moving) return;
  const target = stale ? null : screen.click(x, y, 'user');
  note('click', { by: 'user', outcome: stale ? 'stale' : target ? 'hit' : 'empty', [task.target]: target, x, y, layout });
}

window.addEventListener(
  'pointermove',
  (event) => {
    if (!mouse) pointer?.shifted(placeOf(event));
    mouse = event;
  },
  true,
);
canvas.addEventListener('pointermove', (event) => {
  const { x, y } = placeOf(event);
  pointer?.move(x, y);
});
canvas.addEventListener('pointerleave', () => pointer?.leave());
canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = placeOf(event);
  pressed = pointer && { x, y, ...pointer.aim(x, y) };
  if (event.pointerType === 'touch') pointer?.press(x, y);
});
canvas.addEventListener('click', (event) => {
  if (!pointer) return clicked(placeOf(event));
  if (!pressed) return;
  const { colour: meant, squares: seen, ...place } = pressed;
  pressed = null;
  if (meant) pointer.point(meant);
  clicked(place, seen !== screen.squares);
});
for (const type of ['scroll', 'resize']) window.addEventListener(type, () => pointer?.shifted(mouse && placeOf(mouse)));

function realtimeUrl(server, model) {
  const url = new URL('/v1/realtime', server.replace(/^http/, 'ws'));
  url.search = new URLSearchParams({ duplex: '1', autostart: '0', model });
  return url;
}

class Session {
  #media = null;
  #audio = null;
  #socket = null;
  #ended = false;
  #url = null;
  #chunks = [];
  #said = [];
  #sentence = [];
  #open = [];
  #agreed = null;
  #held = {};
  #slow = new Set();
  #question = '';
  #from = null;
  #until = -Infinity;
  #continued = false;
  #began = null;
  #waiting = null;
  #burst = 0;
  #kindQuestion = null;
  #toHalt = [];
  #questions = new AbortController();
  #lastQuestions = new AbortController();
  #sentences = 0;
  #settled = 0;
  #stopper = 0;
  #stopped = false;
  #loop = task.loop ?? clickLoop;

  constructor(model) {
    this.model = model;
    this.ready = false;
    stopped = false;
    const mine = notes;
    this.agent = new this.#loop.Agent({
      screen,
      task,
      notes,
      note: (kind, fields) => {
        if ((session && session !== this) || notes !== mine) return;
        const said = this.#said;
        this.#remember(kind, fields);
        note(kind, fields);
        if (this.#said === said) return;
        this.#lastQuestions.abort();
        this.#lastQuestions = new AbortController();
        if (task.asksStop) this.#askStop(this.#sentence);
        if (task.givesTime) this.#giveTime(this.#open.at(-1));
        if (task.asksKind) this.#askKind(this.#said);
        // A loop that brings its own question starts with it now.
        this.agent.said?.(this.#continued);
      },
      ask: (parts, signal) => this.#askList(parts, signal),
      recorded: () => this.#sentence,
      askSend: task.asksSend && (() => this.#askSend()),
      askRecall: task.asksRecall && (() => this.#askRecall()),
      askWords: task.asksWords && (() => this.#askWords()),
      restart: () => this.#restart(),
      send: (event) => this.#send(event),
      screenshot: () => canvas.toDataURL('image/jpeg', 0.9),
      end: (reason) => this.end(reason),
    });
  }

  async open(server) {
    try {
      const url = realtimeUrl(server, this.model);
      if (!navigator.mediaDevices) throw new Error('the microphone needs https or localhost.');
      if (tabId) await needMicrophone();
      await this.#attach(screen);
      if (this.#ended) return;
      status('Waiting for the microphone…');
      this.#media = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (this.#ended) return this.#closeMicrophone();
      this.#media.getAudioTracks()[0].onended = () => this.end('The microphone was disconnected.');
      this.#audio = new AudioContext({ sampleRate: SAMPLE_RATE });
      await this.#audio.audioWorklet.addModule('mic_worklet.mjs');
      if (this.#ended) return;
      const capture = new AudioWorkletNode(this.#audio, 'mic-capture');
      capture.port.onmessage = ({ data }) => this.#sendAudio(data);
      this.#audio.createMediaStreamSource(this.#media).connect(capture).connect(this.#audio.destination);
      status('Connecting…');
      this.#connect(url);
    } catch (error) {
      this.end(NO_MICROPHONE[error.name] ?? `Could not start: ${error.message}`);
    }
  }

  // Stop can come while the tab is being opened.
  async #attach(tab) {
    try {
      await tab.attach?.();
    } finally {
      if (this.#ended && !session) tab.detach?.();
    }
  }

  #remember(kind, { ms, replayed, leftOver, outcome, target, text, x, y } = {}) {
    if (kind === 'speech_started') {
      this.#from = replayed ? null : Math.floor(ms / CHUNK_MS);
      this.#question = screen.question;
      this.#held = { ...screen.values };
      if (this.#open.length) this.#open.at(-1).clicked = screen.clicked;
      if (!this.#continues()) this.#began = Date.now();
    } else if (kind === 'speech_stopped' && this.#from !== null) {
      const until = Math.ceil(ms / CHUNK_MS);
      this.#sentence = this.#chunks.slice(this.#from, until - trimmed()).filter(Boolean);
      this.#continued = this.#continues();
      this.#said = [...(this.#continued ? this.#said : []), ...this.#sentence];
      const sentence = { sound: this.#sentence, answers: this.#question, held: this.#held, continues: this.#continued, agreed: this.#agreed };
      this.#open = [...(leftOver ? this.#open.slice(1 - MAX_OPEN) : []), sentence];
      this.#agreed = null;
      this.#until = until;
      this.#from = null;
    } else if (kind === 'type_text' && target && !text && this.#open.length) this.#emptied(target);
    else if (['type_text', 'click'].includes(kind) && target) this.#refilled();
    else if (kind === 'click' && outcome === 'finished' && screen.isChosen?.(x, y)) this.#open.at(-1).clicksAgain = true;
  }

  // As with what the user has asked for in words, so that the next sentence doesn't bring it back.
  #emptied(name) {
    const sentence = this.#open.at(-1);
    sentence.emptied = [...(sentence.emptied ?? []), name];
  }

  // The model may empty a box first and then type the new word into it.
  #refilled() {
    for (const one of this.#open) one.emptied = one.emptied?.filter((name) => !screen.values[name]);
  }

  // Words that go on after a short pause belong to the same request.
  #continues() {
    const soon = this.#from - this.#until < SAME_REQUEST_GAP;
    return this.agent.continues?.(soon) ?? soon;
  }

  async #giveTime(sentence) {
    const reported = performance.now();
    this.agent.waitFor(CAREFUL_MS);
    const { heard } = await this.#transcript(sentence);
    const wait = timeAfter(heard);
    if (this.#from !== null || sentence !== this.#open.at(-1) || this.#ended) return;
    const ms = Math.round(performance.now() - reported);
    note('gives_time', { heard, wait: this.agent.waitFor(wait - ms) ? wait : 0, ms });
  }

  // A stop has to last until something clearer is said, so every sentence keeps its question, and what they mean is put
  // together in the order in which they were said.
  #askStop(said) {
    const { signal } = this.#questions;
    const request = this.#answer(task.asksStop, said, signal);
    const belongs = task.asksBelonging ? this.#belongs(said, this.#open.at(-1), request, signal) : Promise.resolve({});
    const answer = this.#hear(request, belongs);
    // Not from both answers, or a late one about the stop would keep the form waiting.
    this.#open.at(-1).elsewhere = belongs.then(({ leads }) => leads?.not_for_the_form ?? 0);
    // The second look can only bring a value back. What a friend is told to send stays with the friend.
    this.#open.at(-1).isBroughtBack = belongs.then(({ isNews, overruled }) => Boolean(isNews || overruled));
    // The form waits for it a second longer than the steps wait for a stop.
    const asked = performance.now();
    const wants = request.then(async ({ kind, says, empties = [], sizes }) => {
      const isLate = performance.now() - asked > WANTS_TIMEOUT_MS;
      if (empties.length && isLate && !(await belongs).overruled) note('emptied_late', { targets: empties });
      const clears = says && kind !== 'unclear' && (kind === 'stop' || task.asksStop.clears?.(says));
      return { empties, sizes, ...(says && { clears: Boolean(clears), isToOther: task.asksStop.isToOther?.(says) }) };
    });
    const isOver = after(WANTS_TIMEOUT_MS).then(() => belongs);
    this.#open.at(-1).wants = Promise.race([wants, isOver.then(({ overruled }) => (overruled ? wants : {}))]);
    const isRemark = ({ kind, leads, error }) => kind === 'unclear' && !error && !(leads?.for_the_form > 0);
    this.#open.at(-1).isRemark = said.length > ONE_WORD && answer.then(isRemark);
    const [open, before, sentence] = [this.#open.at(-1), this.#stopped, ++this.#sentences];
    // The form waits for the answer about the reply, so it's asked now and not only when the form is compared.
    if (task.asksReply?.kinds.no_answer) this.#passOn().then(() => isAboutSend(open) && this.#replied(open));
    const understood = this.#understand(said, { answer, request }, open, before, sentence, signal);
    this.#stopped = understood.then(async (isStop) => {
      return isStop || ((await answer).isEarly && this.#stopLate(said, request, open, before, sentence, signal));
    });
  }

  // The steps have begun because the shorter answer was sure. If it was only a little surer, a stop in the longer one still
  // counts, but as always not one in an order. Of 62 wishes that sure, the longer answer took one for a stop, and three
  // more were to take the size off again, where stopping is right.
  async #stopLate(said, request, open, before, sentence, signal) {
    const [{ kind, says }, wasStopped] = await Promise.all([request, before]);
    const isStop = kind === 'stop' || (says && wasStopped && task.asksStop.holdsOnlySend?.(says));
    if (!isStop || (said.length <= ONE_WORD && !wasStopped) || screen.given((await this.#alone(open)).said) > 1) return false;
    return !signal.aborted && this.#understand(said, { answer: request, request }, open, before, sentence, signal);
  }

  // "Fiona has moved to Cambridge" is news for the form if the shirt is for Fiona, but sounds like talk with somebody else.
  // So a sentence that names something for the form is set aside only if a second look agrees. "One size up" and "on we go"
  // name nothing, and there the longer answer about the stop decides. The size that is written down then is a guess.
  async #belongs(said, sentence, request, signal) {
    const ask = (question) => this.#answer(question, said, AbortSignal.any([signal, AbortSignal.timeout(BELONGING_TIMEOUT_MS)]));
    const first = await ask(task.asksBelonging);
    if (!task.asksBelongingAgain || !(first.leads?.not_for_the_form > NOT_FOR_THE_FORM)) return first;
    // What is most likely for somebody else can wait until the longer answer is there. On an L4 that takes about 3 s.
    this.agent.holdLonger(clickLoop.MAX_HOLD_MS);
    const again = async () => {
      const { said: written } = await this.#alone(sentence);
      if (screen.given(written)) {
        const second = await ask(task.asksBelongingAgain);
        if (second.leads?.for_the_form > 0) return { ...second, isNews: true };
        if (screen.given({ ...written, Size: '' })) return first;
      }
      const { empties, sizes, continues } = await request;
      return empties || sizes || continues ? { overruled: first.leads } : first;
    };
    return Promise.race([again(), after(OVERRULING_TIMEOUT_MS, first)]);
  }

  // While somebody else talks, each of the two questions misses stops that the other one hears. If the second one is sure
  // that the words were for somebody else, they neither stop the steps nor start them again, unless the first one has
  // overruled it. Its answer is the shorter one, so where it decides alone, neither a stop nor an order waits for the other.
  // After a stop the steps begin again at once only if it is surer still, and "and don't send it" stops them again.
  async #hear(first, second) {
    const { leads, isNews, overruled } = await second;
    if (leads?.stop > HEARS_A_STOP) return { kind: 'stop', leads };
    if (leads?.not_for_the_form > NOT_FOR_THE_FORM) return { kind: 'unclear', leads };
    if (task.startsWhenSure && !isNews && leads?.for_the_form > (stopped ? NO_STOP : FOR_THE_FORM)) {
      return { kind: 'go_on', leads, ...((stopped || leads.for_the_form <= NO_STOP) && { isEarly: true }) };
    }
    return { ...(await first), ...(leads && { leads }), ...(overruled && { overruled }) };
  }

  async #understand(said, { answer: first, request }, open, before, sentence, signal) {
    const asked = performance.now();
    const written = task.asksRecall && this.#alone(open);
    if (task.fillsSure) this.#transcript(open);
    if (stopped) this.agent.hold();
    let answer = await first;
    if (answer.kind === 'stop' && sentence > this.#settled) {
      stopped = true;
      this.#stopper = Math.max(this.#stopper, sentence);
      this.agent.hold();
      // The first question alone can't stop an order, because it also hears a stop in "Medium, no, wait, small, for Ivy".
      // Its second look asks the same question again, so it can't judge a stop that only the other question heard.
      const isFromFirst = !(answer.leads?.stop > HEARS_A_STOP);
      if (isFromFirst && written && screen.given((await written).said) > 1) answer.kind = 'go_on';
      else if (isFromFirst && task.asksAgain && said.length <= ONE_WORD) {
        const again = await this.#answer(task.asksAgain, said, signal);
        if (again.heard !== undefined) answer = again;
        else answer.error = again.error;
      } else if (!isFromFirst) {
        // "No need to wait for me" sounds like a stop to the shorter question. The page stops at once, but the longer one
        // can take that back. A sure stop stays one if the longer answer speaks of stopping as well, because that can mix
        // in what somebody else says: "to stop and correct the direction to the bakery".
        if (sentence === this.#sentences && this.#from === null) status(STOPPED);
        const { kind, says, empties, sizes, continues } = await request;
        const isWish = empties || sizes || continues || !task.asksStop.saysStop?.(says ?? '');
        if (kind === 'go_on' && (isWish || answer.leads.stop <= SURELY_A_STOP)) answer = { ...answer, kind, says };
      }
    }
    const saidStop = answer.kind === 'stop';
    // After a stop, a remark doesn't start the steps again, and neither does a question that failed.
    // "And don't send it" after a stop holds back the Send as well, not only the Send.
    const isNoWish = answer.kind === 'unclear' || (answer.says && task.asksStop.holdsOnlySend?.(answer.says));
    if (isNoWish && (await before)) answer.kind = 'stop';
    if (signal.aborted) return false;
    this.#settled = Math.max(this.#settled, sentence);
    if (answer.kind === 'stop' && sentence === this.#settled) this.#forget(open);
    const { kind, ...rest } = answer;
    note('request', { asks: kind, ...rest, ms: Math.round(performance.now() - asked) });
    if (sentence === this.#sentences) {
      stopped = kind === 'stop';
      this.agent.understood(answer);
    } else if (stopped && kind !== 'stop' && sentence === this.#settled && this.#stopper <= sentence) {
      // A wish took the stop back, so what was said after it holds the steps no longer than usual.
      stopped = false;
      this.agent.hold(clickLoop.MAX_HOLD_MS);
    }
    if ([WAITING, STOPPED].includes(byId('status').textContent)) status(stopped ? STOPPED : WAITING);
    const changed = saidStop && task.asksChange && sentence === this.#sentences && (await this.#change(said, sentence, signal));
    if (!changed || !task.goesOnAfterChange) return kind === 'stop';
    stopped = false;
    status(WAITING);
    this.agent.changed();
    return false;
  }

  // After a stop the page brings back nothing from before it, also no yes, and a form that got ready in the meantime isn't
  // ready.
  #forget(last) {
    if (screen.ready) screen.heard();
    this.agent.forgetKept();
    Object.assign(screen, { said: {}, either: [] });
    for (const one of this.#open.slice(0, this.#open.indexOf(last) + 1)) one.isStopped = true;
  }

  // "Enough of Paris, write Tver" can be taken for a stop. The page has stopped by now, so it can ask what the sentence
  // still wants, and makes that one change, if the sentence written down has the same value: alone, that question hears a
  // city in "Freeze!". Anything said or clicked in the meantime counts more. Says if it changed one.
  async #change(said, sentence, signal) {
    const { layout } = screen;
    const open = this.#open.at(-1);
    const [{ heard, field, value, error }, { said: written }] = await Promise.all([
      this.#answer(task.asksChange, said, signal),
      this.#alone(open),
    ]);
    if (screen.moving) await after(SETTLE_MS);
    if (signal.aborted) return false;
    const current = sentence === this.#sentences && this.#from === null && layout === screen.layout;
    const isWritten = field && screen.isSame(value, written?.[field]);
    // If the steps had begun, the model may have made the change before the stop was heard.
    const isMade = isWritten && current && [screen.values, open.held].map((held) => screen.isSame(value, held[field])).join() === 'true,false';
    const target = isWritten && current ? (isMade ? field : screen.fill(field, value)) : null;
    note('change', { by: 'page', heard, field, value, written: written?.[field], target, error });
    // "Strike the small, I'll ask my sister." The model clicks the size again to take it off, but that came after the stop.
    // But not after "Wait, is the small one big enough?"
    const isAsked = /\?\s*$/.test(heard ?? '');
    const isStruck = !field && current && !isAsked && open.clicksAgain && screen.namesSize(heard, written);
    if (isStruck) {
      screen.write([['Size', '']]);
      note('emptied', { by: 'page', target: 'Size', text: '' });
      this.#emptied('Size');
    }
    return target !== null || isStruck;
  }

  // Only what was said last can be a wish to send, or the reply to the page's own question about it.
  async #askSend() {
    const { signal } = this.#lastQuestions;
    const asked = performance.now();
    const last = this.#open.at(-1);
    await this.#passOn();
    if (signal.aborted) return;
    const isReply = isAboutSend(last);
    const [answer, isNoWish, isMaybeNone, { isFinished, agreed }, isOpen] = await Promise.all([
      isReply ? this.#replied(last) : this.#answer(task.asksSend, this.#said, signal),
      this.#isNoWishToSend(NOT_A_WISH_TO_SEND),
      this.#isNoWishToSend(MAYBE_NO_WISH_TO_SEND),
      isReply ? {} : this.#finishes(),
      this.#isNoAnswer(last),
    ]);
    // “A small, sent to Miami, please” only says where it goes, and “Submit, or I'll tickle you!” is for a child. The
    // question easily takes both for a wish to send.
    const isNone = async () => task.asksSend.isAddress?.(await this.#heard()) || (await last.wants)?.isToOther;
    const isMaybe = isMaybeNone || (answer.kind === 'send' && !isReply && (await isNone()));
    if (signal.aborted) return;
    const order = JSON.stringify(screen.values);
    const isAgreed = !isNoWish && (isReply ? answer.kind === 'send' : agreed === order);
    if (isAgreed) this.#agreed = order;
    const kind = isAgreed ? 'send' : isNoWish || isMaybe || answer.kind === 'no_answer' ? 'not_send' : answer.kind;
    // A wish that may be none is asked about, just like “that's everything”.
    const isAsked = !isNoWish && !isAgreed && (isFinished || (isMaybe && answer.kind === 'send'));
    const how = { ...((isReply || isAgreed) && { isReply: true }), ...(isOpen && { isOpen }), ...(isAsked && { isFinished: true }) };
    note('request', { asks: kind, error: answer.error, ...how, ms: Math.round(performance.now() - asked) });
    this.agent.understoodSend({ ...answer, kind, ...how });
  }

  // Asked only once, also if the user goes on before the answer is there.
  #replied(wish) {
    wish.reply ??= this.#answer(task.asksReply, [wish.answers, ...wish.sound], this.#questions.signal);
    return wish.reply;
  }

  // An “um” is no reply. Whatever else the user has said with it, a value or a stop, is one.
  async #isNoAnswer(wish) {
    if (!task.asksReply?.kinds.no_answer || !isAboutSend(wish) || wish.isStopped) return false;
    if ((await this.#replied(wish)).kind !== 'no_answer') return false;
    const [{ said }, { empties, sizes }] = await Promise.all([this.#alone(wish), wish.wants]);
    return isEmpty(said) && !empties?.length && !sizes && !wish.isStopped;
  }

  // After an “um” the next sentence is the reply, also if it comes before the page knows that. By then the user may have
  // clicked something else, and that was another order.
  async #passOn() {
    let before;
    for (const one of this.#open) {
      const isSame = before && JSON.stringify(before.held) === JSON.stringify(one.held);
      if (isSame && !one.answers && (await this.#isNoAnswer(before))) one.answers = before.answers;
      before = one;
    }
  }

  // Asked beside the question about Send, which easily takes “that's everything” for a wish. Only its “finished” counts.
  #end(wish) {
    wish.end ??= this.#inTime(task.asksFinished, wish.sound);
    return wish.end;
  }

  // Whoever says “that's everything” is finished, but hasn't asked to send anything yet, unless another sentence did. If
  // they say nothing else, it takes nothing back from the order that they `agreed` to before.
  async #finishes() {
    if (!task.asksFinished || this.#slow.has(task.asksFinished)) return {};
    const replied = this.#open.findLastIndex(isAboutSend);
    const since = this.#open.slice(replied + 1);
    const [leads, kinds] = await Promise.all([Promise.all(since.map(({ elsewhere }) => elsewhere)), Promise.all(since.map((one) => this.#end(one)))]);
    const counts = since.map(({ answers, isStopped }, at) => !isStopped && (answers || !(leads[at] > NOT_A_WISH_TO_SEND)));
    const ends = kinds.map(({ kind }, at) => counts[at] && kind === 'finished');
    if (!ends.includes(true)) return {};
    const said = (await Promise.all(since.map((one) => this.#alone(one)))).map((one) => one.said);
    if (said.some((one, at) => counts[at] && !ends[at] && one?.send === 'yes')) return {};
    const isAll = said.every((one, at) => ends[at] && isEmpty(one));
    const reply = this.#open[replied];
    const agreed = reply ? (await this.#replied(reply)).kind === 'send' && JSON.stringify(reply.held) : since[0].agreed;
    return { isFinished: true, agreed: isAll && agreed };
  }

  // The last sentence and those that it goes on from after a short pause.
  #sameRequest() {
    return this.#open.slice(Math.max(0, this.#open.findLastIndex(({ continues }) => !continues)));
  }

  async #heard() {
    const all = await Promise.all(this.#sameRequest().map((one) => this.#transcript(one)));
    return all.map(({ heard }) => heard).join(' ');
  }

  // Two friends can say "go on, send it" to each other. What answers the page is for the page. If the user asked to send
  // just before such words, that wish still counts.
  async #isNoWishToSend(limit) {
    const last = this.#open.at(-1);
    const isNoSend = async (one) => (await one.isBroughtBack) || (await one.elsewhere) > limit;
    const earlier = this.#sameRequest().slice(0, -1);
    if (last.answers || !(await isNoSend(last))) return false;
    const wished = async (one) => !(await isNoSend(one)) && (await this.#alone(one)).said?.send === 'yes';
    return !(await Promise.all(earlier.map(wished))).includes(true);
  }

  // Every sentence that the form may not show yet, without words for somebody else and without a remark that comes after a
  // wish. What answers a question of the page always counts, and so does "My wife is called Ada" if the model has typed
  // Ada for it.
  async #wishes() {
    await this.#passOn();
    const isTyped = async (one) => screen.hasTyped?.((await this.#alone(one)).said);
    const isElsewhere = async (one) => !one.answers && (await one.elsewhere) > NOT_FOR_THE_FORM && !(await isTyped(one));
    const aside = await Promise.all(this.#open.map(async (one) => (await this.#isNoAnswer(one)) || isElsewhere(one)));
    const open = this.#open.filter((_, at) => !aside[at]);
    const isRemark = async (one) => (await one.isRemark) && !(await isTyped(one));
    const remarks = open.length > 1 ? await Promise.all(open.map(isRemark)) : [];
    return open.filter(({ answers }, at) => answers || !remarks[at] || !remarks.slice(0, at).includes(false));
  }

  #writeDown(sound, signal) {
    return this.#answer(task.asksRecall, sound, signal, (text) => ({ said: parseRequest(task.asksRecall, text) }));
  }

  // What one sentence says by itself, asked only once.
  #alone(wish) {
    wish.alone ??= this.#writeDown(wish.sound.slice(-A_MINUTE), this.#questions.signal);
    return wish.alone;
  }

  // What one sentence says by itself, heard by two questions if the task wants that or the user has listed names. If the
  // second one fails or takes too long, the first decides.
  async #twice(wish) {
    if ((task.hearsTwice || screen.names?.length) && !this.#slow.has(task.asksRecallAgain)) wish.again ??= this.#again(wish);
    const [{ said: first }, second] = await Promise.all([this.#alone(wish), wish.again]);
    return { first, second: second?.said, held: wish.held };
  }

  #again({ sound, held }) {
    return this.#inTime(task.asksRecallAgain, sound, (text) => ({ said: parseRequest(task.asksRecallAgain, text) }), held);
  }

  // A small card needs longer for this answer than the user should wait after every sentence. So one late answer is the last.
  async #inTime(question, sound, ...how) {
    const late = AbortSignal.timeout(AGAIN_TIMEOUT_MS);
    const answer = await this.#answer(question, sound.slice(-A_MINUTE), AbortSignal.any([this.#questions.signal, late]), ...how);
    if (late.aborted && answer.error) this.#slow.add(question);
    return answer;
  }

  async #askRecall() {
    const { signal } = this.#lastQuestions;
    const asked = performance.now();
    const last = this.#open.at(-1);
    const wishes = await this.#wishes();
    if (signal.aborted) return;
    if (!last.answers && !wishes.includes(last) && (await last.elsewhere) > NOT_FOR_THE_FORM) note('elsewhere');
    const sound = wishes.flatMap(({ sound, answers }, at) => [...(at ? (answers ? [answers] : PAUSE) : []), ...sound]).slice(-A_MINUTE);
    // A reply says nothing without the question of the page, and then the first question decides alone, for the sentences
    // before it as well. Only a listed name can depend on what the reply says by itself. What the user has clicked counts
    // like a sentence.
    const reply = wishes.findLastIndex(({ answers }) => answers);
    const heardIn = async (one) => {
      const { empties = [], sizes, clears } = await one.wants;
      const wants = { empties: [...empties, ...((clears !== false && one.emptied) || [])], sizes, clears };
      const at = wishes.indexOf(one);
      if (one.answers) {
        // Only after "one size up" does the page need to know if the reply names a size.
        const isAfterStep = (await Promise.all(wishes.slice(0, at).map((other) => other.wants))).some((other) => other.sizes);
        const size = isAfterStep ? (await this.#alone(one)).said?.Size : '';
        const { first, second } = screen.names?.length ? await this.#twice(one) : {};
        return { answers: one.answers, held: one.held, size, ...(first && { reply: first, again: second }), ...wants };
      }
      const isAlone = at <= reply && !one.again;
      const heard = isAlone ? { first: (await this.#alone(one)).said, held: one.held } : await this.#twice(one);
      return { ...heard, ...wants };
    };
    const clicked = (one) => (one.clicked ? [{ first: { ...one.clicked, isClick: true } }] : []);
    const opinions = this.#open.flatMap((one) => [
      ...(wishes.includes(one) ? [heardIn(one)] : []),
      ...clicked(one),
    ]);
    const written = () => (wishes.length > 1 ? this.#writeDown(sound, signal) : this.#alone(wishes[0]));
    const { said: all, error } = wishes.length ? await written() : { said: NOTHING };
    const given = [...(await Promise.all(opinions)), ...clicked(screen)];
    const { said: listed, opinions: named } = screen.listed(all, given);
    const heard = screen.counted(named);
    const alone = heard.map(({ first }) => first ?? null);
    const isNoWish = await this.#isNoWishToSend(NOT_A_WISH_TO_SEND);
    if (signal.aborted) return;
    const said = all && screen.weighed(screen.sorted(isNoWish ? { ...listed, send: 'no' } : listed, alone), heard);
    const [name, another] = said ? screen.differs(said) : [];
    const sure = name && !another ? await this.#askChanged(name, said, sound, wishes, signal) : said;
    if (signal.aborted) return;
    if (sure && !stopped) screen.said = sure;
    const [once, again] = ['first', 'second'].map((which) => given.map((one) => one[which] ?? null));
    note('recalled', { said: sure, ...(once.length > 1 && { alone: once }), ...(again.some(Boolean) && { again }), error, ms: Math.round(performance.now() - asked) });
    this.agent.recalled(sure);
  }

  async #askWords() {
    const { signal } = this.#lastQuestions;
    const asked = performance.now();
    const all = await Promise.all((await this.#wishes()).map((wish) => this.#transcript(wish)));
    if (signal.aborted) return;
    const sentences = all.map(({ heard = null }) => heard);
    note('transcribed', { sentences, error: all.find(({ error }) => error)?.error, ms: Math.round(performance.now() - asked) });
    this.agent.transcribed(sentences);
  }

  // Asked only once for each sentence, and what comes too late doesn't count.
  #transcript(wish) {
    const inTime = AbortSignal.any([this.#questions.signal, AbortSignal.timeout(AGAIN_TIMEOUT_MS)]);
    wish.transcript ??= this.#answer(task.asksWords ?? transcribing, wish.sound.slice(-A_MINUTE), inTime);
    return wish.transcript;
  }

  // The question about a change names one field only, and for “Rome, small.” often none. So beside a size a third question
  // is asked about the name or city, at the same time.
  async #askChanged(name, said, sound, wishes, signal) {
    const isWanted = screen.saysSize(said) && this.#isWanted(said[name], name, wishes, signal);
    const change = await this.#answer(task.asksChange, sound, signal);
    const isOpen = !change.field || screen.isSizeOf(said, change.field, change.value);
    return isOpen && (await isWanted) ? said : screen.changed(name, said, change);
  }

  // “Medium, and it goes to Rome” is a wish, “Medium. I hear it's raining in Rome” only mentions it. The last sentence with
  // the name or city counts.
  async #isWanted(value, name, wishes, signal) {
    const isSame = (word) => screen.isSame(value, screen.spelled(word));
    const alone = await Promise.all(wishes.map((one) => this.#alone(one)));
    const at = alone.findLastIndex(({ said }) => isSame(said?.[name]));
    const entry = await this.#answer(task.asksEntry, wishes.at(at).sound.slice(-A_MINUTE), signal);
    return entry.kind === 'new_entry' && isSame(entry.value);
  }

  async #askKind(said) {
    this.#kindQuestion?.abort();
    const question = (this.#kindQuestion = new AbortController());
    const asked = performance.now();
    const { last } = this.agent;
    const meant = this.#askMeaning(said, last, () => request, question.signal);
    // Heard after "keep clicking", a stop said right after it sounds like "until I say stop". So this question is only
    // about what was said since its last answer. "Hang on" can also come before the first click.
    const mayHalt = task.asksHalt && (this.agent.clicksOn || this.#continued);
    this.#toHalt = mayHalt ? [...this.#toHalt, ...this.#sentence] : [];
    const halts = mayHalt && this.#answer(task.asksHalt, this.#toHalt, question.signal);
    const request = this.#answer(clicking, said, question.signal);
    let heard = await request;
    if (heard.kind !== 'stop' && (await halts)?.kind === 'stop') heard = { kind: 'stop' };
    if (question.signal.aborted) return;
    this.#toHalt = [];
    const answer = this.agent.inContext(heard);
    const { kind, ...rest } = answer;
    note('request', { asks: kind, ...rest, ms: Math.round(performance.now() - asked) });
    this.agent.understood(answer);
    const mayRepeat = heard.kind === 'click' || heard.goesOn || (kind === 'unclear' && !heard.error);
    if (!mayRepeat || !last?.times) return;
    const { square, repeats } = (await meant) ?? { repeats: 'leave' };
    if (question.signal.aborted || repeats === 'leave') return;
    const { times, colour } = { ...last, ...(square && { colour: square }) };
    const asks = { again: 'repeat', ask: 'maybe_repeat', which: 'which_square' }[repeats];
    note('request', { asks, times, colour, ms: Math.round(performance.now() - asked) });
    if (repeats === 'which') this.agent.understood({ kind: 'stop', which: true });
    else this.agent.understood({ kind: 'number', times, ...(repeats === 'ask' && { unsure: last }) });
  }

  async #askMeaning(said, last, request, signal) {
    if (!pointer) return { repeats: 'leave' };
    const mouse = pointer.atTheEndOfTheWords(this.#began);
    mouse.then((colour) => (colour ? this.agent.deciding() : this.agent.means(null)));
    if (pointer.points(this.#began)) this.agent.deciding();
    else if (!last?.times && !(await mouse)) return null;
    const inTime = AbortSignal.any([signal, AbortSignal.timeout(QUESTION_TIMEOUT_MS)]);
    const answer = this.#ask(requestQuestion(pointing, this.model, said, SAMPLE_RATE, last), inTime);
    const text = await answer.catch(() => null);
    const clues = { last, mouse: await mouse, wordRule: task.wordRule };
    const spoken = parseRequest(pointing, text);
    const wish = sortedWish(spoken, clues);
    let meant = meaning(wish, clues);
    if (wish && !meant.square) {
      clues.kind = (await request()).kind;
      const second = secondQuestion(this.model, spoken.heard, wish, clues);
      if (second) meant = meaning(secondWish(await this.#ask(second, inTime).catch(() => null), spoken.heard, wish, clues), clues);
    }
    if (signal.aborted) return meant;
    if (meant.pointed) note('pointed', { colour: meant.square });
    this.agent.means(meant.square);
    return meant;
  }

  async #answer(question, said, signal, parse = (text) => parseRequest(question, text), about = undefined) {
    try {
      const { message, logprobs } = await this.#choice(requestQuestion(question, this.model, said, SAMPLE_RATE, about), signal);
      return { ...parse(message?.content), ...(question.leads && { leads: leadsOf(question, logprobs) }) };
    } catch (error) {
      return { kind: 'unclear', error: error.message };
    }
  }

  async #askList(parts, signal) {
    const body = question(this.model, parts, parts.sound ?? this.#said, SAMPLE_RATE);
    const text = await this.#ask(body, signal, LIST_TIMEOUT_MS).catch((error) => {
      // The browser only says that it did not work. Nothing in this task can be done without an answer.
      if (error.name === 'TypeError') this.end(`The server takes no questions from this page. Start it with ${location.origin} in --allowed-origins.`);
      throw error;
    });
    if (!text) throw new Error('the server gave no answer');
    return text;
  }

  async #ask(body, signal, timeout) {
    return (await this.#choice(body, signal, timeout)).message?.content;
  }

  async #choice(body, signal, timeout = QUESTION_TIMEOUT_MS) {
    const response = await fetch(new URL('/v1/chat/completions', this.#url.href.replace(/^ws/, 'http')), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
    });
    if (!response.ok) throw new Error(`the server answered ${response.status}`);
    return (await response.json()).choices?.[0] ?? {};
  }

  #restart() {
    const old = this.#socket;
    this.#socket = null;
    this.ready = false;
    const start = Math.max(0, this.#until - trimmed(), this.#chunks.length - RECENT_CHUNKS);
    this.#waiting = this.#chunks.slice(start);
    this.#until -= start;
    old.onmessage = ({ data }) => JSON.parse(data).type === 'session.closed' && old.close();
    old.onclose = () => this.#ended || this.#connect(this.#url);
    old.send(JSON.stringify({ type: 'session.close' }));
    setTimeout(() => old.close(), CLOSE_TIMEOUT_MS);
  }

  #replay() {
    const live = this.#waiting;
    this.#waiting = null;
    this.#chunks = [];
    this.#from = null;
    this.#until += this.#said.length + PAUSE.length;
    for (const pcm of [...this.#said, ...PAUSE, ...live]) this.#sendPcm(pcm);
    this.#burst = this.#socket.bufferedAmount;
    return this.#said.length * CHUNK_MS;
  }

  end(reason) {
    if (this.#ended) return;
    this.#ended = true;
    this.agent.stop();
    screen.detach?.();
    this.#kindQuestion?.abort();
    this.#questions.abort();
    this.#lastQuestions.abort();
    note('stopped', { reason });
    this.#closeMicrophone();
    const socket = this.#socket;
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: 'session.close' }));
      setTimeout(() => socket.close(), CLOSE_TIMEOUT_MS);
    } else socket?.close();
    session = null;
    status(reason);
    showRunning(false);
  }

  #connect(url) {
    this.#url = url;
    const socket = new WebSocket(url);
    this.#socket = socket;
    socket.onopen = () => socket.send(JSON.stringify(this.#loop.sessionUpdate(this.model, SAMPLE_RATE, task)));
    const refused = `${url.host} did not open a session. Is the server running?`;
    setTimeout(() => socket === this.#socket && !this.ready && this.end(refused), OPEN_TIMEOUT_MS);
    socket.onclose = () => socket === this.#socket && this.end(this.ready ? 'The server closed the connection.' : refused);
    socket.onmessage = ({ data }) => {
      if (session && session !== this) return;
      if (socket !== this.#socket) return;
      const event = JSON.parse(data);
      if (event.type === 'session.closed' || event.type === 'session.expired') {
        socket.close();
        this.end(`The server closed the session${event.reason ? ` (${event.reason})` : ''}.`);
      } else if (this.ready) {
        this.agent.handle(event);
      } else if (event.type === 'error') {
        const { code, message } = clickLoop.errorOf(event);
        this.end(code === 'resource_exhausted' ? SERVER_BUSY : `The server refused the session: ${message}`);
      } else if (event.type === 'session.created') this.#begin(event.session?.capabilities ?? {});
    };
  }

  #begin(capabilities) {
    if (this.#ended) return;
    if (capabilities.tool_mode !== 'declared' || !capabilities.supports_image_input) {
      this.end('This model cannot take both screenshots and a click tool.');
      return;
    }
    this.ready = true;
    note('session_ready', { model: this.model, task: byId('task').value });
    status('Listening');
    if (this.#waiting) this.agent.restarted(() => this.#replay());
    else this.agent.start?.();
  }

  #send(event) {
    if (this.#socket?.readyState === WebSocket.OPEN) this.#socket.send(JSON.stringify(event));
  }

  #sendAudio(pcm) {
    if (this.#ended) return;
    if (this.#waiting) this.#waiting.push(pcm);
    if (!this.ready || this.#waiting) return;
    if (this.#socket.bufferedAmount <= MAX_UNSENT_BYTES) this.#burst = 0;
    if (this.#socket.bufferedAmount > MAX_UNSENT_BYTES + this.#burst) {
      this.end('The connection is too slow for live audio.');
      return;
    }
    this.#sendPcm(pcm);
    if (this.#from === null) delete this.#chunks[this.#chunks.length - KEPT_CHUNKS];
  }

  #sendPcm(pcm) {
    this.#chunks.push(pcm);
    this.#send({ type: 'input_audio_buffer.append', audio: btoa(String.fromCharCode(...new Uint8Array(pcm))) });
  }

  #closeMicrophone() {
    for (const track of this.#media?.getTracks() ?? []) track.stop();
    if (this.#audio?.state !== 'closed') this.#audio?.close();
  }
}

function showRunning(running) {
  byId('start').disabled = running;
  byId('stop').disabled = !running;
  byId('settings').disabled = running;
  byId('download').disabled = running || trace.length === 0;
  byId('status').focus();
}

byId('controls').addEventListener('submit', (event) => {
  event.preventDefault();
  if (session) return;
  clearLog();
  if (screen.sent) showTask();
  if (task.asksRecallAgain) screen.names = namesFrom(byId('names').value);
  task = TASKS[byId('task').value];
  if (task.automatic && byId('pace').value === 'automatic') task = { ...task, ...task.automatic };
  if (task.dictation && byId('dictation').checked) task = { ...task, ...task.dictation };
  session = new Session(byId('model').value.trim());
  showRunning(true);
  session.open(byId('server').value.trim());
});

byId('task').addEventListener('change', () => {
  clearLog();
  byId('download').disabled = true;
  showTask();
  status('Ready');
});

byId('typing').addEventListener('submit', (event) => {
  event.preventDefault();
  if (!session?.ready) return;
  session.agent.typed(byId('typed').value);
  event.target.reset();
});

const stop = () => session?.end('Stopped');
byId('stop').addEventListener('click', stop);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') stop();
});

window.addEventListener('pagehide', stop);

byId('download').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(trace, null, 2)], { type: 'application/json' }));
  link.download = 'vlive-trace.json';
  link.click();
  URL.revokeObjectURL(link.href);
});
