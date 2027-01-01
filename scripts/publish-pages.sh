#!/usr/bin/env bash
# Build the static UI demo and publish it to the `gh-pages` branch, which GitHub Pages
# serves at https://simonleecoding.github.io/soleflow-next/.
#
# Usage: pnpm pages:publish
set -euo pipefail

cd "$(dirname "$0")/.."
remote_url=$(git remote get-url origin)
source_rev=$(git rev-parse --short HEAD)

pnpm build:pages

# Branch deploys run through Jekyll, which drops `_next/` — opt out.
touch out/.nojekyll
# This repo is connected to Vercel, which would otherwise try to build this branch too.
echo '{ "git": { "deploymentEnabled": false } }' > out/vercel.json

# Publish `out/` as one fresh commit: gh-pages holds build output, not history.
git -C out init --quiet --initial-branch=gh-pages
git -C out add --all
git -C out commit --quiet --message "Publish static demo from ${source_rev}"
git -C out push --force "$remote_url" gh-pages
rm -rf out/.git

echo "Published ${source_rev} → https://simonleecoding.github.io/soleflow-next/"
