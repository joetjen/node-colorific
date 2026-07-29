# Examples

Copy-pasteable snippets. For the underlying concepts, see the
[Tutorial](TUTORIAL.md); for a quick reference table, see the
[Cheatsheet](CHEATSHEET.md).

All snippets below assume:

```js
import cc, { create, SGML, CURLY_COLORS, STYISH, COLOR_TERMINAL, COLORS_TMPL, XCOLOR } from 'colorific';
```

(or the CommonJS equivalent, `const { create, SGML, ... } = require('colorific');`)

## Default format (`COLORIFIC`)

```js
console.log(cc('Sometimes I want my text to be @red:red!'));
```

## Every predefined format

```js
console.log(create(COLOR_TERMINAL)('%redthis is red'));
console.log(create(STYISH)("#{red 'this is red'}"));
console.log(create(SGML)('<red>this is red</red>'));
console.log(create(CURLY_COLORS)('<{red>this is red<}>'));
console.log(create(COLORS_TMPL)('{red}this is red{/red}'));
console.log(create(XCOLOR)('{{red}}this is red{{/red}}'));
```

## Foreground + background + attribute, nested

```js
const cc = create(SGML);

console.log(cc('<bold><redBg><white>important</white></redBg></bold>'));
```

## A custom tag format

```js
const cc = create('#@KEY[@TEXT]');

console.log(cc('#green[all good]'));
```

## Tagged template literal with interpolation

```js
const user = 'ada';

console.log(cc`@green:Welcome back, ${user}!`);
```

## `printf`-style formatting

```js
const s = 'Sometimes I want my %s to be @red:%s!';

console.log(cc(s), 'text', 'red');
```

## A tiny leveled logger

```js
const LEVELS = { info: 'blue', warn: 'yellow', error: 'red' };

const log = (level, message) =>
  console.log(cc(`@${LEVELS[level]}:[${level.toUpperCase()}]`) + ` ${message}`);

log('info', 'server listening on port 3000');
log('warn', 'deprecated option "foo" used');
log('error', 'connection refused');
```

## Full color table demo

The repository ships a small script that prints every foreground/background
color combination and every attribute, using the default format:

```sh
npm run example
```

See [example/color-table.js](example/color-table.js) for the source.
