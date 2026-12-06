# 库 5 · 执行脚本、回归与发布反馈

启动 `$social-cover-studio-v3` 后按阶段读取 `kernel/` 与工作台交接文件。浏览器和 Skill 可传输事实卡及阶段一起标 Prompt。图像生成、V2 实际压字、OCR、独立视觉复核和发布数据需要外部工具与实际素材。CTR 文件当前为登记模板。

- [SKILL.md](../skill/SKILL.md)
- [workbench-handoff.md](../skill/references/workbench-handoff.md)
- [cover_workbench_handoff.py](../skill/scripts/cover_workbench_handoff.py)
- [cover_intake.py](../skill/scripts/cover_intake.py)
- [cover_hard_gate.py](../skill/scripts/cover_hard_gate.py)
- [cover_prompt_compiler.py](../skill/scripts/cover_prompt_compiler.py)
- [cover_eval_regression.py](../skill/scripts/cover_eval_regression.py)
- [cover_regression_set_v1.json](../evals/cover_regression_set_v1.json)
- [ctr_benchmarks.jsonl](../evals/ctr_benchmarks.jsonl)
- [validate-kb.mjs](../scripts/validate-kb.mjs)
- [build-registry.mjs](../scripts/build-registry.mjs)
- [下载可挂载的 Skill ZIP](../assets/social-cover-studio-v3-skill.zip)
