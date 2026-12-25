// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import { ChromeTab } from './chrome_tab.mjs';
import * as listLoop from './list.mjs';
import { context, examplesOf, HOW_TO_ANSWER, justBefore, missing, oneOf, soFar, stepsTool } from './list_question.mjs';
import { argumentsOf } from './request.mjs';
import { HEIGHT, WIDTH } from './screen.mjs';

export class TabScreen {
  constructor({ tabId, onMoved, onEnd }) {
    Object.assign(this, { tab: new ChromeTab(tabId), onMoved, onEnd });
    this.message = '';
    this.prompt = '';
    this.picture = null;
    this.closed = true;
  }

  async attach() {
    this.closed = false;
    try {
      await this.tab.open((reason) => this.onEnd(reason));
    } finally {
      // Stop came while the tab was being opened.
      if (this.closed) this.tab.close();
    }
  }

  detach() {
    this.closed = true;
    this.tab.close();
  }

  heard() {
    this.prompt = '';
  }

  controls() {
    return this.tab.controls();
  }

  // Returns false when the step was not done. `prompt` then tells the user why.
  async take({ name, text, then }) {
    const refused = (await this.tab.act(name, text)) ?? (then && (await this.tab.act(then, null)));
    this.prompt = refused ?? '';
    return !refused;
  }

  // Takes a new picture of the page.
  async look() {
    this.picture = await this.tab.picture();
    this.onMoved();
  }

  click() {
    this.message = 'Click in the tab itself.';
    return null;
  }

  draw(context) {
    context.fillStyle = 'rgb(60, 64, 72)';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    if (this.picture) {
      const { width, height } = this.picture;
      const scale = Math.min(WIDTH / width, HEIGHT / height);
      const [w, h] = [width * scale, height * scale];
      context.drawImage(this.picture, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
      return;
    }
    context.fillStyle = 'white';
    context.font = '24px sans-serif';
    context.fillText('When you ask about the page, the picture', 40, HEIGHT / 2 - 16, WIDTH - 80);
    context.fillText('that the model gets of it is shown here.', 40, HEIGHT / 2 + 20, WIDTH - 80);
  }
}

const LIST =
  'A user talks to an assistant that operates a web page. You hear what the user said. ' +
  HOW_TO_ANSWER +
  'Write the wish as one plain request, also when the user only hints at it by saying what is missing, wanted or forgotten ' +
  'here, or who brings, makes or takes care of something for it. ' +
  'It does not matter whether that is said to the assistant. ' +
  'Then list the steps on this page that this wish needs, in order. ' +
  'A step presses a button or adds a text: it is typed into a text field and the button of that field is pressed. ' +
  'If the user says stop, cancels it or takes everything back, the list is empty. ' +
  'It is also empty for a question, a remark or thinking aloud. ' +
  'Add no step that the user has not asked for, and never make up a value. ' +
  'If something can only be chosen after another step has changed the page, list only the steps that are possible now. ' +
  'You will be asked again. ' +
  'List in “also_fits” every other button that the words of the user fit just as well as the one that you have listed. ' +
  'Otherwise “also_fits” is empty.\n' +
  'Examples from another page, with the buttons “Lunch” and “Dinner”, a text field “Guests” with its button ' +
  '“Add guest”, a text field “Drinks” with its button “Add drink”, and the buttons “Invite by mail” and ' +
  '“Invite by phone”:\n';
const EXAMPLES = examplesOf([
  {
    heard: 'Lunch, uh, no, make it dinner, and add Tom and Mia.',
    not_meant: 'Lunch',
    wish: 'have dinner and add Tom and Mia to the guests',
    steps: [
      { press: 'Dinner' },
      { add: 'Tom', to: 'Guests' },
      { add: 'Mia', to: 'Guests' },
    ],
  },
  { heard: 'We still need Ben.', wish: 'add Ben to the guests', steps: [{ add: 'Ben', to: 'Guests' }] },
  { heard: 'Oh, I forgot Kim!', wish: 'add Kim to the guests', steps: [{ add: 'Kim', to: 'Guests' }] },
  { heard: 'Oh, I forgot my umbrella.', wish: 'nothing' },
  { heard: 'Paul said he takes Ruth along.', wish: 'add Ruth to the guests', steps: [{ add: 'Ruth', to: 'Guests' }] },
  { heard: 'Ben still needs a new coat.', wish: 'nothing' },
  { heard: 'Grandma is doing the punch.', wish: 'add punch to the drinks', steps: [{ add: 'punch', to: 'Drinks' }] },
  { heard: 'Grandma is doing her taxes.', wish: 'nothing' },
  { heard: 'The juice is missing.', wish: 'add juice to the drinks', steps: [{ add: 'juice', to: 'Drinks' }] },
  { heard: 'My phone is missing.', wish: 'nothing' },
  {
    heard: 'My aunt brings Ida, and, um, Leo, no, only Ida.',
    not_meant: 'and, um, Leo',
    wish: 'add Ida to the guests',
    steps: [{ add: 'Ida', to: 'Guests' }],
  },
  {
    heard: 'Put Nina down. Nina? No, Lena.',
    not_meant: 'Put Nina down. Nina? No',
    wish: 'add Lena to the guests',
    steps: [{ add: 'Lena', to: 'Guests' }],
  },
  { heard: 'Invite them now, please.', wish: 'invite the guests', steps: [{ press: 'Invite by mail' }], also_fits: ['Invite by phone'] },
  { heard: 'Invite them by phone.', wish: 'invite the guests by phone', steps: [{ press: 'Invite by phone' }] },
  { heard: 'Invite them. Oh, wait, not yet.', not_meant: 'Invite them', wish: 'nothing' },
]);

// A text that only stands in its field has not reached the page yet. The harmless button right after the field takes it over,
// so the two are one thing and one step.
function usable(controls) {
  const things = controls.map((control, i) => {
    const next = controls[i + 1];
    return { ...control, own: control.field && next?.harmless && !next.field ? next.name : '' };
  });
  return things.filter(({ name }) => !things.some(({ own }) => own === name));
}

function question({ controls, done, before, missed }) {
  const things = usable(controls);
  const fields = things.filter(({ field }) => field).map(({ name }) => name);
  const buttons = things.filter(({ field }) => !field).map(({ name }) => name);
  const add = fields.length && { add: { type: 'string' }, to: oneOf(fields) };
  const seen = things
    .map(({ name, field, own }) => `${field ? 'text field' : 'button'} “${name}”${own && ` with its button “${own}”`}`)
    .join('; ');
  return {
    instructions: LIST + EXAMPLES,
    tool: stepsTool({ ...add, press: oneOf(buttons) }, buttons),
    before: [context(`On the page, in this order: ${seen}.\n${justBefore(before)}${soFar(done)}${missing(missed)}`)],
    maxTokens: 400,
  };
}

// A step that names nothing on the page makes the whole list useless.
function read(text, { controls }) {
  const { heard, not_meant: notMeant, wish, steps: named, also_fits: others } = argumentsOf(text);
  const things = usable(controls);
  const all = named.map(({ add, to, press }) =>
    add
      ? { name: to, text: add, then: things.find(({ name }) => name === to)?.own, does: `write “${add}” into ${to}` }
      : { name: press, text: null, does: `press “${press}”` },
  );
  const wrong = all.find((step) => !controls.some(({ name }) => name === step.name));
  if (wrong) throw new Error(`the model named “${wrong.name}”, which is not on the page`);
  const buttons = controls.filter(({ field }) => !field).map(({ name }) => name);
  const big = controls.filter(({ harmless }) => !harmless).map(({ name }) => name);
  const steps = all.map((step) => (big.includes(step.name) ? { ...step, big: [step.name] } : step));
  return { heard, notMeant, wish, others: buttons.filter((name) => others?.includes(name)), follow: '', steps, ending: '' };
}

export const tab = {
  Screen: TabScreen,
  loop: listLoop,
  list: { question, read, can: 'You can only press the buttons and fill in the text fields of this page.' },
  target: 'target',
  hint: 'Press Start and say what to do on the practice page. The model can use this one page and nothing else.',
  label: 'The last picture of the practice page that the model got',
  outcomes: {},
};
