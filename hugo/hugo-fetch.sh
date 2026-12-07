#!/usr/bin/env bash
# Fetches the Hugo pinned in .hvm into DIR. Linux x64 only: the CI runners.

set -euo pipefail

mkdir -p "${1:?usage: hugo-fetch.sh DIR}"
dir=$(cd "$1" && pwd)
version=$(sed -nE '1s/^v([0-9]+\.[0-9]+\.[0-9]+).*/\1/p' "$(dirname "$0")/../.hvm")
archive=hugo_${version:?.hvm does not start with a version, vX.Y.Z}_linux-amd64.tar.gz
checksums=hugo_${version}_checksums.txt
base=https://github.com/gohugoio/hugo/releases/download/v$version

cd "$(mktemp -d)"
curl -sfL -O "$base/$archive" -O "$base/$checksums"
sha256sum -c --ignore-missing "$checksums"
tar -xzf "$archive" -C "$dir" hugo
