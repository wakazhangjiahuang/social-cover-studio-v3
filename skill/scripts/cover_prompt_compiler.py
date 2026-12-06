#!/usr/bin/env python3
"""V3.0 Phase 2 Step 6: Dual-Track (V1 Direct Ref vs V2 Blank-BG+Overlay) Cover Prompt Compiler with Platform Safe Zones."""
import argparse, json, os, pathlib, sys

def get_kb_root():
    env = os.environ.get("KB_ROOT")
    return pathlib.Path(env).resolve() if env else pathlib.Path(__file__).resolve().parents[2]

def load_json(p):
    return json.loads(pathlib.Path(p).read_text(encoding="utf-8"))

def main():
    ap = argparse.ArgumentParser(description="V3.0 Phase 2 Dual-Track Prompt Compiler")
    ap.add_argument("--platform", required=True, choices=["P-XHS", "P-DY", "P-WX", "P-XY", "P-TB", "P-DYM", "P-DYL", "P-TBL"])
    ap.add_argument("--layout", required=True)
    ap.add_argument("--main", required=True, help="LOCKED_COPY main title (read-only)")
    ap.add_argument("--sub", default="", help="LOCKED_COPY subtitle (read-only)")
    ap.add_argument("--style", default="ST-01", help="Preset style ID (ST-01..ST-18) or CUSTOM_REF")
    ap.add_argument("--subject", default="[填写本轮真实主视觉画面/商品/实景]", help="Subject visual anchor")
    ap.add_argument("--track-override", default="", choices=["", "V1_GPT_DIRECT_REF", "V2_BLANK_BG_OVERLAY"])
    args = ap.parse_args()

    root = get_kb_root()
    lf17 = load_json(root / "kernel/blocks/layout_families_17.json")["families"]
    sz = load_json(root / "kernel/judges/safe_zones.json")["platforms"]
    st18 = load_json(root / "styles/presets_18.json")["styles"]

    l_obj = next((x for x in lf17 if x["id"] == args.layout), lf17[0])
    s_obj = next((x for x in st18 if x["id"] == args.style), {"id": "CUSTOM_REF", "name": "用户上传自定义垫图", "mood": "严格跟随用户垫图 Style DNA", "color_role": "遵循垫图主色/强调色角色"})
    if args.platform not in sz:
        ap.error("该平台缺少阶段二安全区坐标")
    zone = sz[args.platform]
    render_track = args.track_override or l_obj["default_track"]

    avoid_desc = "；".join(a.get("name", "") + (f"({a.get('note','')})" if a.get("note") else "") for a in zone["avoid_zones"])

    if render_track == "V1_GPT_DIRECT_REF":
        prompt = (
            f"【Track V1 · GPT 垫图端到端同风格出图】\n"
            f"1. 画幅与平台：{args.platform}（比例 {zone['aspect']}，目标分辨率 {zone['canvas']}）。\n"
            f"2. 参考垫图与风格 DNA（{s_obj['id']} {s_obj['name']}）：严格复用垫图的构图重心、光影质感与色彩角色（{s_obj['color_role']}），气质为「{s_obj['mood']}」。\n"
            f"3. 禁抄红线：绝对禁止复制参考图中的原有人物面孔、第三方品牌 Logo、水印与原图旧文字。\n"
            f"4. 本轮主视觉主体：{args.subject}（居中或错位留白，绝不被文字遮挡关键细节）。\n"
            f"5. 锁定逐字文案（LOCKED_COPY · 严禁增删改字）：\n"
            f"   - 主标题（大号粗体、高对比一眼可读）：「{args.main}」\n"
            f"   - 副标题（清晰中号、补充层级）：「{args.sub}」\n"
            f"6. 平台安全区硬约束：全部文字必须落在安全框 {zone['safe_box']} 内，严禁侵入避让区：{avoid_desc}。\n"
            f"7. 质检提示：若生成后 OCR 发现任一错字/乱码，请立即切换 Track V2 无字底图模式。"
        )
    else:
        prompt = (
            f"【Track V2 · GPT 垫图生成无字留白底图 + 程序精准压字】\n"
            f"1. 画幅与平台：{args.platform}（比例 {zone['aspect']}，目标分辨率 {zone['canvas']}）。\n"
            f"2. 参考垫图与风格 DNA（{s_obj['id']} {s_obj['name']}）：严格复刻垫图的背景纹理、光影氛围、配色角色（{s_obj['color_role']}）与视觉装饰语言。\n"
            f"3. 关键指令（NO TEXT）：**画面中绝对不要生成任何汉字、字母、数字、Logo 或水印！**\n"
            f"4. 主视觉与留白安全区：在安全框 {zone['safe_box']} 顶部/中部预留干净高对比负空间用于后期程序精准排版，避让区（{avoid_desc}）仅作纯背景延展；主体视觉放置：{args.subject}。\n"
            f"5. 后期确定性压字契约（LOCKED_COPY · 供 HTML/SVG/Pillow 渲染）：\n"
            f"   - LOCKED_MAIN: {args.main}\n"
            f"   - LOCKED_SUB: {args.sub}"
        )

    print(json.dumps({
        "status": "COMPILED",
        "render_track": render_track,
        "platform": args.platform,
        "aspect": zone["aspect"],
        "safe_box": zone["safe_box"],
        "locked_copy": {"main": args.main, "sub": args.sub},
        "compiled_prompt": prompt
    }, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
