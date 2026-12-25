// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// With the switch `begin` the facts of the page are no note under the list. They are the first words of the model's own
// answer, and it goes on from there. A step that changed nothing comes first.
export function begun(facts, past) {
  const last = past.at(-1);
  const stuck = last && /^(nothing changed|refused)/.test(last.result) ? [`My last step, ${last.said}, changed nothing.`] : [];
  const words = [...stuck, ...facts];
  return words.length ? `${words.join(' ')} So` : '';
}
