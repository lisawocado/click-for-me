// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// Do the words of the user name a file or a button? “The invoice for May” names invoicemay.txt.

const LITTLE_WORDS = ['the', 'and', 'not', 'for', 'all', 'one', 'this', 'that', 'you'];

const split = (text) => `${text ?? ''}`.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const telling = (word) => (word.length > 2 || /\d/.test(word)) && !LITTLE_WORDS.includes(word);

// Two words in a row also count as one, because “to do” names todo.txt.
function wordsOf(text) {
  const words = split(text);
  return [...words, ...words.slice(1).map((word, index) => words[index] + word)].filter(telling);
}

function fits(word, name) {
  const parts = split(name.replace(/\.\w+$/, '')).filter(telling);
  return parts.some((part) => part.startsWith(word) || part.endsWith(word) || word.startsWith(part));
}

export const names = (text, name) => wordsOf(text).some((word) => fits(word, name));

// True if a word names `one` and not `other`.
export const tellsApart = (text, one, other) => wordsOf(text).some((word) => fits(word, one) && !fits(word, other));

// The words of the user without those that were not meant.
export function without(heard, notMeant) {
  const [all, taken] = [heard, notMeant].map((text) => ` ${split(text).join(' ')} `);
  return taken.trim() ? all.replace(taken, ' ') : all;
}
