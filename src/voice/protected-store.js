// Step 9: text the client asks us to protect, added once and remembered (SPEC 4.3).
// One JSON file holds every company's list; each company only ever sees its own list.
// Plain file storage until the web app (step 11) brings a database. No model calls.
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_STORE = 'data/protected-spans.json';
const key = (company) => String(company || '').trim().toLowerCase();

function read(store) {
  if (!fs.existsSync(store)) return { companies: {} };
  const data = JSON.parse(fs.readFileSync(store, 'utf8'));
  if (!data || typeof data.companies !== 'object') throw new Error(`${store} is not a protected-text store`);
  return data;
}

/** The protected phrases for one company (never another company's). */
export function loadClientProtected(store, company) {
  if (!key(company)) return [];
  return (read(store).companies[key(company)]?.phrases || []).map((p) => ({ ...p }));
}

/** Add phrases once; repeats are ignored. Returns the company's full list. */
export function addClientProtected(store, company, phrases, { who = 'client', at = new Date().toISOString() } = {}) {
  if (!key(company)) throw new Error('a company name is needed');
  const data = read(store);
  const entry = data.companies[key(company)] ||= { company: String(company).trim(), phrases: [] };
  for (const raw of [].concat(phrases)) {
    const text = String(raw).replace(/\s+/g, ' ').trim();
    if (text.length < 2) throw new Error(`"${raw}" is too short to protect`);
    if (entry.phrases.some((p) => p.text.toLowerCase() === text.toLowerCase())) continue;
    entry.phrases.push({ text, added: at, who });
  }
  fs.mkdirSync(path.dirname(store), { recursive: true });
  fs.writeFileSync(store, JSON.stringify(data, null, 1) + '\n');
  return entry.phrases.map((p) => ({ ...p }));
}

/** Remove a phrase from one company's list. */
export function removeClientProtected(store, company, text) {
  const data = read(store);
  const entry = data.companies[key(company)];
  if (!entry) return [];
  entry.phrases = entry.phrases.filter((p) => p.text.toLowerCase() !== String(text).trim().toLowerCase());
  fs.writeFileSync(store, JSON.stringify(data, null, 1) + '\n');
  return entry.phrases.map((p) => ({ ...p }));
}
