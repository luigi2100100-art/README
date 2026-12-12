// Product facts (SPEC Tier 1): the structured file the consistency pass compares the page with.
// Accepted as JSON, or as the filled-in spreadsheet template (Fact | Name | Value). Code only.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { readZip, text as textOf } from '../zip.js';
import { zipSync, strToU8 } from 'fflate';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA = JSON.parse(fs.readFileSync(path.join(HERE, 'product-facts.schema.json'), 'utf8'));
const validate = new Ajv({ allErrors: true, strict: true }).compile(SCHEMA);

export class FactsError extends Error {}

/** Validate product facts; throws FactsError with plain messages. */
export function checkProductFacts(facts) {
  if (!validate(facts)) {
    const NAMES = { product_name: 'Product name', serving_size: 'Serving size', ingredients: 'At least one ingredient', servings_per_container: 'Servings per container', target_age_min: 'Minimum age' };
    const msgs = validate.errors.map((e) => {
      if (e.keyword === 'required') return `${NAMES[e.params.missingProperty] || e.params.missingProperty} is missing`;
      if (e.instancePath === '/ingredients' && e.keyword === 'minItems') return 'at least one ingredient is needed';
      if (e.keyword === 'enum') return `${e.instancePath.replace(/^\//, '').replace(/\//g, ' ')} must be one of: ${e.params.allowedValues.join(', ')}`;
      return `${e.instancePath.replace(/^\//, '').replace(/\//g, ' ') || 'the file'} ${e.message}`;
    });
    throw new FactsError(`The product facts are not complete or not valid: ${msgs.join('; ')}.`);
  }
  return facts;
}

/** Load product facts from a .json file or a filled-in .xlsx template. */
export function loadProductFacts(file) {
  const ext = path.extname(file).toLowerCase();
  const bytes = fs.readFileSync(file);
  if (ext === '.json') return checkProductFacts(JSON.parse(bytes.toString('utf8')));
  if (ext === '.xlsx') return checkProductFacts(factsFromRows(readTemplateRows(bytes)));
  throw new FactsError('Product facts must be the spreadsheet template (.xlsx) or a .json file.');
}

// ------------------------------------------------------------ the spreadsheet template

export const TEMPLATE_HELP = [
  ['Fact', 'Name', 'Value', 'How to fill it in'],
  ['Product name', '', '', 'As on the front of the label.'],
  ['Serving size', '', '', 'As on the Supplement Facts panel, e.g. "2 softgels" or "1 level scoop (5 g)".'],
  ['Servings per container', '', '', 'A whole number, e.g. 30.'],
  ['Minimum age', '', '', 'The youngest age the product is for, e.g. 18. Leave empty if none.'],
  ['Ingredient', '', '', 'One row per line of the Supplement Facts panel: name in Name, amount per serving with its unit in Value, e.g. EPA | 480 mg.'],
  ['Other ingredient', '', '', 'One row each (capsule shell, flavouring...). Name only.'],
  ['Price', '', '', 'One row per price on the page: what it is in Name, e.g. "One bottle, one-time purchase", and the amount in Value, e.g. 32.00. Include shipping costs and free-shipping thresholds.'],
  ['Discount', '', '', 'One row per discount: what it is in Name, the percentage in Value, e.g. 10%.'],
  ['Allergen', '', '', 'Optional. One row per allergen in the label\'s allergen statement, e.g. fish (anchovy, sardine). Name only.'],
  ['Warning', '', '', 'Optional. One row per warning, copied exactly from the label, in Name.'],
  ['Country', '', '', 'Where it is sold, e.g. US.'],
];

/** Rows of the first sheet as arrays of cell strings (shared strings, inline strings and numbers). */
export function readTemplateRows(bytes) {
  const sheets = readSheets(bytes, { first: true });
  if (!sheets.length) throw new FactsError('The spreadsheet has no readable first sheet.');
  return sheets[0].rows;
}

/** Every sheet, in workbook order: [{ name, rows }]. `first`: only the first sheet. */
export function readSheets(bytes, { first = false } = {}) {
  const z = readZip(bytes);
  // Tags may carry a namespace prefix (<x:row>, as some .NET tools write them): compare without it.
  const text = (zz, name) => { const t = textOf(zz, name); return t == null ? t : t.replace(/<(\/?)[A-Za-z_][\w.-]*:/g, '<$1'); };
  const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const shared = [...(text(z, 'xl/sharedStrings.xml') || '').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => [...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join(''));
  const wb = text(z, 'xl/workbook.xml') || '';
  const rels = text(z, 'xl/_rels/workbook.xml.rels') || '';
  const list = [...wb.matchAll(/<sheet ([^>]*)\/?>/g)].map((m) => ({ name: unxml(/name="([^"]*)"/.exec(m[1])?.[1] || ''), rid: /r:id="([^"]+)"/.exec(m[1])?.[1] }));
  if (!list.length) list.push({ name: 'Sheet1', rid: null });
  const out = [];
  for (const sh of first ? list.slice(0, 1) : list) {
    const target = sh.rid && new RegExp(`Id="${sh.rid}"[^>]*Target="([^"]+)"|Target="([^"]+)"[^>]*Id="${sh.rid}"`).exec(rels);
    const sheetPath = target ? `xl/${(target[1] || target[2]).replace(/^\/?xl\//, '').replace(/^\//, '')}` : 'xl/worksheets/sheet1.xml';
    const xml = text(z, sheetPath);
    if (!xml) continue;
    const rows = [];
    for (const r of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
      const row = [];
      for (const c of r[1].matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = /r="([A-Z]+)\d+"/.exec(c[1])?.[1];
        const type = /t="([^"]+)"/.exec(c[1])?.[1];
        const body = c[2] || '';
        let v = '';
        if (type === 's') v = shared[+/<v>([^<]*)<\/v>/.exec(body)?.[1]] ?? '';
        else if (type === 'inlineStr') v = [...body.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join('');
        else v = /<v>([^<]*)<\/v>/.exec(body)?.[1] ?? '';
        const col = ref ? ref.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1 : row.length;
        row[col] = unxml(String(v)).trim();
      }
      rows.push(Array.from(row, (x) => x ?? ''));
    }
    out.push({ name: sh.name, rows });
  }
  return out;
}

const UNIT = /^(\d+(?:[.,]\d+)?)\s*(mg|g|mcg|µg|ug|IU|billion CFU|CFU|mL)$/i;
const UNITS = { mg: 'mg', g: 'g', mcg: 'mcg', 'µg': 'mcg', ug: 'mcg', iu: 'IU', 'billion cfu': 'billion CFU', cfu: 'CFU', ml: 'mL' };

/** Turn the template's rows into product facts. Unknown fact names are reported, not guessed. */
export function factsFromRows(rows) {
  const f = { ingredients: [], other_ingredients: [], allergens: [], warnings: [], prices: [], discounts: [] };
  const problems = [];
  for (const [k, row] of rows.entries()) {
    const [fact = '', name = '', value = ''] = row.map((x) => String(x ?? '').trim());
    const key = fact.toLowerCase();
    if (!key || key === 'fact' || (!name && !value)) continue;
    const at = `row ${k + 1}`;
    if (key === 'product name') f.product_name = value || name;
    else if (key === 'brand') f.brand = value || name;
    else if (key === 'serving size') f.serving_size = value || name;
    else if (key === 'servings per container') { const n = Number(value); Number.isInteger(n) ? (f.servings_per_container = n) : problems.push(`${at}: servings per container must be a whole number`); }
    else if (key === 'minimum age') { const n = Number(String(value).replace(/\+$/, '')); Number.isInteger(n) ? (f.target_age_min = n) : problems.push(`${at}: minimum age must be a whole number`); }
    else if (key === 'ingredient') {
      const m = UNIT.exec(value);
      if (!name || !m) problems.push(`${at}: an ingredient needs a name and an amount with its unit, e.g. "480 mg"`);
      else f.ingredients.push({ name, amount: Number(m[1].replace(',', '.')), unit: UNITS[m[2].toLowerCase()] });
    }
    else if (key === 'other ingredient') f.other_ingredients.push(name || value);
    else if (key === 'allergen') f.allergens.push(name || value);
    else if (key === 'warning') f.warnings.push(name || value);
    else if (key === 'price') { const n = Number(String(value).replace(/^\$\s*/, '').replace(/,/g, '')); Number.isFinite(n) && name ? f.prices.push({ label: name, amount: n, currency: 'USD' }) : problems.push(`${at}: a price needs what it is (Name) and an amount (Value)`); }
    else if (key === 'discount') { const n = Number(String(value).replace(/%$/, '')) * (/%$/.test(value) || Number(value) > 1 ? 1 : 100); Number.isFinite(n) && name ? f.discounts.push({ label: name, percent: n }) : problems.push(`${at}: a discount needs what it is (Name) and a percentage (Value)`); }
    else if (key === 'country') f.country = value || name;
    else if (key === 'risk appetite') f.risk_appetite = (value || name).toLowerCase();
    else if (key !== 'how to fill it in') problems.push(`${at}: "${fact}" is not a fact the template knows`);
  }
  if (problems.length) throw new FactsError(`The product facts spreadsheet has problems: ${problems.join('; ')}.`);
  for (const k of ['other_ingredients', 'allergens', 'warnings', 'prices', 'discounts']) if (!f[k].length) delete f[k];
  return f;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Write the template as a real .xlsx (blank, or filled from existing facts). */
export function templateXlsx(facts = null) {
  return xlsxFromRows(facts ? [TEMPLATE_HELP[0], ...rowsFromFacts(facts)] : TEMPLATE_HELP, 'Product facts');
}

/** A one-sheet .xlsx from rows of strings and numbers (first row bold and frozen). */
export function xlsxFromRows(rows, sheetName = 'Sheet1', widths = [24, 38, 22, 80]) {
  return xlsxFromSheets([{ name: sheetName, rows, widths }]);
}

/** An .xlsx with several sheets: [{ name, rows, widths }] (each first row bold and frozen). Names: 31 characters at most. */
export function xlsxFromSheets(sheets) {
  const colName = (c) => (c < 26 ? String.fromCharCode(65 + c) : String.fromCharCode(64 + Math.floor(c / 26)) + String.fromCharCode(65 + (c % 26)));
  const cell = (v, r, c) => {
    const ref = `${colName(c)}${r + 1}`;
    if (typeof v === 'number') return `<c r="${ref}"><v>${v}</v></c>`;
    return v === '' || v == null ? '' : `<c r="${ref}" t="inlineStr"${r === 0 ? ' s="1"' : ''}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  };
  const sheetXml = ({ rows, widths = [24, 38, 22, 80] }) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => cell(v, r, c)).join('')}</row>`).join('')}</sheetData></worksheet>`;
  for (const sh of sheets) if (!sh.name || sh.name.length > 31 || /[\\/?*[\]:]/.test(sh.name)) throw new FactsError(`"${sh.name}" cannot be a sheet name (31 characters at most, none of \\ / ? * [ ] :)`);
  const files = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((sh, i) => `<sheet name="${esc(sh.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>',
  };
  sheets.forEach((sh, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = sheetXml(sh); });
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), { level: 6 });
}
export function rowsFromFacts(f) {
  const rows = [['Product name', '', f.product_name], ['Serving size', '', f.serving_size]];
  if (f.servings_per_container) rows.push(['Servings per container', '', f.servings_per_container]);
  if (f.target_age_min != null) rows.push(['Minimum age', '', f.target_age_min]);
  for (const i of f.ingredients || []) rows.push(['Ingredient', i.name, `${i.amount} ${i.unit}`]);
  for (const o of f.other_ingredients || []) rows.push(['Other ingredient', o, '']);
  for (const a of f.allergens || []) rows.push(['Allergen', a, '']);
  for (const w of f.warnings || []) rows.push(['Warning', w, '']);
  for (const p of f.prices || []) rows.push(['Price', p.label, p.amount.toFixed(2)]);
  for (const d of f.discounts || []) rows.push(['Discount', d.label, `${d.percent}%`]);
  if (f.country) rows.push(['Country', '', f.country]);
  if (f.risk_appetite) rows.push(['Risk appetite', '', f.risk_appetite]);
  return rows;
}
