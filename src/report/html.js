// The report as one self-contained web page (SPEC section 7). No scripts from outside, no model calls.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function reportHtml(r) {
  const m = r.meta;
  const card = (c) => `
  <article class="card ${esc(c.severity)}" id="${esc(c.id)}">
    <header><span class="sev">${esc(c.severity)}</span> <strong>${esc(c.id)}</strong> · ${esc(c.rule_ids.join(', '))}${c.grouped ? ' · <em>grouped</em>' : ''}</header>
    ${c.group_reason ? `<p class="note">${esc(c.group_reason)}</p>` : ''}
    ${c.lines.map((l) => `<blockquote>${esc(l.quote || '(whole document)')}<cite>${esc(l.location)}</cite></blockquote>`).join('')}
    <p><b>Why it matters:</b> ${esc(c.why)}${c.precedent ? ` <a href="${esc(c.precedent.url)}">${esc(c.precedent.sentence)}</a>` : ''}</p>
    <fieldset><legend>Your choice</legend>
    ${c.softening_pending ? '<p class="pending"><b>Softened wording is not written yet.</b> Choosing “Replace with a structure/function statement” marks this line for a softened rewrite; nothing in your document changes until the wording is written and you review it.</p>' : ''}
    ${c.options.map((o, k) => `<label><input type="radio" name="${esc(c.id)}" value="${k}" data-remember="${o.remember_default ? 'on' : 'off'}"${o.recommended ? ' checked data-recommended' : ''}> ${esc(o.label)}${o.recommended ? ' <span class="rec">recommended</span>' : ''}${o.rewrite === null ? ' <span class="pending">(softened wording not written yet)</span>' : ''}<br><small>Risk: ${esc(o.risk)}</small>${o.preview ? `<br><small>After: “${esc(o.preview.after)}”</small>` : ''}${o.examples?.length ? `<br><small>Example wording from the rule (not your product): ${o.examples.map((x) => `“${esc(x)}”`).join('; ')}</small>` : ''}${o.remember_default ? '' : '<br><small>“Remember my choice” starts off for this option: keeping a high-severity line is asked again next time unless you tick it.</small>'}</label>`).join('\n    ')}
    </fieldset>
    <label class="remember"><input type="checkbox" data-remember-for="${esc(c.id)}"${c.remember_choice ? ' checked' : ''}> Remember my choice</label>
    <details><summary>Why this was not fixed automatically</summary><ul>${c.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>
  </article>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Review report</title>
<style>
:root{--bg:#fff;--fg:#1d1d1f;--muted:#5f6368;--line:#d9d9de;--high:#b3261e;--medium:#8a5300;--card:#fafafb;--rec:#0b6b3a}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#151517;--fg:#ececf0;--muted:#a3a3ad;--line:#3a3a40;--high:#ff8a80;--medium:#ffcc80;--card:#1f1f23;--rec:#7ee2a8}}
body{background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,sans-serif;margin:0 auto;max-width:860px;padding:16px}
h1{font-size:1.5rem}h2{font-size:1.2rem;border-top:1px solid var(--line);padding-top:12px;margin-top:28px}
.banner{border:1px solid var(--line);padding:8px 12px;border-radius:8px;background:var(--card)}
.card{border:1px solid var(--line);border-left:4px solid var(--medium);border-radius:8px;padding:12px;margin:12px 0;background:var(--card)}
.card.high{border-left-color:var(--high)}.sev{text-transform:uppercase;font-size:.75rem;font-weight:700}
blockquote{margin:8px 0;padding-left:10px;border-left:2px solid var(--line)}cite{display:block;color:var(--muted);font-size:.85rem;font-style:normal}
fieldset{border:0;padding:0;margin:8px 0}label{display:block;margin:6px 0}small,.note{color:var(--muted)}.rec{color:var(--rec);font-weight:600}.pending{color:var(--medium)}
table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid var(--line);padding:6px;text-align:left;vertical-align:top}
button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);cursor:pointer}
footer{color:var(--muted);font-size:.85rem;margin-top:32px}
</style></head><body>
<h1>Review report: ${esc(m.document)}</h1>
<p class="banner"><strong>${esc(r.summary_line)}</strong></p>
<p class="banner">${esc(m.mode)}</p>
<p>Rulebook ${esc(m.rulebook_version)} (last reviewed ${esc(m.rulebook_reviewed)}). Channel: ${esc(m.channel)}. Generated ${esc(m.generated_at)}. ${esc(m.not_legal_advice)}</p>

<h2>Decisions (${r.decisions.length})</h2>
${r.decisions.length ? `<p><button type="button" id="accept-all">Accept all recommended</button></p><p class="note"><small>On this page the button only selects the recommended option on every card. It saves nothing and changes no file; saving choices comes with the web app (step 11).${r.decisions.some((d) => d.softening_pending) ? ' On cards that recommend softening it selects “Replace with a structure/function statement”, whose wording is not written yet: no softened text is created and the line stays as it is.' : ''}</small></p>` : '<p>No decisions needed.</p>'}
${r.decisions.map(card).join('\n')}

<details${r.fixed.length ? ' open' : ''}><summary><h2 style="display:inline">What was fixed (${r.fixed.length})</h2></summary>
${r.fixed.length ? `<table><tr><th>Where</th><th>Before</th><th>After</th><th>Rule and reason</th></tr>${r.fixed.map((f) => `<tr><td>${esc(f.location)}</td><td>${esc(f.before || '(nothing)')}</td><td>${esc(f.after || '(deleted)')}</td><td>${esc(f.rule_ids.join(', '))}: ${esc(f.why)} <small>${esc(f.edit_type)}; ${esc(f.reaudit)}</small></td></tr>`).join('')}</table>` : '<p>Nothing was changed automatically.</p>'}
</details>

<h2>Kept because of your earlier choice (${(r.kept_earlier || []).length})</h2>
${(r.kept_earlier || []).length ? `<table><tr><th>Where</th><th>Line</th><th>Your earlier choice</th></tr>${r.kept_earlier.map((k) => `<tr><td>${esc(k.location)}</td><td>${esc(k.quote)}</td><td>Kept (${esc(k.rule_ids.join(', '))}, ${esc(k.severity)} severity). ${esc(k.note)}</td></tr>`).join('')}</table>` : '<p>No earlier choices applied.</p>'}

<h2>Left untouched and context mismatches (${r.left_untouched.length + r.context_mismatches.length})</h2>
${r.left_untouched.length ? `<table><tr><th>Where</th><th>Line</th><th>Why it was left</th></tr>${r.left_untouched.map((u) => `<tr><td>${esc(u.location)}</td><td>${esc(u.quote)}</td><td>${esc(u.reason)} (${esc(u.rule_ids.join(', '))})</td></tr>`).join('')}</table>` : '<p>Nothing was left untouched.</p>'}
<p><small>Context mismatches are checked from step 8.</small></p>

<details><summary><h2 style="display:inline">Worth a look (${r.worth_a_look.length})</h2></summary>
${r.worth_a_look.length ? `<ul>${r.worth_a_look.map((w) => `<li>${esc(w.location)}: “${esc(w.quote)}” (${esc(w.rule_id)}, low confidence)</li>`).join('')}</ul>` : '<p>No low-confidence items.</p>'}
</details>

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
<footer>${m.stale_rules.map((s) => `<p>${esc(s)}</p>`).join('')}<p>Files: ${esc(r.files.join(', '))}. Detection run ${esc(m.detection_run)}${m.provider ? `, ${esc(m.provider)}` : ''}.</p><p>${esc(m.not_legal_advice)}</p></footer>
</body></html>
`;
}
