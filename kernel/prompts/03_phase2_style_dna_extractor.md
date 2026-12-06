# 阶段二｜参考图风格 DNA 只读拆解器（只提方法，严禁直接生成图片）

请逐张观察用户上传的封面参考图（垫图），输出结构化 `Style DNA JSON`。
必须严格区分 `OBSERVED`（画面直接可见）、`INFERRED`（推断意图）与 `UNKNOWN`（无法确认如真实 CTR/商用字体名），并把原图里的人物肖像、品牌 Logo、水印与原图专有文案全部列入 `forbidden_copy_elements` 黑名单，确保后续生图只学构图、色调、光影与字体气质，绝不侵权抄袭。

```json
{
  "style_name": "...",
  "observed": {
    "composition_grid": "...",
    "subject_position": "...",
    "title_zone": "...",
    "color_roles": {"bg": "...", "main_text": "...", "accent": "..."},
    "lighting_and_texture": "...",
    "typography_vibe": "..."
  },
  "inferred": ["..."],
  "unknown": ["真实点击率", "准确商用字体授权名"],
  "forbidden_copy_elements": ["原图人物面孔", "原图品牌Logo", "原图具体文案"]
}
```
