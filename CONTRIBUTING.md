# Contributing

Thanks for considering contributing to colorific! This document covers how to
get set up locally, what's expected of a pull request, and how releases are
cut.

## Getting set up

```sh
git clone https://github.com/joetjen/node-colorific.git
cd node-colorific
npm install
```

Node.js >= 18.18 is required (see the [README](README.md#requirements)); the
CI matrix in [.github/workflows/ci.yml](.github/workflows/ci.yml) runs the
suite on the 18.x, 20.x, 22.x and 24.x release lines on every push and pull
request.

## Running things locally

```sh
npm test        # run the Mocha/Chai suite in spec/
npm run autotest # re-run the suite on every file change
npm run example  # print the color-table demo (example/color-table.js)
```

## Project layout

* `src/colorific.js` - the ES Module entry point (thin wrapper).
* `src/colorific.cjs` - the actual implementation, in plain CommonJS so it can
  also be `require()`d directly. **This is the file to change** for any
  behavioral fix or feature; `colorific.js` only needs updating if you add or
  rename an export.
* `spec/` - the test suite, split by concern (`ansi-codes.spec.js`,
  `tag-formats.spec.js`, `edge-cases.spec.js`, `module.spec.js`,
  `colorific.spec.js`).
* `example/` - runnable demo scripts (`npm run example`).

## Making a change

* colorific has **zero runtime dependencies** - please keep it that way.
* Both the ESM and CJS entry points must keep exporting the same API. If you
  add a new predefined tag format or a new named export, update both
  `src/colorific.cjs` and `src/colorific.js`.
* Add or update tests in `spec/` for any behavioral change - especially
  around tag-format nesting/closing semantics, which are easy to get subtly
  wrong (see the [Tutorial](TUTORIAL.md#5-nesting-and-when-a-tag-closes) for
  the mental model). Before hand-writing an expected ANSI string in a test,
  actually run the snippet and copy the real output - it's easy to
  mis-predict the compression/nesting behavior by hand.
* Update the relevant documentation file(s) - [README](README.md),
  [Tutorial](TUTORIAL.md), [Cheatsheet](CHEATSHEET.md),
  [Examples](EXAMPLES.md) - if behavior, exports, or supported Node versions
  change.
* Keep the JSDoc-style comments in `src/colorific.cjs` accurate; they
  describe *why* the regex/stack machinery is built the way it is, which
  isn't obvious from the code alone.

## Submitting a pull request

1. Fork the repository and create a branch off `develop`.
2. Make your change, with tests.
3. Ensure `npm test` passes locally (and ideally on more than one Node major
   version, if you have one handy via `nvm`).
4. Open a pull request against
   [joetjen/node-colorific](https://github.com/joetjen/node-colorific).
   Describe the "why", not just the "what" - link an issue if there is one.

## Reporting a bug / requesting a feature

Please open an issue at
[github.com/joetjen/node-colorific/issues](https://github.com/joetjen/node-colorific/issues)
with a minimal reproduction (the exact tag format and input string used, and
the actual vs. expected output).

## Releasing (maintainers)

Versions are bumped with `npm version <major|minor|patch>`, which runs
`auto-changelog` to regenerate [CHANGELOG.md](CHANGELOG.md) from the commit
history before tagging.
