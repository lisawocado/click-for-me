// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// A web site of several pages. Something outside the page has its tab and offers it as `tabCall`: it looks, clicks and types.
import { Known, plain } from './known.mjs';
import * as webLoop from './web_loop.mjs';
import { fieldsNow, find, list, optionOf } from './web_question.mjs';

const SIZE = { width: 1280, height: 800 };
const PAUSE_MS = 400;
// The most links that are pressed for one step.
const MOST_LINKS = 4;
const MOST_TEXT = 4000;
const MOST_ELSEWHERE = 6000;
const filled = ({ value }) => Boolean(value) && value !== 'Choose';
const call = (method, ...args) => globalThis.tabCall(method, ...args);

// The rows of a table come as “Soap\tB3\t23”, far from the names of the columns. Every row gets them: “Item: Soap; Shelf: B3; Left: 23”.
// `heads` are the rows that the page itself marks as names of columns.
// The text of a page is cut at its end, and with it the empty cells of its last row. `tables` gets the rows as they are.
export function rowsOf(text, heads = [], tables = []) {
  const lines = text.split('\n').map((line) => line.split('\t'));
  let head = null;
  return lines
    .map((cells, index) => {
      if (head && index === lines.length - 1 && cells.length > 1 && tables.at(-1).rows.some((row) => row.slice(cells.length).every((cell) => !cell))) while (cells.length < head.length) cells.push('');
      if (cells.length < 2) head = null;
      else if (head?.length !== cells.length) {
        const names = cells.map((cell) => cell.trim());
        head = lines[index + 1]?.length > 1 && lines[index + 1].length <= cells.length && heads.some((row) => row.join('\t') === names.join('\t')) ? names : null;
        if (head) tables.push({ head, rows: [] });
      } else {
        tables.at(-1).rows.push(cells.map((cell) => cell.trim()));
        return head.map((name, column) => [name, cells[column].trim()]).filter(([, cell]) => cell).map((pair) => pair.join(': ')).join('; ');
      }
      return cells.join('\t');
    })
    .join('\n');
}

// Comparing many rows is easy for a page and hard for a small model. Every table is told once more, sorted by its numbers and grouped by what several rows share.
const MOST_SORTED = 2500;
// “1,200” is a thousand and more. “1.200” is that in some places and a little over one in others, so it is no amount here.
const amountOf = (cell) => {
  const [, hour, minute, half] = /^(\d{1,2}):(\d\d)\s*([ap]m)?$/i.exec(cell) ?? [];
  if (hour) return Number(hour) > 23 ? NaN : ((Number(hour) % 12) + (half ? /pm/i.test(half) : Number(hour) >= 12) * 12) * 60 + Number(minute);
  const [, amount] = /^[$\u20ac\u00a3]?\s?(\d+(?:[.,]\d{1,2})?|\d{1,3}(?:,\d{3})+(?:\.\d\d?)?)\s?[$\u20ac\u00a3%]?$/.exec(cell) ?? [];
  return amount ? Number(amount.replace(/,(?=\d{3})/g, '').replace(',', '.')) : NaN;
};
// Amounts in two currencies, and “1:30” beside “9:00”, can not be put in order.
const oneKind = (cells) =>
  new Set(cells.map((cell) => /[$\u20ac\u00a3]/.exec(cell)?.[0] ?? '')).size === 1 &&
  !(cells.every((cell) => /^\d{1,2}:\d\d$/.test(cell)) && cells.some((cell) => /^0?[1-6]:/.test(cell)) && !cells.some((cell) => /^(1[3-9]|2\d|0\d):/.test(cell)));
export function sortedOf(tables, controls = []) {
  const told = [];
  for (const [index, { head, rows: whole }] of tables.entries()) {
    const table = tables.some((other, at) => at !== index && other.head.join() === head.join()) ? `Table ${index + 1}: ` : '';
    const rows = whole.filter(([first]) => !/^(grand |sub)?total\b|^sum\b/i.test(first));
    // Rows are named by the first column that has words in it, not by a rank or a number.
    const label = Math.max(head.findIndex((name, column) => !rows.every((cells) => /^[\d.#]+$/.test(cells[column]))), 0);
    if (rows.length < 3 || rows.length > 60) continue;
    // What stands in a field of the row belongs to it, too.
    const all = rows.map((cells) => cells.map((cell, column) => cell || (controls.find(({ name, value }) => value !== null && plain(name) === plain(`${cells[0]}, ${head[column]}`) && filled({ value }))?.value ?? '')));
    const columns = head.map((name, column) => ({ name, cells: all.map((cells) => cells[column]) })).filter((one, column) => column > 0 && column !== label).map((one) => {
      const written = one.cells.filter(Boolean);
      const shared = new Set(written.map(plain)).size;
      const codes = written.length > 2 && written.every((cell) => /^\p{Lu}\d{1,2}$/u.test(cell));
      const amounts = !codes && written.length > 1 && written.every((cell) => !Number.isNaN(amountOf(cell))) && oneKind(written);
      const kinds = codes ? new Set(written.map((cell) => cell[0])).size : shared;
      return { ...one, codes, sorts: amounts && shared > 1 && !/phone|mobile|\bcell\b|\bfax\b|\broom\b|\bno\b|number|extension|\bid\b|zip|code/i.test(one.name) && shared > written.length / 2, groups: written.length > 2 && kinds > 1 && kinds <= written.length / 2 };
    });
    const by = columns.filter(({ sorts }) => sorts), groups = columns.filter(({ groups: one }) => one);
    const nameOf = (row, without) => {
      const more = columns.filter((one) => one !== without && one.cells[row] && !one.sorts && (one.groups || one.codes)).map(({ cells }) => cells[row]);
      if (without?.codes) more.unshift(without.cells[row]);
      return `${all[row][label]}${more.length ? ` (${more.join(', ')})` : ''}`;
    };
    const ranked = (rowsHere, column) => rowsHere.filter((row) => column.cells[row]).sort((a, b) => amountOf(column.cells[a]) - amountOf(column.cells[b]));
    const every = all.map((cells, row) => row);
    for (const column of by) {
      const open = every.filter((row) => !column.cells[row]).map((row) => all[row][label]);
      told.push(`${table}By ${column.name}, lowest first: ${ranked(every, column).map((row) => `${nameOf(row)} ${column.cells[row]}`).join(', ')}.${open.length ? ` Nothing stands there for ${open.join(', ')}.` : ''}`);
    }
    for (const group of groups) {
      const keyOf = (row) => (group.codes ? group.cells[row][0] : group.cells[row]);
      for (const key of [...new Set(every.map(keyOf).filter(Boolean))].sort()) {
        const here = every.filter((row) => keyOf(row) === key);
        const lines = by.map((column) => [column, ranked(here, column)]).filter(([, one]) => one.length > 1);
        const which = `${table}${group.name} ${key}`;
        if (lines.length) for (const [column, one] of lines) told.push(`${which}, by ${column.name}, lowest first: ${one.map((row) => `${nameOf(row, group)} ${column.cells[row]}`).join(', ')}.`);
        else told.push(`${which}: ${here.map((row) => nameOf(row, group)).join(', ')}.`);
      }
    }
  }
  const text = told.join('\n');
  return text.length > MOST_SORTED ? '' : text;
}

export class WebScreen {
  prompt = '';
  layout = 0;
  moving = false;
  message = '';
  picture = null;
  seen = { title: '', controls: [] };
  site = new Known();
  spokenYes = true;
  // Pages on which something was done that were not looked at since. What was seen on them may not be true any more.
  #unsure = new Set();
  // The same for pages on which something was sent. Nobody knows what stands in their fields now.
  #sent = new Set();
  // What was written on every page when it was open last.
  #texts = new Map();
  // The tables on every page, as rows and columns.
  #tables = new Map();
  // Pages that there was no room for in what the model is told.
  #leftOut = new Set();
  // What the page looked like when it asked for the yes: address, button and fields.
  #askedFor = '';
  asksWith = '';

  constructor({ onMoved = () => {} } = {}) {
    this.onMoved = onMoved;
  }

  async attach() {
    await call('open');
    await this.look();
  }

  // The session ends whatever the tab says to this.
  detach() {
    Promise.resolve()
      .then(() => call('close'))
      .catch(() => {});
  }

  heard() {
    this.prompt = '';
  }

  async controls() {
    await this.look();
    return this.#controls;
  }

  get #controls() {
    // A label and the field beside it are the same field.
    const twice = (one, index, all) => index && one.value !== null && ['name', 'form', 'value'].every((key) => all[index - 1][key] === one[key]) && String(all[index - 1].options) === String(one.options);
    return this.seen.controls.filter((...one) => !twice(...one)).map(({ name, value, options, sends, to, form }) => ({ form, name, value, options, to: to ?? undefined, field: value !== null, harmless: !sends, page: this.seen.title }));
  }

  // `came` says which link has just been pressed on which page.
  async look(came) {
    await this.#show(await this.#seen(), came);
  }

  #seen() {
    return call('look');
  }

  async #show({ picture, text: raw, heads, ...seen }, came) {
    this.seen = seen;
    const tables = [];
    const text = rowsOf(raw.replace(/<\|[^|<>\n]*\|>/g, ' '), heads, tables);
    this.#tables.set(seen.title, tables);
    const written = text.length > MOST_TEXT ? `${text.slice(0, MOST_TEXT)}\n(The page goes on, the rest is left out here.)` : text;
    this.site.text = `--- text of the page ---\n${written}\n--- end of the text of the page ---`;
    // The text of a page does not hold what is in its fields.
    this.site.saw({ title: seen.title, controls: this.#controls, address: seen.address }, came);
    // The page that was seen last is the last one here.
    this.#texts.delete(seen.title);
    this.#texts.set(seen.title, written);
    this.text = `--- text of the page ---\n${written}${this.#sorted(seen.title, this.#controls)}\n--- end of the text of the page ---\n${fieldsNow(this.#controls)}${this.#elsewhere()}`;
    this.#unsure.delete(seen.title);
    this.#sent.delete(seen.title);
    this.picture = await createImageBitmap(await (await fetch(picture)).blob());
    this.layout += 1;
    this.onMoved();
  }

  // The pages and people that nobody has looked at yet, as far as their links have been seen. A button without an address may do something, so it is not pressed to look.
  unseen() {
    const { title: open } = this.seen;
    const leads = new Set([this.#controls, ...this.site.others(open).map(({ controls }) => controls)].flat().filter(({ to }) => to).map(({ name }) => plain(name)));
    return this.site.names().filter((name) => {
      if (!leads.has(plain(name))) return false;
      const title = this.site.titleOf(name, open);
      return title !== open && (!this.#texts.has(title) || this.#sent.has(title) || this.#leftOut.has(title));
    });
  }

  // What stood on the other pages and in their fields when they were open last. “Did I order any?” may ask for one that is empty.
  // If there is too much, the pages that were seen last are told. The others can be opened again.
  #elsewhere() {
    const rows = new Map(this.site.others(this.seen.title).filter(({ title }) => !this.#sent.has(title)).map((page) => [page.title, this.#toldOf(page)]));
    this.#leftOut.clear();
    let room = MOST_ELSEWHERE;
    for (const title of [...this.#texts.keys()].reverse()) {
      room -= rows.get(title)?.length ?? 0;
      if (room < 0 && rows.delete(title)) this.#leftOut.add(title);
    }
    for (const title of [...this.#texts.keys()].reverse()) {
      const more = rows.get(title) && this.#sorted(title, this.site.others(this.seen.title).find((page) => page.title === title)?.controls);
      if (!more || more.length > room) continue;
      room -= more.length;
      rows.set(title, `${rows.get(title)}${more}`);
    }
    const all = [...rows.values()].filter(Boolean).join('\n');
    return all && `\nOn the other pages, as they were seen last:\n${all}`;
  }

  #sorted(title, controls) {
    const text = sortedOf(this.#tables.get(title) ?? [], controls);
    return text && `\nThe same rows, sorted and grouped:\n${text}`;
  }

  #toldOf({ title, controls }) {
    const fields = controls.filter(({ value }) => value !== null).map((field) => `${field.name}: ${filled(field) ? `“${field.value}”` : 'empty'}`);
    // A page without fields may hold the answer, too. The lines that are only links are on every page, and nothing is known from them.
    const names = new Set(controls.filter(({ value }) => value === null).map(({ name }) => plain(name)));
    const isLinks = (line) => names.has(plain(line)) || line.split('\t').every((part) => !part.trim() || names.has(plain(part)));
    const text = (this.#texts.get(title) ?? '').split('\n').filter((line) => line.trim() && !isLinks(line)).join('\n');
    const told = [text, fields.length ? `In its fields: ${[...new Set(fields)].join('; ')}.` : ''].filter(Boolean).join('\n');
    return told && `--- “${title}” ---\n${told}`;
  }

  // What the form of a button holds, in words.
  #held({ form }) {
    return this.#controls.filter((field) => field.form === form && filled(field)).map(({ name, value }) => `${name} “${value}”`);
  }

  #stamp(button) {
    return JSON.stringify([this.seen.address, button.name, ...this.#held(button)]);
  }

  // For sentences that are played one by one: the page has asked for `step` before.
  async hasAsked(step) {
    await this.look();
    const button = this.#controls.find(({ name, value }) => value === null && step === `press “${name}” on “${this.seen.title}”`);
    this.#askedFor = button ? this.#stamp(button) : '';
    this.asksWith = button ? this.#held(button).join(', ') : '';
  }

  // Presses a button or a link (`text` is null), or writes into a field. Returns false when it is not there any more.
  // What sends something is pressed only with `big`, and only if it is still what was seen last. Nothing is done after the user has begun to speak.
  async #use(name, text, { signal, big } = {}) {
    // A link and a text field may have the same name.
    const place = () =>
      this.seen.controls.findIndex((control) => control.name === name && (control.value !== null) === (text !== null) && (text !== null || big || !control.sends));
    const act = async (index) => index >= 0 && !signal?.aborted && (await call('act', index, null)) && (text === null || (!signal?.aborted && (await call('act', index, text))));
    if (!(await act(place()))) {
      if (big || signal?.aborted) return false;
      // The page has changed since the last look. Look once more before giving up.
      const { title } = this.seen;
      await this.look();
      if (this.seen.title !== title || !(await act(place()))) return false;
    }
    if (text !== null || big) this.#unsure.add(this.seen.title);
    if (text !== null) this.site.wrote(this.seen.title, name, text);
    if (big) this.#sent.add(this.seen.title);
    call('did', { kind: text === null ? 'click' : 'type_text', target: name, text });
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    return true;
  }

  // Goes to a page, over other pages if it has to. `name` is the title of the page or the link that leads there.
  // `sure`: something is to be done there, so it has to be open and not only on its way.
  async #open(name, signal, sure) {
    for (let links = 0; links < MOST_LINKS && !signal?.aborted; links += 1) {
      // What was written on the page is remembered with it.
      if (this.#unsure.has(this.seen.title)) await this.look();
      const { title } = this.seen;
      if (plain(title) === plain(name)) return true;
      const link = this.site.next(title, name);
      if (link === undefined || !(await this.#use(link, null, { signal }))) return false;
      const changed = await this.#left(title, link);
      if (plain(link) === plain(name) && (changed || !sure)) return true;
      if (!changed) return false;
    }
    return false;
  }

  // Looks until another page is open. Remembers where the link has led.
  async #left(from, by) {
    for (let looks = 0; looks < 5; looks += 1) {
      const { title, ...seen } = await this.#seen();
      if (title !== from) {
        await this.#show({ title, ...seen }, { from, by });
        return true;
      }
      await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    }
    await this.look();
    return false;
  }

  // Returns false when the step was not done. `prompt` then tells the user why. A step that sends something needs the yes of the user.
  // Returns what was done, or in `again` why the model has to look at the page that is open now.
  async take({ open, on, name, text, big, agreed, signal }) {
    const page = open ?? on;
    this.asks = '';
    if (!(await this.#open(page, signal, open === undefined))) return { again: signal?.aborted ? 'the user spoke' : `the way to “${page}” is not known` };
    if (open !== undefined) return true;
    // The page may have changed while the model was asked.
    if (big) await this.look();
    if (signal?.aborted) return { again: 'the user spoke' };
    const { title } = this.seen;
    const control = find(this.#controls, name, ({ value }) => (value !== null) === (text !== null));
    if (!control) return { again: `“${name}” is not on “${title}”` };
    // The yes is only for what the page looked like when it asked.
    const stamp = big ? this.#stamp(control) : '';
    if (big && !(agreed && stamp === this.#askedFor)) {
      this.#askedFor = stamp;
      this.asksWith = this.#held(control).join(', ');
      // Some sites forget what was written when the page is left. Nobody wants to send an empty form unseen.
      const empty = !this.asksWith && this.#controls.some(({ form, value }) => form === control.form && value !== null);
      this.prompt = `${empty ? 'Nothing is filled in. ' : ''}Say yes if “${control.name}” should be pressed`;
      this.asks = `press “${control.name}” on “${title}”`;
      call('asked', control.name);
      return false;
    }
    // A line break could send the form.
    let entry = text && text.replace(/\s*[\r\n\t]+\s*/g, ' ').trim();
    if (control.options && text) {
      entry = optionOf(control.options, text);
      if (!entry) return { again: `“${text}” is not in the list “${control.name}”` };
    }
    // The page is often empty after that. What was sent is asked for later.
    const sent = big ? this.#held(control) : [];
    if (!(await this.#use(control.name, entry, { signal, big }))) {
      if (signal?.aborted) return { again: 'the user spoke' };
      this.prompt = `“${control.name}” could not be used: the page has changed.`;
      return false;
    }
    if (text === null) return { does: `press “${control.name}” on “${title}”${sent.length ? ` with ${[...new Set(sent)].join(', ')}` : ''}` };
    const was = control.value && control.value !== 'Choose' ? `where “${control.value}” was` : 'where nothing was';
    return { does: `${entry ? `write “${entry}” into ${control.name}` : `empty ${control.name}`} on “${title}”, ${was}` };
  }

  click() {
    this.message = 'Click in the tab itself.';
    return null;
  }

  draw(context) {
    if (this.picture) return context.drawImage(this.picture, 0, 0, SIZE.width, SIZE.height);
    context.fillStyle = 'rgb(60, 64, 72)';
    context.fillRect(0, 0, SIZE.width, SIZE.height);
  }
}

export const web = {
  Screen: WebScreen,
  loop: webLoop,
  size: SIZE,
  list,
  target: 'target',
  hint: 'Press Start and say what to do on the web page.',
  label: 'The web page as the model sees it',
  outcomes: {},
};
