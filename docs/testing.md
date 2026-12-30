# Testing the tools

> **Scope:** for anyone who changes something under `tools/`, or who wants to know how far to trust it. Every part of `tools/` that does something has its own isolated test suite. This page says how to run them, what each covers, and what is deliberately not tested. A hook with no suite, or a suite nobody runs, fails a check.

A **suite** is one test script. A **check** is one `PASS:` or `FAIL:` line inside it. The **hooks** are the scripts described in [`automation.md`](automation.md). Test names say the scenario and the outcome, so read the suite for the detail.

## Running them

From the root of a clone of this repo:

```bash
bash tools/testing/run-all-tests.sh              # everything, one suite after another
bash tools/testing/run-all-tests.sh --parallel   # everything at once (much quicker; each suite uses its own temp folders)
bash tools/testing/run-all-tests.sh --only hook  # just the suites whose name contains "hook"
bash tools/testing/run-all-tests.sh --list       # what there is
```

Or run one suite on its own, for example `bash tools/hook-templates/test-pre-push.sh`. The exit status is 0 only if nothing failed.

- **Windows.** The suites run under Git for Windows' bash. The PowerShell suite runs with `pwsh tools/testing/test-powershell-scripts.ps1`, and also with `powershell -File`, because most Windows users start scripts with the built-in one. The `post-merge` suite takes several minutes, because every check starts several git processes.
- **What they touch.** Nothing real: no vault, no `~/.claude`, no `claude`, no network. Hooks run against throwaway git repos, `HOME` is pointed at a temp folder where a hook keeps state, and `claude`, `curl` and `betterleaks` are stubs on `PATH`. Every suite removes its fixtures from an exit trap.
- **In CI** the suites run on every pull request (Linux, macOS and Windows). The Windows job skips `test-post-merge.sh` and `test-session-start-vault-context.sh`, which are slow there, and the stub REST API suite.

## The suites

| Suite | Covers |
|---|---|
| `tools/hook-templates/test-vault-lib.sh` | The shared helpers: the vault's default branch, and its commits not yet on origin |
| `tools/hook-templates/test-pre-push.sh` | The warning when you push a repo while the vault has unpushed commits |
| `tools/hook-templates/test-session-start-vault-check.sh` | The session reminder about unpushed vault commits |
| `tools/hook-templates/test-pre-commit.sh` | The secret scan on staged changes, warning and strict |
| `tools/hook-templates/test-post-merge.sh` | The unattended repo doc update after a pull, and what it may not touch |
| `tools/hook-templates/test-session-start-vault-context.sh` | The session-start pointer and `full` mode, and every single-check flag |
| `tools/testing/test-install-claude-config.sh` | The installer: fresh install, update, `--check`, the MCP config, the status line |
| `tools/testing/test-migrate-vault-format.sh` | The format 2 converter, on synthetic vaults |
| `tools/testing/test-setup-mcp.sh` | The Obsidian MCP setup script, with `claude` and `curl` stubbed |
| `tools/testing/test-powershell-scripts.ps1` | The PowerShell scripts |
| `tools/command-templates/test/test-stub-rest-api-mcp.mjs` | The stand-in for the Obsidian plugin that the command harness uses |
| `tools/command-templates/test/results.test.mjs` | The command harness's record of what has passed (run by the structure suite) |
| `tools/statusline/test-statusline.mjs` | The Claude Code status line ([`statusline.md`](statusline.md)) |
| `tools/statusline/test-configure-settings.mjs` | The helper that sets `statusLine` in `settings.json` |
| `tools/testing/test-structure.sh` | What no single suite can check, below |

`test-structure.sh` checks that every hook has a suite and every suite is run by the runner, by CI and listed here; that scripts parse, have LF endings and are tracked as executable; that the workflows stay locked down; that each command template carries its version, stays under its line and byte ceilings, and pre-approves exactly the hook command it runs; that values two files must share agree (the open-item limit, the MCPVault version, the config helpers); that test scripts use nothing missing from macOS bash 3.2; and that `shellcheck` reports nothing at warning level (advisory locally, a gate on the Ubuntu CI job).

Some checks on the command templates only find phrases. What a model does with them is checked by the command harness alone.

## The command harness

`tools/command-templates/test/run-command-tests.mjs` runs `/vault-log`, `/vault-context` and `/vault-populate` headlessly against throwaway vaults and judges each run by the files written and the tool calls made, never by the model's account of them.

```bash
node tools/command-templates/test/run-command-tests.mjs --backend mcpvault            # every scenario
node tools/command-templates/test/run-command-tests.mjs --only 'log:' --repeat 3     # some, several times
node tools/command-templates/test/run-command-tests.mjs --failed                     # only what has no current pass
```

- **It costs money or allowance**, one model run per scenario, so it is run by hand or from the manual "model harness" workflow and never automatically. Run it on both backends for a change to what a command does.
- **Results** go to `.results.jsonl` beside it (ignored by git). `--failed` skips a scenario only if it last passed on the same scenario code, command template and hook. A usage-limit message stops the run with exit code 3 and records nothing for the interrupted scenario.
- **Without `ANTHROPIC_API_KEY`** it uses your login and your real home, and skips the scenarios that need the hook unless the copy under `~/.claude` matches the repo's. With a key it runs in a throwaway home and installs the hook there.
- **The spawned `claude`** is limited to the obsidian MCP tools, `Read`, `Edit` and the read-only `git` and `hostname` commands the templates run. The hook commands are granted only by each template's own frontmatter, so a scenario fails if a grant stops working.
- **The `rest-api` backend** (the default) uses `stub-rest-api-mcp.mjs`, a zero-dependency stand-in for the Local REST API plugin's MCP server with the same tool names and input schemas, so no Obsidian is needed. It does not copy the plugin's exact response shapes and always refuses `vault_patch`, so its search scenarios show that the wording works, not how the real plugin ranks. `--backend mcpvault` runs the real MCPVault server.

## What is deliberately not covered

- **A real Obsidian, a real Local REST API plugin, a real multi-author vault.** The suites prove each script's own logic and the arguments it passes on.
- **`betterleaks`' own detection.** Only the hook's handling of the scanner is tested, plus two optional checks with the real one.

## Skipped checks

A skip is printed as `SKIP:` and is never counted as a pass.

| Check | Skipped when |
|---|---|
| `post-merge`, perl timeout, hung run | Git Bash on Windows: MSYS perl loses the alarm across `exec`, and Windows always has `timeout` |
| `post-merge`, `gtimeout` | `gtimeout` is not installed. The macOS CI job installs it |
| `post-merge`, the CLI still lists `--restricted` | `claude` is not installed |
| `pre-commit`, real `betterleaks` | `betterleaks` is not installed. The Ubuntu CI job installs a pinned copy |
| Installer, backslash vault path | Not Windows |
| Installer, double quote in the vault path | The filesystem cannot create such a folder |
| Structure, `shellcheck` | Not installed |

A suite can also record a confirmed, not yet fixed defect as an expected failure (`expect_defect`, or `Expect-Defect` in PowerShell). It prints `KNOWN DEFECT:` without turning the run red, and becomes a real failure when the tool is fixed.

## Adding a hook or a suite

Add the hook, then `tools/hook-templates/test-<hook>.sh`, then add it to `tools/testing/run-all-tests.sh`, `.github/workflows/shell-tests.yml` and the table above. `test-structure.sh` tells you which you have missed. A suite sits next to what it tests when that has its own folder; the rest live in `tools/testing/`.

Follow the shape of the existing suites: a throwaway fixture per test, `HOME` redirected if the hook keeps state, stubs on `PATH`, specific expected values, names that say the scenario and the outcome, and cleanup from an exit trap.

## Mutation checks

A mutation check proves a suite can fail: it makes one small deliberate break in a copy of a script and runs that script's suite against it. If the suite still passes, the mutant has **survived** and that behaviour is not really checked. It is a full suite run per mutant, so it is not part of the normal build.

```bash
bash tools/testing/run-mutation-tests.sh --list                     # the groups and their sizes
bash tools/testing/run-mutation-tests.sh --hook pre-push            # one group (repeat or comma-separate for several)
bash tools/testing/run-mutation-tests.sh --hook pre-push --jobs 4   # four mutants at once
bash tools/testing/run-mutation-tests.sh --check-applies            # fast: does every mutant still apply?
```

The mutants are in `tools/testing/mutation/mutants.txt`, one per line; the file explains the format. Each group's suite is first run unmodified, and a mutant that no longer applies or leaves invalid bash is reported as broken, which `test-structure.sh` also checks on every build. The exit status is 0 only if every mutant applied and was killed. In CI, `.github/workflows/mutation-tests.yml` runs it, started by hand from the Actions tab for one group or `all`.

Stryker is not used: it cannot mutate bash or PowerShell.
