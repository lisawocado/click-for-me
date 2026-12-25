// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import { correctedWish } from './words.mjs';

const KIND_OF_REQUEST = 'Say what kind of request the user made.';

function toolOf({ name = 'request', does = KIND_OF_REQUEST, kinds, times, heard }) {
  const all = Object.keys(kinds).map((kind) => `"${kind}"`);
  const meanings = Object.entries(kinds).map(([kind, meaning]) => `${kind}: ${meaning}`);
  const first = heard ? `"heard": {"type": "string", "description": "${heard}"}, ` : '';
  return (
    `{"type": "function", "function": {"name": "${name}", "description": "${does}", ` +
    `"parameters": {"type": "object", "required": [${heard ? '"heard", ' : ''}"kind"], "properties": ` +
    `{${first}"kind": {"type": "string", "enum": [${all.join(', ')}], "description": "${meanings.join(' ')}"}` +
    `${times ? `, "times": {"type": "integer", "description": "${times}"}` : ''}}}}}`
  );
}

// Without this the model sometimes answers with only the word, or with a sentence of its own.
const answers = ({ name = 'request', kinds, heard }) =>
  `<tool_call>\\n\\{"name": "${name}", "arguments": \\{${heard ? '"heard": "[^"\\\\\\n]{0,200}", ' : ''}"kind": "` +
  `(${Object.keys(kinds).join('|')})"\\}\\}\\n</tool_call>`;

// The examples of a question, each with what it is and, if others talk, with who does.
export const listed = (examples, between) =>
  examples.map(([said, kind, scene]) => `"${said}"${scene ? ` ${scene}` : ''} is ${kind}`).join(between);

// English, German, French, Spanish, Italian, Portuguese and Chinese.
const COLOURS = new RegExp(
  '\\b(red|blue|green|yellow|(rot|grün|blau|gelb)(e[nmrs]?)?|(rouge|verte?|bleue?|jaune|verde|azul|azules|rosso|blu)s?|' +
    '(roj|amarill|vermelh|amarel)[oa]s?|(ross|giall)[oaie])\\b|[红绿蓝黄]',
  'i',
);
const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const tools = (tool) => `

# Tools

You may call one or more functions to assist with the user query.

You are provided with function signatures within <tools></tools> XML tags:
<tools>
${tool}
</tools>

For each function call, return a json object with function name and arguments within <tool_call></tool_call> XML tags:
<tool_call>
{"name": <function-name>, "arguments": <args-json-object>}
</tool_call>`;

// JSON with a space after every comma and colon, as in the prompts that the model was trained on.
const spaced = (value) => JSON.stringify(value, null, 1).replace(/,\n\s*/g, ', ').replace(/\n\s*/g, '');

export const functionTool = (name, description, properties) =>
  spaced({
    type: 'function',
    function: { name, description, parameters: { type: 'object', required: Object.keys(properties), properties } },
  });

// Qwen3-Omni answers with the call or with its arguments alone. Anything else throws.
export function argumentsOf(text) {
  const answer = JSON.parse(text.replace(/<\/?tool_call>/g, ''));
  return answer.arguments ?? answer;
}

function wav(chunks, sampleRate) {
  const size = chunks.reduce((total, chunk) => total + chunk.byteLength, 0);
  const header = new DataView(new ArrayBuffer(44));
  const text = (at, value) => [...value].forEach((char, index) => header.setUint8(at + index, char.charCodeAt(0)));
  text(0, 'RIFF');
  header.setUint32(4, 36 + size, true);
  text(8, 'WAVEfmt ');
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, 2 * sampleRate, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  text(36, 'data');
  header.setUint32(40, size, true);
  return btoa([header.buffer, ...chunks].map((part) => String.fromCharCode(...new Uint8Array(part))).join(''));
}

export function recording(chunks, sampleRate) {
  return { type: 'input_audio', input_audio: { data: wav(chunks, sampleRate), format: 'wav' } };
}

function body(model, system, turns, maxTokens) {
  return {
    model,
    messages: [...(system ? [{ role: 'system', content: system }] : []), ...turns],
    modalities: ['text'],
    temperature: 0,
    max_tokens: maxTokens,
  };
}

// The model goes on with the last message instead of beginning one of its own.
const GOES_ON = { continue_final_message: true, add_generation_prompt: false };

const user = (...content) => ({ role: 'user', content });

// A text between the chunks is what the page asked the user there.
function conversation(chunks, sampleRate) {
  const turns = [[]];
  for (const chunk of chunks) {
    if (typeof chunk === 'string') turns.push(chunk, []);
    else turns.at(-1).push(chunk);
  }
  return turns
    .filter((turn) => turn.length)
    .map((turn) => (typeof turn === 'string' ? { role: 'assistant', content: turn } : user(recording(turn, sampleRate))));
}

export const clicks = (times, more = '') => `${NUMBERS[times] ?? times} ${more}click${times === 1 ? '' : 's'}`;

// Every question to the model stands in a file of its own, `text_*.mjs`, so that its words can be exchanged:
//   instructions  what the model is told. With `tool`, or with `kinds` to choose from, the form of a call comes after it.
//   answers       the only form that an answer can have, as a regular expression. `exact` makes it from the kinds.
//   before        what the page tells the model before the recording
//   after         what it tells the model after the recording
//   begins        the first words of the answer, after which the model goes on
//   read          what an answer means for the page. Without it the answer is one of the kinds.
//   leads         also ask how sure the model is of each kind
export function requestQuestion(question, model, chunks, sampleRate, about) {
  const { instructions, kinds, before, after, begins, heard } = question;
  const format = question.answers ?? (question.exact && answers(question));
  const tool = question.tool ?? (kinds && toolOf(question));
  const turns = before
    ? [user({ type: 'text', text: before(about) }, recording(chunks, sampleRate))]
    : after
      ? [user(recording(chunks, sampleRate), { type: 'text', text: after })]
      : conversation(chunks, sampleRate);
  if (begins) turns.push({ role: 'assistant', content: begins(about) });
  return {
    ...body(model, tool ? instructions + tools(tool) : instructions, turns, question.maxTokens ?? (heard ? 160 : 64)),
    ...(format && { structured_outputs: { regex: format } }),
    ...(question.leads && { logprobs: true, top_logprobs: 5 }),
    ...(begins && GOES_ON),
  };
}

// The question of a loop that brings its own. With `form` the server lets the model write only what fits this expression.
// `before` and `after` stand around the recording, `silent` leaves the recording out, and the model goes on after `begins`,
// the first words of its answer. A question may do without instructions.
export function question(model, { instructions, tool, form, before = [], after = [], silent, begins, maxTokens }, chunks, sampleRate) {
  const said = silent ? [] : [recording(chunks, sampleRate)];
  const turns = [user(...before, ...said, ...after), ...(begins ? [{ role: 'assistant', content: begins }] : [])];
  return {
    ...body(model, tool ? instructions + tools(tool) : instructions, turns, maxTokens),
    ...(form && { structured_outputs: { regex: form } }),
    ...(begins && GOES_ON),
  };
}

export function parseCall(text, name) {
  const calls = [...(text ?? '').matchAll(/<tool_call>\s*(\{.*?\})\s*<\/tool_call>/gs)];
  try {
    const call = calls.length === 1 ? JSON.parse(calls[0][1]) : null;
    return (call?.name === name && call.arguments) || {};
  } catch {
    return {};
  }
}

export function parseRequest(question, text) {
  if (question.read) return question.read(text);
  const { kind, times, heard } = parseCall(text, question.name ?? 'request');
  if (!Object.hasOwn(question.kinds, kind ?? '')) return { kind: 'unclear' };
  if (kind !== 'number') return question.heard ? { kind, heard } : { kind };
  return Number.isInteger(times) && times > 0 ? { kind, times } : { kind: 'unclear' };
}

// How much surer the model is of each kind than of the best other one. Every kind begins with another word, so the first
// place where the form leaves a choice between them shows it. vLLM gives -9999 to a word that the form doesn't allow.
export function leadsOf({ kinds }, logprobs) {
  const names = Object.keys(kinds);
  for (const { top_logprobs: tokens } of logprobs?.content ?? []) {
    const best = names.map((name) => Math.max(...tokens.filter(({ token, logprob }) => token && logprob > -9999 && name.startsWith(token)).map(({ logprob }) => logprob)));
    if (best.filter(Number.isFinite).length < 2) continue;
    return Object.fromEntries(names.map((name, at) => [name, best[at] - Math.max(...best.filter((_, other) => other !== at))]));
  }
  return {};
}

const plain = (text) => String(text ?? '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

const POINTING = ['same_on_new_square', 'clicks_on_pointed_square'];

// What the user wishes, if the words name no colour. With the word rule, words that are clear count more than what the
// model says. But they only turn a wish into pointing if the mouse points too.
export function sortedWish({ heard, wish }, { last, mouse, wordRule }) {
  if (!wish || !plain(heard) || COLOURS.test(heard)) return null;
  if (!wordRule) return wish;
  const corrected = correctedWish(String(heard), wish, last);
  return !mouse && POINTING.includes(corrected) && !POINTING.includes(wish) ? wish : corrected;
}

// The square that the words mean, if they say so, and whether the number of the last request counts again.
// Words that point go to the square under the mouse, and without an earlier request the mouse is the only clue.
// Otherwise the mouse counts for nothing. A named square is for the model, which sees the screen.
export function meaning(wish, { last, mouse }) {
  const again = wish === 'same_square_again';
  if (POINTING.includes(wish) || (again && !last)) {
    if (!mouse) return { square: null, pointed: false, repeats: last ? 'which' : 'leave' };
    return { square: mouse, pointed: true, repeats: last && wish === 'same_on_new_square' ? 'again' : 'leave' };
  }
  if (again) return { square: last.colour, pointed: false, repeats: 'again' };
  return { square: null, pointed: false, repeats: last && wish === 'not_sure' ? 'ask' : 'leave' };
}
