// The report as one self-contained web page (SPEC section 7). No scripts from outside, no model calls.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The whole sentence with the flagged phrase highlighted. */
export function sentenceHtml(l) {
  if (!l.sentence) return l.quote ? `“${esc(l.quote)}”` : '(the whole document)';
  if (!l.mark) return esc(l.sentence);
  const [a, b] = l.mark;
  return `${esc(l.sentence.slice(0, a))}<mark>${esc(l.sentence.slice(a, b))}</mark>${esc(l.sentence.slice(b))}`;
}
const codes = (ids) => `<small class="codes">${esc(ids.join(' · '))}</small>`;
const SEVERITY = { high: 'High severity', medium: 'Medium severity', low: 'Low severity' };
/** A table that becomes stacked cards on narrow screens: every cell carries its column name. */
function table(cols, rows) {
  return `<table class="stack"><thead><tr>${cols.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((cell, k) => `<td data-label="${esc(cols[k])}">${cell}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

const KIND_NAMES = { 'required statement': 'Required FDA statement', 'legal footer': 'Legal footer', 'product name': 'Product name', 'brand name': 'Brand name', 'ingredient name': 'Ingredient name', 'client-protected': 'Added by you', 'product fact': 'Product fact (dose, serving, count, age or price)', URL: 'Web address', 'attributed quotation': 'Quotation from a named source', number: 'Number' };
const MARK_NAMES = { exclamation: 'exclamation marks', em_dash: 'long dashes', question: 'questions', semicolon: 'semicolons', ellipsis: 'ellipses (…)' };
/** The measured writing style and the text that is never changed (step 9). */
export function voiceHtml(v) {
  const f = v.fingerprint;
  const n = Math.max(1, f.sample.sentences);
  const pct = (k) => Math.round((100 * f.person.sentences[k]) / n);
  const uses = ['we', 'you'].filter((k) => pct(k) >= 10).map((k) => `“${k}” in ${pct(k)}% of sentences`);
  const person = pct('third') >= 50 ? `mostly third person${uses.length ? `, with ${uses.join(' and ')}` : ''}` : uses.length ? uses.join(' and ') : 'third person';
  const style = [
    `Sentences: ${f.sentence_length.average} words on average, ${f.sentence_length.max} at most.`,
    `Voice: ${person}.`,
    `Contractions (“it's”, “don't”): ${f.contractions.habit === 'uses' ? 'used' : 'not used'}.`,
    `Reading level: about school grade ${Math.max(1, Math.round(f.reading_level.grade))}.`,
    `Punctuation: ${Object.entries(f.punctuation).filter(([, x]) => x.count).map(([k, x]) => `${MARK_NAMES[k]} ${x.count}`).join(', ') || 'plain'}. ${f.banned_punctuation.length ? `Never used: ${f.banned_punctuation.map((k) => MARK_NAMES[k]).join(', ')}.` : ''}`,
    `Headings: ${f.headings.style}.`,
    f.top_words.length ? `Words you use most: ${f.top_words.slice(0, 12).map((w) => esc(w.term)).join(', ')}.` : '',
  ].filter(Boolean);
  const kinds = v.protected.list.filter((x) => x.kind !== 'number');
  return `<details><summary><h2 style="display:inline">Your writing style, as measured</h2></summary>
<p class="note"><small>Measured by code from the ${f.sample.sentences} sentences with no problem found${f.sample.low_sample ? ' (a small sample, so treat it as rough)' : ''}. Any future rewrite must stay within it: length within 20%, the same voice, the same contraction habit, and no punctuation you never use.</small></p>
<ul>${style.map((x) => `<li>${x.startsWith('Words') ? x : esc(x)}</li>`).join('')}</ul>
</details>
<details><summary><h2 style="display:inline">Text that is never changed (${v.protected.total})</h2></summary>
${kinds.length ? table(['Kind', 'Text', 'Times'], kinds.map((x) => [esc(KIND_NAMES[x.kind] || x.kind), esc(x.text.length > 160 ? `${x.text.slice(0, 157)}…` : x.text), String(x.count)])) : ''}
${v.protected.by_kind.number ? `<p><small>Plus ${v.protected.by_kind.number} other number${v.protected.by_kind.number === 1 ? '' : 's'}: a rewrite keeps every number; only a deletion of a flagged sentence may remove one, and the change is logged.</small></p>` : ''}
</details>`;
}

export function reportHtml(r) {
  const m = r.meta;
  const card = (c) => `
  <article class="card ${esc(c.severity)}" id="${esc(c.id)}">
    <header><h3>${esc(c.label)}</h3><span class="sev">${esc(SEVERITY[c.severity] || c.severity)}</span> · Decision ${c.number} ${codes(c.rule_ids)}</header>
    ${c.group_reason ? `<p class="note">${esc(c.group_reason)}</p>` : ''}
    ${c.lines.map((l) => `<blockquote>${sentenceHtml(l)}<cite>${esc(l.where)}</cite></blockquote>`).join('')}
    <p><b>Why it matters:</b> ${esc(c.why)}${c.precedent ? ` <a href="${esc(c.precedent.url)}">${esc(c.precedent.sentence)}</a>` : ''}</p>
    ${c.contradiction ? `<p class="contra"><b>Contradicts your FDA statement:</b> ${esc(c.contradiction.note)}</p>` : ''}
    ${(c.contradicting_lines || []).map((d) => `<div class="contra"><b>A disclaimer on the page contradicts this claim:</b><blockquote>${sentenceHtml(d)}<cite>${esc(d.where)}</cite></blockquote><small>${esc(d.note)}</small> ${codes(d.rule_ids)}</div>`).join('')}
    ${c.source_coverage ? `<p class="note"><b>Your source:</b> ${esc(c.source_coverage.note)}</p>` : ''}
    ${(c.also_applies || []).length ? `<p class="note"><b>Also applies to this claim:</b></p><ul class="also">${c.also_applies.map((a) => `<li>${esc(a.label)}: ${esc(a.why)} ${codes([a.rule_id])}</li>`).join('')}</ul>` : ''}
    ${c.keep_once ? `<p class="note"><b>If you keep the claim once:</b> the line ${esc(c.keep_once.stays.where.replace(/^Under/, 'under'))} stays (${esc(c.keep_once.why)}); ${c.keep_once.removed.length} other line${c.keep_once.removed.length > 1 ? 's are' : ' is'} removed: ${c.keep_once.removed.map((r) => esc(r.where)).join('; ')}. Each change is logged for its own line.</p>` : ''}
    <fieldset><legend>Your choice</legend>
    ${c.no_source_support ? `<p class="note"><small>${esc(c.no_source_support.note)}</small></p>` : ''}
    ${c.softening_pending ? '<p class="pending"><b>Softened wording is not written yet.</b> Choosing “Replace with a structure/function statement” marks this line for a softened rewrite; nothing in your document changes until the wording is written and you review it.</p>' : ''}
    ${c.earlier_choice ? `<p class="note"><b>Your earlier choice:</b> ${esc(c.earlier_choice.note)}</p>` : ''}
    ${c.options.map((o, k) => `<label><input type="radio" name="${esc(c.id)}" value="${k}" data-remember="${o.remember_default ? 'on' : 'off'}"${k === (c.preselected ?? c.options.findIndex((x) => x.recommended)) ? ' checked' : ''}${o.recommended ? ' data-recommended' : ''}> ${esc(o.label)}${o.recommended ? ' <span class="rec">recommended</span>' : ''}${o.rewrite === null ? ` <span class="pending">(${o.rewrite_status && /no wording passed/.test(o.rewrite_status) ? 'no wording passed our checks; choose another option or give your own wording' : 'softened wording not written yet'})</span>` : ''}${typeof o.rewrite === 'string' ? `<br><span class="wording"><b>${esc(o.wording_label || 'Suggested wording. Review before use')}:</b> “${esc(o.rewrite)}”</span>${o.note ? `<br><small><b>${esc(o.note)}.</b></small>` : ''}${o.side_by_side ? `<br><small>${esc(o.side_by_side.note)} Original: “${esc(o.side_by_side.before)}”</small>` : ''}` : ''}${o.approved_wording ? '<br><small><b>Your own wording. Not re-checked yet.</b></small>' : ''}<br><small>Risk: ${esc(o.risk)}</small>${o.preview ? `<br><small>After: “${esc(o.preview.after)}”</small>` : ''}${o.examples?.length ? `<br><small>Example wording from the rule (not your product): ${o.examples.map((x) => `“${esc(x)}”`).join('; ')}</small>` : ''}${o.remember_default ? '' : '<br><small>“Remember my choice” starts off for this option: keeping a high-severity line is asked again next time unless you tick it.</small>'}</label>`).join('\n    ')}
    </fieldset>
    <label class="remember"><input type="checkbox" data-remember-for="${esc(c.id)}"${(c.options[c.preselected ?? -1]?.remember_default ?? c.remember_choice) ? ' checked' : ''}> Remember my choice</label>
    <details><summary>Why this was not fixed automatically</summary><ul>${c.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
  </article>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Review report</title>
<style>
:root{--bg:#fff;--fg:#1d1d1f;--muted:#5f6368;--line:#d9d9de;--high:#b3261e;--medium:#8a5300;--card:#fafafb;--rec:#0b6b3a;--mark:#ffe58a}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#151517;--fg:#ececf0;--muted:#a3a3ad;--line:#3a3a40;--high:#ff8a80;--medium:#ffcc80;--card:#1f1f23;--rec:#7ee2a8;--mark:#6b5a12}}
body{background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,sans-serif;margin:0 auto;max-width:860px;padding:16px}
h1{font-size:1.5rem}h2{font-size:1.2rem;border-top:1px solid var(--line);padding-top:12px;margin-top:28px}
.banner{border:1px solid var(--line);padding:8px 12px;border-radius:8px;background:var(--card)}
.card{border:1px solid var(--line);border-left:4px solid var(--medium);border-radius:8px;padding:12px;margin:12px 0;background:var(--card)}
.card.high{border-left-color:var(--high)}.sev{text-transform:uppercase;font-size:.75rem;font-weight:700}
blockquote{margin:8px 0;padding-left:10px;border-left:2px solid var(--line)}cite{display:block;color:var(--muted);font-size:.85rem;font-style:normal}
fieldset{border:0;padding:0;margin:8px 0}label{display:block;margin:6px 0}small,.note{color:var(--muted)}.rec{color:var(--rec);font-weight:600}.pending{color:var(--medium)}
.card header h3{font-size:1.1rem;margin:0 0 2px}.codes{font-size:.75rem;color:var(--muted);margin-left:4px;white-space:nowrap}
mark{background:var(--mark);color:inherit;padding:0 2px;border-radius:3px}.contra{border-left:3px solid var(--high);padding-left:8px}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid var(--line);padding:6px;text-align:left;vertical-align:top}
@media (max-width:600px){table.stack thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
table.stack,table.stack tbody,table.stack tr,table.stack td{display:block;width:100%;box-sizing:border-box}
table.stack tr{border:1px solid var(--line);border-radius:8px;margin:10px 0;padding:4px 8px;background:var(--card)}
table.stack td{border:0;padding:4px 0}table.stack td::before{content:attr(data-label);display:block;font-size:.75rem;font-weight:600;color:var(--muted)}}
button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);cursor:pointer}
footer{color:var(--muted);font-size:.85rem;margin-top:32px}
</style></head><body>
<h1>Review report: ${esc(m.document)}</h1>
<p class="banner"><strong>${esc(r.summary_line)}</strong></p>
<p class="banner">${esc(m.mode)}</p>
<p>Rulebook version ${esc(m.rulebook_version)}, last reviewed ${esc(m.rulebook_reviewed_readable || m.rulebook_reviewed)}. Channel: ${esc(m.channel_name || m.channel)}. Generated ${esc(m.generated_readable || m.generated_at)}. ${esc(m.not_legal_advice)}</p>

<h2>Decisions (${r.decisions.length})</h2>
${r.decisions.length ? `<p><button type="button" id="accept-all">Accept all recommended</button></p><p class="note"><small>On this page the button only selects the recommended option on every card. It saves nothing and changes no file; saving your choices is not available yet.${r.decisions.some((d) => d.softening_pending) ? ' On cards that recommend softening it selects “Replace with a structure/function statement”, whose wording is not written yet: no softened text is created and the line stays as it is.' : ''}</small></p>` : '<p>No decisions needed.</p>'}
${r.decisions.map(card).join('\n')}

<details${r.fixed.length ? ' open' : ''}><summary><h2 style="display:inline">What was fixed (${r.fixed.length})</h2></summary>
${r.fixed.length ? table(['Problem', 'Where', 'Before', 'After', 'What was done'], r.fixed.map((f) => [
    `<b>${esc(f.label)}</b> ${codes(f.rule_ids)}`, esc(f.where), f.edit_type === 'I1' ? '(nothing)' : sentenceHtml(f), esc(f.after || '(deleted)'),
    `${esc(f.what)} ${esc(f.why)} <span class="pending">${esc(f.status)}.</span>`])) : '<p>Nothing was changed automatically.</p>'}
</details>

<h2>Kept because of your earlier choice (${(r.kept_earlier || []).length})</h2>
${(r.kept_earlier || []).length ? table(['Problem', 'Where', 'Line', 'Your earlier choice'], r.kept_earlier.map((k) => [
    `<b>${esc(k.label)}</b> ${codes(k.rule_ids)}`, esc(k.where), sentenceHtml(k), `Kept (${esc(SEVERITY[k.severity] || k.severity)}). ${esc(k.note)}`])) : '<p>No earlier choices applied.</p>'}

${r.claims_and_sources?.length ? `<h2>Claims and your sources (${r.claims_and_sources.length})</h2>
<p><small>Each claim on the page compared with your claim ledger, by wording, in code. Nothing here changes your document. A claim on several lines is listed once.</small></p>
${table(['Claim', 'Where', 'Result', 'Your source'], r.claims_and_sources.map((c) => [
    `“${esc(c.claim)}”`,
    esc(c.lines.map((l) => l.where).join('; ')),
    `<b>${esc(c.label)}</b>${c.note ? `<br><small><b>${esc(c.note)}.</b></small>` : ''}${c.reasons.length ? `<br><small>${c.reasons.map(esc).join('; ')}.</small>` : ''}${c.confirmed ? `<br><small>Confirmed by ${esc(c.confirmed.who)}, ${esc(c.confirmed.at)}.</small>` : ''}${c.options.length ? `<br><small>Choices: ${c.options.map((o) => esc(o.label)).join(' · ')}</small>` : ''}`,
    c.entry ? `${esc(c.entry.id)}: “${esc(c.entry.quote)}”<br><small>${esc(c.entry.source)}, version ${esc(c.entry.version)}, ${esc(c.entry.location)}</small>${c.entry.labels?.length ? `<br><small>Brief labels ${esc(c.entry.labels.join(''))}${c.entry.references.length ? `: ${c.entry.references.map((r) => esc(r.citation)).join('<br>')}` : ''}${c.entry.unresolved.length ? `<br>Not found in the brief's reference list: ${esc(c.entry.unresolved.join(''))}` : ''}</small>` : ''}`
      : c.possible.length ? c.possible.map((p) => `${esc(p.id)}: “${esc(p.claim)}”<br><small>Words in common: ${esc(p.shared_words.join(', '))}. ${esc(p.source)}, version ${esc(p.version)}</small>`).join('<br>') : '—',
  ]))}` : ''}
${(r.source_check_log || []).length ? `<h2>Sentences compared with your source passages (${r.source_check_log.length})</h2>
<p><small>A second model read up to 3 passages from your own stored files next to these sentences. Its quotes were checked word for word in code. This check can only add a problem to the list; it never removes one.</small></p>
${table(['Sentence', 'Where', 'Result', 'Your source says'], r.source_check_log.map((c) => [
    sentenceHtml(c), esc(c.where), `<b>${esc(c.result)}.</b>${c.page_quote ? `<br><small>Words on the page: “${esc(c.page_quote)}”</small>` : ''}${c.why ? `<br><small>${esc(c.why)}</small>` : ''}`,
    c.passage ? `“${esc(c.source_quote)}”<br><small>${esc(c.passage.source)}, version ${esc(c.passage.version)}, ${esc(c.passage.location)}</small>` : '—',
  ]))}` : ''}
<h2>Left untouched and context mismatches (${r.left_untouched.length + r.context_mismatches.length})</h2>
${r.context_mismatches.length ? `<h3>Facts that do not match your product (${r.context_mismatches.length})</h3>
<p class="note"><small>Compared by code with your product facts. These are never changed automatically: only you know whether the page or the facts file is right.</small></p>
${table(['Problem', 'Where', 'Line', 'The page says', 'Your product facts say'], r.context_mismatches.map((c) => [
    `<b>${esc(c.label)}</b> ${codes(c.rule_ids)}`, esc(c.where), sentenceHtml(c), esc(c.page_value), `${esc(c.fact_value)} <small>(${esc(c.fact)})</small>`]))}` : ''}
${r.left_untouched.length ? table(['Problem', 'Where', 'Line', 'Why it was left'], r.left_untouched.map((u) => [
    `<b>${esc(u.label)}</b> ${codes(u.rule_ids)}`, esc(u.where), sentenceHtml(u), esc(u.reason)])) : '<p>Nothing was left untouched.</p>'}
${r.context_mismatches.length ? '' : `<p><small>${r.not_checked.some((x) => /^Product facts:/.test(x)) ? 'No fact on the page contradicts your product facts.' : 'Context mismatches were not checked: no product facts file was given.'}</small></p>`}
${(r.statement_notes || []).length ? `<h2>About your FDA statement</h2>
<p>Your required FDA statement is never changed and is not counted as an issue.</p>
<ul>${r.statement_notes.map((s) => `<li>${sentenceHtml(s)} <small>(${esc(s.where)})</small><br>${esc(s.note)} ${codes(s.rule_ids)}</li>`).join('')}</ul>` : ''}

<details><summary><h2 style="display:inline">Worth a look (${r.worth_a_look.length})</h2></summary>
${r.worth_a_look.length ? `<ul>${r.worth_a_look.map((w) => `<li><b>${esc(w.label)}</b>: ${sentenceHtml(w)} <small>(${esc(w.where)}; less certain)</small> ${codes([w.rule_id])}${w.second_check?.verdict === 'reject' ? `<br><small>Second check did not confirm this: ${esc(w.second_check.why)}</small>` : ''}</li>`).join('')}</ul>` : '<p>No less-certain items.</p>'}
</details>
${(r.set_aside || []).length ? `
<details><summary><h2 style="display:inline">Set aside by the second check (${r.set_aside.length})</h2></summary>
<p>Medium- and low-severity items the first check raised and the second check did not confirm. Kept in the record; shown here so nothing is hidden.</p>
<ul>${r.set_aside.map((w) => `<li><b>${esc(w.label)}</b>: ${sentenceHtml(w)} <small>(${esc(w.where)}${w.repeat_count > 1 ? `; the same sentence on ${w.repeat_count} lines` : ''})</small> ${codes([w.rule_id])}<br><small>${w.repeat_count ? 'Repetition check' : 'Second check'}: ${esc(w.second_check.why)}</small></li>`).join('')}</ul>
</details>` : ''}

${r.voice ? voiceHtml(r.voice) : ''}

<h2>Not checked</h2>
<ul>${r.not_checked.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>

<script>
(function () {
  function sync(radio) {
    var box = document.querySelector('input[data-remember-for="' + radio.name + '"]');
    if (box) box.checked = radio.getAttribute('data-remember') === 'on';
  }
  document.querySelectorAll('input[type=radio][data-remember]').forEach(function (r) { r.addEventListener('change', function () { sync(r); }); });
  var all = document.getElementById('accept-all');
  if (all) all.addEventListener('click', function () { document.querySelectorAll('input[data-recommended]').forEach(function (x) { x.checked = true; sync(x); }); });
})();
</script>
<footer>${m.stale_rules.map((s) => `<p>${esc(s)}</p>`).join('')}${m.sources ? `<p>Your sources on file: ${m.sources.files.length ? m.sources.files.map((f) => `${esc(f.name)} (version ${f.version}, SHA-256 ${esc(f.sha256.slice(0, 12))}…)`).join('; ') : 'none'}. Claim ledger version ${m.sources.ledger_version} (${m.sources.ledger_entries} entr${m.sources.ledger_entries === 1 ? 'y' : 'ies'}). ${m.sources.ledger_entries ? 'Claims were compared with the ledger by wording only.' : 'The ledger has no entries yet, so claims were not compared with your sources.'}</p>` : ''}<p>Files: ${esc(r.files.join(', '))}. Run reference ${esc(m.detection_run)}.</p><p>${esc(m.not_legal_advice)}</p></footer>
</body></html>
`;
}
