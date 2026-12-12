// The apply report: what the edited file changed, as one self-contained web page. No model calls.
// Every edit applied from wording the client wrote themselves says, next to it, that it has not been re-checked yet.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function applyReportHtml(r, { document = 'your document', at = '' } = {}) {
  const s = r.summary;
  const rows = r.outcomes.flatMap((o) => o.lines.map((l) => `<tr><td data-label="Decision">${esc(o.card)}. ${esc(o.label)}<br><small>${esc(o.option)}${o.who ? ` · ${esc(o.who)}` : ''}</small></td>`
    + `<td data-label="Where">${esc(l.where)}</td><td data-label="Before">“${esc(l.before)}”</td>`
    + `<td data-label="After">${l.edit_id ? (l.after ? `“${esc(l.after)}”` : '<i>(line removed)</i>') : '—'}${l.own_wording && l.edit_id ? `<br><span class="own"><b>${esc(l.note)}</b></span>` : ''}</td>`
    + `<td data-label="State">${esc(l.state)}${l.reason ? `<br><small>${esc(l.reason)}</small>` : ''}</td></tr>`));
  const own = r.outcomes.flatMap((o) => o.lines).filter((l) => l.own_wording && l.edit_id).length;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Edits applied</title><style>
:root{--bg:#fff;--fg:#1a1a1a;--muted:#555;--line:#ddd;--own:#fff4d6}
@media (prefers-color-scheme: dark){:root{--bg:#161616;--fg:#eee;--muted:#aaa;--line:#444;--own:#4a3b10}}
body{background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,sans-serif;margin:0 auto;max-width:1000px;padding:16px}
table{border-collapse:collapse;width:100%}th,td{border-bottom:1px solid var(--line);padding:8px;text-align:left;vertical-align:top}
small{color:var(--muted)}.own{background:var(--own);display:inline-block;margin-top:4px;padding:2px 6px}
@media (max-width:640px){thead{display:none}tr,td{display:block}td::before{content:attr(data-label) ": ";font-weight:600}}
</style></head><body>
<h1>Edits applied to ${esc(document)}</h1>
<p>${esc(at)}${at ? ' · ' : ''}${s.lines_changed} line(s) changed, ${s.lines_kept} kept, ${s.lines_needing_decision} still need a decision, ${s.edits_dropped_by_checks} edit(s) dropped by our checks.${s.file_level_failure ? ' <b>No edited file: a file-level problem.</b>' : ''}</p>
${own ? `<p class="own"><b>${own} edit(s) use your own wording and are not re-checked yet.</b> Our checks for new claims and new problems have not been run on them.</p>` : ''}
<p><small>Every change has an entry in the audit log. Edits from the tool's suggested wording are not re-checked by the model after applying either.</small></p>
<table><thead><tr><th>Decision</th><th>Where</th><th>Before</th><th>After</th><th>State</th></tr></thead><tbody>
${rows.join('\n')}
</tbody></table></body></html>
`;
}
