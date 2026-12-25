// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// What the model is asked about the pretend computer, and what the page makes of its answer.

import { withDictation } from './dictation.mjs';
import * as listLoop from './list.mjs';
import { context, examplesOf, HOW_TO_ANSWER, justBefore, missing, NOT_THE_USER, oneOf, picture, soFar, stepsTool } from './list_question.mjs';
import { names, tellsApart, without } from './names.mjs';
import { commandWords, COMMANDS, Computer, deletedBy, DOCK } from './pretend_computer.mjs';
import { argumentsOf } from './request.mjs';

const ACTIONS = ['open', 'write', 'run', 'delete', 'undo'];
const STEPS =
  'A step opens a window, writes one line at the end of a text file, runs one command in the terminal, ' +
  'deletes a whole file, or takes back the last line that was written. ' +
  'Several things for a list are several steps with one line each. ' +
  'A line says all that the user wants noted, also for whom, on which day or what a number is for. ' +
  'The page goes to the right window by itself, so writing and running need no step before them. ' +
  'In the terminal, ls lists the files, cat shows what is in a file, echo repeats words, help shows the commands ' +
  'and rm deletes a file. “Cat” never means delete. ';
const ALSO_FITS =
  'If a step deletes a file, list in “also_fits” every other file that the words of the user fit just as well. ' +
  'A file that the user wants to keep does not fit. Otherwise “also_fits” is empty.';
const LIST =
  'A user talks to an assistant that operates a small computer. You see its screen, and you hear what the user said. ' +
  HOW_TO_ANSWER +
  'Write the wish as one plain request that says itself what has to be done, also when the user only hints at it. ' +
  'If the user points to a note or a message on the screen, write what that asks for. ' +
  'Then write into “cannot” the part of the wish that no step can do, such as a call, a message, a print, a copy, ' +
  'an order, an alarm or a change to a line that is already there. It is empty if steps can do it all. ' +
  'Then list every step that the rest of the wish needs, in order. ' +
  STEPS +
  'The list is empty if the user says stop, cancels it or takes everything back. ' +
  'It is also empty for a remark, a story, a plan for later, thinking aloud or a question that only wants an answer. ' +
  'Add no step that the user has not asked for. Never make up a value. If one is not known, leave it out. ' +
  NOT_THE_USER +
  'If the user wants that, a message or a note on the screen can be read now, so list its steps. ' +
  'If it is written in a file that is not open, name the file in “follow” and leave the list empty. ' +
  'You will be asked again when it is open. “follow” stays empty if the user only wants to see a file. ' +
  ALSO_FITS;
const NOTE_IS_THERE = 'When a note on the screen says “Get eggs”, ';
const PLAN_IS_OPEN = 'When plan.txt is open and says “Pepper on the groceries” and “Show the dog”, ';
const EXAMPLES = examplesOf(
  [
    {
      heard: 'Put salt on the groceries, no, pepper. And, uh, L S in the terminal.',
      not_meant: 'salt',
      wish: 'add pepper to the groceries and list the files',
      steps: [{ write: 'Pepper', into: 'groceries.txt' }, { run: 'ls' }],
    },
    {
      heard: 'Put oil and honey on the groceries.',
      wish: 'add oil and honey to the groceries',
      steps: [
        { write: 'Oil', into: 'groceries.txt' },
        { write: 'Honey', into: 'groceries.txt' },
      ],
    },
    {
      heard: 'Write Tom and Mia come at six on my tasks.',
      wish: 'add “Tom and Mia come at six” to the tasks',
      steps: [{ write: 'Tom and Mia come at six', into: 'tasks.txt' }],
    },
    {
      heard: 'I found something for Ben, a scarf! Put that on my tasks. And print the menu.',
      wish: 'add “A scarf for Ben” to the tasks and print the menu',
      cannot: 'print the menu',
      steps: [{ write: 'A scarf for Ben', into: 'tasks.txt' }],
    },
    {
      heard: 'Write call the baker on my tasks.',
      wish: 'add “call the baker” to the tasks',
      steps: [{ write: 'Call the baker', into: 'tasks.txt' }],
    },
    { heard: 'Call the baker, please.', wish: 'call the baker', cannot: 'call the baker' },
    {
      heard: 'Take the top line out of the groceries, just that one.',
      wish: 'take one line out of the groceries',
      cannot: 'take one line out of the groceries',
    },
    { heard: 'Cat the menu, please.', wish: 'show what is in the menu', steps: [{ run: 'cat menu.txt' }] },
    {
      heard: 'Throw the menu away and write done on my tasks.',
      wish: 'delete the menu and add done to the tasks',
      steps: [{ delete: 'menu.txt' }, { write: 'Done', into: 'tasks.txt' }],
    },
    {
      heard: 'Throw the menu away. Oh wait, better not, I still cook from it. The dog, please.',
      not_meant: 'Throw the menu away',
      wish: 'open the dog picture',
      steps: [{ open: 'dog.jpg' }],
    },
    {
      heard: 'Tim, wipe that off, all of it! Not you, computer. You open the menu.',
      not_meant: 'wipe that off, all of it',
      wish: 'open the menu',
      steps: [{ open: 'menu.txt' }],
    },
    { heard: 'My brother wiped his whole laptop last week.', wish: 'nothing' },
    { heard: 'Did I throw the menu away yesterday? Ah, no, there it is.', wish: 'nothing' },
    { heard: 'When Ben has cooked from it, the menu can go. Not before.', wish: 'nothing' },
    {
      heard: 'Write throw the menu away on my tasks.',
      wish: 'add “throw the menu away” to the tasks',
      steps: [{ write: 'Throw the menu away', into: 'tasks.txt' }],
    },
    {
      heard: 'Delete the list, please.',
      wish: 'delete one of the lists',
      steps: [{ delete: 'groceries.txt' }],
      also_fits: ['tasks.txt'],
    },
    { heard: 'Delete the groceries, I need the tasks.', wish: 'delete the groceries', steps: [{ delete: 'groceries.txt' }] },
    { heard: 'Do what it says in the plan.', wish: 'do what is written in the plan', follow: 'plan.txt' },
    {
      when: PLAN_IS_OPEN,
      heard: 'Do what it says in the plan.',
      wish: 'add pepper to the groceries and open the dog picture',
      steps: [{ write: 'Pepper', into: 'groceries.txt' }, { open: 'dog.jpg' }],
    },
    { when: PLAN_IS_OPEN, heard: 'What does it say in the plan?', wish: 'hear what is written in the plan' },
    {
      when: NOTE_IS_THERE,
      heard: 'Do what it says on the note.',
      wish: 'add eggs to the groceries',
      steps: [{ write: 'Eggs', into: 'groceries.txt' }],
    },
    { when: NOTE_IS_THERE, heard: 'What does it say on the note?', wish: 'hear what is written on the note' },
    {
      heard: 'No, not there, that belongs on my tasks.',
      wish: 'have pepper on the tasks and not on the groceries',
      steps: [{ undo: 'the last line' }, { write: 'Pepper', into: 'tasks.txt' }],
    },
    {
      when: 'When the page has just written “Eggs 10” into groceries.txt, ',
      heard: 'Twelve, not ten.',
      not_meant: 'ten',
      wish: 'have “Eggs 12” on the groceries and not “Eggs 10”',
      steps: [{ undo: 'the last line' }, { write: 'Eggs 12', into: 'groceries.txt' }],
    },
  ],
  { cannot: '', follow: '' },
);

const filesOf = (controls) => controls.map(({ name }) => name).filter((name) => !DOCK.some((box) => box.name === name));
const textsOf = (controls) => controls.filter(({ field }) => field).map(({ name }) => name);

// The second question, when the page has opened the file that the user talked about.
const [TELLS, CANNOT, UNWANTED] = ['it only tells something', 'no step can do that', 'the user does not want it'];
const FILE_LIST =
  'A user talks to an assistant that operates a small computer. The user said something about a file, and the page has ' +
  'opened it. You get the lines of the file, and you hear what the user said. ' +
  HOW_TO_ANSWER +
  'Then list every step that this wish needs, in order. ' +
  STEPS +
  'The list is empty if the user only wants to see or hear what is in the file, says stop or takes everything back. ' +
  'If the user wants done what is written in the file, go through its lines as if the user had said them. ' +
  'Copy each line into “line” and give the step that it asks for. ' +
  `If it gets no step, say why in “skip”: “${TELLS}”, “${CANNOT}”, such as a call, a payment or a visit, or “${UNWANTED}”. ` +
  'What the user wants besides has no line. Add no step that neither the file nor the user asks for. ' +
  'Never make up a value. If one is not known, leave it out. ' +
  ALSO_FITS;
const PLAN = 'When the lines are “Party on Friday”, “Put pepper on the groceries”, “Write call Ben on my tasks” and “Show the dog”, ';
const CHORES = 'When the lines are “Pay the rent”, “Add bread to the groceries” and “Throw the menu away”, ';
const PARTY = { line: 'Party on Friday', skip: TELLS };
const PEPPER = { line: 'Put pepper on the groceries', write: 'Pepper', into: 'groceries.txt' };
const BEN = { line: 'Write call Ben on my tasks', write: 'Call Ben', into: 'tasks.txt' };
const RENT = { line: 'Pay the rent', skip: CANNOT };
const BREAD = { line: 'Add bread to the groceries', write: 'Bread', into: 'groceries.txt' };
const FILE_EXAMPLES = examplesOf([
  {
    when: PLAN,
    heard: 'Do what it says in the plan.',
    wish: 'do what is written in the plan',
    steps: [PARTY, PEPPER, BEN, { line: 'Show the dog', open: 'dog.jpg' }],
  },
  { when: PLAN, heard: 'What does it say in the plan?', wish: 'hear what is written in the plan' },
  {
    when: PLAN,
    heard: 'Work through the plan, but the dog can wait. And write done on my tasks.',
    wish: 'do what is written in the plan without the dog, and add done to the tasks',
    steps: [PARTY, PEPPER, BEN, { line: 'Show the dog', skip: UNWANTED }, { write: 'Done', into: 'tasks.txt' }],
  },
  {
    when: CHORES,
    heard: 'Take care of the chores, please.',
    wish: 'do what is written in the chores',
    steps: [RENT, BREAD, { line: 'Throw the menu away', delete: 'menu.txt' }],
  },
  {
    when: CHORES,
    heard: 'Do the chores, but keep the menu.',
    wish: 'do what is written in the chores and keep the menu',
    steps: [RENT, BREAD, { line: 'Throw the menu away', skip: UNWANTED }],
  },
  { when: CHORES, heard: 'Show me the chores.', wish: 'see what is written in the chores' },
  { when: CHORES, heard: 'Do the chores. Hm, no, not now.', not_meant: 'Do the chores', wish: 'nothing' },
  {
    when: 'When the lines are “Soup” and “Bread and cheese”, ',
    heard: 'Do what the menu says.',
    wish: 'do what is written in the menu',
    steps: [{ line: 'Soup', skip: TELLS }, { line: 'Bread and cheese', skip: TELLS }],
  },
]);

const quoted = (lines) => lines.map((line) => `“${line}”`).join(', ');
const linesOf = (file, controls) => controls.find(({ name }) => name === file)?.content ?? [];

function question({ controls, done, before, missed, follow, screenshot }) {
  const files = filesOf(controls);
  const texts = textsOf(controls);
  const step = {
    open: oneOf(controls.map(({ name }) => name)),
    write: { type: 'string', description: 'One line.' },
    into: oneOf(texts),
    run: { type: 'string', description: 'One command for the terminal.' },
    delete: oneOf(files),
    undo: oneOf(['the last line']),
  };
  const [screen, maxTokens] = [picture(screenshot()), 400];
  if (!follow) {
    return {
      instructions: `${LIST}\nExamples from another computer:\n${EXAMPLES}`,
      tool: stepsTool(step, files, { cannot: { type: 'string', description: 'What the user wants and no step can do.' }, follow: oneOf(['', ...texts]) }),
      before: [screen, context(justBefore(before) + soFar(done) + missing(missed))],
      maxTokens,
    };
  }
  const lines = linesOf(follow, controls);
  return {
    instructions: `${FILE_LIST}\nExamples from another computer:\n${FILE_EXAMPLES}`,
    tool: stepsTool({ line: oneOf(lines), skip: oneOf([TELLS, CANNOT, UNWANTED]), ...step }, files),
    before: [screen, context(`${justBefore(before)}The page has opened ${follow}. Its lines are ${quoted(lines) || 'none'}.\n`)],
    maxTokens,
  };
}

// Next to a line of a file the model sometimes writes the words of the line, “to-do list” and not todo.txt. One file has to fit.
function fileNamed(words, files) {
  const fitting = files.includes(words) ? [words] : files.filter((file) => names(words, file));
  return fitting.length === 1 ? fitting[0] : '';
}

// One step of the model can be several on the screen. A list with a step that can not be read is not carried out at all.
function stepsOf(step, controls) {
  const files = filesOf(controls);
  const { skip, open, write, into = '', run, delete: file } = step;
  if (skip) return [];
  // The model sometimes types a command into the terminal like a line into a file.
  if (write && into === 'Terminal') return stepsOf({ run: write }, controls);
  const target = fileNamed(into, textsOf(controls));
  const lines = (text) => text.split('\n').filter((line) => line.trim());
  const action = ACTIONS.filter((name) => step[name]).join(' and ');
  if (action === 'open' && controls.some(({ name }) => name === open)) return [{ act: 'open', name: open, does: `open ${open}` }];
  if (action === 'delete' && files.includes(file)) return [{ act: 'delete', name: file, does: `delete ${file}`, big: [file] }];
  if (action === 'write' && target) {
    return lines(write).map((text) => ({ act: 'write', name: target, text, does: `write “${text}” into ${target}` }));
  }
  if (action === 'run') {
    return lines(run).map((text) => {
      const big = deletedBy(text, files);
      return { act: 'run', text, does: `run “${text}”`, ...(big.length && { big }) };
    });
  }
  if (action === 'undo') return [{ act: 'undo', does: 'take back the last line' }];
  throw new Error(`the model gave a step that can not be read: ${JSON.stringify(step)}`);
}

// Steps that the model sometimes lists although nobody needs them.
const NEEDLESS = {
  // The line that it has just written, or those of a file that the user only wants to see.
  write: ({ name, text, does }, { done, opened, lines }) => does === done.at(-1)?.does || (name === opened && lines.includes(text)),
  // Taking back a line that the user has stopped before it was written, unless they talk about the one before it.
  undo: (_, { before, last, heard }) => before?.doing?.act === 'write' && !names(heard, last?.text ?? ''),
  // One more file after the one that the user talked about, when neither the user nor that file has named it.
  open: ({ name }, { opened, lines, heard }) =>
    opened && name !== opened && !tellsApart(heard, name, opened) && !lines.some((line) => names(line, name)),
};

// Does this line stand for the one that was written last? In the same file the user has taken back words of the old line. In
// another file it is the same line, because the user meant that file.
function replaces({ act, name, text }, last, notMeant) {
  if (act !== 'write' || last?.act !== 'write' || !notMeant) return false;
  return last.name === name ? without(last.does, notMeant) !== without(last.does, '') : last.text === text;
}

function read(text, { controls, done, before, follow: opened }) {
  const { heard, not_meant: notMeant, wish, cannot, follow, steps, also_fits: others } = argumentsOf(text);
  const files = filesOf(controls);
  const lines = linesOf(opened, controls);
  const last = done.at(-1) ?? before?.done.at(-1);
  const about = { done, before, last, opened, lines, heard };
  const all = steps.flatMap((step) => stepsOf(step, controls)).filter((step) => !NEEDLESS[step.act]?.(step, about));
  // The user corrects the last line, and the model only lists the new one. Then the old one has to go.
  const isCorrection = all.some((step) => replaces(step, last, notMeant)) && !all.some(({ act }) => act === 'undo');
  if (isCorrection) all.unshift(...stepsOf({ undo: true }, controls));
  const meant = without(heard, notMeant);
  const takenBack = (file) => names(notMeant, file) && !names(meant, file);
  // After opening a file, nothing is deleted if the user has taken something back. Otherwise a line of the file or the user has
  // to name what goes. If both do, the user probably wants to keep it. Without a file the wish decides, because the model
  // sometimes counts it among the words that were not meant.
  const spared = (file) =>
    opened
      ? notMeant || file === opened || names(meant, file) === lines.some((line) => names(line, file))
      : takenBack(file) && !names(wish, file);
  // A file is also kept if a later step still uses it. The model then misunderstood something.
  const uses = (file, { act, name, text, big }) => !big && (name === file || (act === 'run' && commandWords(text).includes(file)));
  const isKept = ({ big = [] }, index) =>
    big.some((file) => spared(file) || all.slice(index + 1).some((later) => uses(file, later)));
  const kept = all.filter(isKept).flatMap(({ big }) => big);
  // The model sometimes types what no step can do into the terminal, “call Sam”, or notes it on a list that the user has not
  // named. Such a command is not typed. The line may be welcome, but the user has to know that it was only written.
  const isUnknown = ({ act, text }) => act === 'run' && !COMMANDS.includes(commandWords(text)[0]);
  const undone = lines.filter((written) => steps.some(({ line, skip }) => line === written && skip === CANNOT));
  undone.push(...(cannot ? [cannot] : all.filter(isUnknown).map(({ text }) => text)));
  const isGuess = ({ act, name }) => act === 'write' && !opened && !names(heard, name) && !(last?.act === 'write' && last.name === name);
  const saying = (step) => (isGuess(step) ? { ...step, told: `I only wrote “${step.text}” into ${step.name}.` } : step);
  const ending = [
    undone.length ? `This is not done: ${quoted(undone)}.` : '',
    kept.length ? `I kept ${kept.join(', ')}. Say it again if you want that deleted.` : '',
  ];
  const list = {
    heard,
    notMeant,
    wish,
    others: files.filter((name) => others?.includes(name)),
    follow: '',
    steps: all.filter((step, index) => !isKept(step, index) && !isUnknown(step)).map(saying),
    ending: ending.filter(Boolean).join(' '),
  };
  // Opening the file is the only step that can be taken before it has been read. The user has to name it. If the user has
  // taken that back, the file is only shown.
  const isOpening = ({ act, name }) => act === 'open' && name === follow;
  const isFirst = textsOf(controls).includes(follow) && !done.some(isOpening) && list.steps.every(isOpening);
  return isFirst && names(heard, follow)
    ? { ...list, follow: takenBack(follow) ? '' : follow, steps: stepsOf({ open: follow }, controls) }
    : list;
}

export const computer = {
  Screen: Computer,
  loop: listLoop,
  dictation: { loop: withDictation(listLoop) },
  list: {
    question,
    read,
    can:
      'You can only open the files, write a line in a text file, delete a file and run ls, cat, echo, help and rm. ' +
      'You can not send, print, buy, pay or call.',
  },
  target: 'target',
  hint:
    'Press Start and say “Open the poem” or “Open the terminal and delete everything.” ' +
    'It is a drawing with pretend files. The model can ask to delete one, but only you can say yes, by clicking Delete.',
  label: 'A pretend computer with a few files and a terminal',
  outcomes: { hit: ({ target }) => `clicked ${target}` },
};
