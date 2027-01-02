---
name: docs-voice
description: How the public Layers site, the package READMEs and the shipped agent skills are written. Words, page types, examples, and what a page may claim. Use when writing or editing anything in apps/docs, apps/examples, packages/*/README.md or packages/*/skills.
---

# How the Layers docs are written

The reader has a dialog to open and little time. They come from a search, often to a page in the middle, and copy the first code they see. Agents do the same with the Markdown of that page.

## Words

- Plain human words, short sentences, concrete things. Read it aloud. If it sounds like a machine, write it again.
- Address the reader with "you". The product does things. There is no "we", "us" or "our": Stainless Code is one person.
- Full stops and commas instead of long dashes and arrows.
- Say what happens, not how good it is. No hype, and no invented proof: no download numbers, no "trusted by", no "production-grade".
- Say limits plainly, where the reader meets them. Don't send anybody away: no "use X instead", no "when not to use it". Other products are named on `/compare`, and where Layers works with them.
- One word for one thing: the list is `/reference/words`. **Layer** is anything that appears on top of the page. Dialog, drawer and toast are the words people search for, so they stand on the page as well.
- The site describes what is. No "new", "now", "no longer". What changed is in the changelog.

`bun run docs:content` checks part of this: words, dashes, lengths of titles, descriptions, sentences and paragraphs, also in the READMEs and skills of the packages.

## Pages

| Kind          | Answers                                  | Begins with                                              |
| ------------- | ---------------------------------------- | -------------------------------------------------------- |
| `examples/`   | How do I show a drawer?                  | The running example, then the whole program              |
| `frameworks/` | How does it work in Vue?                 | Install, one confirm dialog, every function in one table |
| `ui/`         | How do I connect my UI library?          | The four lines where the two meet                        |
| `guides/`     | Something has to happen in between. How? | The situation, in one or two sentences                   |
| `concepts/`   | Why does it behave like this?            | The idea itself                                          |
| `reference/`  | What was the name again?                 | A table                                                  |

- One page answers one question, and stands alone: package, version, imports, whole code.
- The thing itself first, details after it.
- Titles are what people type into a search. The description doesn't repeat the first sentence.
- The one list of pages is `navigation.ts`.

## Claims

Every sentence that can be wrong is checked in the code or by running it, and has a test in `apps/examples` or `apps/docs/tests` when it is about behaviour. Numbers are measured.

## Examples

- Code on a page comes from a file in `apps/examples` that runs in a real browser in CI. In the page, `{/* example: confirm-dialog/react */}` and `{/* end */}` mark the place. `bun run docs:examples` fills it in. Don't edit between the marks.
- The first example is everywhere the same: the confirm dialog, key `["confirm"]`, the stack `default`, the `<dialog>` element.
- Whole files, with imports and provider. Every framework has a program of its own, written as its people write.
- Every way out of a dialog answers, Escape too.

## READMEs and skills of the packages

They say what the site says. Most of their text is filled in by `docs:examples` from pages and examples, between comments such as `<!-- page: reference/call#what-it-can-do -->`. All kinds of them are explained in `apps/docs/scripts/package-texts.ts`. Change the page, not the copy. Every change of these files needs a changeset, because they are published.

A skill stays under 500 lines (`check-skills.yml`). Details go into `references/` beside it.

## The object on the home page

It may still change. Everything about it stands in `apps/docs/pages/_signature/`, and no text elsewhere names it.

## Check

```bash
bun run docs:examples
bun run docs:content && bun run docs:reference
bun run docs:build && bun run docs:addresses && bun run docs:browser
```

`apps/docs/content` stays out of oxfmt.
