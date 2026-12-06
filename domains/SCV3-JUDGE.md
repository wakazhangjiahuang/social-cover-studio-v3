# 库 2 · 文本判据、安全区与视觉复核

文本硬门禁先查超宽、主副标重叠、占位符、站外导流和证据越级。进入独立盲审后使用与本次平台、目标和结构相关的动态问题。视觉复核按已锁文案逐字核对，并查看坐标遮挡。平台合规文件保留上传时的规则说明与依据状态。

- [cover_hard_gate_rules.json](../kernel/judges/cover_hard_gate_rules.json)
- [24_cover_jev_questions.json](../kernel/judges/24_cover_jev_questions.json)
- [5_visual_jev_questions.json](../kernel/judges/5_visual_jev_questions.json)
- [safe_zones.json](../kernel/judges/safe_zones.json)
- [cover_rules_2026.json](../platform-sop/cover_rules_2026.json)
- [02_phase1_blind_judge.md](../kernel/prompts/02_phase1_blind_judge.md)
- [04_phase2_visual_judge.md](../kernel/prompts/04_phase2_visual_judge.md)

## CP1 · 主标题在小红书 3:4 缩略图 0.5 秒扫读时，是否一眼能看懂主题与具体回报，而非抽象说教？

层级：文字独立盲审 → platform
- 达标标准：主标题在小红书 3:4 缩略图 0.5 秒扫读时，是否一眼能看懂主题与具体回报，而非抽象说教？
- 雷区/例外：主标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CP2 · 副标题是否补足了具体品类、场景或收藏价值缺口，且未与主标题字面重复超过 45%？

层级：文字独立盲审 → platform
- 达标标准：副标题是否补足了具体品类、场景或收藏价值缺口，且未与主标题字面重复超过 45%？
- 雷区/例外：副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CP3 · 抖音主标题是否具备 0.5 秒停顿反差或具体结果锚点，而非像教科书/PPT 目录？

层级：文字独立盲审 → platform
- 达标标准：抖音主标题是否具备 0.5 秒停顿反差或具体结果锚点，而非像教科书/PPT 目录？
- 雷区/例外：主标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CP4 · 主副标题是否短促上口、无多步作业指令，能与视频 0–3 秒首帧画面直接呼应？

层级：文字独立盲审 → platform
- 达标标准：主副标题是否短促上口、无多步作业指令，能与视频 0–3 秒首帧画面直接呼应？
- 雷区/例外：主副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CP5 · 视频号主副标题是否保持体面实用、不低俗不标题党，适合熟人转发分享？

层级：文字独立盲审 → platform
- 达标标准：视频号主副标题是否保持体面实用、不低俗不标题党，适合熟人转发分享？
- 雷区/例外：主副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CP6 · 主标题核心词是否精炼到可完整落入 16:9 分享与 3:4 主页的中心交集安全框？

层级：文字独立盲审 → platform
- 达标标准：主标题核心词是否精炼到可完整落入 16:9 分享与 3:4 主页的中心交集安全框？
- 雷区/例外：主标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CP7 · 电商/直播主标题是否 1 秒交代清卖什么、核心规格或专场利益，而非空洞形容词？

层级：文字独立盲审 → platform
- 达标标准：电商/直播主标题是否 1 秒交代清卖什么、核心规格或专场利益，而非空洞形容词？
- 雷区/例外：主标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CP8 · 副标题/角标中的价格、权益或属性是否与事实卡/SKU 原件 100% 一致？

层级：文字独立盲审 → platform
- 达标标准：副标题/角标中的价格、权益或属性是否与事实卡/SKU 原件 100% 一致？
- 雷区/例外：副标题/角标
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CG1 · 是否激发了具体场景画面或情绪共鸣，且未过早出现生硬逼单词？

层级：文字独立盲审 → goal
- 达标标准：是否激发了具体场景画面或情绪共鸣，且未过早出现生硬逼单词？
- 雷区/例外：主副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CG2 · 目标受众 0.5 秒看到后是否会产生“这正是我想去的/想看的”代入感？

层级：文字独立盲审 → goal
- 达标标准：目标受众 0.5 秒看到后是否会产生“这正是我想去的/想看的”代入感？
- 雷区/例外：主标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CG3 · 是否给出明确判断、反差或打假视角，而非“先别急着/4步检查”式教材说教？

层级：文字独立盲审 → goal
- 达标标准：是否给出明确判断、反差或打假视角，而非“先别急着/4步检查”式教材说教？
- 雷区/例外：主副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CG4 · 副标题是否交代了真实实测/拆解的看点回报，而非给观众布置繁琐步骤作业？

层级：文字独立盲审 → goal
- 达标标准：副标题是否交代了真实实测/拆解的看点回报，而非给观众布置繁琐步骤作业？
- 雷区/例外：副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CG5 · 是否直指真实商业案例、客户场景或交付成品，且在事实卡中有原件支撑？

层级：文字独立盲审 → goal
- 达标标准：是否直指真实商业案例、客户场景或交付成品，且在事实卡中有原件支撑？
- 雷区/例外：主副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CG6 · 副标题是否精准补齐了品类/行业/商单背书等买方最关心的理解缺口？

层级：文字独立盲审 → goal
- 达标标准：副标题是否精准补齐了品类/行业/商单背书等买方最关心的理解缺口？
- 雷区/例外：副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CG7 · 是否清晰锚定了客户此刻的购买/选型决策痛点，避免泛泛而谈？

层级：文字独立盲审 → goal
- 达标标准：是否清晰锚定了客户此刻的购买/选型决策痛点，避免泛泛而谈？
- 雷区/例外：主标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CG8 · 主副标题承诺的转化结果是否严格控制在当前证据等级（L1–L5）允许范围内？

层级：文字独立盲审 → goal
- 达标标准：主副标题承诺的转化结果是否严格控制在当前证据等级（L1–L5）允许范围内？
- 雷区/例外：主张边界
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CF1 · 主副标题是否与主画面视觉证据形成互补（画面证明真实，标题负责定调）？

层级：文字独立盲审 → format
- 达标标准：主副标题是否与主画面视觉证据形成互补（画面证明真实，标题负责定调）？
- 雷区/例外：图文分工
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CF2 · 严禁拿“虚构小熊/小兔/模拟界面”冒充真实商业结果；若为示意是否已严格边界化？

层级：文字独立盲审 → format
- 达标标准：严禁拿“虚构小熊/小兔/模拟界面”冒充真实商业结果；若为示意是否已严格边界化？
- 雷区/例外：实证边界
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CF3 · 文字主视觉/清单/杂志类封面，每行字数是否精炼有力、无多余英文或空泛修饰词？

层级：文字独立盲审 → format
- 达标标准：文字主视觉/清单/杂志类封面，每行字数是否精炼有力、无多余英文或空泛修饰词？
- 雷区/例外：主副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CF4 · 副标题/角标是否提供了主标题之外的实质新增信息（对象/范围/证据/结果）？

层级：文字独立盲审 → format
- 达标标准：副标题/角标是否提供了主标题之外的实质新增信息（对象/范围/证据/结果）？
- 雷区/例外：副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CF5 · 对比/界面/多图类封面，主副标题是否一眼点明最核心的单一差异焦点？

层级：文字独立盲审 → format
- 达标标准：对比/界面/多图类封面，主副标题是否一眼点明最核心的单一差异焦点？
- 雷区/例外：主标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CF6 · 独立盲读复述的受众与回报，与本轮真实客户决策是否完全一致无跑偏？

层级：文字独立盲审 → format
- 达标标准：独立盲读复述的受众与回报，与本轮真实客户决策是否完全一致无跑偏？
- 雷区/例外：主副标题
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CF7 · 三版候选（A/B/C）之间是否为实质不同的点击动机，而非同一句话换词改写？

层级：文字独立盲审 → format
- 达标标准：三版候选（A/B/C）之间是否为实质不同的点击动机，而非同一句话换词改写？
- 雷区/例外：候选差异
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## CF8 · 所有数字、地名、产品名与案例承诺，在事实卡中均可逐字溯源无编造？

层级：文字独立盲审 → format
- 达标标准：所有数字、地名、产品名与案例承诺，在事实卡中均可逐字溯源无编造？
- 雷区/例外：事实核验
- 依据：kernel/judges/24_cover_jev_questions.json
- 优先级：

## VQ1 · 将成品封面缩小至 25% 手机信息流宽度时，主标题、副标题与核心主体是否仍一眼清晰可读？

层级：视觉独立盲审 → 视觉独立盲审
- 达标标准：将成品封面缩小至 25% 手机信息流宽度时，主标题、副标题与核心主体是否仍一眼清晰可读？
- 雷区/例外：
- 依据：kernel/judges/5_visual_jev_questions.json
- 优先级：

## VQ2 · 成品的配色角色、光影质感、构图重心与字体气质是否与参考图 Style DNA 高度同源？

层级：视觉独立盲审 → 视觉独立盲审
- 达标标准：成品的配色角色、光影质感、构图重心与字体气质是否与参考图 Style DNA 高度同源？
- 雷区/例外：
- 依据：kernel/judges/5_visual_jev_questions.json
- 优先级：

## VQ3 · 所有文字是否避开了人脸/核心产品细节，且完全落在目标平台安全区内（避开抖音右侧/底部、小红书底部、视频号双裁切外区）？

层级：视觉独立盲审 → 视觉独立盲审
- 达标标准：所有文字是否避开了人脸/核心产品细节，且完全落在目标平台安全区内（避开抖音右侧/底部、小红书底部、视频号双裁切外区）？
- 雷区/例外：
- 依据：kernel/judges/5_visual_jev_questions.json
- 优先级：

## VQ4 · 画面是否彻底排除了参考图里的第三方人物肖像、品牌 Logo、水印与原图专有文案？

层级：视觉独立盲审 → 视觉独立盲审
- 达标标准：画面是否彻底排除了参考图里的第三方人物肖像、品牌 Logo、水印与原图专有文案？
- 雷区/例外：
- 依据：kernel/judges/5_visual_jev_questions.json
- 优先级：

## VQ5 · 成品文字是否与 LOCKED_COPY 逐字一致无乱码/错字，且未将 AI 示意画面伪造为真实实拍或遗漏 2026 强制 AI 标识？

层级：视觉独立盲审 → 视觉独立盲审
- 达标标准：成品文字是否与 LOCKED_COPY 逐字一致无乱码/错字，且未将 AI 示意画面伪造为真实实拍或遗漏 2026 强制 AI 标识？
- 雷区/例外：
- 依据：kernel/judges/5_visual_jev_questions.json
- 优先级：

## SAFE-P-XHS · P-XHS · 3:4

层级：安全区 → 坐标规范
- 达标标准：{"canvas": "1080x1440", "aspect": "3:4", "safe_box": {"x": 0.06, "y": 0.06, "w": 0.88, "h": 0.78}, "avoid_zones": [{"name": "底部卡片角标与裁切避让", "y_start": 0.86, "y_end": 1.0}]}
- 雷区/例外：
- 依据：kernel/judges/safe_zones.json
- 优先级：

## SAFE-P-DY · P-DY · 9:16

层级：安全区 → 坐标规范
- 达标标准：{"canvas": "1080x1920", "aspect": "9:16", "safe_box": {"x": 0.06, "y": 0.12, "w": 0.72, "h": 0.62}, "avoid_zones": [{"name": "右侧点赞评论图标区", "x_start": 0.82, "x_end": 1.0}, {"name": "底部文案与组件栏", "y_start": 0.76, "y_end": 1.0}]}
- 雷区/例外：
- 依据：kernel/judges/safe_zones.json
- 优先级：

## SAFE-P-WX · P-WX · 16:9_AND_3:4

层级：安全区 → 坐标规范
- 达标标准：{"canvas": "1080x1440_or_1920x1080", "aspect": "16:9_AND_3:4", "safe_box": {"x": 0.22, "y": 0.2, "w": 0.56, "h": 0.6}, "avoid_zones": [{"name": "16:9分享与3:4主页外延裁切区", "note": "仅放纯背景氛围，禁放主标题与人脸"}]}
- 雷区/例外：
- 依据：kernel/judges/safe_zones.json
- 优先级：

## SAFE-P-XY · P-XY · 1:1

层级：安全区 → 坐标规范
- 达标标准：{"canvas": "1080x1080", "aspect": "1:1", "safe_box": {"x": 0.06, "y": 0.06, "w": 0.88, "h": 0.84}, "avoid_zones": [{"name": "左下价格角标区", "x_end": 0.35, "y_start": 0.86}]}
- 雷区/例外：
- 依据：kernel/judges/safe_zones.json
- 优先级：

## SAFE-P-TB · P-TB · 1:1_OR_3:4

层级：安全区 → 坐标规范
- 达标标准：{"canvas": "800x800_or_1080x1440", "aspect": "1:1_OR_3:4", "safe_box": {"x": 0.06, "y": 0.06, "w": 0.88, "h": 0.82}, "avoid_zones": [{"name": "平台活动底条区", "y_start": 0.85, "y_end": 1.0}]}
- 雷区/例外：
- 依据：kernel/judges/safe_zones.json
- 优先级：
