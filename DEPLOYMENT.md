# AZIRET deployment handoff

This checkout is on `redesign`, based on the verified production source commit `af9d14eb716dde6ff9992fd67234a82dd4927809`. All operations in this preparation were local. The earlier redesign checkout retains its original development history.

## Build

From the repository root:

```sh
node scripts/build.mjs
node scripts/verify-static.mjs
```

Cloudflare Pages settings for a **separate staging project**:

| Setting | Value |
| --- | --- |
| Git repository | `ImPal1ng/aziret-portfolio-site` |
| Project name | `aziret-redesign-staging` if available |
| Production branch, for this staging project only | `redesign` |
| Framework preset | `None` |
| Root directory | Leave blank, meaning repository root |
| Build command | `node scripts/build.mjs` |
| Build output directory | `site` |
| Build environment variable | `NODE_VERSION=24.24.0` |
| Build environment variable | `SKIP_DEPENDENCY_INSTALL=1` |
| Functions, bindings, paid add-ons | None |

The staging project’s hostname is separate from the live site. To preview on the **existing** project instead, leave its current build command blank and output directory set to `site`. The branch contains the generated files. A Pages branch preview can build `redesign` if preview builds are enabled for that branch. Leave the existing production branch on `main`. Avoid changing the existing build command while production still points to a branch that lacks the redesign builder.

Cloudflare’s built-in static routing serves the extensionless case URLs and redirects the old `.html` URLs. The branch has a top-level and English `404.html`, so no SPA fallback or `_redirects` is needed. Unversioned assets revalidate. The pinned Three.js directory has immutable one-year caching. Increment the directory name when updating that library.

## Push the preview branch

From this checkout, with GitHub authentication already configured:

```sh
git switch redesign
git status --short --branch
git fetch origin main
git merge-base --is-ancestor origin/main HEAD
git push -u origin HEAD:refs/heads/redesign
```

Proceed to the push only if the ancestry check exits zero. If the remote main has advanced, first reconcile the branch with the new main and rerun the tests. The explicit refspec sends the current branch to `redesign`.

## Rollback

- **Preview or staging only.** Leave the existing production deployment in place. To undo a bad preview commit, revert that commit on `redesign` and push the same branch. Alternatively, disable future preview builds for `redesign` if the preview is no longer needed. Disabling future builds does not itself remove an already published preview URL.
- **Only after a separately authorized production release.** Record the last successful production deployment before merging. If rollback is needed, use **Deployments → All deployments → ⋯ → Rollback to this deployment** on the previous successful production deployment. Then revert the merge or release commit on `main` through the normal review process so a later automatic deployment does not reintroduce the change. A preview build cannot serve as a production rollback target.

References: [Build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/), [Build image](https://developers.cloudflare.com/pages/configuration/build-image/), [Branch controls](https://developers.cloudflare.com/pages/configuration/branch-build-controls/), [Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/), [Rollback](https://developers.cloudflare.com/pages/configuration/rollbacks/).
