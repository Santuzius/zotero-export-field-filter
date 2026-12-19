#!/usr/bin/env bash
# Zips the plugin into zotero-export-field-filter.xpi next to this script.
set -euo pipefail
cd "$(dirname "$0")"
rm -f zotero-export-field-filter.xpi
python3 -c 'import zipfile; z = zipfile.ZipFile("zotero-export-field-filter.xpi", "w", zipfile.ZIP_DEFLATED); [z.write(f) for f in ("manifest.json", "bootstrap.js", "prefs.js", "preferences.xhtml")]'
echo "Built $(pwd)/zotero-export-field-filter.xpi"
