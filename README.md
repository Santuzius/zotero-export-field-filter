# Export Field Filter for Zotero

Zotero's own BibLaTeX and BibTeX export always writes the abstract, the paths of attached files, the content of the Extra field and the URL, even where a DOI already identifies the item, and has no option to leave them out. This plugin adds two export formats, "BibLaTeX (filtered)" and "BibTeX (filtered)", that can.

Typical use: a `.bib` file that goes into a public repository, without abstracts (whose copyright lies with authors or publishers) and without local file paths.

## Installation

1. Download `zotero-export-field-filter.xpi` from the [latest release](https://github.com/Santuzius/zotero-export-field-filter/releases/latest).
2. In Zotero, open Tools → Plugins, click the gear icon and choose "Install Plugin From File…".

Works with Zotero 7 and later.

## Usage

1. Choose what to leave out under Edit → Settings → Export Field Filter (on macOS: Zotero → Settings):
   - **Abstract** (field `abstract`), on by default
   - **File paths** (field `file`)
   - **Extra**: the lines of the Extra field that the exporter writes to the field `note`. Lines it turns into fields of their own, such as `DOI:` or `Citation Key:`, stay as they are, and a `note` from other sources, such as the conference name in BibLaTeX, is kept.
   - **URL of items with a DOI** (fields `url` and `urldate`, in BibTeX also a `howpublished` that repeats the URL), as citation styles such as IEEE ask for. A DOI in a `DOI:` line of the Extra field counts as well.
2. Export as usual (File → Export Library…, or Export Collection… from the context menu) and pick "BibLaTeX (filtered)" or "BibTeX (filtered)" as the format.

Everything else, including the citation keys, is the same as in the stock format.

## How it works

At every start the plugin reads the installed BibLaTeX and BibTeX translators and saves a copy of each in Zotero's translators folder, with a small wrapper around the function that writes a field. Updates of the stock translators therefore carry over at the next start. If a stock translator changes so that the wrapper no longer fits, its filtered copy is not offered and an error is logged (Help → Debug Output Logging), so a field is never written against the settings. Disabling or removing the plugin deletes the copies.

## Building

```
./build.sh
```

writes `zotero-export-field-filter.xpi` next to the script.

## License

MIT, see [LICENSE](LICENSE).
