---
name: social-cover-studio-v3
description: 使用 Social Cover Studio V3 为小红书、抖音、视频号及电商入口拟定封面主副标，按证据门禁和独立盲审完成锁字，再用参考图风格 DNA 与 V1/V2 双轨编译出图指令。可读取网页交接 JSON，适用于封面决策、出图执行与质检。
---

# Social Cover Studio V3.0

先确定知识库根目录。仓库内直接运行时脚本会定位根目录。若从别处挂载 Skill，设置 `KB_ROOT` 指向 `wakazhangjiahuang/social-cover-studio-v3` 的本地仓库，其中应有 `kernel/`、`tracks/`、`styles/` 和 `corpus/`。

## 阶段一 · 主副标题决策

- 给出本轮赛道、平台入口、商业目标、结构家族、证据等级和事实卡。读取网页 JSON 时按 [交接说明](references/workbench-handoff.md) 调用 `cover_workbench_handoff.py`，返回可直接导入网页的结果。文字输入走 `cover_intake.py --track … --platform … --goal … --layout … --evidence …`。路由冲突先退回调整，缺证标记 `[NEED:]`。
- 根据路由输出的事实卡、推荐钩子和两条差分，拟三个点击动机不同的主副标题。逐组用 `cover_hard_gate.py --main … --sub … --platform … --evidence …` 检查。硬门禁通过的候选进入盲审。
- 使用 `kernel/prompts/02_phase1_blind_judge.md` 和路由动态六题，在独立空白会话执行复述、三视角、正反序选择和是非核对。若无独立环境，交付盲审指令和布置方式。由用户确认主副标题并锁成 `LOCKED_COPY`。记录明确的人工改标差分。

## 阶段二 · 出图与核字

- 从 `kernel/prompts/03_phase2_style_dna_extractor.md` 读取抽取字段，写明观察、推断与未知，并列出禁用人物、Logo、水印与源图文案。用 `cover_prompt_compiler.py --platform … --layout … --main … --sub … --style … --subject …` 编译。
- V1 交给图像模型按参考图创作。V2 生成无字底图，再以确定性排版工具按安全区落入锁字。标题放不下时退回人工重新锁定。核对实图中锁字、比例、分辨率与安全区，再用 `kernel/prompts/04_phase2_visual_judge.md` 做独立视觉复核。
- 有成图时随交付给出实际检查记录，有发布数据时保留 7 天观测结果。工具或素材缺失时报告实际交付停在指令编译、图像生成或验收的哪一步。

脚本位于 `skill/scripts/`。改动知识规则后在库根目录跑 `node scripts/validate-kb.mjs` 和 `python3 skill/scripts/cover_eval_regression.py`。
