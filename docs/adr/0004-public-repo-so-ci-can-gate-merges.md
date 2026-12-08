---
status: accepted
---

# Public repository so CI can gate merges

CI is only worth having if a failing run blocks a merge, and GitHub's free plan only offers branch protection and required status checks on public repositories. So empiremapper is public, and `main` requires the CI check and a pull request, with force pushes and deletion blocked. Before the switch, every tracked file, the full git history, the issues and the PRs were scanned. None held a secret, because the app is static and uses no keys (ADR 0002). Commits now use the GitHub noreply email. Earlier commits keep the personal one, because rewriting history wasn't worth it.

## Considered Options

- **Stay private with advisory CI**: 2,000 Actions minutes a month is plenty, but a red run can't block a merge, so CI is a suggestion.
- **GitHub Pro**: keeps the repo private with enforcement, but costs money for a personal project with nothing to hide.

## Consequences

The decision is effectively one-way: history that was public stays public even after the repo goes private again. Any credential added later must go into Actions secrets or local `.env` files, never into a commit.
