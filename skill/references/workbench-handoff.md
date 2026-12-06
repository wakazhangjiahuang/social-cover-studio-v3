# 网页与 Skill 交接

1. 封面工作台第一标签选赛道、平台、目标、结构与证据等级。事实卡可编辑。点击「下载 Skill 请求 JSON」。
2. 让 `$social-cover-studio-v3` 读取该 JSON，或者在仓库根目录执行下列命令。

   ```sh
   python3 skill/scripts/cover_workbench_handoff.py workbench-request.json --output skill-result.json
   ```

3. 在同一标签选择「导入 Skill 结果 JSON」。网页恢复资产 ID、路由和逐字相同的编辑事实卡，显示由 Skill 实际编译的阶段一起标 Prompt。`BLOCKED_BY_CONFLICT` 返回冲突信息，调整后再导出。
4. 在证据与候选方案齐备后继续文本门禁、独立盲审和人审锁字。导入阶段一结果本身不会锁字或批准候选。

`workbench-request` 和 `skill-result` 是两种 version 1 JSON。两者共享 `asset_id`、`route`、`fact_card`。结果还提供 `status`、`warnings`，通过时附 `dynamic_6_questions` 和 `rendered_phase1_writer_prompt`。例见 [GOLD-01](../../archives/GOLD-01/README.md)。
