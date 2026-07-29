/**
 * Constants
 */

/**
 * Regular-expression based cleanup passes applied (repeatedly, until no
 * further match is found - see `chain`/`compressANSI`) to the raw ANSI
 * output produced by `decodeANSI`. `decodeANSI` is a simple stack machine
 * and, by design, emits one escape sequence per opened/closed tag - which
 * means adjacent or nested tags routinely produce sequences like
 * `\x1b[31m\x1b[39m` (open then immediately close) or repeat the exact same
 * code needlessly. These passes fold that noise into the smallest
 * equivalent sequence.
 *
 * Each entry is a `[pattern, replacement]` pair suitable for `String#replace`.
 */
const COMPRESS = {
  // compact multiple codes into a color separated list
  'shrink': [
    /(\x1b\[\d+(?:;\d+)*)m\x1b\[(\d+(?:;\d+)*m)/, '$1;$2',
  ],
  // remove duplicate codes within a list
  'dedupe': [
    /(\x1b\[)((?:\d+;)*?)(\d+)((?:;\d+)*?);\3((?:;\d+)*m)/, '$1$2$3$5',
  ],
  // remove same code with only text in between
  'trash1': [
    /(\x1b\[(?:\d+;)*(\d+)(?:;\d)*m)([^\x1b]*)(\x1b\[)((?:\d+;)*)\2((?:;\d+)*m)/, '$1$3$4$5$6',
  ],
  // remove left over colons from lists
  'trash2': [
    /(\x1b\[)((?:\d+;)*);((?:;\d+)*m)/, '$1$2$3',
  ],
  // remove left over colons at the start of lists
  'trash3': [
    /(\x1b\[);((?:\d+;)*)(\d+m)/, '$1$2$3',
  ],
  // remove empty lists
  'trash4': [
    /\x1b\[m/, '',
  ],
};

/** Control Sequence Introducer - prefix of every ANSI escape sequence. */
const CSI = '\x1b';

/**
 * Table of supported ANSI codes, keyed by the name used in tag formats
 * (e.g. `@red:`, `<bold>`, ...).
 *
 * Built from a plain `{ name: [onCode, offCode] }` spec and expanded into
 * `{ name: [onEscape, offEscape] }`, where each escape is a ready-to-use
 * `\x1b[<code>m` string. `onCode`/`offCode` are the raw SGR (Select Graphic
 * Rendition) parameter numbers - e.g. red is turned on with `31` and turned
 * back off (back to the default foreground) with `39`.
 *
 * Note that several `off` codes intentionally collide (e.g. every
 * foreground color shares `39`, `boldOff`/`faintOff` both share `22`).
 * That's standard ANSI/SGR behaviour, not a bug: there's no dedicated "turn
 * off just bold" code distinct from "turn off just faint", both are undone
 * by the same "normal intensity" parameter.
 */
const ANSI = ((o) => Object.keys(o)
    .reduce((a, k) => (a[k] = o[k].map((c) => `${CSI}[${c}m`), a), {})
)({
  'reset': [0, 0],
  'bold': [1, 22],
  'boldOff': [22, 22],
  'faint': [2, 22],
  'faintOff': [22, 22],
  'underline': [4, 24],
  'underlineOff': [24, 24],
  'inverse': [7, 27],
  'inverseOff': [27, 27],

  // foreground colors
  'black': [30, 39],
  'red': [31, 39],
  'green': [32, 39],
  'yellow': [33, 39],
  'blue': [34, 39],
  'magenta': [35, 39],
  'cyan': [36, 39],
  'white': [37, 39],
  'default': [39, 39],

  // background colors
  'blackBg': [40, 49],
  'redBg': [41, 49],
  'greenBg': [42, 49],
  'yellowBg': [43, 49],
  'blueBg': [44, 49],
  'magentaBg': [45, 49],
  'cyanBg': [46, 49],
  'whiteBg': [47, 49],
  'defaultBg': [49, 49],
});

/**
 * Predefined tag formats.
 *
 * A tag format is a plain string containing the two placeholders `@KEY`
 * (the ANSI code name) and `@TEXT` (the text to be colored). Everything
 * before `@TEXT` becomes the opening tag, everything after becomes the
 * closing tag - see `createRegExp` for how these are turned into matchers.
 */
const COLORIFIC = '@@KEY:@TEXT';
const COLOR_TERMINAL = '%@KEY@TEXT';
const STYISH = '#{@KEY \'@TEXT\'}';
const SGML = '<@KEY>@TEXT</@KEY>';
const CURLY_COLORS = '<{@KEY>@TEXT<}>';
const COLORS_TMPL = '{@KEY}@TEXT{/@KEY}';
const XCOLOR = '{{@KEY}}@TEXT{{/@KEY}}';

/**
 * Functions
 */

/**
 * Returns the ANSI code names sorted shortest-first (e.g. `red` before
 * `redBg`). The generated opening-tag regex alternates over these names in
 * this order (see `openingTag`); the regex engine still backtracks into
 * later, longer alternatives when a shorter one fails to satisfy the rest
 * of the pattern (e.g. the literal separator that follows `@KEY`), so this
 * ordering does not, on its own, decide which alternative wins for a given
 * input - it's simply a stable, deterministic order to build the
 * alternation in.
 *
 * @param {Object} o - object whose keys should be sorted (the `ANSI` table).
 * @returns {string[]} key names, ascending by length.
 */
const sortedKeys = (o) => Object.keys(o)
  .sort((a, b) => a.length - b.length);

/**
 * Escapes regular-expression metacharacters in `s` so it can be embedded
 * literally into a dynamically built `RegExp`. Returns `''` for any falsy
 * input (used throughout to safely handle an absent closing tag).
 *
 * @param {string} s
 * @returns {string}
 */
const regExpcape = (s) => !s
  ? ''
  : s.replace(/([.*?+^$()[\]{}\\\/])/g, '\\$1');

/**
 * Builds the source of the regular expression that matches an *opening*
 * tag for a given tag-format fragment (the part of the format string
 * before `@TEXT`).
 *
 * `@KEY` is replaced with a capturing group alternating over every
 * supported ANSI code name, so the match also tells us *which* code was
 * opened (via `match[1]`). Any literal whitespace in the format is relaxed
 * to `\s+` so e.g. `#{@KEY '@TEXT'}` still matches with varying spacing.
 *
 * @param {string} s - the opening-tag portion of a tag format string.
 * @returns {string} regular-expression source.
 */
const openingTag = (s) => regExpcape(s)
  .replace(/@KEY/, `(${sortedKeys(ANSI).join('|')})`)
  .replace(/\s+/, '\\s+');

/**
 * Builds the source of the regular expression that matches a *closing* tag
 * fragment (the part of the format string after `@TEXT`). Unlike
 * `openingTag`, any `@KEY` placeholder is left untouched here - it is only
 * ever resolved later, per-match, in `decodeANSI` once the specific key of
 * the tag being closed is known.
 *
 * @param {string} s - the closing-tag portion of a tag format string.
 * @returns {string} regular-expression source.
 */
const closingTag = (s) => regExpcape(s)
  .replace(/\s+/, '\\s+');

/**
 * Wraps a regular-expression source string into a `RegExp` instance,
 * defaulting to an (always-matching-empty) pattern when `s` is falsy.
 *
 * @param {string} s
 * @returns {RegExp}
 */
const regExpify = (s) => new RegExp(s || '');

/**
 * Turns a tag-format template (e.g. `'@@KEY:@TEXT'` or `'<@KEY>@TEXT</@KEY>'`)
 * into the pair of regular expressions `decodeANSI` scans with.
 *
 * @param {string} s - the tag format template.
 * @returns {[RegExp, RegExp]} a `[opening, scan]` pair, where:
 *   - `opening` matches only opening tags.
 *   - `scan` is the expression actually used to walk the string forward.
 *     For formats *with* a distinct closing tag (e.g. `SGML`), this is the
 *     closing-tag pattern (still containing a literal `@KEY` placeholder,
 *     to be filled in per-match). For "closing-tag-less" formats (e.g. the
 *     default `COLORIFIC`, which has nothing after `@TEXT`), this is the
 *     *opening* pattern reused - meaning any subsequent opening tag (or the
 *     end of the string) implicitly closes whatever tag came before it.
 */
const createRegExp = (s) => {
  const x = s.split('@TEXT');
  const o = openingTag(x[0]);
  const c = closingTag(x[1]);
  const z = c ? `(?:${o}|${c})` : o;

  return [regExpify(o), regExpify(z)];
};

/**
 * Walks `str` once, replacing every recognized opening/closing tag with its
 * corresponding raw ANSI escape sequence. This is a small stack machine:
 *
 * - On an opening tag match, the "off" escape for that code (and the
 *   scan-matcher that was active before it) is pushed onto the stack `c`,
 *   and the "on" escape is emitted. The scan-matcher is then updated so the
 *   *next* thing searched for is either this specific tag's closing
 *   counterpart (key-matched formats, e.g. `SGML`'s `</red>`) or simply the
 *   next opening tag of any kind (closing-tag-less formats, e.g.
 *   `COLORIFIC`).
 * - On a closing-tag match (i.e. the scan matched something that is *not*
 *   itself a valid opening tag), the top of the stack is popped and its
 *   "off" escape is emitted, restoring the scan-matcher that was active
 *   before that tag was opened. This makes nested tags close in LIFO order.
 * - Any text between matches is copied through unchanged.
 * - At the end of the string, every tag still left open is auto-closed (in
 *   LIFO order) by draining the remaining stack. This means a
 *   closing-tag-less format like `COLORIFIC` never needs an explicit
 *   closing tag - `@red:hello` on its own already resets after `hello`.
 * - For key-matched formats, a closing tag whose key does not match the
 *   currently open tag (e.g. `<red>hi</blue>`) simply fails to match the
 *   scan-matcher and is left in the output as literal text; the tag that
 *   really was opened still gets auto-closed at the end of the string.
 * - A `@KEY` that isn't a recognized ANSI code name never matches the
 *   opening pattern at all, so it - and its would-be "tag" - is left in the
 *   output untouched, exactly as plain text.
 *
 * @param {[RegExp, RegExp]} matcher - the `[opening, scan]` pair from `createRegExp`.
 * @param {string} str - the tagged input string.
 * @returns {string} the string with tags replaced by raw ANSI escapes
 *   (not yet compressed - see `compressANSI`).
 */
const decodeANSI = (matcher, str) => {
  const c = [];
  const k = /@KEY/.test(matcher[1].toString());

  let s = str;
  let r = '';
  let m = matcher[0];

  for (let match = m.exec(s); match; match = m.exec(s)) {
    let t;

    if (!matcher[0].test(match[0])) {
      if (c.length > 0) {
        const x = c.pop();

        t = x[0];
        m = !k ? matcher[1] : x[1];
      } else {
        t = match[0];
        m = matcher[1];
      }
    } else {
      const y = m;

      t = ANSI[match[1]][0];
      m = !k ? matcher[1] : regExpify(matcher[1].toString().replace(/(^\/|\/$)/g, '').replace('@KEY', match[1]));

      c.push([ANSI[match[1]][1], y]);
    }
    r += match.input.substr(0, match.index);
    r += t;
    s = match.input.substr(match.index + match[0].length);
  }
  r += s;

  while (c.length) {
    r += c.pop()[0];
  }

  return r;
};

/**
 * Tiny fluent wrapper around repeated `String#replace` calls. Each call to
 * `.replaceAll(re, sub)` keeps applying `re`/`sub` to the current value
 * until `re` no longer matches, then returns a new `chain` wrapping the
 * result so calls can be piped together (see `compressANSI`). Call
 * `.value()` to unwrap the final string.
 *
 * @param {string} x - initial value.
 * @returns {{replaceAll: function(RegExp, string): ReturnType<chain>, value: function(): string}}
 */
const chain = ((replaceAll) =>
  (x) => ({
    replaceAll: (...args) => replaceAll(x, ...args),
    value: () => x,
  }))((s, re, sub) => {
  while (re.test(s)) {
    s = s.replace(re, sub);
  }

  return chain(s);
});

/**
 * Runs every `COMPRESS` pass, in order, over `str` to fold the raw escape
 * sequences produced by `decodeANSI` into the shortest equivalent form
 * (merging adjacent codes into one bracketed list, dropping duplicate/
 * redundant codes, and cleaning up any leftover separators or empty
 * sequences left behind by those merges).
 *
 * @param {string} str - raw, uncompressed ANSI output.
 * @returns {string} compressed ANSI output.
 */
const compressANSI = (str) =>
  chain(str)
    .replaceAll(...COMPRESS.shrink)
    .replaceAll(...COMPRESS.dedupe)
    .replaceAll(...COMPRESS.trash1)
    .replaceAll(...COMPRESS.trash2)
    .replaceAll(...COMPRESS.trash3)
    .replaceAll(...COMPRESS.trash4)
    .value();

/**
 * Decodes and then compresses a tagged string in one step.
 *
 * @param {[RegExp, RegExp]} matcher - the `[opening, scan]` pair from `createRegExp`.
 * @param {string} str - the tagged input string.
 * @returns {string} the final, ANSI-encoded string.
 */
const colorific = (matcher, str) =>
  compressANSI(decodeANSI(matcher, str));

/**
 * Creates a colorific "tagger" for a given tag format.
 *
 * The returned function can be called two ways:
 *
 * - As a plain function, `cc(str)`. Any extra arguments are ignored by
 *   colorific itself - they're only useful if you pass the *result*
 *   straight into something like `console.log(cc(fmt), a, b)`, which will
 *   apply its own `%s`-style substitution to any leftover `%s` in `fmt`
 *   that colorific didn't touch.
 * - As a tagged template literal, `` cc`@red:${text}` ``. The literal parts
 *   and interpolated values are concatenated first, then processed exactly
 *   as the plain-function form.
 *
 * @param {string} tagFormat - a tag format template, e.g. one of
 *   `COLORIFIC`, `SGML`, ... or a custom string using `@KEY`/`@TEXT`.
 * @returns {function(string|TemplateStringsArray, ...*): string} the tagger function.
 */
const create = (tagFormat) =>
  ((matcher) =>
    (strs, ...args) => {
      let str = strs;

      if (Array.isArray(strs)) {
        str = strs
          .map((v, i) => v + (args[i] || ''))
          .join('');
      }

      return colorific(matcher, str);
    })(createRegExp(tagFormat));

/**
 * Exports
 */

// Default export: a ready-to-use tagger using the COLORIFIC format
// (`@red:...`), exactly as if `create(COLORIFIC)` had been called.
exports = module.exports = create(COLORIFIC);

exports.create = create;

exports.COLORIFIC = COLORIFIC;
exports.COLOR_TERMINAL = COLOR_TERMINAL;
exports.STYISH = STYISH;
exports.SGML = SGML;
exports.CURLY_COLORS = CURLY_COLORS;
exports.COLORS_TMPL = COLORS_TMPL;
exports.XCOLOR = XCOLOR;
