#!/usr/bin/env bash
# Cache selected public PDFs in the ignored project directory. Never replace an existing file.
set -euo pipefail
cd "$(dirname "$0")/.."
destination=private/references
mkdir -p "$destination"
sources=$(node --input-type=module - "$@" <<'NODE'
import sources from './docs/reference/sources.json' with { type: 'json' }
const names=process.argv.slice(2)
for(const name of names.length ? names : Object.keys(sources)){
  if(!Object.hasOwn(sources,name)) throw Error('Unknown reference '+name)
  const {url,sha256}=sources[name]
  if(!/^[a-z0-9-]+$/.test(name)||!url.startsWith('https://')||!/^[a-f0-9]{64}$/.test(sha256))throw Error('Check reference manifest')
  console.log(name,url,sha256)
}
NODE
)
result=0
work=$(mktemp -d "$destination/.download.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
while read -r name url expected; do
    file="$destination/$name.pdf"
    if [ ! -e "$file" ]; then
        tmp="$work/$name.pdf"
        if ! curl --fail --silent --show-error --location --proto '=https' --max-time 90 --retry 1 --output "$tmp" "$url"; then
            echo "Could not fetch $name. See docs/reference/README.md." >&2
            result=1
            continue
        fi
        if ! echo "$expected  $tmp" | sha256sum --check --status; then
            echo "Unexpected content for $name. Review the source before updating the digest." >&2
            result=1
            continue
        fi
        ln "$tmp" "$file"
    fi
    echo "$expected  $file" | sha256sum --check || result=1
done <<< "$sources"
exit "$result"
