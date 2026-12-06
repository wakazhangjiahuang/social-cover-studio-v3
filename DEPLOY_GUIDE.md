# Social Cover Studio V3.0 一键建仓与部署手册（10 分钟上线）

## 第 1 步：新建干净 GitHub 仓库并发布 4-Tab 封面工作台
1. 在 GitHub 新建仓库 **`social-cover-studio-v3`**，将本压缩包解压后的全部文件上传至 `main` 分支根目录（不要覆盖旧仓）。
2. 进入 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 推送后 Actions 自动运行三铁锁校验（`validate-kb.mjs` → `build-bundle.mjs` → `cover_eval_regression.py`），绿灯后自动上线：`https://<你的用户名>.github.io/social-cover-studio-v3/workbench/`。

## 第 2 步：全新挂载 GPT Skill / WorkBuddy 插件（停用旧版 v2.1.1）
- **GPT 端：**新建独立技能 `Social Cover Studio V3`，上传 `skill/` 目录，并把 `GPT_DEPLOY_PROMPT.md` 发给 GPT 完成首轮自检；停用旧版 `v2.1.1`。
- **WorkBuddy 本地端：**执行 `git clone <新仓库URL> ./social-cover-v3`，将 `skill/` 注册为本地技能并配置 `KB_ROOT` 指向仓库根目录。

## 第 3 步：本地自检命令
```bash
node scripts/validate-kb.mjs
node scripts/build-bundle.mjs
python3 skill/scripts/cover_eval_regression.py
```
确认输出 `"status": "PASSED"`（8/8 金标放行 + 6/6 失败标拦截）。
