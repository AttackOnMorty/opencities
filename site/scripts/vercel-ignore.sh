#!/usr/bin/env bash
# Vercel's "Ignored Build Step" (see ignoreCommand in site/vercel.json). Exit 0 skips the build, exit 1 builds.
# Anything unclear builds, so this can only save a build, never lose a deploy.
#
# Previews: skipped unless the branch starts with "preview/" or the last commit message holds "[preview]".
#   GitHub's own `build` check already builds the site for every pull request, so a preview adds only a URL to look at.
#   A preview can also be made by hand with "Redeploy" in Vercel, which never asks this script.
# Production: skipped only when nothing that goes into the site changed since the last build.
#   Everything under places/ goes into it, buildings and businesses included, so those always build, even a .md or a tests/ folder there.
set -u

if [ "${VERCEL_ENV:-}" != "production" ]; then
  message="$(git log -1 --format=%B 2>/dev/null || true)"
  case "${VERCEL_GIT_COMMIT_REF:-}" in preview/*) exit 1 ;; esac
  case "$message" in *"[preview]"*) exit 1 ;; esac
  echo "Skipping preview: add [preview] to the commit message, or use a preview/ branch, to get one."
  exit 0
fi

previous="${VERCEL_GIT_PREVIOUS_SHA:-}"
[ -n "$previous" ] || previous="HEAD^"
changed="$(git diff --name-only "$previous" HEAD 2>/dev/null)" || exit 1
[ -n "$changed" ] || { echo "Nothing changed since the last build."; exit 0; }

# Files that never reach the site: words, workflows, the live server (deployed by its own workflow) and tests.
# Each pattern starts at the top of the repository, so nothing under places/ can match, whatever it is called.
if echo "$changed" | grep -qvE '^[^/]+\.md$|^docs/|^\.github/|^live/|^tests/|^site/tests/|^packages/[^/]+/tests/'; then
  exit 1
fi
echo "Skipping build: only words, workflows, the live server or tests changed."
exit 0
