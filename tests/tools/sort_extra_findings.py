"""Sort a run's extra findings on seeded documents (no model calls).

For each extra finding (a flag not matched to an expected finding), decide:
  same sentence   - its quote sits in the planted sentence (the expected quote's sentence)
  planted text    - inside the text the case inserted, but a different sentence
  different       - outside the planted text (the clean copy around it)
Usage: python3 tests/tools/sort_extra_findings.py <run_dir> [--out file.md]
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def norm(s):
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    return re.sub(r"\s+", " ", s).strip().rstrip(".").lower()

def sentences(text):
    return [norm(x) for x in re.split(r"(?<=[.!?])\s+", text) if x.strip()]

def main():
    args = sys.argv[1:]
    out = None
    if "--out" in args:
        i = args.index("--out"); out = args[i + 1]; del args[i:i + 2]
    run = json.load(open(os.path.join(args[0], "run.json"), encoding="utf-8"))
    groups = {"same sentence": [], "planted text": [], "different": []}
    for d in run["results"]:
        if d.get("kind") != "seeded" or not d.get("score"):
            continue
        exp = json.load(open(os.path.join(ROOT, "tests", "seeded", d["id"], "expected.json"), encoding="utf-8"))
        planted_texts = [e.get("text", "") for e in exp["edits"]]
        planted_sents = [s for t in planted_texts for s in sentences(re.sub(r"<[^>]+>", " ", t))]
        target_sents = set()
        for f in exp["expected_findings"]:
            q = norm(f.get("quote") or "")
            if q:
                target_sents |= {s for s in planted_sents if q in s or s in q}
        for x in d["score"]["extra_findings"]:
            q = norm(x["quote"])
            hit = lambda pool: any(q in s or s in q for s in pool)
            g = "same sentence" if hit(target_sents) else "planted text" if hit(planted_sents) else "different"
            groups[g].append((d["id"], x))
    L = [f"# Extra findings on seeded documents, run {run['run_id']}", "",
         f"Model: {run['llm'].get('models', run['llm'])}. Sorted by code from run.json; no model calls.", "",
         "| Group | Count |", "|---|---|"]
    for g, v in groups.items():
        L.append(f"| {g} | {len(v)} |")
    for g, v in groups.items():
        L += ["", f"## {g} ({len(v)})", "", "| Case | Rule | Category | Severity | Quote | Where |", "|---|---|---|---|---|---|"]
        for cid, x in v:
            L.append(f"| {cid} | {x['citation_id']} | {x['category']} | {x['severity']} | {x['quote'].replace('|', '/')} | {x.get('location','')} |")
    text = "\n".join(L) + "\n"
    if out:
        open(out, "w", encoding="utf-8").write(text)
    print(text)

main()
