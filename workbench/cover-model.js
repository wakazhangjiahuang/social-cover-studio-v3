const kb = window.COVER_KB;
export const V1 = 'V1_GPT_DIRECT_REF';
export const V2 = 'V2_BLANK_BG_OVERLAY';
export const PLATFORM_RATIOS = {
  'P-XHS': ['3:4'], 'P-DY': ['9:16'], 'P-WX': ['3:4', '16:9'], 'P-XY': ['1:1'], 'P-TB': ['1:1', '3:4'],
};
export const OUTPUT_RATIOS = ['3:4', '4:5', '1:1', '9:16', '16:9'];
export const COMPOSITIONS = [
  { id: 'top', name: '上方标题', note: '上方标题区，素材向下展开' },
  { id: 'left', name: '左文右图', note: '左侧文字区，素材偏右裁切' },
  { id: 'bottom', name: '下方标题', note: '下方标题区，素材向上展开' },
];
export const findPlatform = id => kb.platforms8.platforms.find(item => item.id === id);
export const findGoal = id => kb.platforms8.goals.find(item => item.id === id);
export const findLayout = id => kb.layouts17.families.find(item => item.id === id);
export const findStyle = id => kb.styles18.styles.find(item => item.id === id);
export const id = () => crypto.randomUUID();
export const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
export const fillTemplate = (template, data) => template.replace(/\{\{(\w+)\}\}/g, (token, key) => data[key] ?? token);
export const textOf = value => typeof value === 'string' ? value.trim() : '';
export const lockedTextMatches = (expected, actual) => expected === actual;

export function validRoute(route) {
  return !!(route && Object.hasOwn(kb.tracks, route.track) && !route.track.startsWith('_') &&
    findPlatform(route.platform) && findGoal(route.goal) && findLayout(route.layout) && /^L[1-5]$/.test(route.evidence));
}

export function conflicts(route) {
  return kb.platforms8.conflict_rules.filter(rule => Object.entries(rule.when).every(([field, expected]) =>
    field.endsWith('_in') ? expected.includes(route[field.slice(0, -3)]) : expected === route[field]));
}

function visualWidth(value) {
  return [...value].reduce((width, char) => width + (char.codePointAt(0) < 128 ? 0.5 : 1), 0);
}

export function textGate(main, sub, route) {
  const limits = kb.hardGate;
  const combined = `${main} ${sub}`;
  const errors = [];
  if (!main.trim()) errors.push('主标题为空');
  if (combined.includes(limits.need_marker)) errors.push('仍有待核证据');
  errors.push(...limits.banned_ai_tells.filter(term => combined.includes(term)).map(term => `AI 味禁词「${term}」`));
  errors.push(...limits.banned_direct_contact.filter(term => combined.includes(term)).map(term => `站外硬导流「${term}」`));
  if (limits.fake_demo_as_selling_point_patterns.some(pattern => new RegExp(pattern).test(combined))) errors.push('虚构或模拟案例充当卖点');
  if (limits.textbook_or_homework_patterns.some(pattern => new RegExp(pattern).test(combined))) errors.push('命中教材腔或作业型表达');
  const mainWidth = visualWidth(main), subWidth = visualWidth(sub);
  if (findPlatform(route.platform)?.budget_type === 'CONTENT_ABC') {
    if (mainWidth > limits.max_cover_main_visual_cjk) errors.push(`主标题视觉字宽 ${mainWidth} > ${limits.max_cover_main_visual_cjk}`);
    if (subWidth > limits.max_cover_sub_visual_cjk) errors.push(`副标题视觉字宽 ${subWidth} > ${limits.max_cover_sub_visual_cjk}`);
  }
  const distinct = value => new Set(value.match(/[\u4e00-\u9fffA-Za-z0-9]/g) || []);
  const a = distinct(main), b = distinct(sub);
  const overlap = [...a].filter(value => b.has(value)).length / (new Set([...a, ...b]).size || 1);
  if (overlap > limits.max_subtitle_overlap_ratio) errors.push(`主副标题重复率 ${Math.round(overlap * 100)}%`);
  errors.push(...(limits.evidence_overclaim_rules[route.evidence] || []).filter(term => combined.includes(term)).map(term => `证据越级「${term}」`));
  return { errors, mainWidth, subWidth, overlap };
}

export function writerPrompt(route, factCard) {
  const platform = findPlatform(route.platform), goal = findGoal(route.goal), layout = findLayout(route.layout);
  const hooks = kb.coverMenu.headline_hooks.filter(item => item.goals.includes(route.goal)).slice(0, 3);
  const score = row => Number(row.track === route.track) * 3 + Number(row.goal === route.goal) * 2 +
    Number(row.platform === route.platform) + Number(row.layout === route.layout);
  const diffs = [...kb.corpus.editPairs].sort((a, b) => score(b) - score(a)).slice(0, 2);
  return fillTemplate(kb.prompts.writer, {
    track: route.track, platform: platform.name, ratio: platform.ratio, goal: goal.name, layout: `${layout.id} ${layout.name}`,
    evidence_level: route.evidence, fact_card: factCard,
    template_and_hooks: [platform.guide, goal.slot, layout.purpose, ...hooks.map(item => `${item.name} · ${item.example}`),
      ...kb.coverMenu.cover_title_v4_principles.slice(0, 4)].join('\n'),
    edit_pairs: diffs.map(row => `[${row.id}]\n原案：${row.ai_bad_cover}\n改稿：${row.human_good_cover}\n改因：${row.delta_reason}`).join('\n\n'),
  });
}

export function judgePrompt(route, proposals) {
  const platform = findPlatform(route.platform), goal = findGoal(route.goal), layout = findLayout(route.layout);
  const questions = [...platform.q_ids, ...goal.q_ids, ...layout.q_ids];
  return fillTemplate(kb.prompts.blindJudge, {
    platform: platform.name, goal: goal.name, layout: `${layout.id} ${layout.name}`, evidence_level: route.evidence,
    dynamic_6_questions: questions.map((qid, index) => `${index + 1}. [${qid}] ${kb.jev24.questions[qid].text}`).join('\n'),
  }) + '\n\n## 通过文本硬门禁的候选\n' + proposals.map(item => `${item.id}｜${item.main}\n${item.sub}`).join('\n\n');
}

export function certificateValid(lock) {
  return !!(lock?.schema === 'social-cover-studio-v3/locked-copy' && lock.version === 1 &&
    typeof lock.id === 'string' && typeof lock.main === 'string' && typeof lock.sub === 'string' &&
    lock.main.length <= 90 && lock.sub.length <= 120 && textOf(lock.review) && validRoute(lock.route) &&
    !conflicts(lock.route).some(rule => rule.level === 'BLOCK') && !textGate(lock.main, lock.sub, lock.route).errors.length);
}

export function dimensions(ratio, platform) {
  const pair = { '3:4': [1080, 1440], '4:5': [1080, 1350], '1:1': [1080, 1080], '9:16': [1080, 1920], '16:9': [1920, 1080] };
  return platform === 'P-TB' && ratio === '1:1' ? [800, 800] : pair[ratio];
}

export function zoneFor(platform, ratio) {
  return PLATFORM_RATIOS[platform]?.includes(ratio) ? kb.safeZones.platforms[platform] : null;
}
const fallbackZone = { x: .07, y: .07, w: .86, h: .86 };
const palettes = [
  ['#f0e6d7','#27221a','#b65c37'], ['#eee5d7','#392b21','#8c6548'], ['#132438','#e7f8ff','#57c6bd'],
  ['#eff1f6','#242d4b','#315da9'], ['#f5ead9','#544137','#b26b48'], ['#e4e9dc','#303a2c','#607658'],
  ['#f4eddf','#202228','#aa4428'], ['#16212a','#f1f56a','#e5815e'], ['#e6ece6','#243a31','#4a6f5b'],
  ['#faeafa','#4d2744','#a94774'], ['#edf1f7','#253a56','#2c63ac'], ['#f0e8e0','#302a36','#9a6576'],
  ['#ebe7f5','#291d47','#714ca6'], ['#faf0df','#542e39','#b4455e'], ['#e6eceb','#2a3b42','#336878'],
  ['#f0edf9','#312a54','#6e57ae'], ['#eeeef4','#25263a','#485f9c'], ['#fbefcf','#492c49','#ae4c80'],
];

export function defaultComposition(layout) {
  if (['L06','L09','L10','L11'].includes(layout)) return 'left';
  return ['L01','L07','L14'].includes(layout) ? 'bottom' : 'top';
}

export function createRecipe({ copy, ratio, platform, style, layout, composition, media, lock, kind = 'local' }) {
  const [width, height] = dimensions(ratio, platform);
  const zone = zoneFor(platform, ratio)?.safe_box || fallbackZone;
  const paletteIndex = Math.max(0, kb.styles18.styles.findIndex(item => item.id === style));
  const [background, fg, accent] = palettes[paletteIndex];
  const crop = composition === 'left' ? { x: .50, y: .07, w: .44, h: .86 } : composition === 'bottom' ?
    { x: .075, y: .06, w: .85, h: .53 } : { x: .075, y: .40, w: .85, h: .53 };
  const titleFloor = Math.min(zone.y + zone.h - .22, .64);
  const y = composition === 'bottom' ? titleFloor : zone.y + .035;
  const x = zone.x + .025;
  const w = composition === 'left' ? Math.min(zone.w - .05, .39) : zone.w - .05;
  const portrait = width < height;
  const renderWidth = composition === 'left' ? .064 : portrait ? .073 : .055;
  return { schema: 'social-cover-studio-v3/cover-recipe', version: 1, id: id(), width, height, platform, ratio, style,
    layout, composition, kind, lock: lock || null, background, accent,
    main: { text: copy.main, x, y, w, size: renderWidth, color: fg },
    sub: { text: copy.sub, x, y: y + (composition === 'left' ? .16 : .12), w, size: renderWidth * .50, color: fg },
    media: media.map(item => ({ ...item, frame: item.frame || crop })), checks: {}, ocr: { main: '', sub: '' } };
}

const cache = new Map();
export function loadImage(src) {
  if (!cache.has(src)) {
    const loading = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(Error('图片无法解码'));
      image.src = src;
    });
    cache.set(src, loading);
    loading.catch(() => cache.delete(src));
    if (cache.size > 40) cache.delete(cache.keys().next().value);
  }
  return cache.get(src);
}

export function isLocalImage(src) {
  return typeof src === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(src);
}

export async function imageFromFile(file) {
  if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 15 * 1024 * 1024) {
    throw Error('请选择 15 MB 以内的 PNG、JPG 或 WebP 图片。');
  }
  const src = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(Error('素材读取失败'));
    reader.readAsDataURL(file);
  });
  const img = await loadImage(src);
  return { id: id(), src, name: file.name, width: img.naturalWidth, height: img.naturalHeight, x: 0, y: 0, scale: 1 };
}

function wrap(ctx, value, maxWidth) {
  if (!value) return [];
  const segments = value.match(/[!-~]+|[^\x21-\x7e]/gu) || [];
  const lines = [];
  let line = '';
  for (const segment of segments) {
    const units = ctx.measureText(segment).width > maxWidth ? [...segment] : [segment];
    for (const token of units) {
      if (token === '\n' || line && ctx.measureText(line + token).width > maxWidth) {
        lines.push(line.trimEnd());
        line = '';
      }
      if (token !== '\n') line += line ? token : token.trimStart();
    }
  }
  if (line) lines.push(line.trimEnd());
  return lines;
}

function placeText(ctx, layer, w, h, weight, draw) {
  const size = Math.round(layer.size * w);
  ctx.font = `${weight} ${size}px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = layer.color;
  const lines = wrap(ctx, layer.text, layer.w * w);
  const step = Math.round(size * 1.22);
  const x = layer.x * w, y = layer.y * h;
  let bounds = null;
  for (const [index, line] of lines.entries()) {
    const baseline = y + index * step + size;
    const m = ctx.measureText(line);
    const box = { x: x - m.actualBoundingBoxLeft, y: baseline - m.actualBoundingBoxAscent,
      r: x + m.actualBoundingBoxRight, b: baseline + m.actualBoundingBoxDescent };
    bounds = bounds ? { x: Math.min(bounds.x, box.x), y: Math.min(bounds.y, box.y), r: Math.max(bounds.r, box.r), b: Math.max(bounds.b, box.b) } : box;
    if (draw) ctx.fillText(line, x, baseline);
  }
  return bounds;
}

function imageRect(item) {
  const frame = item.frame || fallbackZone;
  return { x: frame.x + item.x + frame.w * (1 - item.scale) / 2, y: frame.y + item.y + frame.h * (1 - item.scale) / 2,
    w: frame.w * item.scale, h: frame.h * item.scale };
}

function paintMedia(ctx, item, img, w, h) {
  const box = imageRect(item);
  const x = box.x * w, y = box.y * h, width = box.w * w, height = box.h * h;
  if (item.fit === 'contain') {
    const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight);
    const iw = img.naturalWidth * scale, ih = img.naturalHeight * scale;
    ctx.drawImage(img, x + (width - iw) / 2, y + (height - ih) / 2, iw, ih);
    return;
  }
  const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
  const sw = width / scale, sh = height / scale;
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, width, height);
}

export function mediaAt(recipe, x, y) {
  return [...recipe.media].reverse().find(item => {
    const box = imageRect(item);
    return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
  });
}

export async function paint(canvas, recipe, { limit = Infinity, safe = false, materials = false, isCurrent = () => true } = {}) {
  const images = await Promise.all(recipe.media.map(item => loadImage(item.src)));
  if (!isCurrent()) return null;
  const scale = Math.min(1, limit / Math.max(recipe.width, recipe.height));
  const w = canvas.width = Math.round(recipe.width * scale), h = canvas.height = Math.round(recipe.height * scale);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = recipe.background;
  ctx.fillRect(0, 0, w, h);
  recipe.media.forEach((item, index) => paintMedia(ctx, item, images[index], w, h));
  const zone = zoneFor(recipe.platform, recipe.ratio)?.safe_box;
  let main = null, sub = null;
  if (!materials && recipe.kind !== 'v1') {
    main = placeText(ctx, recipe.main, w, h, 800, true);
    sub = placeText(ctx, recipe.sub, w, h, 600, true);
  }
  if (safe && zone) {
    ctx.fillStyle = '#0b318e28';
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.rect(zone.x * w, zone.y * h, zone.w * w, zone.h * h);
    ctx.fill('evenodd');
    ctx.strokeStyle = '#175ac9';
    ctx.lineWidth = Math.max(1, w / 250);
    ctx.setLineDash([w / 90, w / 150]);
    ctx.strokeRect(zone.x * w, zone.y * h, zone.w * w, zone.h * h);
  }
  const inside = (box, z) => !box || (box.x >= z.x * w && box.y >= z.y * h && box.r <= (z.x + z.w) * w && box.b <= (z.y + z.h) * h);
  const overlap = !!(main && sub && main.x < sub.r && main.r > sub.x && main.y < sub.b && main.b > sub.y);
  return { zone: !!zone, inside: zone ? inside(main, zone) && inside(sub, zone) : null,
    visible: inside(main, { x: 0, y: 0, w: 1, h: 1 }) && inside(sub, { x: 0, y: 0, w: 1, h: 1 }), overlap };
}

export function visualPrompt(recipe) {
  const safe = zoneFor(recipe.platform, recipe.ratio);
  return fillTemplate(kb.prompts.visualJudge, { platform: findPlatform(recipe.platform)?.name || '未指定', ratio: recipe.ratio,
    safe_box: safe ? JSON.stringify(safe.safe_box) : '未登记', locked_main: recipe.main.text, locked_sub: recipe.sub.text });
}

export function renderInstruction({ route, ratio, mode, style, main, sub, subject, dna }) {
  const zone = zoneFor(route.platform, ratio);
  if (!zone) throw Error('当前平台与比例无可用安全区。');
  const [width, height] = dimensions(ratio, route.platform);
  const reference = findStyle(style);
  const lines = [mode === V1 ? '【V1 · GPT 垫图直出】' : '【V2 · GPT 无字底图＋工作台程序压字】',
    `${findPlatform(route.platform).name}｜${ratio}｜${width} × ${height}`,
    `信息结构 ${findLayout(route.layout).name}｜安全框 ${JSON.stringify(zone.safe_box)}`,
    `避让区 ${zone.avoid_zones.map(row => row.name).join('、')}`,
    `主视觉 ${subject || '采用已获准的本轮素材，保留核心主体辨识度'}`,
    `风格 ${reference ? `${reference.id} ${reference.name}。${reference.mood}。${reference.color_role}` : dna.style_name}`];
  if (dna) lines.push(`可见特征 ${JSON.stringify(dna.observed)}`, `推断 ${dna.inferred.join('、')}`, `未知 ${dna.unknown.join('、')}`);
  lines.push(`禁用资产 ${['参考图原有肖像、品牌 Logo、水印及专有文案', ...(dna?.forbidden_copy_elements || [])].join('；')}`);
  if (mode === V1) lines.push(`按 LOCKED_COPY 逐字写入主标「${main}」与副标「${sub}」。回填整图后须核对实际图中文字。`);
  else lines.push('仅输出无字底图。不要生成汉字、字母、数字、Logo 或水印。安全框内留出高对比排版空间。',
    `后期压字契约（仅供工作台）：主标「${main}」｜副标「${sub}」`);
  return lines.join('\n');
}
