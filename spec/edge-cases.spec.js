/**
 * Module dependencies
 */

import cc from 'colorific';
import { expect } from 'chai';

/**
 * Tests
 */

describe('strings without any tags', function () {
  it('leaves an empty string untouched', function () {
    expect(cc('')).to.equal('');
  });

  it('leaves a plain string untouched', function () {
    expect(cc('a simple string')).to.equal('a simple string');
  });

  it('retains printf-like formatting placeholders untouched', function () {
    expect(cc('testing %s')).to.equal('testing %s');
  });
});

describe('unrecognized keys', function () {
  it('leaves a tag with an unknown key completely untouched', function () {
    expect(cc('@purple:not a real ANSI color')).to.equal('@purple:not a real ANSI color');
  });

  it('leaves a partially-typed tag untouched', function () {
    expect(cc('@re: not quite red')).to.equal('@re: not quite red');
  });
});

describe('tags with no text', function () {
  it('still emits (and immediately closes) the escape sequence', function () {
    expect(cc('@red:')).to.equal('\x1b[31;39m');
  });
});

describe('ambiguous key names', function () {
  it('disambiguates a longer key name that starts with a shorter one (redBg vs red)', function () {
    expect(cc('@redBg:hi')).to.equal('\x1b[41mhi\x1b[49m');
  });

  it('disambiguates "default" from "defaultBg"', function () {
    expect(cc('@defaultBg:hi')).to.equal('\x1b[49mhi');
  });
});

describe('closing-tag-less nesting (COLORIFIC/COLOR_TERMINAL/etc.)', function () {
  it('keeps a tag open across a differently-keyed tag and closes both at the end', function () {
    // COLORIFIC has nothing after @TEXT, so opening a second tag does not
    // close the first one - both stay open until the end of the string,
    // then close in reverse (LIFO) order.
    expect(cc('@red:a@blue:b')).to.equal('\x1b[31ma\x1b[34mb\x1b[39m');
  });

  it('collapses multiple pending closes that share the same off-code', function () {
    expect(cc('@red:a@blue:b@red:c')).to.equal('\x1b[31ma\x1b[34mb\x1b[31mc\x1b[39m');
  });

  it('keeps distinct off-codes separate when collapsing pending closes', function () {
    expect(cc('@bold:a@underline:b@red:c')).to.equal('\x1b[1ma\x1b[4mb\x1b[31mc\x1b[39;24;22m');
  });

  it('lets a same-keyed tag act as an explicit close for the previous one', function () {
    expect(cc('a string with @red:red @default:and @blue:blue'))
      .to.equal('a string with \x1b[31mred \x1b[39mand \x1b[34mblue\x1b[39m');
  });
});

describe('compression of adjacent/duplicate codes', function () {
  it('drops a redundant repeat of the exact same code', function () {
    // Both segments are @reset:, so the second, redundant reset escape is
    // compressed away rather than being emitted twice.
    expect(cc('@reset:a@reset:b')).to.equal('\x1b[0mab\x1b[0m');
  });

  it('merges adjacent open+close into a single bracketed list', function () {
    expect(cc('@red:')).to.equal('\x1b[31;39m');
  });
});

describe('idempotency', function () {
  it('leaves already-encoded ANSI output untouched when run through colorific again', function () {
    const once = cc('@red:hi');

    expect(cc(once)).to.equal(once);
  });
});
