#!/usr/bin/env python3
"""V3.0 Iron Lock 1: 100% Blind Text-Only 14-Sample Cover Regression Gate (ZERO label peeking)."""
import json, os, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cover_hard_gate

def get_kb_root():
    env = os.environ.get("KB_ROOT")
    return pathlib.Path(env).resolve() if env else pathlib.Path(__file__).resolve().parents[2]

def main():
    root = get_kb_root()
    reg = json.loads((root / "evals/cover_regression_set_v1.json").read_text(encoding="utf-8"))
    rules = cover_hard_gate.load_rules(root)

    pos_pass, neg_block, details = 0, 0, []
    for p in reg["positives"]:
        res = cover_hard_gate.evaluate_cover(p["cover_main"], p["cover_sub"], platform=p["platform"], evidence="L3", rules=rules)
        ok = (res["verdict"] == "PASS")
        if ok: pos_pass += 1
        details.append({"id": p["id"], "expected": "PASS", "actual": res["verdict"], "ok": ok, "visual_width": res["visual_width"], "violations": [v["code"] for v in res["violations"]]})

    for n in reg["negatives"]:
        res = cover_hard_gate.evaluate_cover(n["cover_main"], n["cover_sub"], platform=n["platform"], evidence="L2", rules=rules)
        ok = (res["verdict"] == "BLOCK")
        if ok: neg_block += 1
        details.append({"id": n["id"], "orig_id": n.get("orig_script_id"), "expected": "BLOCK", "actual": res["verdict"], "ok": ok, "violations": [v["code"] for v in res["violations"]]})

    pt, nt = len(reg["positives"]), len(reg["negatives"])
    all_ok = (pos_pass == pt and neg_block == nt)
    print(json.dumps({
        "status": "PASSED" if all_ok else "FAILED",
        "mode": "BLIND_TEXT_ONLY_ZERO_LABEL_LEAKAGE",
        "golden_pass_rate": f"{pos_pass}/{pt} ({pos_pass/pt*100:.1f}%)",
        "negative_block_rate": f"{neg_block}/{nt} ({neg_block/nt*100:.1f}%)",
        "details": details
    }, ensure_ascii=False, indent=2))
    sys.exit(0 if all_ok else 1)

if __name__ == "__main__":
    main()
