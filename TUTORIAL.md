# Tutorial

A guided walkthrough of how colorific actually works, beyond the
[Quickstart](QUICKSTART.md). For a scannable reference table instead of
prose, see the [Cheatsheet](CHEATSHEET.md); for more copy-pasteable snippets,
see [Examples](EXAMPLES.md).

## 1. Why colorific encodes color in the string itself

Most terminal-coloring packages attach methods to `String.prototype`
(`'text'.red`) or wrap text in helper calls (`chalk.red('text')`). colorific
does neither: the color information lives *inside* the string as plain text
markers, e.g. `@red:this is red`. That has one practical advantage - the
string is still just a string. You can store it in a JSON file, load it
through an i18n layer, log it, or hand it to another function, and it will
still carry its color information right up until you actually run it through
colorific.

## 2. Anatomy of a tag format

A tag format is a template string containing two placeholders:

* `@KEY` - replaced with the name of a supported ANSI code (see the
  [Cheatsheet](CHEATSHEET.md#supported-ansi-codes) for the full list, e.g.
  `red`, `blueBg`, `bold`, `underline`, ...).
* `@TEXT` - replaced with the text to color.

Everything before `@TEXT` becomes the *opening tag*, everything after becomes
the *closing tag*. The default format, `COLORIFIC` (`@@KEY:@TEXT`), has
nothing after `@TEXT` - so it's "closing-tag-less": there's no explicit close
syntax, colorific just resets the styling automatically once the string ends
(or once another tag opens - see [nesting](#5-nesting-and-when-a-tag-closes)
below).

Formats that *do* have a closing tag can optionally repeat `@KEY` in it (e.g.
`SGML`'s `<@KEY>@TEXT</@KEY>`). When they do, a closing tag only closes a
matching opening tag - `</blue>` will not close a `<red>` that's currently
open (see [Known quirks](README.md#known-quirks) in the README).

## 3. Picking (or building) a tag format

Every colorific instance is created with `create(tagFormat)`. The default
export is just `create(COLORIFIC)`:

```js
import cc, { create, COLORIFIC } from 'colorific';

cc('@red:hi') === create(COLORIFIC)('@red:hi'); // true
```

Switch to one of the predefined formats:

```js
import { create, SGML } from 'colorific';

const cc = create(SGML);

console.log(cc('<bold><red>hi</red></bold>'));
```

Or write your own template using `@KEY`/`@TEXT`:

```js
import { create } from 'colorific';

const cc = create('#@KEY[@TEXT]');

console.log(cc('#red[hi]'));
```

Any regular-expression metacharacters in your template (`[`, `]`, `{`, `}`,
`(`, `)`, `.`, ...) are escaped automatically, so you can use whatever
punctuation you like.

## 4. Two ways to call your instance

Once you have a colorific instance, call it either as a plain function or as
a tagged template literal:

```js
const name = 'World';

cc('@red:Hello ' + name + '!');
cc(`@red:Hello ${name}!`);   // same result, using an ordinary JS template literal
cc`@red:Hello ${name}!`;     // same result again, using cc itself as a tag function
```

The tagged-template form is convenient when the color markers themselves need
to be dynamic, since interpolated values land in the string before colorific
ever sees it:

```js
const key = 'blue';
const text = 'sky';

cc`@${key}:${text}!`; // '\x1b[34msky!\x1b[39m'
```

## 5. Nesting, and when a tag closes

For formats **with** a key-matched closing tag (`SGML`, `COLORS_TMPL`,
`XCOLOR`), nesting behaves as you'd expect: tags close innermost-first,
whenever their specific closing tag is seen.

```js
cc('<bold><red>hi</red></bold>');
// '\x1b[1;31mhi\x1b[39;22m'  (red closes first, then bold)
```

For **closing-tag-less** formats (`COLORIFIC`, `COLOR_TERMINAL`) - and formats
whose closing tag carries no key (`STYISH`, `CURLY_COLORS`) - there's no way
to say "close *this specific* tag" other than opening another tag of the
*same* key, or reaching the end of the string. That means two differently
colored, unclosed tags both stay open until the string ends:

```js
cc('@red:a@blue:b');
// '\x1b[31ma\x1b[34mb\x1b[39m'
//                        ^ only ONE reset here, but it closes BOTH red and blue -
//                          they share the same "back to default foreground" code (39),
//                          so the two closes get compressed into one.
```

If the two open tags used codes that don't collapse into the same escape
(e.g. a color and an attribute), you'll see both, closing in reverse order:

```js
cc('@bold:a@underline:b@red:c');
// '\x1b[1ma\x1b[4mb\x1b[31mc\x1b[39;24;22m'
```

This is why the default `COLORIFIC` format works so well for short,
one-off colored fragments in a longer sentence, but reaches for the *same*
key (e.g. `@default:`) when you want to explicitly "turn off" the current
color mid-string:

```js
cc('a string with @red:red @default:and @blue:blue');
// 'a string with \x1b[31mred \x1b[39mand \x1b[34mblue\x1b[39m'
```

## 6. `printf`-style formatting

colorific does not implement `%s`-style substitution itself - it only ever
looks for `@KEY:TEXT` markers. Any `%s` in your string is passed through
untouched. That's intentional: it lets you combine colorific with
`console.log`'s (or `util.format`'s) own substitution, applied *after*
colorific has already resolved the color markers:

```js
const s = 'Sometimes I want my %s to be @red:%s!';

console.log(cc(s), 'text', 'red');
// Sometimes I want my text to be red! (with "red" printed in red)
```

## 7. Worked example: a tiny leveled logger

Putting it all together - a minimal logger with colored level tags, built on
the default format:

```js
import cc from 'colorific';

const LEVELS = {
  info: 'blue',
  warn: 'yellow',
  error: 'red',
};

const log = (level, message) =>
  console.log(cc(`@${LEVELS[level]}:[${level.toUpperCase()}]`) + ` ${message}`);

log('info', 'server listening on port 3000');
log('warn', 'deprecated option "foo" used');
log('error', 'connection refused');
```

From here, check the [Cheatsheet](CHEATSHEET.md) for the full list of
formats/codes, or [Examples](EXAMPLES.md) for more runnable snippets.
