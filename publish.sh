#!/usr/bin/env bash
# Publish release/ as the version in package.json, once.
set -euo pipefail
repo="$GITHUB_REPOSITORY"
version=$(node -p "require('./package.json').version")
if gh api "repos/$repo/releases/tags/v$version" --silent 2>/dev/null; then
  echo "::notice::v$version is already published."
  exit 0
fi
cd release
grep -q "^version: $version\$" latest.yml
files=(DocumentDev-setup.exe DocumentDev-setup.exe.blockmap DocumentDev-portable.exe latest.yml)
ls -l "${files[@]}"
# gh uploads to a draft and publishes it last, so the app never sees half a release.
gh release create "v$version" "${files[@]}" -R "$repo" --target "$GITHUB_SHA" --title "DocumentDev $version" --notes-file ../resources/release-notes.md
echo "::notice::Published v$version."
