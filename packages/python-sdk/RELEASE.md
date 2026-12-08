# Releasing upstash-box (Python)

## Versioning policy

The Python SDK versions **independently** on PyPI — it does **not** track the JS
SDK (`@upstash/box`) version numbers lockstep. The first Python release,
**0.1.0**, matched JS SDK 0.5.0.

Each release records the JS feature level it reached parity with:

| upstash-box (PyPI) | parity as of `@upstash/box` |
| ------------------ | --------------------------- |
| 0.1.0              | 0.5.0                       |
| 0.1.2              | 0.5.2                       |
| 0.1.3              | 0.5.4                       |
| 0.1.4              | 0.5.5                       |
| 0.2.0              | 0.6.0 (browser API)         |
| 0.3.0              | 0.7.1 (browser `act` replay, file metadata ops) |
| 0.4.0              | 0.7.9 (run timeouts and cancel, `git.exec` result, Neon models) |
| 0.4.1              | 0.8.0 (new models and agent-key policy), plus readiness polling from #277 |
| 0.4.2              | 0.8.2 (Gemini harness)      |
| 0.4.3              | 0.8.3 (Gemini harness renamed to Antigravity) |

When a JS feature is mirrored, bump the Python patch/minor version and update the
row above (and `__version__` in `upstash_box/_version.py` + `version` in
`pyproject.toml` — `__init__.py` re-exports `__version__` from `_version.py`,
which is also what telemetry reports).

## Publishing

Releases are **not** auto-published from `main`. The publish flow is gated by the
`pypi` GitHub Environment (configure it with required reviewers).

### Preferred: tag-triggered CI release

`.github/workflows/python-sdk-publish.yml` builds, runs the full verification
(generation check, ruff, mypy, tests, parity), checks the tag matches the package
version, then publishes via **PyPI Trusted Publishing** (OIDC — no stored token)
after environment approval.

```bash
# 1. bump version in pyproject.toml + upstash_box/_version.py, update CHANGELOG
# 2. tag and push:
git tag python-sdk-v0.4.3
git push origin python-sdk-v0.4.3
# 3. approve the `pypi` environment in the Actions run
```

One-time setup: register a PyPI Trusted Publisher for `upstash-box` pointing at
this workflow (or set a `PYPI_API_TOKEN` secret and switch the publish step to use
it). The `workflow_dispatch` trigger supports a `dry_run` build-and-verify run.

### Manual fallback

```bash
cd packages/python-sdk
python scripts/generate_sync.py
git diff --exit-code -- upstash_box/_sync   # generation up to date
ruff check . && mypy upstash_box
pytest tests/_async tests/_sync
python scripts/check_parity.py               # JS<->Python parity (needs Node)
python -m build                              # builds sdist + wheel into dist/
python -m twine upload dist/*                # requires PyPI credentials
```

Tag the release `python-sdk-vX.Y.Z`.
