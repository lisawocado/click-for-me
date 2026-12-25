// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// How long the clicks wait at most for the words, once the server has reported the end of a sentence.
export const CAREFUL_MS = 500;
const UNFINISHED_MS = 2000;

const NOT_LAST = /(^|[^\p{L}'])(a|the|my|your|and|or|but|because|if|is|are|i|i'm|it's|that's|um|uh|er|erm|hmm|(click|tap|press) on|(switch|change|go|move) to)$/iu;

export function timeAfter(words) {
  if (words === undefined) return CAREFUL_MS;
  const [, said, end] = /^(.*?)[^\p{L}\p{N}]*?([,，、…–—-]|\.{3})?\s*$/su.exec(words.replaceAll('’', "'"));
  return end || NOT_LAST.test(said) ? UNFINISHED_MS : 0;
}
