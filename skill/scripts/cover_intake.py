#!/usr/bin/env python3
"""V3.0 Phase 1 Step 1-2: 3D Cover Routing, 6 Conflict Rules, Library 3 Fact/Account Load & Rendered Writer Prompt."""
import argparse, json, os, pathlib, sys

def get_kb_root():
    env = os.environ.get("KB_ROOT")
    return pathlib.Path(env).resolve() if env else pathlib.Path(__file__).resolve().parents[2]

def load_json(p):
    return json.loads(pathlib.Path(p).read_text(encoding="utf-8"))

def load_jsonl(p):
    rows = []
    if pathlib.Path(p).exists():
        for line in pathlib.Path(p).read_text(encoding="utf-8").splitlines():
            if line.strip():
                rows.append(json.loads(line))
    return rows

def check_conflicts(rules, platform, goal, layout, evidence):
    blocks, warns = [], []
    for r in rules:
        w = r["when"]
        ok = True
        if "platform" in w and w["platform"] != platform: ok = False
        if "platform_in" in w and platform not in w["platform_in"]: ok = False
        if "goal" in w and w["goal"] != goal: ok = False
        if "layout" in w and w["layout"] != layout: ok = False
        if "layout_in" in w and layout not in w["layout_in"]: ok = False
        if "evidence_in" in w and evidence not in w["evidence_in"]: ok = False
        if ok:
            entry = {"id": r["id"], "level": r["level"], "message": r["message"]}
            (blocks if r["level"] == "BLOCK" else warns).append(entry)
    return blocks, warns

def retrieve_top_diffs(pairs, track, platform, goal, layout, k=2):
    scored = []
    for p in pairs:
        s = (3 if p.get("track") == track else 0) + (2 if p.get("goal") == goal else 0) + (1 if p.get("platform") == platform else 0) + (1 if p.get("layout") == layout else 0)
        scored.append((s, p))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [x[1] for x in scored[:k]]

def main():
    ap = argparse.ArgumentParser(description="Social Cover Studio V3.0 Phase 1 Intake & Router")
    ap.add_argument("--track", required=True)
    ap.add_argument("--platform", required=True, choices=["P-XHS", "P-DY", "P-WX", "P-XY", "P-TB", "P-DYM", "P-DYL", "P-TBL"])
    ap.add_argument("--goal", required=True, choices=["G-L1", "G-L2", "G-L3", "G-L4"])
    ap.add_argument("--layout", required=True)
    ap.add_argument("--evidence", default="L3", choices=["L1", "L2", "L3", "L4", "L5"])
    ap.add_argument("--fact", default="")
    ap.add_argument("--fact-card-stdin", action="store_true", help="Read the exact edited fact card from stdin")
    args = ap.parse_args()

    root = get_kb_root()
    ps8 = load_json(root / "kernel/blocks/platform_surfaces_8.json")
    lf17 = load_json(root / "kernel/blocks/layout_families_17.json")["families"]
    menu = load_json(root / "kernel/blocks/cover_formulas_menu.json")
    jev24 = load_json(root / "kernel/judges/24_cover_jev_questions.json")["questions"]
    pairs = load_jsonl(root / "corpus/cover_edit_pairs.jsonl")
    writer_tpl = (root / "kernel/prompts/01_phase1_title_writer.md").read_text(encoding="utf-8")

    blk, wrn = check_conflicts(ps8["conflict_rules"], args.platform, args.goal, args.layout, args.evidence)
    if blk:
        print(json.dumps({"status": "BLOCKED_BY_CONFLICT", "blocks": blk, "warnings": wrn}, ensure_ascii=False, indent=2))
        sys.exit(1)

    track_dir = root / "tracks" / args.track
    if not track_dir.exists():
        print(json.dumps({"status": "ERROR", "message": f"赛道目录不存在：tracks/{args.track}"}, ensure_ascii=False))
        sys.exit(1)

    p_obj = next(x for x in ps8["platforms"] if x["id"] == args.platform)
    g_obj = next(x for x in ps8["goals"] if x["id"] == args.goal)
    l_obj = next((x for x in lf17 if x["id"] == args.layout), lf17[0])

    base_fact = (track_dir / "01_fact_sheet.md").read_text(encoding="utf-8").strip()
    ext = load_json(track_dir / "03_external_data.json")
    extra = pathlib.Path(args.fact).read_text(encoding="utf-8").strip() if (args.fact and os.path.isfile(args.fact)) else args.fact
    full_fact = base_fact + (f"\n\n【本轮补充事实】\n{extra}" if extra else "")
    full_fact += f"\n\n【本周外部热词与客户原问】\n热词：{'、'.join(ext.get('hot_keywords', []))}\n原问：{' / '.join(ext.get('real_buyer_questions', []))}"

    if args.fact_card_stdin:
        full_fact = sys.stdin.read()

    q_ids = p_obj["q_ids"] + g_obj["q_ids"] + l_obj["q_ids"]
    dynamic_6q = [{"id": qid, **jev24[qid]} for qid in q_ids]
    top_diffs = retrieve_top_diffs(pairs, args.track, args.platform, args.goal, args.layout, k=2)

    hooks = [h for h in menu["headline_hooks"] if args.goal in h.get("goals", [])][:3]
    guide_hooks = (
        f"- 平台规格（{p_obj['name']} {p_obj['ratio']}）：{p_obj['guide']}\n"
        f"- 商业目标（{g_obj['name']}）：{g_obj['slot']}\n"
        f"- 结构家族（{l_obj['id']} {l_obj['name']}｜默认出图轨：{l_obj['default_track']}）：{l_obj['purpose']}\n"
        f"- 本轮推荐钩子：{' / '.join(h['name'] + '(' + h['example'] + ')' for h in hooks)}\n"
        f"- 封面 V4 原则：{'；'.join(menu['cover_title_v4_principles'][:4])}"
    )
    diffs_text = "\n\n".join(f"[{d['id']}] 烂标：{d['ai_bad_cover']}\n好标：{d['human_good_cover']}\n改因：{d['delta_reason']}" for d in top_diffs)

    rendered = (
        writer_tpl
        .replace("{{track}}", args.track)
        .replace("{{platform}}", p_obj["name"])
        .replace("{{ratio}}", p_obj["ratio"])
        .replace("{{goal}}", g_obj["name"])
        .replace("{{layout}}", f"{l_obj['id']} {l_obj['name']}")
        .replace("{{evidence_level}}", args.evidence)
        .replace("{{fact_card}}", full_fact)
        .replace("{{template_and_hooks}}", guide_hooks)
        .replace("{{edit_pairs}}", diffs_text)
    )

    print(json.dumps({
        "status": "READY",
        "route": {"track": args.track, "platform": args.platform, "goal": args.goal, "layout": l_obj["id"], "default_render_track": l_obj["default_track"], "evidence": args.evidence},
        "warnings": wrn,
        "dynamic_6_questions": dynamic_6q,
        "rendered_phase1_writer_prompt": rendered
    }, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
