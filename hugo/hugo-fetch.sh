#!/usr/bin/env bash
# Fetches the Hugo pinned in .hvm into DIR/vX.Y.Z, unless it is there already.
# Linux x64 only so far.

set -euo pipefail

if [ "$(uname -sm)" != 'Linux x86_64' ]; then
  echo "hugo-fetch: nothing to fetch for $(uname -sm) yet" >&2
  exit 0
fi

version=$(sed -nE '1s/^v([0-9]+\.[0-9]+\.[0-9]+).*/\1/p' "$(dirname "$0")/../.hvm")
dir=${1:?usage: hugo-fetch.sh DIR}/v${version:?.hvm does not start with a version, vX.Y.Z}
[ -x "$dir/hugo" ] && exit 0

archive=hugo_${version}_linux-amd64.tar.gz
checksums=hugo_${version}_checksums.txt
base=https://github.com/gohugoio/hugo/releases/download/v$version

# In the cache's own folder, so that the binary appears there whole or not at all.
mkdir -p "$dir"
tmp=$(mktemp -d "$dir/tmp.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
cd "$tmp"
curl -sfL -O "$base/$archive" -O "$base/$checksums"
sha256sum -c --ignore-missing "$checksums"
tar -xzf "$archive" hugo
mv hugo ..
