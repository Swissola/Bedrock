---
title: Updating and converting a vault
tags: [runbook, upgrade]
---

# Updating and converting a vault

> **Scope:** for anyone whose vault or machine was set up with an older Bedrock: getting the new tools, and converting a vault to format 2.

## Get the new tools

A vault made from this template has no link back to Bedrock. Keep a separate clone of it, anywhere outside the vault, and pull it when you want to update:

```bash
git clone https://github.com/Swissola/Bedrock.git
cd Bedrock
git pull                 # later updates
```

The installer copies from the clone you run it in. `CLAUDE.md`, `docs/` and `runbooks/` in your vault are not installed by anything: compare them with the new clone and copy over what you want, keeping your own changes.

## Update a machine

1. Close other Claude Code sessions.
2. From the new clone, run `bash tools/install-claude-config.sh --vault <your vault>` (add `--backend mcpvault` if you use it). On Windows, `tools\install-claude-config.ps1` takes the same arguments.
3. Copy any git hooks into the repos that use them again, as in [`automation.md`](../docs/automation.md#installing-hooks-into-a-repo). The installer does not replace a hook already in `.git/hooks/`.
4. Open a new session.

Do this on every machine that reads the vault. If the vault is not yet format 2, convert it straight after step 2, before opening any session.

## Convert a vault to format 2

Needed once per vault, only where `vault-config.md` has no `vaultFormat: 2`. Until then the session-start hook shows one line saying the vault is in the old layout, and `/vault-context` and `/vault-log` stop. Templates for the old layout cannot read a converted vault, so update every machine (above) in the same sitting as the conversion.

1. Run the installer, as above. It copies the converter to `~/.claude/hook-templates/`.
2. Preview. Nothing is changed:

   ```bash
   bash ~/.claude/hook-templates/migrate-vault-format --vault <your vault> --dry-run
   ```

3. Convert: the same command without `--dry-run`.
4. Check `vault-config.md`. `contextReadsRepoDoc: true` makes `/vault-context` load the whole repo doc, which undoes most of the saving, so set it to `false`. A `bodySections` entry for `Context for Future Sessions` or `Open Questions / Next Steps` is ignored and can be removed.
5. In each repo that has a doc in the vault, run `/vault-populate --context-only`.
6. For a git vault, commit and push.

### What the converter does

For each author and repo it reads the open items in the `## Open Questions / Next Steps` section of every note dated on that author's latest date for the repo, merges duplicates (keeping the earliest `opened` date; a line with none takes its note's date) and writes the open-items file. It carries only plain `- [ ]` lines. Anything else in that section, and any open box elsewhere in those notes, is listed as `left: <note>:<line>:` in both the preview and the real run, for you to move by hand. Old notes are never changed, and an open-items file that already exists is kept.

- **Backup.** Before writing, it copies the daily-notes folder and `vault-config.md` to `<vault>-backup-format2-<timestamp>`, beside the vault and not inside it, so a synced vault does not sync the copy.
- **Marker last.** `vaultFormat: 2` is added only after every file has been written and counted, so a run that fails leaves the old layout readable.
- **Conflicts.** A `.sync-conflict` copy of an open-items file, or git conflict markers in one, stops the run with exit code 2. Resolve it first.
- **Exit codes.** 0 done or already converted, 1 failure (nothing converted), 2 usage error or conflict.

### A new vault holding older notes

A vault made from this template already has the marker, so the converter says there is nothing to do. If you then copy in notes from the old layout, remove the `vaultFormat: 2` line from `vault-config.md`, run the steps above, and check that the line is back.

### Rolling back

Only before any session has been logged in the new format: later notes are not in the backup.

1. Delete the `open-items-*.md` files the run created.
2. Copy the daily-notes folder and `vault-config.md` back from the backup. If the backup holds no `vault-config.md`, the run created it, so delete it.
3. Reinstall the older tools, from an older Bedrock commit.

## What a converted vault costs to read

Measured on a converted copy of one real vault, `/vault-context` for a repo with a 54 KB doc loaded 11 KB instead of 66 KB, and `context.md` was 2.3 KB. These need the session-start pointer in the conversation and `context.md` to exist. The first session after converting still reads the old, longer note until one `/vault-log` has written a new one.
