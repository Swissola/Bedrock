# Session context hook reference

> **Scope:** the detail behind `session-start-vault-context`: what it reads, the checks it answers for the commands, and its variables. Installing it is covered in [`automation.md`](automation.md#session-start-vault-context-point-a-session-at-its-repos-vault-context).

## What it reads

The hook reads the layout described in [`vault-config.md`](vault-config.md#format-2): open items come from each contributor's `open-items-<repo>.md` file (in their `dailyNotesPath` folder), not from checkbox lines in notes, and a note's `## Handoff` section is shown where earlier notes showed `Context for Future Sessions` (a note written before the change still shows that section). `open-items-*` files are never counted as notes, so rewriting one does not move the "behind the repo" reference. A vault without `vaultFormat: 2` gets one line, telling it to update the command templates and run `migrate-vault-format`, and nothing else; `--behind`, `--doc-behind`, `--context-behind` and `--remind` work in either layout.

## Single checks

The commands run these flags.

- `--sizes`, which `/vault-log` and `/vault-populate` run, names the repo doc or a generated page over 15360 bytes and `context.md` over 4096, and counts the lines in your own open-items file over 300 characters; it prints nothing when all are within bounds.
- `--conflicts`, for `/vault-log`, names each of your open-items files, for any repo, that has a Syncthing conflict copy beside it or merge markers in it, one `Conflict:` line each; with none it prints `Conflicts: none in <folder>.`, and when it cannot look (no `git user.name`, or no such folder) `Conflicts: not checked, <reason>.`
- `--context-behind` checks the repo summary, `context.md` beside the repo doc: it prints `Repo summary: 12 commits behind the code since 3f9a1c2. Run /vault-populate.` once the summary's `source-commit` is `contextBehindCommits` (default 10) commits behind, says so once when there is no `source-commit` or it is not in the history, and is silent with no `context.md`.

If a contributor's open-items file has a Syncthing conflict copy beside it, or merge markers in it, its items are not listed and a line says so.

## Behind the repo

In both modes, when the code repo has commits newer than the moment the newest note's file was last written, one line says so before the open items: `Behind the repo: 15 commits after 2026-11-06 15:02. Open items may be out of date.`

- The moment is the file's modification time, so work done after a log earlier the same day counts, which matters if you log several times a day. It is used only when it falls on or after the note's own date, since a restored copy keeps an old one. Otherwise the count is from the end of the note's day and the line shows the date alone.
- It counts the commits of the session's own checkout and branch, so a linked worktree is counted on its own branch, not the main checkout's. The line carries counts and the note's date only, never a commit subject, since whoever commits chooses it.
- There is no line when nothing is newer than the note, the repo has no commits or no git history, there are no notes, only an older note of unknown repo exists, or the newest note's filename has no date or a date that does not exist (such as 2026-02-31, which git reads as no date and counts every commit).
- It can only undercount. On a git-backed vault the file time is when the note was pulled, which is later than when it was written, and a clock set wrong stops git counting early. It is worked out once, at session start, and cannot tell that an earlier session went unlogged once a later note exists.
- `/vault-context` runs this hook once with `--freshness`, which prints the behind line and the repo summary line, or nothing, and needs no repo doc in the vault, so the command and the session start count in exactly the same way and it still sees commits made since the session began. That needs the installed copy: the installer puts the hook and its wrapper in `~/.claude/hook-templates/`, and the command says nothing about freshness if they are not there. The wrapper uses the first vault in `~/.claude/hook-configs/vault-root` unless `VAULT_ROOT` is set, so set it when you run more than one vault. The command pre-approves exactly that one command in its own frontmatter (for the Bash and PowerShell tools), so it does not stop to ask each time.
- `/vault-log` runs it once with `--checks`, pre-approved in the same way and before it works out open items, to find work no note describes: the behind line, the repo doc line, the summary line, the conflict answer and, unless `appendRule` is `exact-path`, `Today's note: <path>` for each note dated today in your folder, so it need not list it. The single flags (`--behind`, `--doc-behind`, `--context-behind`, `--conflicts`) still work, for a command installed before this. The repo doc line is `Repo doc: 41 commits and 18 files since its source-commit. Consider /vault-populate.` when the repo doc has fallen behind the code, or nothing. It is off unless `repoDocBehindCommits` is set in `vault-config.md`. It is silent when the doc is current, under the threshold, missing, or outside git, and says so once when the doc has no `source-commit` or names one that is not in the history. `/vault-log` puts the line in its report and offers `/vault-populate`. It never runs it or edits the doc, because the result is a draft to be read. Like the behind line, it needs no repo doc to be found to stay quiet, counts only, and only checks the working repo.
- From the behind line, `/vault-log` takes off the commits the session itself made, since a log written after a session that committed would otherwise always look behind. If more remain it says so first and leaves them out of the note unless you ask.
- `/vault-log` also checks, for an untouched item, whether a later commit mentions it. It only looks for terms in backticks in the item's text (an identifier, a flag or a path), in the working repo, since the item's opened date, by commit message and by path. It uses hashes only and never repeats a commit message. A hit puts the item in a "possibly done, unverified" group in the one question message, and the item stays open unless you say otherwise. A match never ticks anything, and an item with no backticked term is not searched.

## Variables

| Variable | Mode | Default | Meaning |
|---|---|---|---|
| `CONTEXT_MODE` | both | `pointer` | `pointer` or `full` |
| `CONTEXT_POINTER_MAX_ITEMS` | pointer | 3 | How many open items the pointer lists |
| `CONTEXT_MAX_CONTRIBUTORS` | both | 3 | How many other contributors' latest notes are named (pointer) or loaded (full); your own does not count |
| `CONTEXT_MAX_OPEN_ITEMS` | full | 10 | Open items listed |
| `CONTEXT_MAX_CHARS` | full | 12000 | Output cap, dropping the furthest-back other note first |
| `UPDATE_MAX_LINES` | full | 40 | Lines kept from an appended `## Update ...` section |
| `REMIND_EVERY_MINUTES` | `--remind` | 120 | Minutes between reminders within one session |
| `REMIND_CHECK_MINUTES` | `--remind` | 60 | Minutes before a session looks again after finding nothing to say |

`staleOpenItemDays` (default 30) comes from `vault-config.md` in both modes.
