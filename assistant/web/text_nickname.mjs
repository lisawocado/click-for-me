// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

import { question } from './request.mjs';
import { otherWishes } from './words.mjs';

// Is "this hedgehog" a colour, a remark, or the square under the mouse?
// Asked in words only, about the words that the model has copied. In the recording "click this hedgehog" sounds like a
// colour or a remark to it, but it knows a nickname if it's asked for one. Of 300 hard new sentences 226 instead of 196
// were right with the compressed model, 226 instead of 199 with the full one, and none got worse.
// In English: ... red, blue, green and yellow. The mouse points at one of the squares. [Another square (red) was just
// clicked. | This square (red) was just clicked. | Nothing was clicked before.] Below is a sentence that the user says now.
// Judge which square they want clicked, answer with one word only. colour: a square that is told by its colour, or a thing
// or an animal that everybody knows as red, blue, green or yellow. place: a square that is told by its place or by
// comparing. this: the square that the mouse points at, told by this, that or here, it may also be called by a nickname.
// again: click the square again that was just clicked. nothing: no click is asked for, such as a question or a remark, or
// they want no click.
const task = (before) =>
  '用户用语音让助手点击屏幕上的彩色方块:红、蓝、绿、黄。用户的鼠标指着其中一个方块。' +
  `${before}下面是用户现在说的一句话。判断用户要点击哪个方块,只回答一个词。\n` +
  'colour:用颜色说明的方块,或说的是大家都知道是红、蓝、绿、黄色的东西或动物,例如 cherry、sky、fire engine、frog、canary。\n' +
  'place:用位置或比较说明的方块。\n' +
  'this:鼠标指着的方块,用 this、that、here 说明,也可以叫它外号,例如 this old rascal、that sleepy bear、this customer。\n' +
  'again:把刚才点过的方块再点一次,例如 another one for him、two more on her。\n' +
  'nothing:没有请求点击,例如提问、评论,或不要点击。';

const others = (heard, wish, clues) =>
  wish && clues.wordRule && clues.mouse ? otherWishes(String(heard), wish, clues) : {};

// Null unless an answer can change something.
export function secondQuestion(model, heard, wish, clues) {
  if (!Object.keys(others(heard, wish, clues)).length) return null;
  const { last, mouse } = clues;
  const colour = last?.colour ? `(${last.colour})` : '';
  const before = last ? `刚才已经点过${last.colour === mouse ? '这个' : '另一个'}方块${colour}。` : '之前没有点过。';
  return question(model, { instructions: task(before), after: [{ type: 'text', text: String(heard) }], silent: true, maxTokens: 8 });
}

export function secondWish(answer, heard, wish, clues) {
  return others(heard, wish, clues)[String(answer ?? '').toLowerCase().replace(/[^a-z]/g, '')] ?? wish;
}
