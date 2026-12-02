<img alt="icon" src="public/icon.svg" width="32">

# Alixea documentation

The source of Alixea's public documentation, built with [Astro Starlight](https://starlight.astro.build).


## Run it locally

You need **Node.js 22+** and **[Bun](https://bun.sh)**, the package manager of `bun.lock`.

```bash
bun install
bun run dev
```

Then open [http://localhost:4321](http://localhost:4321).

The build reads the list of components from the Alixea console (`VITE_API_URL`, `https://alixea.dev` by default), so
it needs network access.


## Structure

| Path | Description |
|------|--------------|
| `src/content/docs/platform/` | Pages for people who run an environment |
| `src/content/docs/development/` | Pages for people and AI agents who change one |
| `src/content/elements/` | Hand-written parts of the generated component and add-on pages (see below) |
| `src/elements/` | Loads components and add-ons from the Alixea console and generates their pages |
| `src/sidebar.mjs` | The navigation |
| `astro.config.mjs` | Starlight site config |
| `public/` | Static assets |


## Writing

- Plain, short text. Easy words, short sentences, one thought each. No em-dashes and no semicolons.
- No screenshots or videos. Name the place in the console in words, with the label in bold as the console spells it.
- Check the feature in the platform's code before writing about it.
- The pages are also read by AI agents (`/llms-full.txt`), so every page has to be correct on its own.


## Component and add-on pages

The pages under `/development/components` and `/development/add-ons`, the lists on the overview pages and the sidebar
groups are generated at build time from what the Alixea console lists (`stack.listPreviewComponents`) and from each
element's repository (`README.md`, `.alixea/icon.svg`). A new component gets a page as soon as the console lists it;
nothing needs to change in this repository.

A page is: the intro from its overlay, how to add it to `alixea.yaml`, the rest of the overlay, the repository README,
and a "See also" list.

To add or edit the hand-written parts of a page, create or edit `src/content/elements/<identifier>.md`, where
`<identifier>` is the identifier used by the console (`odoo`, `postgres`, `astro`, …):

```md
---
description: Run an Astro site in an Alixea project.
summary: A web framework for content sites. # overview page blurb, defaults to description
links: # added to "See also" and to the cards on the overview page
  - label: Astro docs
    href: https://docs.astro.build/
sidebar: # optional, e.g. to put a page first
  order: 1
---
Intro, shown before "Add to your project".

<!-- more -->

## Anything else

Shown after "Add to your project" and before the README. Plain Markdown: asides, code fences and tables all work.
`{{package}}` becomes the element's package reference and `{{package:postgres}}` that of another element; `{{name}}`,
`{{identifier}}`, `{{url}}` and `{{version}}` work the same way.
```

To take over a page completely, add a regular page at the same path (e.g. `src/content/docs/development/components/odoo.mdx`)
and it will be used instead of the generated one.


## Deployment

The site runs on Alixea as an Astro component (`alixea.yaml`). A push to the deployment's branch is built on the
deployment and replaces the running version.
