// Adds filtered copies of Zotero's BibLaTeX and BibTeX export translators that can leave out the abstract, the file paths, the content of the Extra field, and the URL of items that have a DOI.
//
// The copies are built from the installed translators at every start, so updates of the stock translators carry over. Each copy wraps two functions of its source: `Zotero.nextItem`, to remember the Extra field, the URL and the DOI of the item being written, and `writeField`, to drop the fields the settings leave out. If a source no longer contains them, its copy is not registered, so the plugin never writes a field it was told to leave out.

const PREF_PREFIX = "exportFieldFilter.";

// Source translator, ID and label of its filtered copy.
const COPIES = [
	{ sourceID: "b6e39b57-8942-4d11-8259-342c46ce395f", id: "c809fdae-6742-43eb-8dad-8ebb5409af22", label: "BibLaTeX (filtered)" },
	{ sourceID: "9cb70025-a888-4a29-a210-93ec52da40d4", id: "986772db-7a4b-4e96-a65f-8732d25e8f1f", label: "BibTeX (filtered)" },
];

// The metadata block at the top of a translator file, matched as Zotero's own loader matches it.
const HEADER = /^\s*{[\S\s]*?}\s*?[\r\n]/;
const NEXT_ITEM = "Zotero.nextItem()";

// Runs inside the copy. `writeField` is a function declaration of the source, so assigning to it replaces it for every caller in the file.
const FILTER = `

var exportFieldFilterExtra = "";
var exportFieldFilterURL = "";
var exportFieldFilterHasDOI = false;

function exportFieldFilterNextItem() {
	var item = Zotero.nextItem();
	exportFieldFilterExtra = item && item.extra ? item.extra : "";
	exportFieldFilterURL = item && item.url ? item.url : "";
	// The exporters also take a DOI from a "DOI:" line of the Extra field.
	exportFieldFilterHasDOI = !!(item && (item.DOI || /^\\s*DOI\\s*:/im.test(exportFieldFilterExtra)));
	return item;
}

// Whether a note holds only lines of the Extra field, compared without whitespace because the exporter rewrites "key:value" as "key: value".
function exportFieldFilterFromExtra(value) {
	var squeeze = function (line) { return line.replace(/\\s+/g, ""); };
	var extraLines = exportFieldFilterExtra.split(/[\\r\\n]+/).map(squeeze);
	return String(value).split(/[\\r\\n]+/).map(squeeze).every(function (line) { return extraLines.indexOf(line) != -1; });
}

var exportFieldFilterWriteField = writeField;
writeField = function (field, value) {
	if (field == "abstract" && Zotero.getHiddenPref("${PREF_PREFIX}omitAbstract")) return;
	if (field == "file" && Zotero.getHiddenPref("${PREF_PREFIX}omitFile")) return;
	if (field == "note" && Zotero.getHiddenPref("${PREF_PREFIX}omitExtra") && exportFieldFilterFromExtra(value)) return;
	// BibTeX writes the URL of some item types to howpublished as well.
	var isURL = field == "url" || field == "urldate" || field == "howpublished" && value == exportFieldFilterURL;
	if (isURL && exportFieldFilterHasDOI && Zotero.getHiddenPref("${PREF_PREFIX}omitURLWithDOI")) return;
	return exportFieldFilterWriteField.apply(this, arguments);
};
`;

function sqlDate(date) {
	return date.toISOString().replace("T", " ").slice(0, 19);
}

// The code of the filtered copy, or null if the source lacks what the filter wraps.
function filteredCode(source) {
	const body = source.replace(HEADER, "");
	if (body == source || !body.includes(NEXT_ITEM) || !/\nfunction writeField\(/.test(body)) return null;
	return body.split(NEXT_ITEM).join("exportFieldFilterNextItem()") + FILTER;
}

async function registerCopies() {
	await Zotero.Translators.init();
	for (const copy of COPIES) {
		const source = Zotero.Translators.get(copy.sourceID);
		if (!source) {
			Zotero.logError(`Export Field Filter: translator ${copy.sourceID} not found`);
			continue;
		}
		const code = filteredCode(await Zotero.Translators.getCodeForTranslator(source));
		if (!code) {
			Zotero.logError(`Export Field Filter: "${source.label}" has changed, "${copy.label}" is not available`);
			continue;
		}
		const metadata = {
			translatorID: copy.id,
			translatorType: source.translatorType,
			label: copy.label,
			creator: `${source.creator}, filtered by Export Field Filter`,
			target: source.target,
			minVersion: source.minVersion,
			maxVersion: source.maxVersion,
			priority: source.priority,
			configOptions: source.configOptions,
			displayOptions: source.displayOptions,
			inRepository: false,
			lastUpdated: sqlDate(new Date()),
		};
		await Zotero.Translators.save(metadata, code);
	}
	await Zotero.Translators.reinit();
}

async function removeCopies() {
	for (const copy of COPIES) {
		const path = Zotero.Translators.getSavePath({ label: copy.label, translatorID: copy.id });
		await IOUtils.remove(path, { ignoreAbsent: true });
	}
	await Zotero.Translators.reinit();
}

function startup({ id, rootURI }) {
	Zotero.PreferencePanes.register({ pluginID: id, src: rootURI + "preferences.xhtml", label: "Export Field Filter" });
	registerCopies().catch(e => Zotero.logError(e));
}

function shutdown(data, reason) {
	// On quitting Zotero the copies stay and are rebuilt at the next start; disabling or removing the plugin takes them away.
	if (reason == APP_SHUTDOWN) return;
	removeCopies().catch(e => Zotero.logError(e));
}

function install() {}
function uninstall() {}
