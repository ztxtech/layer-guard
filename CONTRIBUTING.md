# Contributing to Layer Guard

Thanks for helping improve Layer Guard. Small, focused pull requests are easiest to review.

## Development setup

Layer Guard requires Python 3.13 or later. The packaged Magpie tools and hook tests also require Node.js 20 or later.

```bash
git clone https://github.com/ztxtech/layer-guard.git
cd layer-guard
python -m venv .venv
source .venv/bin/activate
python -m pip install -e . ruff
```

## Run checks

Run the same checks as CI before opening a pull request:

```bash
ruff check src tests
ruff format --check src tests
python -m unittest discover -s tests -v
node --test tests/magpie.test.mjs
```

CI also runs the macOS sandbox check on macOS with a pinned Safehouse release. To test the sandbox locally on macOS, install Safehouse as described in the [setup guide](skills/layer-guard/SKILL.md), then run a command through `layer-guard run -- <command>`.

## Pull requests

- Open pull requests against `main`.
- Keep each pull request focused on one change. Update tests and documentation when behavior changes.
- Follow the repository layout: `src/layer_guard` for the Python package, `src/magpie` for the packaged Magpie tools, `tests` for unit tests, and `docs` for the Pages site.
- Keep dependencies small and write Google-style docstrings for public Python functions.
- Fill in the pull request template and wait for the `CI gate` check to pass. It aggregates all required CI jobs.
- Report security vulnerabilities privately as described in [SECURITY.md](SECURITY.md), not in a public issue or discussion.
