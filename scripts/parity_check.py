"""Parity check: the browser engine (src/business.js) must give exactly the same result as the
Python implementation (reference/triage.py) for the same rules file and answers.

Generates seeded random answer sets (including Unknowns, contradictions, missing answers and
month-end dates), runs each through both engines, and compares the complete result: tier, route,
every rule fired, every reason, every condition with its owner and due date, and the register entry.

Usage (from the repository folder; needs Python 3.8+ and Node.js 20+):
    python3 scripts/parity_check.py            # 5,000 cases
    python3 scripts/parity_check.py 20000      # more cases
Exit code 0 only if every case matches.
"""
import json
import random
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "reference"))
from triage import apply_rules, load_rules, TriageError  # noqa: E402

DATES = ["2026-12-03", "2026-08-31", "2027-01-31", "2028-02-29", "2026-12-31"]


# The lowest-risk answer for each question. Each generated idea answers a random share of
# questions this way and the rest at random, so all four tiers and the combine rule are exercised.
SAFE = {"client_data": "N", "personal_data": "N", "special_category": "N", "automated_decision": "N",
        "people_decision": "N", "monitoring": "N", "regulated_output": "none", "external_publication": "N",
        "client_facing": "N", "vendor_status": "approved_platform", "human_review": "Y",
        "autonomy": "content_only", "scale": "team", "people_told": "Not applicable"}


def random_idea(rng, rules):
    idea, caution = {}, rng.uniform(0.5, 0.97)
    for name, spec in rules["inputs"].items():
        if spec["type"] == "list":
            idea[name] = (["public"] if rng.random() < caution else []) + \
                         [v for v in spec["allowed"][1:] if rng.random() < 0.2]
        elif spec["type"] == "choice":
            idea[name] = SAFE[name] if name in SAFE and rng.random() < caution else rng.choice(spec["allowed"])
        elif name == "vendor":
            idea[name] = rng.choice(["Microsoft 365 Copilot", "New vendor - not assessed", "Free chatbot"])
        elif rng.random() < 0.5:
            idea[name] = rng.choice(["IDEA-0001", "Draft summariser", "Test idea"])
    if rng.random() < 0.03:  # a missing required answer must be an error in both engines
        idea.pop(rng.choice(["vendor", "function", "human_review", "data_types"]))
    return idea


def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 5000
    rules = load_rules(ROOT / "rules" / "business-rules.json")
    rng = random.Random(20261203)
    items = [{"idea": random_idea(rng, rules), "as_of": rng.choice(DATES)} for _ in range(n)]
    expected = []
    for it in items:
        try:
            expected.append({"ok": True, "result": apply_rules(it["idea"], rules, it["as_of"])})
        except TriageError:
            expected.append({"ok": False})
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
        json.dump(items, f)
    node = subprocess.run(["node", str(ROOT / "scripts" / "parity_node.mjs"), f.name],
                          capture_output=True, text=True, check=True)
    Path(f.name).unlink()
    actual = json.loads(node.stdout)
    mismatches = 0
    for i, (want, got) in enumerate(zip(expected, actual)):
        same = want["ok"] == got["ok"] and (not want["ok"] or want["result"] == got["result"])
        if not same:
            mismatches += 1
            if mismatches <= 5:
                print(f"MISMATCH case {i}: {json.dumps(items[i])}\n  python: {json.dumps(want)[:600]}\n  node:   {json.dumps(got)[:600]}")
    ok = sum(e["ok"] for e in expected)
    tiers = {}
    for e in expected:
        if e["ok"]:
            tiers[e["result"]["tier"]] = tiers.get(e["result"]["tier"], 0) + 1
    print(f"{n - mismatches} of {n} cases identical ({ok} triaged, {n - ok} rejected as incomplete or contradictory). "
          f"Tiers: {tiers}.")
    return 0 if mismatches == 0 and len(actual) == n else 1


if __name__ == "__main__":
    sys.exit(main())
