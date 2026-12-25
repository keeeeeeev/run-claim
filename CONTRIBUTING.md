# Contributing to Run & Claim

Try the Olympic Forest Park sample first. To report a problem, [open an issue](https://github.com/keeeeeeev/run-claim/issues/new) with the browser, language, steps, expected behavior and actual result.

**Keep personal locations private.** Use the public sample or a synthetic route. Omit real workouts, backup files, device identifiers, private filenames and screenshots that reveal a home or workplace. Report security issues through [GitHub private reporting](https://github.com/keeeeeeev/run-claim/security/advisories/new).

## Making a change

1. Fork the repository and create a focused branch. Follow the [development instructions](README.md#development).
2. For a geometry fix, add a small regression test and compare both the displayed shape and the underlying counts. See the [current rules](docs/game-rules.md).
3. For UI changes, check English and Simplified Chinese on narrow and wide screens. Use only the public park sample in screenshots.
4. Run `npm test`, `npm run test:sites` and `npm run build`. The optional private FIT regression is skipped by default.
5. Open a pull request describing the problem, the change and the checks you ran. Document limitations and preserve data attribution.

Contribute only material you can share under the [project license](LICENSE). Identify any third-party sources and their terms.
