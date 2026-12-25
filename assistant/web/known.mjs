// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: Copyright contributors to the vLLM-Omni project

// What the page remembers about the site: which names it has seen on which page, and where a link has led. With it a step
// can name a page that is not open, and the way there needs no question to the model.
export const plain = (text) => String(text).toLowerCase().replace(':00', '').replace(/[^\p{L}\p{N}]+/gu, '');

export const linksOf = (controls) => controls.filter(({ value, harmless }) => value === null && harmless);
// Links with the same name may lead to different pages (“Edit”), and the same address may have several names. What has no
// address, like a button, is known only on the page it is on.
const wayOf = (title, { name, to }) => to ?? `${title}\n${name}`;

export class Known {
  #pages = new Map();
  #ways = new Map();

  // `from` and `by` say which link on which page has led here.
  saw({ title, controls, address }, { from, by } = {}) {
    // A link that nobody has pressed yet may lead to a page that is known already, like “Back to the list”.
    if (address) this.#ways.set(address, title);
    const link = this.#links(from).find(({ name }) => name === by);
    if (link) this.#ways.set(wayOf(from, link), title);
    this.#pages.set(title, { title, controls });
  }

  // What was just written into a field there, in case the page is left before it is looked at again.
  wrote(title, name, value) {
    const page = this.#pages.get(title);
    if (page) this.#pages.set(title, { ...page, controls: page.controls.map((one) => (one.name === name && one.value !== null ? { ...one, value } : one)) });
  }

  // The pages that were open before, without the one that is open now.
  others(open) {
    return [...this.#pages.values()].filter(({ title }) => title !== open);
  }

  // Every page that has been open and every link that has been seen.
  names() {
    const all = [...this.#pages.keys()].flatMap((title) => [title, ...this.#links(title).map(({ name }) => name)]);
    return all.filter((name, index) => all.findIndex((one) => plain(one) === plain(name)) === index);
  }

  // The title of the page that is meant by `name`, which may also be the name of a link. A link on the page `open` comes first.
  // Stays `name` when it is not known where the link leads, or when links with this name lead to different pages.
  titleOf(name, open) {
    const same = (one) => plain(one) === plain(name);
    const title = [...this.#pages.keys()].find(same);
    if (title) return title;
    const here = this.#links(open).find((link) => same(link.name));
    if (here) return this.#to(open, here) ?? name;
    const ends = new Set([...this.#pages.keys()].flatMap((page) => this.#links(page).filter((link) => same(link.name)).map((link) => this.#to(page, link))));
    ends.delete(undefined);
    return ends.size === 1 ? [...ends][0] : name;
  }

  // The next link to press on the way from the page `open` to `name`, or undefined. `name` is the title of a page or a link.
  next(open, name) {
    const seen = new Set([open]);
    let ends = [{ title: open }];
    while (ends.length) {
      const further = [];
      for (const { title, first } of ends) {
        const links = this.#links(title).map((link) => ({ link: link.name, to: this.#to(title, link) }));
        const last = links.find(({ link }) => plain(link) === plain(name)) ?? links.find(({ to }) => plain(to ?? '') === plain(name));
        if (last) return first ?? last.link;
        for (const { link, to } of links) {
          if (to === undefined || seen.has(to)) continue;
          seen.add(to);
          further.push({ title: to, first: first ?? link });
        }
      }
      ends = further;
    }
    return undefined;
  }

  #links(title) {
    return linksOf(this.#pages.get(title)?.controls ?? []);
  }

  #to(title, link) {
    return this.#ways.get(wayOf(title, link)) ?? (this.#pages.has(link.name) ? link.name : undefined);
  }
}
