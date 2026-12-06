---
name: social-cover-studio-v3
description: "Social Cover Studio V3.0 两阶段四权分立封面决策与同风格出图引擎。阶段一按理解→分析→选择→判断→评分锁死主副标题；阶段二基于 GPT 垫图 Style DNA + 三平台安全区 + V1/V2 双轨出图 + OCR/VLM 独立质检生成零乱码同风格封面。"
---

# Social Cover Studio V3.0（瘦身总控 · 彻底告别旧版 v2.1.1 历史债）

本 Skill 仅保留 4 个确定性脚本（`cover_intake.py` / `cover_hard_gate.py` / `cover_prompt_compiler.py` / `cover_eval_regression.py`），通过环境变量 `KB_ROOT` 读取五大专库，**严禁单会话自写自审**。

## 第一阶段：主副标题四权分立决策（不锁字绝不进出图）
1. **理解 + 分析（0 AI 路由）：**运行 `python3 skill/scripts/cover_intake.py --track <行业> --platform <P-XHS|P-DY|P-WX|...> --goal <G-L1..G-L4> --layout <L01..L17> --evidence <L1..L5>`。校验 6 条冲突表、检索最像 2 条改标差分，输出纯净起标 Prompt 与动态 6 题。
2. **选择 · 进攻起标脑（System 1 · 松绑）：**严禁加载长合规表，按 `cover_intake.py` 输出一次生成 A/B/C 三组点击动机实质不同的主副标题。
3. **判断 · 文本代码硬门禁（0 AI 秒检）：**运行 `python3 skill/scripts/cover_hard_gate.py --main "<主标>" --sub "<副标>" --platform <P-XHS> --evidence <L3>`。触雷直接退回局部修补。
4. **判断 + 评分 · 独立盲审 + 1 分钟人审锁字（System 2）：**必须新开空白独立子会话执行 `kernel/prompts/02_phase1_blind_judge.md`（盲读复述 → 三视角 → 正反序 3 选 1 → 动态 6 题答 `1/0`），`<=2` 轮收敛后由人审确认锁定 `LOCKED_COPY`（30 秒存改标差分）。

## 第二阶段：GPT 垫图 + 风格 DNA + 双轨出图
5. **参考图 DNA 拆解：**用 `03_phase2_style_dna_extractor.md` 只读拆解用户垫图或库内 18 套预设，锁定禁抄黑名单。
6. **双轨 Prompt 编译：**运行 `python3 skill/scripts/cover_prompt_compiler.py --platform <P-XHS> --layout <L01..L17> --main "<锁字主标>" --sub "<锁字副标>" --style <ST-01..ST-18>`，自动分流 **Track V1（GPT 垫图直出）** 或 **Track V2（GPT 出无字留白底图 + 确定性程序压字）** 并注入平台安全区。
7. **独立视觉质检（OCR + 新会话 VLM 5 题）：**核对汉字 100% 等于 `LOCKED_COPY` 且零安全区遮挡，错字自动切 Track V2（`<=2` 轮），终审导出并回收 7 天 CTR。

## 改规则守门铁律
修改任何规则前必跑 `node scripts/validate-kb.mjs` 与 `python3 skill/scripts/cover_eval_regression.py`（8 金标 100% 放行 + 6 失败标 100% 拦截）。
