# Issue tracker: GitHub

Issues and specs for Expense Planner live in [GitHub Issues](https://github.com/KevinBacas/ExpensePlanner/issues). Use the `gh` CLI from the repository root.

## Conventions

- **Read an issue**: `gh issue view <number> --json number,title,body,labels,comments`.
- **List issues**: `gh issue list --state open`, with appropriate label and state filters.
- **Create an issue**: `gh issue create --title "..." --body-file <file>`.
- **Comment on an issue**: `gh issue comment <number> --body-file <file>`.
- **Close an issue**: post the explanation as a comment, then run `gh issue close <number>`.

The repository is `KevinBacas/ExpensePlanner`. Check the target with `gh repo view --json nameWithOwner` before publishing from a fork or another checkout.

## Pull requests

**PRs as a request surface: no.**

GitHub shares issue and pull request numbers. If an issue reference is ambiguous, check `gh pr view <number>` and `gh issue view <number>`.

Use the `pr` skill for pull request descriptions.

## Skill operations

- Draft specifications locally by default. Publish a GitHub issue only when the user requests publication. Do not send a draft or change labels as a side effect of planning.
- When a skill says to fetch the relevant ticket, read the corresponding GitHub issue, including its comments and labels.

## Triage labels for to-spec

The tracker has no dedicated readiness label. Represent the `ready-for-agent` role in the body with **Prête à implémenter** once the scope and test boundaries are confirmed. If publication is requested, check current labels with `gh label list`. Use `ready-for-agent` if it exists. Otherwise retain the body marker and publish without a readiness label. Do not create labels or substitute `enhancement`, which describes the type of work.
