# GOLD-01 · 原创插画北美客单

来源为随项目提供的 [金标语料](../../corpus/cover_golden.jsonl) `GOLD-01`，对应 [改标差分](../../corpus/cover_edit_pairs.jsonl) `CDIFF-01` 与 [插画事实卡](../../tracks/illustration/01_fact_sheet.md)。

| 试跑环节 | 已保存文件 | 验收结果 |
| --- | --- | --- |
| 载入档案与编辑事实卡 | [浏览器下载的请求](workbench-request.json) | `illustration / P-XHS / G-L3 / L01 / L5`。编辑内容与导出 JSON 逐字一致。 |
| 调用 Skill 并导回网页 | [实际脚本返回](skill-result.json) | 返回 `READY`、6 道动态问题及起标 Prompt。网页原样恢复路由、资产 ID、事实卡及该 Prompt。 |
| 检查原有文案硬门禁 | [14 例脚本输出](text-regression.json) | 8/8 金标放行，6/6 反例拦截。网页验证历史金标可按确认进入下一阶段，硬门禁失败或未勾确认时锁字受阻。 |
| 同一锁字编译两轨 | [V1 输出](render-v1.json) · [V2 输出](render-v2.json) | 锁定主副标题、画幅、安全框与网页一致。V2 包含无字底图指令。 |

试跑将**既有人工金标**用于确认操作。额外的独立模型盲审、真实图像生成、程序压字、OCR、VLM 视觉质检和发布后 CTR 本次未执行。
