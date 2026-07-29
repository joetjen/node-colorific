# Cheatsheet

A scannable reference. For explanations, see the [Tutorial](TUTORIAL.md); for
runnable snippets, see [Examples](EXAMPLES.md).

## Loading

| Style | Code |
|---|---|
| CommonJS | `const cc = require('colorific');` |
| ES Module | `import cc from 'colorific';` |
| Custom format (CJS) | `const cc = require('colorific').create('<template>');` |
| Custom format (ESM) | `import { create } from 'colorific'; const cc = create('<template>');` |
| Predefined format (ESM) | `import { create, SGML } from 'colorific'; const cc = create(SGML);` |

## Calling

| Style | Code | Notes |
|---|---|---|
| Function call | `cc('@red:hi')` | extra args beyond the string are ignored by colorific itself |
| Template literal | ``cc`@red:hi` `` | equivalent to the function call |
| Interpolated template literal | ``cc`@red:${text}` `` | interpolated values are substituted before colorific runs |
| `printf`-style | `console.log(cc('%s @red:%s'), a, b)` | colorific ignores `%s`; substitution happens in `console.log` afterward |

## Predefined tag formats

| Constant | Template | Example | Closing tag needs matching key? |
|---|---|---|---|
| `COLORIFIC` (default) | `@@KEY:@TEXT` | `@red:this is red` | n/a (closing-tag-less) |
| `COLOR_TERMINAL` | `%@KEY@TEXT` | `%redthis is red` | n/a (closing-tag-less) |
| `STYISH` | `#{@KEY '@TEXT'}` | `#{red 'this is red'}` | no |
| `SGML` | `<@KEY>@TEXT</@KEY>` | `<red>this is red</red>` | yes |
| `CURLY_COLORS` | `<{@KEY>@TEXT<}>` | `<{red>this is red<}>` | no |
| `COLORS_TMPL` | `{@KEY}@TEXT{/@KEY}` | `{red}this is red{/red}` | yes |
| `XCOLOR` | `{{@KEY}}@TEXT{{/@KEY}}` | `{{red}}this is red{{/red}}` | yes |

"Closing tag needs matching key?" = yes means `</blue>` will *not* close a
currently open `<red>` (see [Known quirks](README.md#known-quirks)); no/n-a
means any valid closing syntax (or, for closing-tag-less formats, the next
opening tag/end of string) closes whatever was opened most recently.

## Supported ANSI codes

### Foreground colors

`default` `black` `red` `green` `yellow` `blue` `magenta` `cyan` `white`

| Code | SGR on | SGR off |
|---|---|---|
| `black` | 30 | 39 |
| `red` | 31 | 39 |
| `green` | 32 | 39 |
| `yellow` | 33 | 39 |
| `blue` | 34 | 39 |
| `magenta` | 35 | 39 |
| `cyan` | 36 | 39 |
| `white` | 37 | 39 |
| `default` | 39 | 39 |

### Background colors

`defaultBg` `blackBg` `redBg` `greenBg` `yellowBg` `blueBg` `magentaBg` `cyanBg` `whiteBg`

| Code | SGR on | SGR off |
|---|---|---|
| `blackBg` | 40 | 49 |
| `redBg` | 41 | 49 |
| `greenBg` | 42 | 49 |
| `yellowBg` | 43 | 49 |
| `blueBg` | 44 | 49 |
| `magentaBg` | 45 | 49 |
| `cyanBg` | 46 | 49 |
| `whiteBg` | 47 | 49 |
| `defaultBg` | 49 | 49 |

### Attributes

| Code | SGR on | SGR off |
|---|---|---|
| `reset` | 0 | 0 |
| `bold` | 1 | 22 |
| `faint` | 2 | 22 |
| `underline` | 4 | 24 |
| `inverse` | 7 | 27 |

`boldOff`, `faintOff`, `underlineOff`, `inverseOff` are also valid `@KEY`
names (mapping to the same "off" codes above) if you ever need to reference
an "off" code explicitly rather than relying on automatic closing.

## Quick facts

* Unknown `@KEY` names are left completely untouched, tag and all.
* Redundant, identical SGR codes emitted back-to-back are compressed away.
* Nesting closes innermost-first (LIFO).
* Zero runtime dependencies; ships both ESM (`src/colorific.js`) and CJS
  (`src/colorific.cjs`) builds. Requires Node.js >= 18.18.
