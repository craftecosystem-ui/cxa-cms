#!/usr/bin/env bash
# Vercel's Ignored Build Step (`ignoreCommand` in vercel.json). Exit 0 SKIPS the build; exit 1 builds it.
#
#   Production (main): built unless the commit changes only Markdown files and docs/.
#   Preview, release/* branches: the same rule. A release branch is what main is about to become, and its
#     preview is the one worth looking at before it does.
#   Preview, every other branch (feature/*, stage-*/*, handover/*, proof/*, content/*, translate/*, …):
#     skipped. CI (.github/workflows/ci.yml) builds and smoke-tests those, and a work-in-progress branch
#     whose commits do not compile yet only made failed previews nobody reads.
#
# Previews never migrate either way: vercel.json's build command migrates only when VERCEL_ENV is
# production (docs/DEPLOYMENT.md §1.2).
#
# The docs-only test compares the commit with its first parent only: a push of several commits is judged
# by its last one, so land a code change as the last commit of its push.

docs_only() {
  git diff --quiet HEAD^ HEAD -- . ':!*.md' ':!docs'
}

if [ "${VERCEL_ENV:-}" = "production" ]; then
  if docs_only; then echo "Production: only Markdown and docs/ changed, so nothing to build."; exit 0; fi
  echo "Production: building."
  exit 1
fi

case "${VERCEL_GIT_COMMIT_REF:-}" in
  release/*)
    if docs_only; then echo "Preview of ${VERCEL_GIT_COMMIT_REF}: only Markdown and docs/ changed, so nothing to build."; exit 0; fi
    echo "Preview of ${VERCEL_GIT_COMMIT_REF}: building."
    exit 1
    ;;
  *)
    echo "Preview of ${VERCEL_GIT_COMMIT_REF:-an unnamed ref} skipped: previews build only for release/* branches; CI builds and tests the rest."
    exit 0
    ;;
esac
