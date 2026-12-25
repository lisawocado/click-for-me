// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// The answer at the end of a browser job that wants one, such as “read me the first paragraph”. The model points at a text by
// its first words, and the page says the text itself, so that nothing in it is made up. An answer that stands nowhere on the
// page is held once, and after that told as the model's own words.
import { bare, escaped, unquoted, withoutShortForms } from './job_words.mjs';

// Where a sentence or a part of it begins.
const FIRST = '(?:^|[.?!,;]\\s*|\\b(?:and|then|please)\\s+)';
// “How many circles are there?” is no such job: the pages that ask this have buttons for the answer.
const QUESTION = "what|what[’']s|who|whose|when|where|why|which|how(?! many\\b)|is|are|was|were|does|do|did|has|have";
const WANTS = [
  /(?<!\bas )\bread (?:[\w'’-]+ ){0,8}?(?:to (?:me|us)|out|aloud|back)\b|\bread me\b|\bsay (?:it )?(?:out loud|aloud)\b/i,
  /\btell (?:me|us)\b(?! (?:when|once|if|as soon as) (?:you|it)\b[^,.?!]*\b(?:done|finished|ready|through)\b)|\blet (?:me|us) (?:know|hear)\b/i,
  /\bfind out (?:if|whether|what|who|when|where|why|which|how)\b|\b(?:check|see|say) (?:if|whether|what|who|when|where|why|how)\b/i,
  /\bgive me (?:the|his|her|its|their) (?:[\w'’-]+ ){0,3}?(?:number|address|name|price|time|date|hours)\b/i,
  new RegExp(`${FIRST}read (?!(?:more|all|mails?|messages?)\\b)\\w`, 'i'),
  new RegExp(`${FIRST}(?:(?:on|in|at|for|to|from|by|with|of) )?(?:${QUESTION})\\b[^.?!]*\\?`, 'i'),
];
const WANTS_THERE = [
  /[读念讀](?:一下|出来|出來|给我|給我|一遍|出)|[给給]我(?:读|念|讲|讀|講|听|聽)|(?<![点點按击擊])告[诉訴]我|[跟对對]我[说讲說講](?!谎|謊|过|過)/,
  /(?:^|[，。,；！？]|然后|然後|[再并並请請])(?:朗)?[读念讀](?!取)/,
  /(?:什么|什麼|多少|啥|[几幾][点點号號天]|哪[里裡儿兒天个個一家位]|[谁誰]|怎么样|怎麼樣|怎[么麼]去|[为為]什[么麼]|多[大远遠久长長高])(?!都|也)/,
  /有[没沒]有|(.)不\1|[吗嗎](?=[？?。]|$)/,
];
// The words of a message, and what is only to be searched for, are no question to the page.
const MESSAGE = /(?<=\b(?:message|e?-?mail|text|write|post|reply|comment|ask|say)\b[^.?!:]*):.*$/is;
const MESSAGE_THERE =
  /[发發](?:消息|短信|信息|訊息|简讯|簡訊|[邮郵]件)?[给給]?[^，。]*[问問说說：:].*$|[：:].*$|搜(?:索|[寻尋]|一下)?[^，。]*/s;
const STEPS = new RegExp(
  `${FIRST}(?:press|click|tap|open|order|book|buy|send|write|enter|type|choose|select|pick|find|search|look up|go to|mark|delete|add|set|put|reply|forward|close|save|submit)\\b`,
  'i',
);
const STEPS_THERE = /[点點按](?:击|擊|开|開)|打[开開]|找到|搜|[选選]|[发發]送|[写寫]|[订訂]|[买買]|[删刪]|加入|提交|保存/;

const LONG_ENOUGH = /\S+\s+\S+\s+\S+|[\u3040-\u30ff\u3400-\u9fff]{4}/;
// So many words were told to be enough for a text that the page reads to its end.
const ENOUGH = 8;

export function wantsAnswer(job) {
  const words = withoutShortForms(unquoted(job));
  const [there, here] = [words.replace(MESSAGE_THERE, ''), words.replace(MESSAGE, '')];
  return WANTS.some((one) => one.test(here)) || WANTS_THERE.some((one) => one.test(there));
}

// Whether the job asks for a step before the answer.
export const wantsStep = (job) => STEPS.test(unquoted(job)) || STEPS_THERE.test(job);

// What stands on the page for these words: the whole text that begins with them, or its rest from there on, and for a few
// words in the middle of a text only themselves. Empty if they stand nowhere. `full` is a text whose name was cut off.
export function inFull(words, controls) {
  const parts = bare(words).split(' ').filter(Boolean);
  const isLong = LONG_ENOUGH.test(bare(words));
  const like = new RegExp(`(?<![\\p{L}\\p{N}])${parts.map(escaped).join('[^\\p{L}\\p{N}]+')}${isLong ? '' : '(?![\\p{L}\\p{N}])'}`, 'iu');
  const texts = controls.flatMap(({ name, full, now, value }) => [full ?? name, now, value]).filter(Boolean);
  const found = texts.map((text) => ({ text, at: text.search(like) })).filter(({ at }) => at >= 0);
  if (!found.length || !parts.length) return '';
  const wholes = isLong ? found.filter(({ text, at }) => !bare(text.slice(0, at))) : [];
  if (wholes.length) return (wholes.find(({ text }) => !text.endsWith('..')) ?? wholes[0]).text;
  const isMuch = parts.length >= ENOUGH || (parts.length < 3 && parts.join('').length >= 2 * ENOUGH);
  return isMuch ? found[0].text.slice(found[0].at) : words;
}

export const inOwnWords = (words) => `In my own words, not those of the page: ${words}`;
