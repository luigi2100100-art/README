// Step 8 part 2 (code only, no model calls): the client's source files (SPEC Tier 2), stored per company with versions.
// Each file is read by the existing readers (.docx, .xlsx, .html, .md, .txt). A version keeps the original file
// untouched, its paragraphs as text, the SHA-256, kind, product, who and when. Versions are read-only and never
// overwritten: a changed file becomes a new version. Source text is data: it is stored and searched, never obeyed.
//
// Company isolation (zero tolerance): every function takes the company, and a company's files live only under
// <root>/<hash of the company name>/. Ids are checked against a strict pattern before they touch a path, and every
// read checks the file's SHA-256 against its record. One company can never list, read or quote another's sources.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { intake, parseDocument } from '../index.js';

export const DEFAULT_SOURCES_ROOT = 'data/sources';
export const KINDS = ['research_brief', 'label', 'faq', 'client_brief', 'approved_copy', 'other'];
export const ACCEPTED = ['.docx', '.txt', '.md', '.html', '.htm', '.xlsx'];
export class SourceError extends Error {}

const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');
const companyKey = (company) => String(company || '').trim().toLowerCase().replace(/\s+/g, ' ');
const productKey = (product) => String(product || '').trim().toLowerCase();
const SOURCE_ID = /^S\d{3,6}$/;

/** The folder of one company: a hash of its name, so no name can point outside it or at another company. */
export function companyDir(root, company) {
  const k = companyKey(company);
  if (!k) throw new SourceError('a company name is needed');
  return path.join(root, sha256(`company:${k}`).slice(0, 24));
}

function readIndex(root, company) {
  const dir = companyDir(root, company);
  const f = path.join(dir, 'index.json');
  if (!fs.existsSync(f)) return { company: String(company).trim(), company_key: companyKey(company), sources: [] };
  const idx = JSON.parse(fs.readFileSync(f, 'utf8'));
  // A folder that belongs to another company name (hash collision or a copied folder) is never used.
  if (idx.company_key !== companyKey(company)) throw new SourceError('this source store belongs to another company');
  return idx;
}
function writeIndex(root, company, idx) {
  const dir = companyDir(root, company);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = path.join(dir, `index.json.${process.pid}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(idx, null, 1) + '\n');
  fs.renameSync(tmp, path.join(dir, 'index.json'));
}
/** Write a file once and make it read-only; an existing file is never overwritten. */
function writeOnce(file, data) {
  fs.writeFileSync(file, data, { flag: 'wx' });
  fs.chmodSync(file, 0o444);
}

/** Paragraphs of a parsed file, as stored for the quote check (one entry per paragraph, table cell or list item). */
const paragraphsOf = (doc) => doc.blocks.filter((b) => b.text.trim()).map((b) => ({ location: b.location, text: b.text }));

/**
 * Add a source file for a company (and product). The same file again (same SHA-256) adds nothing; a changed file with
 * the same name and product becomes a new version of that source.
 * @returns {{ source, version, added: boolean, new_version: boolean }}
 */
export function addSource(root, company, { name, bytes, product = null, kind = 'other', who, at }) {
  if (!who || !String(who).trim()) throw new SourceError('who added the source is needed');
  if (!at || Number.isNaN(new Date(at).getTime())) throw new SourceError('a valid date is needed');
  if (!KINDS.includes(kind)) throw new SourceError(`kind must be one of: ${KINDS.join(', ')}`);
  const ext = path.extname(String(name || '')).toLowerCase();
  if (!ACCEPTED.includes(ext)) throw new SourceError(`"${name}" can't be stored as a source. Accepted files: ${ACCEPTED.filter((e) => e !== '.htm').join(', ')}.${ext === '.pdf' ? ' PDF is not read yet; copy the text into a .txt file instead.' : ''}`);
  let doc;
  try { doc = parseDocument(intake({ name, bytes })); } catch (e) { throw new SourceError(`"${name}" could not be read: ${e.message}`); }
  const paragraphs = paragraphsOf(doc);
  if (!paragraphs.length) throw new SourceError(`"${name}" has no text to store.`);
  const hash = sha256(bytes);
  const idx = readIndex(root, company);
  let src = idx.sources.find((s) => s.name === path.basename(name) && s.product_key === productKey(product));
  const latest = src?.versions[src.versions.length - 1];
  if (latest && latest.sha256 === hash) return { source: structuredClone(src), version: latest.version, added: false, new_version: false };
  if (!src) {
    src = { id: `S${String(idx.sources.length + 1).padStart(3, '0')}`, name: path.basename(name), product: product ? String(product).trim() : null, product_key: productKey(product), kind, versions: [] };
    idx.sources.push(src);
  }
  const version = src.versions.length + 1;
  const vdir = path.join(companyDir(root, company), src.id, `v${version}`);
  fs.mkdirSync(vdir, { recursive: true });
  const meta = { source_id: src.id, version, name: src.name, format: doc.format, sha256: hash, size: bytes.length, kind, product: src.product, added_by: String(who).trim(), added_at: at, paragraphs: paragraphs.length, warnings: doc.warnings };
  writeOnce(path.join(vdir, `original${ext}`), bytes);
  writeOnce(path.join(vdir, 'text.json'), JSON.stringify({ source_id: src.id, version, sha256: hash, paragraphs }, null, 1) + '\n');
  writeOnce(path.join(vdir, 'meta.json'), JSON.stringify(meta, null, 1) + '\n');
  src.kind = kind;
  src.versions.push({ version, sha256: hash, file: `original${ext}`, added_by: meta.added_by, added_at: at, paragraphs: paragraphs.length });
  idx.version = (idx.version || 0) + 1;
  writeIndex(root, company, idx);
  return { source: structuredClone(src), version, added: true, new_version: version > 1 };
}

/** One company's sources (never another company's), optionally for one product. */
export function listSources(root, company, { product = null } = {}) {
  const idx = readIndex(root, company);
  return idx.sources.filter((s) => product === null || s.product_key === productKey(product) || s.product_key === '').map((s) => structuredClone(s));
}

/** The stored text of one source version (latest when no version is given). The file's SHA-256 is checked first. */
export function readSource(root, company, sourceId, version = null) {
  if (!SOURCE_ID.test(String(sourceId))) throw new SourceError(`"${sourceId}" is not a source id`);
  const src = readIndex(root, company).sources.find((s) => s.id === sourceId);
  if (!src) throw new SourceError(`source ${sourceId} was not found for this company`);
  const v = version == null ? src.versions[src.versions.length - 1] : src.versions.find((x) => x.version === Number(version));
  if (!v) throw new SourceError(`source ${sourceId} has no version ${version}`);
  const vdir = path.join(companyDir(root, company), src.id, `v${v.version}`);
  const original = fs.readFileSync(path.join(vdir, v.file));
  if (sha256(original) !== v.sha256) throw new SourceError(`source ${sourceId} version ${v.version} has changed on disk since it was stored; it is not used`);
  const text = JSON.parse(fs.readFileSync(path.join(vdir, 'text.json'), 'utf8'));
  if (text.sha256 !== v.sha256 || text.source_id !== src.id) throw new SourceError(`source ${sourceId} version ${v.version}: the stored text does not belong to this file`);
  return { source_id: src.id, name: src.name, kind: src.kind, product: src.product, version: v.version, sha256: v.sha256, added_by: v.added_by, added_at: v.added_at, paragraphs: text.paragraphs };
}

/** What a report records: each source and the version used, and the store's version. */
export function sourcesSnapshot(root, company, { product = null } = {}) {
  const idx = readIndex(root, company);
  const sources = listSources(root, company, { product }).map((s) => {
    const v = s.versions[s.versions.length - 1];
    return { id: s.id, name: s.name, kind: s.kind, product: s.product, version: v.version, sha256: v.sha256, added_at: v.added_at };
  });
  return { store_version: idx.version || 0, sources };
}
