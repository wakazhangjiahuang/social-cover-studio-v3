import { COMPOSITIONS, OUTPUT_RATIOS, dimensions, findStyle, findLayout, findPlatform, zoneFor, certificateValid,
  paint, visualPrompt, loadImage, isLocalImage, lockedTextMatches, id, clamp } from './cover-model.js';

const kb = window.COVER_KB;
const allowedKind = ['sample','local','v1','v2'];
const colorOK = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const inRange = (value, low, high) => Number.isFinite(value) && value >= low && value <= high;
const layerOK = layer => layer && typeof layer.text === 'string' && layer.text.length <= 120 && colorOK(layer.color) &&
  inRange(layer.x,0,1) && inRange(layer.y,0,1) && inRange(layer.w,.15,1) && inRange(layer.size,.016,.15);
const labelOf = recipe => ({ v1:'V1 外部整图', v2:'V2 本地压字', sample:'可编辑示例',local:'排版草稿' })[recipe.kind];

function assertRecipe(recipe) {
  if (recipe?.schema !== 'social-cover-studio-v3/cover-recipe' || recipe.version !== 1 || !OUTPUT_RATIOS.includes(recipe.ratio) ||
      (!findPlatform(recipe.platform) && recipe.platform !== '') || !findLayout(recipe.layout) ||
      !COMPOSITIONS.some(item => item.id === recipe.composition) || !allowedKind.includes(recipe.kind) ||
      !layerOK(recipe.main) || !layerOK(recipe.sub) || !recipe.main.text.trim() || !colorOK(recipe.background) || !colorOK(recipe.accent) ||
      !Array.isArray(recipe.media) || recipe.media.length > 8 || !recipe.media.every(item => item && isLocalImage(item.src) &&
        typeof item.id === 'string' && typeof item.name === 'string' && item.name.length < 300 && inRange(item.x,-.9,.9) &&
        inRange(item.y,-.9,.9) && inRange(item.scale,.18,1.6) && item.frame && ['x','y','w','h'].every(key => inRange(item.frame[key],0,1)) &&
        item.frame.w > 0 && item.frame.h > 0)) throw Error('配方字段或素材格式有误。');
  const [w,h] = dimensions(recipe.ratio, recipe.platform);
  if (recipe.width !== w || recipe.height !== h) throw Error('配方输出尺寸与比例不符。');
  if (recipe.kind === 'v1' || recipe.kind === 'v2') {
    if (!certificateValid(recipe.lock) || recipe.lock.route.platform !== recipe.platform || recipe.lock.route.layout !== recipe.layout ||
        recipe.lock.main !== recipe.main.text || recipe.lock.sub !== recipe.sub.text || !zoneFor(recipe.platform, recipe.ratio) || !recipe.media.length) {
      throw Error('生产配方需包含与逐字文案、平台和结构匹配的确认凭证。');
    }
  }
  if (recipe.kind === 'v1') {
    const image = recipe.media[0];
    if (recipe.media.length !== 1 || image.x !== 0 || image.y !== 0 || image.scale !== 1 ||
        image.frame.x !== 0 || image.frame.y !== 0 || image.frame.w !== 1 || image.frame.h !== 1) throw Error('V1 需保留原比例完整回填图。');
  }
}

export function createEditor({ state, $, make, button, readJSON, downloadJSON, download, scheduleSave, renderResults, notify, go }) {
  const canvas = $('canvas-c');
  const history = new Map();
  let layer = 'main', mediaIndex = 0, showSafe = false, frame = 0, drag = null;
  const active = () => state.results.find(item => item.id === state.active);
  const getStack = () => history.get(state.active) || [];
  const setInspectorTitle = (container, text) => container.append(make('h3', text));

  function remember() {
    const stack = getStack(); stack.push(structuredClone(active()));
    if (stack.length > 20) stack.shift();
    history.set(state.active, stack); $('undo-edit').disabled = false;
  }
  function markEdited({ retainChecks = false } = {}) {
    const recipe = active(); recipe.edited = true;
    if (!retainChecks) recipe.checks = {};
    $('editor-origin').textContent = `${labelOf(recipe)} · 已精修`;
    scheduleSave(); draw();
  }
  function select(recipeId) { state.active = recipeId; mediaIndex = 0; if (state.screen === 'edit') render(); }

  function makeControl({ container, name, value, type = 'text', min, max, step, onChange, readonly = false }) {
    const label = make('label', name, 'field');
    const control = make('input');
    control.type = type; control.value = String(value); control.readOnly = readonly;
    if (type === 'range') { control.min = min; control.max = max; control.step = step; }
    if (type === 'text') control.maxLength = name === '文案' && layer === 'main' ? 90 : 120;
    if (readonly) control.setAttribute('aria-readonly','true');
    let changed = false;
    if (!readonly) control.oninput = () => {
      if (!changed) remember();
      changed = true;
      onChange(type === 'range' ? Number(control.value) : control.value);
      markEdited();
    };
    control.onchange = () => { if (changed) { renderList(); renderResults(); } changed = false; };
    label.append(control); container.append(label); return control;
  }
  function renderInspector() {
    const recipe = active();
    const root = $('inspector'); root.replaceChildren();
    document.querySelectorAll('[data-layer]').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.layer === layer)));
    if (layer === 'background') {
      setInspectorTitle(root,'背景');
      if (recipe.kind === 'v1') { root.append(make('p','整图回填时底色已合成。','help')); return; }
      makeControl({ container:root, name:'背景颜色', value:recipe.background, type:'color', onChange: value => { recipe.background = value; } });
      return;
    }
    if (layer === 'image') {
      setInspectorTitle(root,'图片');
      if (recipe.kind === 'v1') { root.append(make('p','整图回填保留原始构图。可在生成封面替换外部结果。','help')); return; }
      if (!recipe.media.length) { root.append(make('p','本张封面无图片素材。','help')); return; }
      const select = make('select'); select.setAttribute('aria-label','当前图片');
      recipe.media.forEach((img, index) => select.add(new Option(img.name, String(index))));
      select.value = String(mediaIndex);
      select.onchange = () => { mediaIndex = Number(select.value); renderInspector(); };
      root.append(select);
      const image = recipe.media[mediaIndex] || recipe.media[0];
      for (const [field, name, min, max] of [['x','水平移动',-90,90],['y','垂直移动',-90,90],['scale','图片缩放',18,160]]) {
        makeControl({ container:root,name,value:Math.round(image[field]*100),type:'range',min,max,step:1,onChange:value => { image[field] = value/100; } });
      }
      root.append(button('下载当前素材', () => {
        fetch(image.src).then(response => response.blob()).then(blob => download(blob, image.name)).catch(() => notify('无法下载素材。'));
      }));
      return;
    }
    const fieldName = layer === 'main' ? '主标题' : '副标题';
    const textLayer = recipe[layer];
    setInspectorTitle(root,fieldName);
    makeControl({ container:root, name:'文案', value:textLayer.text, readonly:!!recipe.lock, onChange:value => { textLayer.text = value; } });
    if (recipe.lock) root.append(make('p', recipe.kind === 'v1' ? '此处显示锁定原文，实际图中文字在视觉验收中核对。' : '文案已锁。位置、字号和颜色可独立调整。', 'help'));
    if (recipe.kind === 'v1') return;
    for (const [field, name, min, max, step] of [['x','水平位置',0,95,1],['y','垂直位置',0,95,1],['size','字号',1.6,15,.1],['w','文字区宽度',15,100,1]]) {
      makeControl({ container:root,name,value:Math.round(textLayer[field]*1000)/10,type:'range',min,max,step,onChange:value => { textLayer[field] = value/100; } });
    }
    makeControl({ container:root,name:'文字颜色',value:textLayer.color,type:'color',onChange:value => { textLayer.color = value; } });
  }
  function renderList() {
    const query = $('c-search').value.trim().toLowerCase();
    const filtered = state.results.filter(recipe => `${recipe.main.text} ${recipe.sub.text} ${recipe.id}`.toLowerCase().includes(query));
    $('filtered-count').textContent = `${filtered.length} / ${state.results.length}`;
    $('c-result-list').replaceChildren(...filtered.map(recipe => {
      const thumb = make('canvas'); thumb.setAttribute('aria-hidden','true');
      const info = make('span');
      info.append(make('b',recipe.main.text),make('small',`${labelOf(recipe)} · ${findStyle(recipe.style)?.name || '自定义'}`));
      const btn = button('', () => { select(recipe.id); scheduleSave(); }); btn.setAttribute('aria-pressed',String(recipe.id === state.active));
      btn.append(thumb,info); paint(thumb,recipe,{limit:84}).catch(() => {}); return btn;
    }));
  }
  function renderChecks() {
    const recipe = active();
    const root = $('visual-questions'); root.replaceChildren();
    $('outVisualJudge').textContent = visualPrompt(recipe);
    if (recipe.kind === 'v1') {
      root.append(make('p','在独立 OCR 工具核字后，逐字贴入实际读出的文案。','help'));
      for (const [key,name] of [['main','实图 OCR 主标'],['sub','实图 OCR 副标']]) {
        const label = make('label',name,'field'); const input = make('input');
        input.value = recipe.ocr[key]; input.maxLength = 120;
        input.oninput = () => { recipe.ocr[key] = input.value; scheduleSave(); draw(); };
        label.append(input); root.append(label);
      }
    }
    for (const question of kb.visualJev5.questions) {
      const label = make('label',undefined,'help');
      const check = make('input',undefined,'tick'); check.type = 'checkbox'; check.checked = recipe.checks[question.id] === true;
      check.dataset.visualCheck = question.id;
      check.onchange = () => { recipe.checks[question.id] = check.checked; scheduleSave(); draw(); };
      label.append(check,document.createTextNode(question.text)); root.append(label);
    }
  }
  function checksStatus(recipe, geometry) {
    const textMatch = recipe.lock ? (recipe.kind === 'v1'
      ? lockedTextMatches(recipe.lock.main, recipe.ocr.main) && lockedTextMatches(recipe.lock.sub, recipe.ocr.sub)
      : lockedTextMatches(recipe.lock.main, recipe.main.text) && lockedTextMatches(recipe.lock.sub, recipe.sub.text)) : null;
    const reviewed = kb.visualJev5.questions.every(q => recipe.checks[q.id] === true);
    const approved = !!(recipe.lock && geometry.zone && geometry.inside && geometry.visible && !geometry.overlap && textMatch && reviewed);
    return { textMatch, reviewed, approved };
  }
  function updateStatus(recipe, geometry) {
    const checks = checksStatus(recipe, geometry);
    const status = $('layout-check');
    const safe = recipe.kind === 'v1' ? '请检查图内文字位置' : !geometry.zone ? '暂无平台安全区' : geometry.inside ? '文字在安全区内' : '文字超出安全区';
    status.textContent = [safe, !geometry.visible ? '文案超出画布' : '', geometry.overlap ? '主副标重叠' : '',
      checks.textMatch === false ? '待核字或存在差异' : recipe.lock ? '锁字一致' : '排版草稿', checks.approved ? '复核完成' : '待视觉复核'].filter(Boolean).join(' · ');
    $('export-png').textContent = checks.approved ? '下载 PNG' : '下载草稿 PNG';
    const set = recipe.checks;
    document.querySelectorAll('[data-visual-check]').forEach(check => { check.checked = set[check.dataset.visualCheck] === true; });
  }
  function draw() {
    const recipe = active();
    if (!recipe || state.screen !== 'edit') return;
    const marker = ++frame;
    paint(canvas,recipe,{safe:showSafe,isCurrent:() => frame === marker && state.active === recipe.id})
      .then(result => { if (result) updateStatus(recipe,result); }).catch(error => notify(error.message));
  }
  function render() {
    if (!active() && state.results.length) state.active = state.results[0].id;
    const recipe = active();
    $('edit-empty').hidden = !!recipe;
    $('edit-workspace').hidden = !recipe;
    if (!recipe) return;
    mediaIndex = Math.min(mediaIndex,Math.max(0,recipe.media.length - 1));
    $('editor-origin').textContent = `${labelOf(recipe)}${recipe.edited ? ' · 已精修' : ''}`;
    $('spec-c').textContent = `${recipe.ratio} · ${recipe.width} × ${recipe.height}`;
    $('cover-version').textContent = recipe.id.slice(0,8).toUpperCase();
    $('undo-edit').disabled = !getStack().length;
    $('toggle-safe').setAttribute('aria-pressed',String(showSafe));
    renderList(); renderInspector(); renderChecks(); draw();
  }
  async function exportImage(qualityOnly) {
    const recipe = structuredClone(active());
    try {
      const output = make('canvas');
      const geometry = await paint(output,recipe);
      const report = checksStatus(recipe,geometry);
      if (qualityOnly) {
        downloadJSON({ schema:'social-cover-studio-v3/visual-checks', version:1, recipe_id:recipe.id,
          kind:recipe.kind, platform:recipe.platform, ratio:recipe.ratio, width:recipe.width, height:recipe.height,
          locked_copy:recipe.lock, ocr_record:recipe.kind === 'v1' ? recipe.ocr : null,
          layout_check:recipe.kind === 'v1' ? null : geometry, human_checks:recipe.checks, review_status:report },
        `cover-${recipe.id.slice(0,8)}-checks.json`);
        return;
      }
      const blob = await new Promise(resolve => output.toBlob(resolve,'image/png'));
      if (!blob) throw Error('PNG 导出失败。');
      download(blob, `cover-${recipe.id.slice(0,8)}${report.approved ? '' : '-draft'}.png`);
    } catch (error) { notify(error.message); }
  }
  for (const btn of document.querySelectorAll('[data-layer]')) btn.onclick = () => { layer = btn.dataset.layer; renderInspector(); };
  $('c-search').oninput = renderList;
  $('toggle-safe').onclick = () => {
    showSafe = !showSafe; $('toggle-safe').setAttribute('aria-pressed',String(showSafe)); draw();
  };
  $('undo-edit').onclick = () => {
    const previous = getStack().pop(); if (!previous) return;
    const index = state.results.findIndex(item => item.id === previous.id); state.results[index] = previous;
    render(); renderResults(); scheduleSave();
  };
  $('download-recipe').onclick = () => downloadJSON(active(),`cover-${state.active.slice(0,8)}-recipe.json`);
  $('export-png').onclick = () => exportImage(false);
  $('export-qa').onclick = () => exportImage(true);
  $('import-recipe').onchange = async event => {
    try {
      const recipe = await readJSON(event.target, 64 * 1024 * 1024); if (!recipe) return;
      assertRecipe(recipe);
      const images = await Promise.all(recipe.media.map(item => loadImage(item.src)));
      if (recipe.kind === 'v1' && images[0].naturalWidth / images[0].naturalHeight !== recipe.width / recipe.height) throw Error('V1 整图比例与配方不一致。');
      recipe.id = id(); recipe.checks = {}; recipe.ocr = { main:'',sub:'' };
      state.results.unshift(recipe); select(recipe.id); go('edit'); scheduleSave(); notify('已导入完整配方。');
    } catch (error) { notify(error.message); }
  };
  canvas.onpointerdown = event => {
    const recipe = active();
    if (recipe.kind === 'v1' || layer === 'background') return;
    const target = layer === 'image' ? recipe.media[mediaIndex] : recipe[layer];
    if (!target) return;
    drag = { target, kind:layer, x:target.x, y:target.y, cx:event.clientX, cy:event.clientY, bounds:canvas.getBoundingClientRect() };
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = event => {
    if (!drag) return;
    const d = drag, min = d.kind === 'image' ? -.9 : 0, max = d.kind === 'image' ? .9 : .95;
    if (!d.changed) remember();
    d.changed = true;
    d.target.x = clamp(d.x + (event.clientX - d.cx)/d.bounds.width,min,max);
    d.target.y = clamp(d.y + (event.clientY - d.cy)/d.bounds.height,min,max);
    markEdited();
  };
  canvas.onlostpointercapture = () => { if (drag?.changed) { renderInspector(); renderList(); renderResults(); } drag = null; };
  return { select, render };
}
