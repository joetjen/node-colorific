# Quickstart

The fastest way to get colored terminal output with colorific.

See also: [Tutorial](TUTORIAL.md) for a deeper walkthrough, [Cheatsheet](CHEATSHEET.md)
for a quick reference of every tag format and ANSI code, [Examples](EXAMPLES.md)
for copy-pasteable snippets, and the [README](README.md) for the project overview.

## 1. Install

```sh
npm install --save colorific
```

## 2. Import

```js
// CommonJS
const cc = require('colorific');

// -or- ES Modules
import cc from 'colorific';
```

## 3. Color some text

Wrap the part of the string you want colored with `@<color>:`. There's no
closing tag needed - it's closed automatically at the end of the string.

```js
console.log(cc('Sometimes I want my text to be @red:red!'));
```

That's it. `cc` is a plain function: pass it a string containing
`@KEY:TEXT`-style markers and it returns the string with the markers replaced
by the matching ANSI escape codes.

## 4. (Optional) Use a different tag format

If `@red:red` isn't your style, switch to any of the predefined formats (see
the [Cheatsheet](CHEATSHEET.md#predefined-tag-formats)) or invent your own:

```js
import { create, SGML } from 'colorific';

const cc = create(SGML);

console.log(cc('<red>this is red</red>'));
```

## Next steps

* Skim the [Cheatsheet](CHEATSHEET.md) for the full list of tag formats and
  supported ANSI codes.
* Read the [Tutorial](TUTORIAL.md) to understand nesting, custom formats, and
  `printf`/template-literal usage in depth.
* Browse [Examples](EXAMPLES.md) for runnable snippets, including the bundled
  color-table demo (`npm run example`).
