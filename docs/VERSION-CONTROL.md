# Version control

How several people change these pages at the same time without losing work, and how to go back. **GitHub holds the one approved version, called `main`.** Everybody works on a copy of their own (see [Working together](WORKING-TOGETHER.md)).

```mermaid
flowchart LR
  A["main<br/>(live)"] -->|start| B["your own work folder"]
  B -->|save| D["your branch on GitHub"]
  D -->|publish| F{"Checks once"}
  F -->|"no clinical change, or the lead's own"| A
  F -->|"colleague's clinical change"| G["Lead approves"] --> A
```

## Versions

Three things carry a version:

| What | Where | Goes up when |
|---|---|---|
| The CPR a topic shows | `sources/<TOPIC>/cpr.json`, shown on the page | The topic team releases a new CPR |
| A topic's pages | `pagesVersion` in `content/<TOPIC>/topic.json` | Its pages change |
| The whole project (a **release**) | `package.json`, a git tag such as `v0.1.0`, [CHANGELOG](../CHANGELOG.md) | A set of topics is ready for review, dev or production |

Topics are added one after another: each is one area, one pull request, then in the next release. ARIA's engineers take **releases, not `main`**.

| Release number | Goes up when |
|---|---|
| First (1.0.0) | Something ARIA relies on changes: options, routes, identifiers, document format |
| Second (0.2.0) | New topics or functions, or a recommendation changes |
| Third (0.1.1) | Corrections that change nothing for patients |

To make one: "Prepare release ___". The agent updates `CHANGELOG.md` and versions, and after approval sets the tag, builds the one-file site with `npm run preview:file` and attaches it to the release. The "download or email" link in the README always gives the latest release. The website follows `main` by itself (`.github/workflows/pages.yml`).

## Going back

| You want | Say to your agent |
|---|---|
| Undo what I have not saved | "Put this file back to my last save." |
| Take back something merged | "Revert pull request number ___." |
| See how something was before | "Show me what this topic said at release ___." |

## Never

Never keep a work folder in OneDrive, iCloud, Dropbox, Documents or Desktop: they damage the history. GitHub does not let anything reach `main` except through a pull request with green checks, apart from Nickhill's own direct commits (29 December 2026); force-push and deletion are blocked for all.
