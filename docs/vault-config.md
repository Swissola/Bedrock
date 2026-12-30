# Per-vault configuration (`vault-config.md`)

> **Scope:** for anyone who needs to know what `vault-config.md` holds: a team whose vault is laid out differently from this one, or who want the slash commands to behave differently. It is a note at the vault root that tells the commands in [`tools/command-templates/`](../tools/command-templates/) and two of the hooks about the vault's own conventions, so one set of templates serves vaults with different layouts. **The vault ships with one, holding `vaultFormat: 2`. Keep that line:** without it `/vault-context` and `/vault-log` stop. Every other key is optional, and a key you leave out takes its default, as documented in [`using-the-vault.md`](../runbooks/using-the-vault.md).

Terms on this page (see also [Terms](../README.md#terms)): the **vault** is the repo the notes live in. A **daily note** is a session log. The **repo doc** is a codebase's reference page, `repos/<name>/index.md` by default. A **hook** is a script that runs on a git event or a Claude Code session start, described in [`automation.md`](automation.md). An **MCP backend** is whichever server provides the `obsidian` MCP tools, described under [Backends](#backends).

## Where it lives and how to change it

It is a note called `vault-config.md` at the vault root. Its frontmatter holds the settings, and anything below the frontmatter is a description for humans. It has to be a note rather than JSON, because the `obsidian` MCP read tools only handle notes.

To change a setting:

1. Add the key to the frontmatter of `vault-config.md`, leaving `vaultFormat: 2` in place. See [Examples](#examples).
2. Commit and push it. In a shared, git-backed vault the file applies to **everyone** on the team, which is why the defaults never add anything (no extra frontmatter, no change-log edits): a team opts in deliberately, in a reviewed commit. A single-user vault can use it freely.
3. Run `/vault-log` or `/vault-context` and check the result follows the new setting. If part of the file cannot be read, the command says which part.

## Settings

All keys except `vaultFormat` are optional. A missing key takes its default, unknown keys are ignored, and if part of the file is malformed the command uses what it can read, the default for the rest, and tells you which part it could not read. The last column says which command or hook reads each key. "Log", "context" and "populate" mean `/vault-log`, `/vault-context` and `/vault-populate`.

### Where things live

| Key | Default | Meaning | Read by |
|---|---|---|---|
| `dailyNotesPath` | `daily-notes/{author}` | Folder for daily notes. `{author}` (from `git config user.name`, or each contributor's subfolder when reading) and `{repo}` are filled in | log, context, populate, `session-start-vault-context` |
| `filenamePattern` | `{date}-{repo}-{topic}` | Note filename without `.md`. `session-start-vault-context` uses the `{repo}` part to tell which repo a note belongs to. A pattern without `{repo}` still works, but the hook then cannot tell which repo a note is about and treats every note as relevant, so use `{repo}` if the vault holds more than one repo | log, `session-start-vault-context` |
| `reposPath` | `repos/{repo}/index.md` | Where a repo's reference doc lives. Splitting a large doc into pages needs each repo to have its own folder | context, populate, `post-merge`, `session-start-vault-context` |
| `repoNameCase` | `lower` | `lower`: the repo name used for `{repo}` is lowercased. `keep`: used exactly as the repo's folder is named (a repo called `Widget-Service` stays `Widget-Service`). Everything that reads it names notes and docs the same way, wherever they are written or found | log, context, populate, `session-start-vault-context`, `post-merge` |
| `hubNote` | `index.md` | The vault's hub note. `none` if there isn't one | populate |

### What a daily note contains

| Key | Default | Meaning | Read by |
|---|---|---|---|
| `tags` | `daily-note`, the repo, theme tags | A fixed list, e.g. `[daily-note, "{repo}"]` | log |
| `frontmatterExtras` | none | Extra fields to write. Supported: `machine` (lowercased `hostname`), `location` | log |
| `locationHomePrefix` | unset | IPv4 prefix of the "home" network, e.g. `"192.168.1."`. With `location` in `frontmatterExtras`: `home-lan` if the default gateway starts with it, otherwise `off-lan`. Unset, or gateway unknown: `location` is omitted and the command says so | log |
| `titleHeading` | `true` | Whether the body starts with a `# YYYY-MM-DD - Short title` heading | log |
| `bodySections` | the sections in the runbook | Ordered list of `##` section names for the sections between the two fixed ones. `Handoff` always comes first and `Opened and Closed` last, whether listed or not, and a `Context for Future Sessions` or `Open Questions / Next Steps` entry is ignored | log |
| `changeLog` | `off` | `compact`: also add a change-log entry to the current repo's `change-log.md`, if it has one (uncommitted) | log |

### How the commands and hooks behave

| Key | Default | Meaning | Read by |
|---|---|---|---|
| `appendRule` | `same-day-same-repo` | When `/vault-log` adds to an existing note instead of creating one. `same-day-same-repo`: append only to a note in your folder, dated today, for this repo. `same-day-any-topic`: any note from today in the folder (the old default). `exact-path`: only the exact path is appended to, otherwise a new note is created. Use `exact-path` where several notes per day on different topics is normal | log, `session-start-vault-context` |
| `staleOpenItemDays` | `30` | An open item (`- [ ]`) older than this many days, counted from its `opened` date, is **stale**: `/vault-log` always puts it to you and the session-start hook lists it first, flagged | log, `session-start-vault-context` |
| `repoDocBehindCommits` | *(off)* | A positive whole number turns on the repo doc check: when the repo has at least this many commits since the `source-commit` in its doc, `/vault-log` reports it and offers `/vault-populate`. A doc with no `source-commit`, or one that is not in the repo's history, is reported whatever the number. Anything else, or leaving it out, means off | log, `session-start-vault-context` (`--doc-behind`) |
| `contextBehindCommits` | `10` | How many commits the code may move on from the `source-commit` in `context.md` (the repo summary, beside the repo doc) before `/vault-context`, `/vault-log` and the session-start pointer report it (the two commands offer `/vault-populate`). Anything that is not a positive whole number means 10. No `context.md` means no report | context, log, `session-start-vault-context` (`--context-behind`) |
| `unloggedReminderCommits` | *(off)* | A positive whole number turns on the Stop reminder: when the repo has at least this many commits newer than your newest note, `session-start-vault-context --remind` shows a message, at most once per session every 120 minutes (`REMIND_EVERY_MINUTES`). Anything else, or leaving it out, means off. It also needs the hook registered as a `Stop` hook, see [`automation.md`](automation.md) | `session-start-vault-context` (`--remind`) |
| `contextReadsRepoDoc` | `false` | If `true`, `/vault-context` also reads the current repo's whole doc at `reposPath`. Leave it `false` once `context.md` exists: the doc can be 60 KB or more, and `context.md` is the part a session needs | context |
| `searchExclude` | *(none)* | Folders, relative to the vault, that a `/vault-context` topic search skips, as a list: `[Archive, runbooks]`. Worth setting when manuals or old material crowd out your own notes in the results. Nothing else is affected: the folders are still read when a command is given their path. | context |
| `vaultSync` | `git` | How the vault reaches other machines. Changes only the closing reminder (`git` reminds you to commit and push) | log |
| `vaultFormat` | *(unset)* | The layout the vault uses, and required: `2` means one open-items file per author per repo (see [Format 2](#format-2)). Unset means the original layout, which the commands no longer read. The template ships with it, and `migrate-vault-format` writes it when it converts a vault | `migrate-vault-format`, session-start hook, context, log |
| `backend` | detected | `rest-api` or `mcpvault`. Normally leave it out: the command works out which `obsidian` MCP server it has from the tools actually available, because it has to know the tool names before it can read this file at all. Set it only to override | all commands, `post-merge` |

Not configurable, on every vault: **secrets are never written into a note**, even if one appears in the conversation.

## Hooks

Two of the [hook templates](../tools/hook-templates/) read this file too, in plain bash, because they run before (or outside) any MCP session. Both ignore a configured path that is absolute or contains `..` (the default is used instead), and both ignore a `vault-config.md` whose frontmatter has no closing `---`.

### `session-start-vault-context`

Reads `vaultFormat`, `reposPath`, `dailyNotesPath`, `filenamePattern`, `repoNameCase`, `appendRule`, `staleOpenItemDays`, `repoDocBehindCommits`, `contextBehindCommits` and `unloggedReminderCommits`. For what it injects and how to switch modes, see [`automation.md`](automation.md#session-start-vault-context-point-a-session-at-its-repos-vault-context). The rules it follows when finding notes:

- **Repo name.** The name of the folder the repo lives in (its main checkout, so a linked worktree counts as the same repo), cased per `repoNameCase`.
- **Which notes belong to the repo.** It lists the part of `dailyNotesPath` before its first placeholder and picks out this repo's notes by filename. It matches the longest known repo name first, so `widget` never claims `widget-service`'s notes.
- **Whose notes are whose.** Only notes in an `{author}` folder can be yours, and only when `git config user.name` is set. In a flat folder, or with no `user.name`, every note is treated as someone else's, with an `unknown` owner. `{author}` should be the last placeholder in `dailyNotesPath`, because the hook reads each subfolder of the part before the first placeholder as a contributor.
- **Which note is latest.** The newest date in the filename, then the newest file modification time, because a git checkout gives every file the time it was pulled.
- **What is ignored.** Hidden files, non-`.md` files and Syncthing conflict copies.
- **When it stays silent.** On `resume` and `compact`.
- **No notes yet.** If the repo has no notes, the newest older note without a repo in its filename is shown and labelled, so a vault in the old naming still works. This fades out as repo-named notes appear.

What the two modes output, and the limits on each, is described once, in [`automation.md`](automation.md#session-start-vault-context-point-a-session-at-its-repos-vault-context).

### `post-merge`

Reads three keys:

- `reposPath`: the doc it keeps up to date.
- `repoNameCase`: it names the repo after its folder, like the other hook and the commands, so the doc it writes is the doc they find.
- `backend`: which MCP tool names the headless run may use. With no `backend` it uses MCPVault if the hook's MCP config mentions `mcpvault`, otherwise the REST API tools.

When the vault is not the repo the hook is installed in, it also needs to know where the vault is: `VAULT_ROOT`, then `~/.claude/hook-configs/vault-root`, in the order set out in [`automation.md`](automation.md#where-the-vault-is).

What it writes, what it checks afterwards and what happens in a vault that is not a git repo are described in [`automation.md`](automation.md#post-merge-a-self-documenting-repo). For a vault with no `.git` at its root (a Syncthing-synced folder, say) it still updates the doc and flags unexpected writes, comparing file modification times, but commits nothing. Files under dot-folders such as `.obsidian` and `.stversions` are ignored, and a sync tool bringing in another device's notes during a run can show up as a false alarm.

### A different layout

The conventions the assistant sees in the vault come from the vault's own [`CLAUDE.md`](../CLAUDE.md), which describes the team layout. A vault that overrides the layout here should edit its `CLAUDE.md` to match, or the assistant will be told the old layout.

## Format 2

Format 2 keeps each author's open items in one file per repo, `<dailyNotesPath>/open-items-<repo>.md` (so `daily-notes/<author>/open-items-<repo>.md` where the path has `{author}`, flat where it does not), instead of repeating the list in every daily note. The marker `vaultFormat: 2` in this file says a vault uses it.

The commands and the session hook read format 2 only. To convert an older vault, or to bring an existing one up to date, follow [Updating and converting a vault](../runbooks/updating-and-migrating.md).

## Backends

An **MCP backend** is the server that provides the `obsidian` MCP tools. Bedrock supports two. With MCPVault, use 0.20.0 or later, the version the command harness tests (to set it up, see [MCPVault](mcp-setup.md#using-mcpvault-instead)). The installer writes 0.20.0 into the hooks' MCP config only, not into the server your own sessions use. A hook config that already exists is left as it is: one on `@latest` is accepted, and one on another version gets a warning to change it by hand. `/vault-context <topic>` relies on its search line numbers to find the matching section.

| | Local REST API plugin | MCPVault |
|---|---|---|
| What it is | An Obsidian community plugin, the default in [`mcp-setup.md`](mcp-setup.md) | `@bitbonsai/mcpvault`, a standalone server |
| Needs Obsidian open | Yes | No, it reads the files directly |
| Tools the commands use | `vault_list`, `vault_read`, `vault_write`, `vault_append` | `list_directory`, `read_note`, `write_note`, `patch_note`, `get_note_outline`, `read_note_lines`, `search_notes` |
| `backend` value | `rest-api` | `mcpvault` |

The commands carry a small table mapping each operation to both and pick by what is available. The append operation differs deliberately. With the REST API backend the command reads and rewrites the whole note, because the surgical `vault_patch` tool is unreliable on some plugin versions (see the Known Gotchas table in [`mcp-setup.md`](mcp-setup.md#known-gotchas)). MCPVault uses `write_note` in `append` mode. MCPVault can also change single lines and read part of a note, so there `/vault-log` patches the changed lines of an open-items file and `/vault-context` reads only its `## Open` lines.

## Examples

**A team vault (this one):** the marker and one setting.

```yaml
---
vaultFormat: 2
contextReadsRepoDoc: false
---
```

**A personal, non-git vault with a PARA layout** (daily notes in `Inbox/daily-notes`, several per day, a `change-log.md` kept per repo):

```yaml
---
dailyNotesPath: Inbox/daily-notes
filenamePattern: "{date}-{repo}-{topic}"
appendRule: exact-path
tags: [daily-note, "{repo}"]
frontmatterExtras: [machine, location]
locationHomePrefix: "192.168.1."
titleHeading: false
bodySections:
  - What Was Done
  - Decisions Made & Why
  - Problems Solved
changeLog: compact
vaultSync: syncthing
hubNote: none
reposPath: "Projects/{repo}/index.md"
contextReadsRepoDoc: false
vaultFormat: 2
---
```

## Testing

The settings are exercised by the command harness, which makes real model calls and never touches a real vault. See [the command harness](testing.md#the-command-harness).
