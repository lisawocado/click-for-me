// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// The names that may come up, as the user has listed them.
export const namesFrom = (text) => [...new Set(text.split(/[,，、]/).map((name) => name.trim()).filter(Boolean))];

// Accents make no other name of a Latin one, but the marks of other scripts do.
const letters = (text) =>
  (text ?? '')
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .toLowerCase()
    .match(/[\p{L}\p{M}\p{N}]+/gu)
    ?.join('') ?? '';

// The name on the list that has the same letters, so “S G Lang” is “SGLang”.
export const onTheList = (names, text) => names.find((name) => letters(text) && letters(name) === letters(text));
