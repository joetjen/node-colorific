/**
 * Module dependencies
 */

import { createRequire } from 'module';

import cc, {
  create,
  COLORIFIC,
  COLOR_TERMINAL,
  STYISH,
  SGML,
  CURLY_COLORS,
  COLORS_TMPL,
  XCOLOR,
} from 'colorific';
import { expect } from 'chai';

const require = createRequire(import.meta.url);

/**
 * Tests
 *
 * Covers the package's public entry points: the ESM build (`colorific.js`,
 * exercised via the `import` statements above) and the CommonJS build
 * (`colorific.cjs`, exercised below via `require`). Both are resolved
 * through the package's own `exports` map using the package name
 * ("self-reference"), the same way an external consumer would load them.
 */

describe('ESM entry point', function () {
  it('exposes a callable default export using the COLORIFIC format', function () {
    expect(cc('@red:hi')).to.equal('\x1b[31mhi\x1b[39m');
  });

  it('exposes a `create` named export', function () {
    expect(create).to.be.a('function');

    const custom = create('#@KEY[@TEXT]');

    expect(custom('#red[hi]')).to.equal('\x1b[31mhi\x1b[39m');
  });

  it('exposes every predefined tag format as a named export', function () {
    expect(COLORIFIC).to.equal('@@KEY:@TEXT');
    expect(COLOR_TERMINAL).to.equal('%@KEY@TEXT');
    expect(STYISH).to.equal('#{@KEY \'@TEXT\'}');
    expect(SGML).to.equal('<@KEY>@TEXT</@KEY>');
    expect(CURLY_COLORS).to.equal('<{@KEY>@TEXT<}>');
    expect(COLORS_TMPL).to.equal('{@KEY}@TEXT{/@KEY}');
    expect(XCOLOR).to.equal('{{@KEY}}@TEXT{{/@KEY}}');
  });

  it('exposes the same format constants as static properties of the default export', function () {
    expect(cc.COLORIFIC).to.equal(COLORIFIC);
    expect(cc.create).to.equal(create);
  });
});

describe('CommonJS entry point', function () {
  it('is require()-able and callable using the COLORIFIC format', function () {
    const cjsCc = require('colorific');

    expect(cjsCc('@red:hi')).to.equal('\x1b[31mhi\x1b[39m');
  });

  it('resolves to the exact same file as the "require" export condition', function () {
    const direct = require('../src/colorific.cjs');
    const viaPackageName = require('colorific');

    expect(viaPackageName('@blue:hi')).to.equal(direct('@blue:hi'));
  });
});

describe('invocation styles', function () {
  it('is callable as a plain function', function () {
    expect(cc('Sometime I want my text to be @red:red!'))
      .to.equal('Sometime I want my text to be \x1b[31mred!\x1b[39m');
  });

  it('is callable as a tagged template literal', function () {
    expect(cc`Sometime I want my text to be @red:red!`)
      .to.equal('Sometime I want my text to be \x1b[31mred!\x1b[39m');
  });

  it('interpolates values passed into the tagged template literal', function () {
    const name = 'World';

    expect(cc`@red:Hello ${name}!`)
      .to.equal('\x1b[31mHello World!\x1b[39m');
  });

  it('interpolates multiple values, including ones that land inside a tag', function () {
    const key = 'blue';
    const text = 'sky';

    expect(cc`@${key}:${text}!`)
      .to.equal('\x1b[34msky!\x1b[39m');
  });

  it('ignores extra arguments passed to the plain-function form', function () {
    // colorific itself does not implement %s-style substitution - any
    // extra arguments are simply unused; substitution only happens if the
    // *result* is later passed to something like console.log/util.format.
    expect(cc('@red:hi', 'ignored', 'also ignored'))
      .to.equal('\x1b[31mhi\x1b[39m');
  });
});
