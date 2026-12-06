# Social Cover Studio V3.0

两阶段四权分立封面决策与同风格出图系统（全新干净仓库，彻底告别 v2.1.1 历史债）：
- **阶段一：**理解 → 分析 → 选择（System 1 起标脑）→ 判断（0 AI 硬门禁 + 新会话盲读）→ 评分（三视角 + 正反序 3 选 1 + 动态 6 题原子是非题）→ 人审锁字 `LOCKED_COPY`。
- **阶段二：**参考图 Style DNA 只读拆解（禁抄原图人物/Logo）→ V1/V2 双轨出图路由 + 三平台安全区遮罩 → OCR 核字 + 独立 VLM 5 题盲审 → 7 天 CTR 回收。

详见 `DEPLOY_GUIDE.md` 与 `docs/Social_Cover_Studio_V3.0_工程落地指导书.docx`。

## 工作台与档案

- [封面工作台](https://wakazhangjiahuang.github.io/social-cover-studio-v3/workbench/)
- [知识检索](https://wakazhangjiahuang.github.io/social-cover-studio-v3/workbench/library.html) · [完整内容](https://wakazhangjiahuang.github.io/social-cover-studio-v3/workbench/content.html)
- [GOLD-01 档案](https://wakazhangjiahuang.github.io/social-cover-studio-v3/workbench/library.html#id=GOLD-01) · [本轮架构与指导书](https://wakazhangjiahuang.github.io/social-cover-studio-v3/workbench/library.html#id=SCV3-ARCH)
- [Skill 入口](skill/SKILL.md) · [网页交接](skill/references/workbench-handoff.md) · [真实往返记录](archives/GOLD-01/README.md)

## 维护与重建

- 更新业务源文件 `kernel/`、`tracks/`、`styles/`、`corpus/` 或 `evals/`。兼容更新保留原资产 ID。`knowledge.json` 维护档案和来源，当源文件内容发生改变时同步档案摘要与对应条目。
- 从根目录运行 `node scripts/build-registry.mjs`、`node scripts/build-bundle.mjs`、`node scripts/validate-kb.mjs` 和 `python3 skill/scripts/cover_eval_regression.py`。网页知识模板取自已读取的 `jiyu-kb-workbench` 的 `skill-library.json` 及随版本提供的 OPS·SOP 模板，在本项目调整导航与原件入口。`.workbench-generated.json` 记录生成文件与内容版本。
- Pages 来源为 GitHub Actions。`workbench/index.html` 保存封面操作台，`workbench/library.html` 保存知识检索，`registries/index.json` 是静态索引。构建脚本将原文件与浏览页面一起发布。
- 本轮 ZIP 与仓库原始提交的 58 个同路径文件逐字节一致。ZIP 目录中的 V3 内容继续以原路径维护，早期根目录重复件随 Git 历史保留。单独上传的指导书与 `docs/` 内原件逐字节一致，另附网页阅读稿。新上传的 WebP 保留原始字节。

## Skill 挂载

将 `skill/` 目录按 `social-cover-studio-v3` 目录名挂载到支持 Skills 的客户端，或放进使用方项目的 `.agents/skills/`。仓库外运行时用 `KB_ROOT` 指向本仓库根目录。使用 `$social-cover-studio-v3` 启动。

图像生成、程序压字、真正独立的模型盲审、OCR 及发布后 CTR 由对应工具和素材完成。此仓库提供事实、判据、编译器和交接档案。
