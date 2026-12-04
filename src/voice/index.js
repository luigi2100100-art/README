// Step 9: the voice profile of one document: its style fingerprint and its protected text. Code only.
import { protectedSpans } from '../verify.js';
import { fingerprint } from './fingerprint.js';

const KIND_ORDER = ['required statement', 'legal footer', 'product name', 'brand name', 'ingredient name', 'client-protected', 'product fact', 'URL', 'attributed quotation', 'number'];

export function voiceProfile(doc, detection, { product = null, requiredTexts = [], extraProtected = [] } = {}) {
  const spans = protectedSpans(doc, { product, requiredTexts, extra: extraProtected });
  const findingUnitIds = [...new Set((detection.findings || []).flatMap((f) => f.unit_ids || []))];
  const fp = fingerprint(doc, { findingUnitIds, protectedSpans: spans });
  // One line per distinct protected text, with how often it appears.
  const seen = new Map();
  for (const s of spans) {
    const k = `${s.kind}|${s.text}`;
    if (seen.has(k)) seen.get(k).count++;
    else seen.set(k, { kind: s.kind, text: s.text, count: 1 });
  }
  const list = [...seen.values()].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.text.localeCompare(b.text));
  const by_kind = {};
  for (const s of spans) by_kind[s.kind] = (by_kind[s.kind] || 0) + 1;
  return { fingerprint: fp, protected: { total: spans.length, by_kind, list, client_added: extraProtected }, spans };
}
