/**
 * Module dependencies
 *
 * The actual implementation lives in `colorific.cjs` (plain CommonJS, so it
 * can be `require()`d directly by consumers who aren't using ESM). This
 * file is a thin ES Module wrapper around it: it re-exposes the default
 * tagger as both a default export and re-exports the named helpers
 * (`create` and the predefined tag-format constants) individually, so ESM
 * consumers can do `import cc, { create, SGML } from 'colorific'`.
 */

import colorific from './colorific.cjs';

/**
 * Exports
 */

export default colorific;

export const create = colorific.create;

export const COLORIFIC = colorific.COLORIFIC;
export const COLOR_TERMINAL = colorific.COLOR_TERMINAL;
export const STYISH = colorific.STYISH;
export const SGML = colorific.SGML;
export const CURLY_COLORS = colorific.CURLY_COLORS;
export const COLORS_TMPL = colorific.COLORS_TMPL;
export const XCOLOR = colorific.XCOLOR;
