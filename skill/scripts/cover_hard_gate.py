#!/usr/bin/env python3
"""V3.0 Phase 1 Step 3: 0-AI Deterministic Cover Text Hard Gate."""
import argparse, json, os, pathlib, re, sys

def get_kb_root():
    env = os.environ.get("KB_ROOT")
    return pathlib.Path(env).resolve() if env else pathlib.Path(__file__).resolve().parents[2]

def load_rules(root=None):
    r = root or get_kb_root()
    return json.loads((r / "kernel/judges/cover_hard_gate_rules.json").read_text(encoding="utf-8"))

def visual_cjk_len(s):
    return sum(0.5 if ord(ch) < 128 else 1.0 for ch in (s or "").strip())

def calc_overlap_ratio(a, b):
    clean = lambda s: set(re.findall(r"[\u4e00-\u9fffA-Za-z0-9]", s or ""))
    sa, sb = clean(a), clean(b)
    if not sa or not sb:
        return 0.0
    return len(sa & sb) / len(sa | sb)

def evaluate_cover(cover_main, cover_sub="", platform="P-XHS", evidence="L3", rules=None):
    rules = rules or load_rules()
    violations = []
    combined = f"{cover_main or ''} {cover_sub or ''}"

    if rules["need_marker"] in combined:
        violations.append({"code": "UNFILLED_NEED_MARKER", "layer": "STEP_1_FACT", "detail": "含未补齐的 [NEED:] 占位符。"})

    for w in rules["banned_ai_tells"]:
        if w in combined:
            violations.append({"code": "BANNED_AI_TELL", "layer": "STEP_2_WRITER", "detail": f"命中 AI 味空话禁词：{w}"})

    for w in rules["banned_direct_contact"]:
        if w in combined:
            violations.append({"code": "OFF_PLATFORM_CONTACT", "layer": "STEP_3_COMPLIANCE", "detail": f"命中站外硬导流红线：{w}"})

    for pat in rules.get("fake_demo_as_selling_point_patterns", []):
        if re.search(pat, combined):
            violations.append({"code": "FAKE_DEMO_AS_SELLING_POINT", "layer": "STEP_1_FACT", "detail": f"严禁拿虚构/模拟案例充当封面卖点：{pat}"})

    for pat in rules.get("textbook_or_homework_patterns", []):
        if re.search(pat, combined):
            violations.append({"code": "TEXTBOOK_OR_HOMEWORK_TRAP", "layer": "STEP_2_WRITER", "detail": f"命中教材腔或作业型副标反模式：{pat}"})

    # Visual CJK width check applies to A/B/C content platforms only (D-H e-commerce exempt)
    if platform in {"P-XHS", "P-DY", "P-WX"}:
        vm = visual_cjk_len(cover_main)
        vs = visual_cjk_len(cover_sub)
        if vm > rules["max_cover_main_visual_cjk"]:
            violations.append({"code": "COVER_MAIN_TOO_WIDE", "layer": "STEP_2_WRITER", "detail": f"主标题视觉超宽（{vm:.1f} > {rules['max_cover_main_visual_cjk']} 汉字宽）"})
        if vs > rules["max_cover_sub_visual_cjk"]:
            violations.append({"code": "COVER_SUB_TOO_WIDE", "layer": "STEP_2_WRITER", "detail": f"副标题视觉超宽（{vs:.1f} > {rules['max_cover_sub_visual_cjk']} 汉字宽）"})

    if cover_main and cover_sub:
        ratio = calc_overlap_ratio(cover_main, cover_sub)
        if ratio > rules["max_subtitle_overlap_ratio"]:
            violations.append({"code": "COVER_SUBTITLE_OVERLAP", "layer": "STEP_2_WRITER", "detail": f"主副标题重复率过高（{ratio*100:.0f}% > {rules['max_subtitle_overlap_ratio']*100:.0f}%）"})

    for bad in rules.get("evidence_overclaim_rules", {}).get(evidence, []):
        if bad in combined:
            violations.append({"code": "EVIDENCE_OVERCLAIM", "layer": "STEP_1_FACT", "detail": f"证据等级 {evidence} 禁止越级主张：{bad}"})

    return {
        "verdict": "PASS" if not violations else "BLOCK",
        "visual_width": {"main": round(visual_cjk_len(cover_main), 1), "sub": round(visual_cjk_len(cover_sub), 1)},
        "overlap_pct": round(calc_overlap_ratio(cover_main, cover_sub) * 100, 1),
        "violation_count": len(violations),
        "violations": violations
    }

def main():
    ap = argparse.ArgumentParser(description="V3.0 Zero-AI Cover Text Hard Gate")
    ap.add_argument("--main", required=True)
    ap.add_argument("--sub", default="")
    ap.add_argument("--platform", default="P-XHS")
    ap.add_argument("--evidence", default="L3")
    args = ap.parse_args()
    res = evaluate_cover(args.main, args.sub, platform=args.platform, evidence=args.evidence)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    sys.exit(0 if res["verdict"] == "PASS" else 1)

if __name__ == "__main__":
    main()
