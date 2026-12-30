# Maintaining the GitHub workflows

> **Scope:** for a repository admin who wants to run the command tests or the bot reviewer on GitHub. Nothing else needs this.

## In a copy of this repository

Both workflows are tied to this repository and its owner, so in any other copy the jobs are skipped. To use them, replace `Swissola/Bedrock` and `Swissola` with your repository and user name in:

- the `if:` line of `.github/workflows/model-harness.yml`;
- both `if:` lines of `.github/workflows/pr-review.yml`;
- the two matching checks in `tools/testing/test-structure.sh`.

## The model test harness

`tools/command-templates/test/run-command-tests.mjs` makes real `claude -p` calls, so it is not part of the automatic CI checks. `.github/workflows/model-harness.yml` runs it on demand, using a Claude subscription token. This repository is public, so the setup keeps that token away from anything but a deliberate, approved run on `main`.

One-time setup (repository admin):

1. In **Settings → Environments**, create `model-harness`. Add yourself as a **required reviewer**, and under **Deployment branches and tags** choose *Selected branches and tags* and allow only `main`.
2. Generate a token with `claude setup-token` and store it as an **environment** secret, not a repository secret:

   ```bash
   gh secret set CLAUDE_CODE_OAUTH_TOKEN --env model-harness --repo <owner>/<repo>
   ```

   A repository-level secret with the same name would also be readable from any branch, which defeats the environment, so delete it if one exists (`gh secret delete CLAUDE_CODE_OAUTH_TOKEN --repo <owner>/<repo>`).
3. Run it from **Actions → model harness (manual) → Run workflow** on `main`, pick a scenario (start with one), and approve the pending deployment.

What the workflow does and does not allow:

- It only starts from `workflow_dispatch`, and refuses to run off `main` or for another actor.
- Inputs are fixed choices, and permissions are read-only.
- Actions and the `claude` CLI version are pinned.
- It uses the stub REST API backend only, so nothing is fetched from a package registry at run time.
- It has a 30-minute limit and one run at a time.

The token is visible to the `claude` process during a run, so only run scenarios you have read. Revoke the token and delete the environment secret if you stop using this.

## Bot reviewer for pull requests

GitHub does not let you approve your own pull request, and a solo repository has no second reviewer. `.github/workflows/pr-review.yml` stands in for one: it has Claude read a pull request's diff and post what it finds as a comment headed "Bot review (advisory, not an approval)". It never approves, requests changes or merges, so you still decide.

It reuses the `model-harness` environment and `CLAUDE_CODE_OAUTH_TOKEN` secret from the section above, so there is nothing new to set up. Run it from **Actions → bot review (manual) → Run workflow** on `main`, give the pull request number, and approve the pending deployment.

Because this repository is public and a pull request is untrusted text, it is built to keep the token away from it:

- It starts only from `workflow_dispatch`, runs only on `main` for the owner, and fetches the diff as a file without checking out or running the branch.
- The step that holds the token has read-only permissions and only the `Read` tool, with the runner's credential and config folders denied by path.
- A second job, which never sees the token, has `pull-requests: write` and posts the comment.
- The diff is cut at 400 KB and the comment at 6000 characters. The model is told to read the diff in chunks to its last line and to say if it could not. A very large pull request can still go unreviewed in part, so keep them small or split them.

Treat the review like any other model output: it can miss things and it can be wrong. `tools/testing/test-structure.sh` checks that the workflows still hold these properties.
