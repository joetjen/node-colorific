/**
 * Module dependencies
 */

import cc from 'colorific';
import { expect } from 'chai';

/**
 * Constants
 *
 * Ground-truth SGR (Select Graphic Rendition) parameter numbers, kept
 * independent from `src/colorific.cjs`'s own `ANSI` table so these tests
 * assert against the actual ANSI standard rather than against whatever the
 * implementation happens to compute.
 */

const FOREGROUND = {
  default: 39, black: 30, red: 31, green: 32, yellow: 33,
  blue: 34, magenta: 35, cyan: 36, white: 37,
};

const BACKGROUND = {
  defaultBg: 49, blackBg: 40, redBg: 41, greenBg: 42, yellowBg: 43,
  blueBg: 44, magentaBg: 45, cyanBg: 46, whiteBg: 47,
};

const ATTRIBUTES = {
  reset: [0, 0],
  bold: [1, 22],
  faint: [2, 22],
  underline: [4, 24],
  inverse: [7, 27],
};

/**
 * Tests
 */

describe('foreground colors', function () {
  Object.entries(FOREGROUND).forEach(([key, code]) => {
    it(`@${key}: opens with \\x1b[${code}m and closes with \\x1b[39m`, function () {
      const result = cc(`@${key}:text`);
      // "default" is its own "off" code, so opening and closing collapse
      // into a single, unclosed escape at the start of the string.
      const expected = code === 39
        ? `\x1b[39mtext`
        : `\x1b[${code}mtext\x1b[39m`;

      expect(result).to.equal(expected);
    });
  });
});

describe('background colors', function () {
  Object.entries(BACKGROUND).forEach(([key, code]) => {
    it(`@${key}: opens with \\x1b[${code}m and closes with \\x1b[49m`, function () {
      const result = cc(`@${key}:text`);
      const expected = code === 49
        ? `\x1b[49mtext`
        : `\x1b[${code}mtext\x1b[49m`;

      expect(result).to.equal(expected);
    });
  });
});

describe('text attributes', function () {
  Object.entries(ATTRIBUTES).forEach(([key, [on, off]]) => {
    it(`@${key}: opens with \\x1b[${on}m and closes with \\x1b[${off}m`, function () {
      const result = cc(`@${key}:text`);
      const expected = on === off
        ? `\x1b[${on}mtext`
        : `\x1b[${on}mtext\x1b[${off}m`;

      expect(result).to.equal(expected);
    });
  });
});

describe('combined foreground + background + attribute', function () {
  it('nests all three, closing in reverse (LIFO) order', function () {
    const sgml = cc.create(cc.SGML);

    expect(sgml('<bold><redBg><white>hi</white></redBg></bold>'))
      .to.equal('\x1b[1;41;37mhi\x1b[39;49;22m');
  });
});
