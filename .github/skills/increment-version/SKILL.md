---
name: increment-version
description: Increment the package version by a requested major, minor, or patch release and prepare the changelog and prior release tag.
argument-hint: <major|minor|patch>
disable-model-invocation: true
---

# Increment version

Use this skill only when the user explicitly invokes `/increment-version` and specifies `major`, `minor`, or `patch`.

## Workflow

1. Read `package.json` and `README.md`. Require `package.json` to have a numeric `MAJOR.MINOR.PATCH` version and a valid bump argument. If either is missing or ambiguous, ask the user before changing anything.
2. Record the current version as `previousVersion`, then calculate `nextVersion`:
   - `major`: increment major and reset minor and patch to zero.
   - `minor`: increment minor, reset patch to zero.
   - `patch`: increment patch.
3. Before editing, inspect the worktree and existing tags. Preserve unrelated or user-authored changes. Never reset, discard, or overwrite work.
4. Update `package.json` to `nextVersion`. Keep the root `version` fields in `package-lock.json` synchronized (`version` and `packages[""].version`) when that lockfile exists. Do not create a Git commit or a tag for `nextVersion`.
5. Update the README `## Changelog`:
   - Preserve all existing release notes.
   - Move the existing `previousVersion` entry and its notes beneath `### [Released]`. Keep its existing release date and notes.
   - If the changelog has notes under `### [Unreleased]` that are not already part of the `previousVersion` entry, preserve them under a fresh `### [Unreleased]` section rather than losing them.
   - At the top of the changelog, create a fresh `### [Unreleased]` section, then `### [nextVersion] - YYYY-MM-DD` using the current local date, followed by the placeholder bullet `- TBD`.
   - Keep version entries in descending version order. Do not duplicate an existing version entry; if the changelog structure cannot be updated without guessing, ask the user.
6. Prepare the prior release tag `release-previousVersion` at the newest commit on the current branch whose committed `package.json` contains `previousVersion`. Prefer `HEAD` if its committed package file has that version; otherwise search backward through current-branch history and verify the exact file contents with `git show`. Never point a release tag at a commit whose `package.json` has a different version.
7. Check whether `release-previousVersion` already exists locally or on `origin` before creating it. If it exists in either place, leave it exactly as-is: do not recreate, move, overwrite, or push it. Continue with the version and README update, and report that the tag operation was skipped because the tag already exists. If the remote tag check fails, do not assume the tag is absent or create it; report the check failure.
8. If the tag does not exist and `origin` is configured, create an annotated tag at the verified commit with message `Release previousVersion`, then push only that tag using a normal, non-force push. Never use `--force` or delete an existing tag. If no `origin` exists, do not claim the tag was pushed; report the blocker.
9. Verify the package and lockfile versions, the changelog entries, and the tag target. Run `git diff --check`. Report the old and new versions, the tag commit and push result, and any validation or push failures.

## Safety

- Never commit, amend, reset, or alter unrelated files as part of this workflow.
- Do not overwrite or delete an existing local or remote tag.
- If a tag push is rejected or fails, keep the local tag and file changes intact, explain the failure, and do not retry with force.
- If files have conflicting user edits, stop and ask how to proceed rather than replacing them.

## Examples

- `/increment-version patch` changes `1.0.3` to `1.0.4`.
- `/increment-version minor` changes `1.0.3` to `1.1.0`.
- `/increment-version major` changes `1.0.3` to `2.0.0`.
