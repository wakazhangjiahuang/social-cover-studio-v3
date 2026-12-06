#!/usr/bin/env python3
"""Compile a browser fact-card request with the canonical phase-one intake."""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

from cover_intake import get_kb_root, load_json

REQUEST = "social-cover-studio-v3/workbench-request"
RESULT = "social-cover-studio-v3/skill-result"
ROUTE_FIELDS = ("track", "platform", "goal", "layout", "evidence")


def compile_request(request):
    if not isinstance(request, dict) or request.get("schema") != REQUEST or request.get("version") != 1:
        raise ValueError("交接包 schema 或版本不兼容")
    route = request.get("route")
    fact_card = request.get("fact_card")
    asset_id = request.get("asset_id")
    if not isinstance(route, dict) or any(not isinstance(route.get(key), str) for key in ROUTE_FIELDS):
        raise ValueError("交接包缺少有效的赛道、平台、目标、结构或证据等级")
    if not isinstance(fact_card, str) or not fact_card.strip() or len(fact_card) > 24000:
        raise ValueError("事实卡必须包含 1 至 24000 个字符")
    if asset_id is not None and not isinstance(asset_id, str):
        raise ValueError("资产 ID 必须为字符串或空值")

    root = get_kb_root()
    tracks = {path.name for path in (root / "tracks").iterdir() if path.is_dir() and not path.name.startswith("_")}
    layouts = load_json(root / "kernel/blocks/layout_families_17.json")["families"]
    if route["track"] not in tracks or route["layout"] not in {item["id"] for item in layouts}:
        raise ValueError("交接包使用了不存在的赛道或结构")

    script = Path(__file__).with_name("cover_intake.py")
    args = [sys.executable, str(script), *(f"--{key}={route[key]}" for key in ROUTE_FIELDS), "--fact-card-stdin"]
    run = subprocess.run(args, input=fact_card, text=True, encoding="utf-8", capture_output=True,
                         env={**os.environ, "KB_ROOT": str(root)}, check=False)
    if not run.stdout:
        raise ValueError(run.stderr.strip() or "阶段一 intake 执行失败")
    output = json.loads(run.stdout)
    return {**output, "schema": RESULT, "version": 1, "asset_id": asset_id,
            "route": {**route, **output.get("route", {})}, "fact_card": fact_card}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("request", type=Path)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    try:
        result = compile_request(load_json(args.request))
    except (OSError, ValueError, KeyError) as error:
        parser.exit(2, f"交接失败：{error}\n")
    content = json.dumps(result, ensure_ascii=False, indent=2) + "\n"
    if args.output:
        args.output.write_text(content, encoding="utf-8")
    else:
        sys.stdout.write(content)
    return 0 if result["status"] == "READY" else 1


if __name__ == "__main__":
    sys.exit(main())
