# 给 GPT / Codex 的一键核验与部署提示词（Social Cover Studio V3.0）

请读取我上传的全新 `social-cover-studio-v3` 仓库文件（严禁沿用旧版 v2.1.1 的 49 文件碎片与 4 层 SHA-256 签章），按以下 4 步完成部署核验：
1. 运行 `node scripts/validate-kb.mjs` 与 `node scripts/build-bundle.mjs`，确认 0 报错且工作台 JS 语法通过。
2. 运行 `python3 skill/scripts/cover_eval_regression.py`，确认 14 组纯文本零泄密盲测回归 100% 通过（8/8 PASS + 6/6 BLOCK）。
3. 挂载 `skill/SKILL.md` 作为全新唯一封面总控技能，严格执行“阶段一四权分立锁字（`LOCKED_COPY`）→ 阶段二参考图 DNA + V1/V2 双轨出图 + OCR/VLM 独立质检”。
4. 向我汇报：三项自动化自检结果、GitHub Pages 4-Tab 工作台状态，以及 `styles/brand_refs/` 待我补充自有高点击垫图的目录说明。
