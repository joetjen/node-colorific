/**
 * Module dependencies
 */

import {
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

/**
 * Tests
 *
 * One "happy path" example per predefined tag format (matching the
 * examples documented in the README), plus format-specific nesting checks.
 * `SGML`, `COLORS_TMPL` and `XCOLOR` repeat `@KEY` in their closing tag, so
 * a tag only closes when its key matches what's on top of the stack;
 * `COLORIFIC`, `COLOR_TERMINAL`, `STYISH` and `CURLY_COLORS` do not, so any
 * matching closing tag (or, for the closing-tag-less formats, the next
 * opening tag/end of string) closes whatever was opened last.
 */

describe('COLORIFIC format (default)', function () {
  const cc = create(COLORIFIC);

  it('colors "@KEY:TEXT"', function () {
    expect(cc('@red:this is red')).to.equal('\x1b[31mthis is red\x1b[39m');
  });
});

describe('COLOR_TERMINAL format', function () {
  const cc = create(COLOR_TERMINAL);

  it('colors "%KEYTEXT"', function () {
    expect(cc('%redthis is red')).to.equal('\x1b[31mthis is red\x1b[39m');
  });

  it('is closing-tag-less: an unclosed tag runs to the end of the string', function () {
    expect(cc('%reda%blueb')).to.equal('\x1b[31ma\x1b[34mb\x1b[39m');
  });
});

describe('STYISH format', function () {
  const cc = create(STYISH);

  it("colors \"#{KEY 'TEXT'}\"", function () {
    expect(cc("#{red 'this is red'}")).to.equal('\x1b[31mthis is red\x1b[39m');
  });

  it('tolerates extra whitespace between KEY and the quoted text', function () {
    expect(cc("#{red   'this is red'}")).to.equal('\x1b[31mthis is red\x1b[39m');
  });

  it('supports nesting', function () {
    expect(cc("#{bold 'a#{red 'b'}c'}"))
      .to.equal('\x1b[1ma\x1b[31mb\x1b[39mc\x1b[22m');
  });
});

describe('SGML format', function () {
  const cc = create(SGML);

  it('colors "<KEY>TEXT</KEY>"', function () {
    expect(cc('<red>this is red</red>')).to.equal('\x1b[31mthis is red\x1b[39m');
  });

  it('supports nesting, closing innermost-first', function () {
    expect(cc('<bold><red>hi</red></bold>')).to.equal('\x1b[1;31mhi\x1b[39;22m');
  });

  it('supports three levels of nesting', function () {
    expect(cc('<bold><underline><red>x</red></underline></bold>'))
      .to.equal('\x1b[1;4;31mx\x1b[39;24;22m');
  });

  it('auto-closes a tag that was never explicitly closed', function () {
    expect(cc('<red>hi')).to.equal('\x1b[31mhi\x1b[39m');
  });

  it('treats a closing tag with a mismatched key as literal text', function () {
    // </blue> does not match the currently open <red>, so it is not
    // recognized as a closing tag; <red> is still auto-closed at the end.
    expect(cc('<red>hi</blue>')).to.equal('\x1b[31mhi</blue>\x1b[39m');
  });
});

describe('CURLY_COLORS format', function () {
  const cc = create(CURLY_COLORS);

  it('colors "<{KEY>TEXT<}>"', function () {
    expect(cc('<{red>this is red<}>')).to.equal('\x1b[31mthis is red\x1b[39m');
  });

  it('supports nesting (the closing tag carries no key, so it always closes the innermost open tag)', function () {
    expect(cc('<{bold>a<{red>b<}>c<}>'))
      .to.equal('\x1b[1ma\x1b[31mb\x1b[39mc\x1b[22m');
  });
});

describe('COLORS_TMPL format', function () {
  const cc = create(COLORS_TMPL);

  it('colors "{KEY}TEXT{/KEY}"', function () {
    expect(cc('{red}this is red{/red}')).to.equal('\x1b[31mthis is red\x1b[39m');
  });

  it('supports nesting, closing innermost-first', function () {
    expect(cc('{bold}{red}hi{/red}{/bold}')).to.equal('\x1b[1;31mhi\x1b[39;22m');
  });

  it('treats a closing tag with a mismatched key as literal text', function () {
    expect(cc('{red}hi{/blue}')).to.equal('\x1b[31mhi{/blue}\x1b[39m');
  });
});

describe('XCOLOR format', function () {
  const cc = create(XCOLOR);

  it('colors "{{KEY}}TEXT{{/KEY}}"', function () {
    expect(cc('{{red}}this is red{{/red}}')).to.equal('\x1b[31mthis is red\x1b[39m');
  });

  it('supports nesting, closing innermost-first', function () {
    expect(cc('{{bold}}{{red}}hi{{/red}}{{/bold}}')).to.equal('\x1b[1;31mhi\x1b[39;22m');
  });

  it('treats a closing tag with a mismatched key as literal text', function () {
    expect(cc('{{red}}hi{{/blue}}')).to.equal('\x1b[31mhi{{/blue}}\x1b[39m');
  });
});

describe('custom tag formats', function () {
  it('builds a working tagger from an arbitrary @KEY/@TEXT template', function () {
    const cc = create('#@KEY[@TEXT]');

    expect(cc('#red[hi]')).to.equal('\x1b[31mhi\x1b[39m');
  });

  it('escapes regular-expression metacharacters found in the template', function () {
    const cc = create('[[@KEY]]@TEXT[[/@KEY]]');

    expect(cc('[[red]]hi[[/red]]')).to.equal('\x1b[31mhi\x1b[39m');
  });

  it('returns independent taggers that do not interfere with one another', function () {
    const sgml = create(SGML);
    const curly = create(CURLY_COLORS);

    expect(sgml('<red>hi</red>')).to.equal('\x1b[31mhi\x1b[39m');
    expect(curly('<{red>hi<}>')).to.equal('\x1b[31mhi\x1b[39m');
  });
});
