import { V1, V2, COMPOSITIONS, PLATFORM_RATIOS, findPlatform, findLayout, findStyle, validRoute, conflicts, textGate,
  judgePrompt, writerPrompt, certificateValid, zoneFor, createRecipe, defaultComposition, imageFromFile, mediaAt, paint,
  renderInstruction, id, clamp, textOf } from './cover-model.js';
import { createEditor } from './studio-editor.js';

const kb = window.COVER_KB;
const $ = id => document.getElementById(id);
const sections = ['plan', 'generate', 'edit'];
const routeFields = { track: 'selTrack', platform: 'selPlatform', goal: 'selGoal', layout: 'selLayout', evidence: 'selEvidence' };
const originals = 'https://wakazhangjiahuang.github.io/social-cover-private-kb/styles/images/';
const assetFromUrl = new URL(location.href).searchParams.get('asset');
const state = { screen: 'generate', library: 'styles', styles: ['ST-01','ST-02'], favorites: [], composition: '', layout: '',
  media: [], mediaId: '', results: [], active: '', lock: null, useLock: false, asset: null, dna: null };
const route = () => Object.fromEntries(Object.entries(routeFields).map(([name, field]) => [name, $(field).value]));
const workingLayout = () => state.useLock ? state.lock.route.layout : state.layout || route().layout;
const mode = () => $('selRenderMode').value === 'AUTO' ? findLayout(workingLayout()).default_track : $('selRenderMode').value;
const sourceRecipe = () => createRecipe({ copy: { main: '', sub: '' }, ratio: $('ratio').value, platform: $('b-platform').value,
  style: state.styles[0], layout: workingLayout(), composition: state.composition || defaultComposition(workingLayout()), media: state.media });
const canExportMimes = 'PNG、JPG、WebP';
let timer, materialPaint = 0, saveTimer, materialDrag, edit, savedDraft = { main: '', sub: '' };

function make(tag, text, classes) {
  const el = document.createElement(tag);
  if (classes) el.className = classes;
  if (text !== undefined) el.textContent = text;
  return el;
}
function button(text, fn, classes = 'quiet') {
  const btn = make('button', text, classes);
  btn.type = 'button';
  btn.addEventListener('click', fn);
  return btn;
}
function status(name, text, bad = false) {
  $(name).textContent = text;
  $(name).dataset.level = bad ? 'danger' : '';
}
function notify(text) {
  const element = $('status');
  element.textContent = text;
  element.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { element.hidden = true; }, 3900);
}
function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = make('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function downloadJSON(value, filename) {
  download(new Blob([JSON.stringify(value, null, 2) + '\n'], { type: 'application/json' }), filename);
}
async function readJSON(input, max = 250_000) {
  const file = input.files[0];
  input.value = '';
  if (!file) return null;
  if (file.size > max) throw Error('交接文件超过支持的大小。');
  return JSON.parse(await file.text());
}
function go(screen, { focus = true, updateUrl = true } = {}) {
  if (!sections.includes(screen)) return;
  state.screen = screen;
  sections.forEach(name => { $(`screen-${name}`).hidden = name !== screen; });
  document.querySelectorAll('.steps [data-go]').forEach(btn => {
    if (btn.dataset.go === screen) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
  if (updateUrl && location.hash !== `#${screen}`) history.replaceState(null, '', '#' + screen);
  if (focus) { $(`title-${screen}`).focus({ preventScroll: true }); scrollTo(0, 0); }
  if (screen === 'generate') refreshGeneration();
  if (screen === 'edit') edit.render();
  scheduleSave();
}

function openStorage() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('social-cover-v3-studio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('studio');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
const storage = openStorage().catch(() => null);
async function restore() {
  const db = await storage;
  if (!db) return null;
  return new Promise(resolve => {
    const request = db.transaction('studio').objectStore('studio').get('current');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    const db = await storage;
    if (!db) return;
    const tx = db.transaction('studio', 'readwrite');
    tx.objectStore('studio').put({ state, route: route(), savedDraft, inputs: Object.fromEntries(
      ['txtFact','chkMain','chkSub','reviewEvidence','p2Main','p2Sub','ratio','b-platform','p2Subject','selRenderMode','generation-count',
        ...['A','B','C'].flatMap(key => [`${key}-main`,`${key}-sub`,`${key}-reason`])].map(field => [field, $(field).value])) }, 'current');
    tx.onerror = () => notify('浏览器存储空间不足，可下载配方保留成果。');
  }, 180);
}

function populate(select, rows, formatter = row => row.name) {
  for (const row of rows) select.add(new Option(formatter(row), row.id));
}
function assignRoute(newRoute) {
  Object.entries(routeFields).forEach(([key, field]) => { $(field).value = newRoute[key]; });
}
function resetFact() {
  const track = kb.tracks[route().track];
  const { hot_keywords: terms = [], real_buyer_questions: questions = [] } = track.external_data;
  $('txtFact').value = `${track.fact_sheet.trim()}\n\n【外部热词与客户原问】\n热词：${terms.join('、')}\n原问：${questions.join(' / ')}`;
}
function refreshPlan() {
  const current = route();
  if (!validRoute(current)) return;
  $('plan-asset').textContent = state.asset || '';
  $('proof-chip').textContent = `${current.evidence} · ${findPlatform(current.platform).name}`;
  const flags = conflicts(current);
  status('conflictBox', flags.map(item => `${item.level === 'BLOCK' ? '拦截' : '留意'} · ${item.message}`).join('；'), flags.some(item => item.level === 'BLOCK'));
  $('export-lock').disabled = !state.lock;
  renderCandidates();
}
function clearReview() {
  $('confirmReview').checked = false;
  $('reviewEvidence').value = '';
  $('outJudgePrompt').textContent = '';
  status('hardGateResult', '');
  status('lockStatus', state.lock ? '本轮输入已改变，原确认凭证保留。新文案需重新确认。' : '');
}
function proposalRows() {
  return ['A','B','C'].map(key => ({ id: key, main: textOf($(`${key}-main`).value),
    sub: textOf($(`${key}-sub`).value), reason: textOf($(`${key}-reason`).value) })).filter(item => item.main);
}
function draftCopy() { return { main: textOf($('chkMain').value), sub: textOf($('chkSub').value) }; }
function setProposal(key, main = '', sub = '', reason = '') {
  $(`${key}-main`).value = main; $(`${key}-sub`).value = sub; $(`${key}-reason`).value = reason;
}
function renderCandidates() {
  const selected = draftCopy();
  const rows = proposalRows();
  $('candidate-list').replaceChildren(...rows.map(item => {
    const btn = button('', () => {
      $('chkMain').value = item.main; $('chkSub').value = item.sub;
      clearReview(); renderCandidates(); scheduleSave();
    }, 'candidate');
    const gate = textGate(item.main, item.sub, route());
    btn.setAttribute('aria-pressed', String(item.main === selected.main && item.sub === selected.sub));
    btn.append(make('span', `${item.id} · ${item.reason || '待填写点击理由'}`, 'mechanism'), make('b', item.main),
      make('small', item.sub || '无副标题'), make('small', gate.errors.length ? '门禁 · ' + gate.errors.join('；') : '文本硬门禁通过'));
    return btn;
  }));
}
function loadTitleExample(asset = 'GOLD-01') {
  const example = kb.corpus.golden.find(row => row.id === asset);
  if (!example) return;
  const diff = kb.corpus.editPairs.find(row => row.human_good_cover.includes(example.cover_main));
  state.asset = example.id;
  assignRoute({ track: example.track, platform: example.platform, goal: example.goal, layout: diff?.layout || 'L01', evidence: asset === 'GOLD-01' ? 'L5' : 'L3' });
  resetFact();
  setProposal('A', example.cover_main, example.cover_sub, '原始金标 · 结果反差');
  if (diff) {
    const [main, sub] = diff.ai_bad_cover.split('｜副标题：');
    setProposal('B', main.replace(/^主标题：/, ''), sub, '历史改标前原案 · 对照门禁');
  } else setProposal('B');
  setProposal('C');
  $('chkMain').value = example.cover_main; $('chkSub').value = example.cover_sub;
  clearReview(); refreshPlan();
  status('handoffStatus', `已载入 ${example.id} 的事实卡与历史候选。`);
  scheduleSave();
}
function gateCopy() {
  const current = route(), copy = draftCopy(), result = textGate(copy.main, copy.sub, current);
  const errors = [...conflicts(current).filter(item => item.level === 'BLOCK').map(item => item.message), ...result.errors];
  const rows = proposalRows().filter(item => !textGate(item.main, item.sub, current).errors.length);
  if (errors.length) {
    status('hardGateResult', errors.join('；'), true);
    $('outJudgePrompt').textContent = '';
    return false;
  }
  if (!rows.some(item => item.main === copy.main && item.sub === copy.sub)) rows.push({ id: '当前手动定稿', ...copy });
  status('hardGateResult', `硬门禁通过 · 主标 ${result.mainWidth} / 副标 ${result.subWidth} 视觉字宽 · 重复率 ${Math.round(result.overlap * 100)}%。${rows.length < 3 ? ` 当前仅 ${rows.length} 组达标，审读记录应注明候选缺口。` : ''}`);
  $('outJudgePrompt').textContent = judgePrompt(current, rows);
  return true;
}
function useCertificate(lock, move = true) {
  state.lock = lock;
  state.useLock = true;
  $('p2Main').value = lock.main;
  $('p2Sub').value = lock.sub;
  $('b-platform').value = lock.route.platform;
  const ratios = PLATFORM_RATIOS[lock.route.platform];
  if (ratios && !ratios.includes($('ratio').value)) $('ratio').value = ratios[0];
  status('approved-visual', `已载入 ${lock.asset_id || '本轮'} 确认凭证。`, false);
  refreshPlan();
  if (move) go('generate'); else refreshGeneration();
}
function draftMode(copy = savedDraft) {
  state.useLock = false;
  $('p2Main').value = copy.main;
  $('p2Sub').value = copy.sub;
  refreshGeneration(); scheduleSave();
}

const styles = () => state.dna ? [...kb.styles18.styles, { id: 'CUSTOM_REF', name: state.dna.style_name, mood: '本轮导入的参考风格 DNA' }] : kb.styles18.styles;
function styleUrl(item) { return item.slug ? originals + encodeURIComponent(item.slug) + '.jpg' : ''; }
function showStyle(item) {
  const src = styleUrl(item);
  $('style-detail-title').textContent = item.name;
  $('style-detail-use').textContent = [item.mood,item.color_role, ...(item.best_layouts || []).map(layout => findLayout(layout)?.name)].filter(Boolean).join(' · ');
  $('style-detail-image').hidden = !src;
  $('style-original').hidden = !src;
  if (src) { $('style-detail-image').src = src; $('style-original').href = src; }
  $('style-dialog').showModal();
}
function renderLibrary() {
  const filter = $('style-filter').value, query = textOf($('style-search').value).toLowerCase();
  const category = state.library;
  const all = category === 'structures' ? kb.layouts17.families : category === 'layouts' ? COMPOSITIONS : styles();
  const subset = category === 'favorites' ? all.filter(item => state.favorites.includes(item.id)) : all;
  const visible = subset.filter(item => (!filter || item.default_track === filter || category === 'layouts') &&
    `${item.name} ${item.id} ${item.mood || item.purpose || item.note || ''}`.toLowerCase().includes(query));
  $('style-count').textContent = `已选 ${state.styles.length}`;
  $('catalog-meta').textContent = `${visible.length} / ${subset.length} 项`;
  document.querySelectorAll('[data-library]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.library === category)));
  $('style-library').replaceChildren(...visible.map(item => {
    const styleTab = category === 'styles' || category === 'favorites';
    const src = styleTab ? styleUrl(item) : '';
    const selected = styleTab ? state.styles.includes(item.id) : category === 'structures' ? workingLayout() === item.id :
      (state.composition || defaultComposition(workingLayout())) === item.id;
    const card = button('', () => {
      if (styleTab) {
        state.styles = selected ? state.styles.filter(key => key !== item.id) : [...state.styles, item.id];
      } else if (category === 'structures') {
        if (state.useLock) { notify('信息结构随确认凭证锁定。可切回排版草稿试版。'); return; }
        state.layout = item.id;
      } else state.composition = item.id;
      refreshGeneration(); scheduleSave();
    }, 'style-card');
    card.setAttribute('aria-pressed', String(selected));
    if (src) {
      const index = kb.styles18.styles.findIndex(style => style.id === item.id);
      const img = make('span', undefined, 'style-atlas');
      img.setAttribute('aria-hidden', 'true');
      img.style.backgroundPosition = `${(index % 6) * 20}% ${Math.floor(index / 6) * 50}%`;
      card.append(img);
    } else {
      const thumb = make('span', undefined, 'layout-thumb');
      thumb.dataset.layout = category === 'structures' ? defaultComposition(item.id) : item.id;
      thumb.setAttribute('aria-hidden','true');
      thumb.append(make('i'),make('i'),make('i')); card.append(thumb);
    }
    card.append(make('strong', item.name), make('small', item.mood || item.note || item.purpose));
    const entry = make('div', undefined, 'style-entry'); entry.append(card);
    if (styleTab) {
      const actions = make('div', undefined, 'asset-actions');
      actions.append(button(src ? '看原件' : '查看 DNA', () => showStyle(item), 'link-btn'), button(state.favorites.includes(item.id) ? '已收藏' : '收藏', () => {
        state.favorites = state.favorites.includes(item.id) ? state.favorites.filter(id => id !== item.id) : [...state.favorites, item.id];
        renderLibrary(); scheduleSave();
      }, 'link-btn')); entry.append(actions);
    }
    return entry;
  }));
}
function drawMaterials() {
  const count = state.media.length, selected = state.media.find(item => item.id === state.mediaId) || state.media[0];
  $('source-empty').hidden = count > 0;
  $('b-media-canvas').hidden = !count;
  $('media-controls').hidden = !count;
  $('clear-source').hidden = !count;
  $('asset-name').textContent = selected ? selected.name : '尚未上传';
  $('image-dims').textContent = selected ? `${selected.width} × ${selected.height} · ${count} 张` : '';
  if (!count) { materialPaint++; return; }
  if (!materialDrag) {
    $('media-list').replaceChildren(...state.media.map(item => {
      const btn = button(item.name, () => { state.mediaId = item.id; drawMaterials(); scheduleSave(); });
      btn.setAttribute('aria-pressed', String(item.id === selected.id));
      return btn;
    }));
    $('media-scale').value = Math.round(selected.scale * 100);
  }
  const seq = ++materialPaint;
  paint($('b-media-canvas'), sourceRecipe(), { limit: 680, materials: true, isCurrent: () => seq === materialPaint }).catch(error => notify(error.message));
}
function renderResults() {
  $('batch-count').textContent = `${state.results.length} 张`;
  $('result-grid').replaceChildren(...state.results.map(recipe => {
    const media = make('canvas'); media.setAttribute('aria-hidden', 'true');
    const card = button('', () => { edit.select(recipe.id); go('edit'); });
    card.setAttribute('aria-label', `编辑 ${recipe.main.text} ${styles().find(item => item.id === recipe.style)?.name || '封面'}`);
    card.append(media, make('b', recipe.main.text), make('small', `${styles().find(item => item.id === recipe.style)?.name || '自定义风格'} · ${recipe.ratio}`));
    paint(media, recipe, { limit: 210 }).catch(() => {});
    const item = make('div', undefined, 'result-item'); item.append(card); return item;
  }));
}
function refreshGeneration() {
  const locked = state.useLock && state.lock;
  for (const field of ['p2Main','p2Sub']) $(field).readOnly = !!locked;
  $('b-platform').disabled = !!locked;
  $('approved-badge').textContent = locked ? 'LOCKED_COPY' : '排版草稿';
  const layout = findLayout(workingLayout());
  const safe = zoneFor($('b-platform').value, $('ratio').value);
  $('safe-note').textContent = `${layout.name} · ${mode() === V1 ? 'V1 垫图直出' : 'V2 无字底图＋压字'}。${safe ? '已匹配平台安全区。' : '当前比例没有已登记的平台安全区。'}`;
  $('generate-cover').textContent = locked ? (mode() === V1 ? '回填整图生成结果' : '对无字底图程序压字') : '生成排版草稿';
  $('dna-status').textContent = state.dna ? `已载入 ${state.dna.style_name} 的观察、推断和未知。` : '';
  $('outPhase2Prompt').hidden = true;
  renderLibrary(); drawMaterials(); renderResults();
}
async function addMedia(files) {
  if (state.media.length + files.length > 8) { notify('一次任务最多使用 8 张素材。'); return; }
  const loaded = await Promise.allSettled([...files].map(imageFromFile));
  const good = loaded.filter(result => result.status === 'fulfilled').map(result => result.value);
  if ([...state.media, ...good].reduce((bytes, item) => bytes + item.src.length, 0) > 40 * 1024 * 1024) {
    notify('当前素材合计过大，请移除部分图片后再添加。'); return;
  }
  state.media.push(...good);
  if (good.length) state.mediaId = good.at(-1).id;
  if (good.length < files.length) notify(`部分素材无法读取，请使用 15 MB 以内的 ${canExportMimes}。`);
  drawMaterials(); scheduleSave();
}
function createBatch() {
  const approved = state.useLock && state.lock;
  const copy = { main: textOf($('p2Main').value), sub: textOf($('p2Sub').value) };
  if (!copy.main) { status('batch-status', '请先填写主标题。', true); $('p2Main').focus(); return; }
  const ratio = $('ratio').value, platform = $('b-platform').value;
  const layout = workingLayout();
  const v1 = approved && mode() === V1;
  if (approved && !zoneFor(platform, ratio)) { status('batch-status', '当前平台与比例缺少可用安全区。', true); return; }
  if (v1 && (state.media.length !== 1 || state.media[0].width / state.media[0].height !== Number(ratio.split(':')[0]) / Number(ratio.split(':')[1]))) {
    status('batch-status', `V1 请回填一张 ${ratio} 的外部整图。`, true); return;
  }
  if (approved && !state.media.length) { status('batch-status', '请上传外部回填图或本轮已获准的无字底图。', true); return; }
  const selectedStyles = state.styles.length ? state.styles : ['ST-01'];
  const requested = $('generation-count').value ? Number($('generation-count').value) : selectedStyles.length;
  if (!Number.isInteger(requested) || requested < 1 || requested > 12) { status('batch-status','生成数量须为 1 至 12 的整数。',true); return; }
  const size = v1 ? 1 : requested;
  const recipes = Array.from({ length: size }, (_, index) => {
    const style = selectedStyles[index % selectedStyles.length];
    const variation = (COMPOSITIONS.findIndex(c => c.id === defaultComposition(layout)) + Math.floor(index / selectedStyles.length)) % COMPOSITIONS.length;
    const composition = state.composition || COMPOSITIONS[variation].id;
    const full = { x: 0, y: 0, w: 1, h: 1 };
    const media = v1 ? [{ ...state.media[0], frame: full, x: 0, y: 0, scale: 1 }] : approved ?
      state.media.map((item, index) => index === 0 ? { ...item, frame: full } : item) : state.media;
    return createRecipe({ copy, ratio, platform, style, layout, composition, media,
      lock: approved || null, kind: v1 ? 'v1' : approved ? 'v2' : 'local' });
  });
  state.results.unshift(...recipes);
  state.active = recipes[0].id;
  $('results-drawer').open = true;
  status('batch-status', `已生成 ${recipes.length} 张${v1 ? '外部整图结果，待核字' : approved ? '锁字排版结果，待视觉复核' : '本地草稿'}。`);
  renderResults(); scheduleSave();
}
let demoAsset;
async function readDemo() {
  if (!demoAsset) demoAsset = fetch('./sample.webp').then(async response => {
    if (!response.ok) throw Error('示例素材暂未加载。');
    return imageFromFile(new File([await response.blob()], '旧站排版示例.webp', { type:'image/webp' }));
  }).catch(error => { demoAsset = null; throw error; });
  return demoAsset;
}
const demoCopy = { main: '新品上架卡在哪？', sub: '用一件商品查缺项和审核人' };
function demoRecipes(image) {
  return ['ST-05','ST-11','ST-02'].map((style, index) => createRecipe({
    copy: demoCopy, ratio:'3:4', platform:'P-XHS', style, layout:'L05', composition:COMPOSITIONS[index].id,
    media:[{...image, fit:'contain'}], kind:'sample',
  }));
}
async function seedDemo() {
  const image = await readDemo();
  if (state.results.length) return;
  state.results = demoRecipes(image);
  state.active = state.results[0].id;
  if (state.screen === 'generate') renderResults();
  if (state.screen === 'edit') edit.render();
  scheduleSave();
}
async function loadDemo(editor = false) {
  try {
    const img = await readDemo();
    state.media = [img]; state.mediaId = img.id;
    state.layout = 'L05'; state.composition = '';
    $('b-platform').value = 'P-XHS'; $('ratio').value = '3:4'; $('selRenderMode').value = 'AUTO';
    savedDraft = { ...demoCopy };
    if (!state.results.some(recipe => recipe.kind === 'sample')) state.results.unshift(...demoRecipes(img));
    state.active = state.results.find(recipe => recipe.kind === 'sample').id;
    draftMode();
    $('results-drawer').open = true;
    status('batch-status','已载入 3 张可编辑示例。');
    if (editor) go('edit');
  } catch (error) { notify(error.message); }
}

function loadPlanFields() {
  populate($('selTrack'), Object.keys(kb.tracks).filter(key => !key.startsWith('_')).map(key => ({ id: key })), row =>
    kb.tracks[row.id].fact_sheet.split('\n')[0].replace(/^#\s*/, '').split(' · ')[0]);
  populate($('selPlatform'), kb.platforms8.platforms);
  populate($('b-platform'), kb.platforms8.platforms);
  populate($('selGoal'), kb.platforms8.goals);
  populate($('selLayout'), kb.layouts17.families, row => `${row.id} · ${row.name}`);
  for (const key of ['A','B','C']) {
    const item = make('details', undefined, 'proposal-edit'); item.append(make('summary', `标题方案 ${key}`));
    const fields = make('div', undefined, 'fields');
    for (const [name, label, max] of [['main','主标题',90],['sub','副标题',120],['reason','点击理由',140]]) {
      const input = make('input'); input.id = `${key}-${name}`; input.maxLength = max;
      const field = make('label',label, 'field' + (name === 'reason' ? ' full' : '')); field.append(input); fields.append(field);
      input.addEventListener('input', () => { clearReview(); renderCandidates(); scheduleSave(); });
    }
    item.append(fields); $('proposal-inputs').append(item);
  }
}

function bind() {
  document.querySelectorAll('[data-go]').forEach(btn => btn.onclick = () => go(btn.dataset.go));
  document.querySelectorAll('[data-close]').forEach(btn => btn.onclick = () => $(btn.dataset.close).close());
  document.querySelectorAll('[data-copy]').forEach(btn => btn.onclick = async () => {
    const output = $(btn.dataset.copy).textContent;
    if (!output) { notify('请先生成对应指令。'); return; }
    try { await navigator.clipboard.writeText(output); notify('已复制。'); }
    catch { $(btn.dataset.copy).hidden = false; notify('可选中指令并手动复制。'); }
  });
  $('downloads').onclick = () => $('download-dialog').showModal();
  $('load-example').onclick = () => loadTitleExample();
  $('buildWriter').onclick = () => {
    if (conflicts(route()).some(item => item.level === 'BLOCK')) { notify('请先处理路由拦截项。'); return; }
    $('outWriterPrompt').textContent = writerPrompt(route(), $('txtFact').value);
    $('writer-details').open = true;
  };
  $('exportSkillRequest').onclick = () => {
    const fact_card = $('txtFact').value;
    if (!fact_card.trim()) { notify('请先填写事实卡。'); return; }
    downloadJSON({ schema: 'social-cover-studio-v3/workbench-request', version: 1, asset_id: state.asset, route: route(), fact_card }, 'workbench-request.json');
  };
  $('importSkillResult').onchange = async event => {
    try {
      const r = await readJSON(event.target);
      if (!r) return;
      if (r.schema !== 'social-cover-studio-v3/skill-result' || r.version !== 1 || !validRoute(r.route) || typeof r.fact_card !== 'string' || r.fact_card.length > 24000 ||
          !['READY','BLOCKED_BY_CONFLICT'].includes(r.status) || (r.status === 'READY' && typeof r.rendered_phase1_writer_prompt !== 'string')) throw Error('请选择本项目 Skill 返回的版本 1 JSON。');
      if (r.asset_id) loadTitleExample(r.asset_id);
      state.asset = typeof r.asset_id === 'string' ? r.asset_id : null;
      assignRoute(r.route); $('txtFact').value = r.fact_card;
      clearReview(); refreshPlan();
      $('outWriterPrompt').textContent = r.rendered_phase1_writer_prompt || '';
      $('writer-details').open = r.status === 'READY';
      status('handoffStatus', r.status === 'READY' ? '已导入 Skill 编译结果' + (state.asset ? ` · ${state.asset}。` : '。') : '已导入冲突结果，按提示调整。');
      scheduleSave();
    } catch (error) { status('handoffStatus', error.message, true); }
  };
  for (const field of Object.values(routeFields)) $(field).onchange = () => {
    if (field === 'selTrack') { state.asset = null; resetFact(); }
    clearReview(); refreshPlan(); scheduleSave();
  };
  for (const field of ['txtFact','chkMain','chkSub']) $(field).oninput = () => { clearReview(); renderCandidates(); scheduleSave(); };
  $('reviewEvidence').oninput = scheduleSave;
  $('gate-copy').onclick = () => { if (gateCopy()) $('judge-details').open = true; };
  $('lock-title').onclick = () => {
    if (!gateCopy()) return;
    if (!textOf($('reviewEvidence').value) || !$('confirmReview').checked) {
      status('lockStatus','请记录独立审读依据并完成手动确认。',true); return;
    }
    const lock = { schema: 'social-cover-studio-v3/locked-copy', version: 1, id: id(), asset_id: state.asset, route: route(),
      ...draftCopy(), review: textOf($('reviewEvidence').value), confirmed_at: new Date().toISOString() };
    useCertificate(lock); status('lockStatus','主副标题已锁定。');
  };
  $('export-lock').onclick = () => { if (state.lock) downloadJSON(state.lock,'locked-copy.json'); };
  $('use-title-draft').onclick = () => { savedDraft = draftCopy(); $('b-platform').value = route().platform; state.layout = route().layout; draftMode(); go('generate'); };
  $('use-approved').onclick = () => {
    if (certificateValid(state.lock)) useCertificate(state.lock, false);
    else status('approved-visual', '可导入已获得的确认凭证，或在标题策划完成人审锁字。', true);
  };
  $('decision-b-import').onchange = async event => {
    try { const lock = await readJSON(event.target); if (!lock) return;
      if (!certificateValid(lock)) throw Error('确认凭证字段不完整，或文案未通过当前文本硬门禁。');
      useCertificate(lock, false); scheduleSave();
    } catch (error) { status('approved-visual', error.message, true); }
  };
  $('start-layout-draft').onclick = () => { status('approved-visual',''); draftMode(); };
  for (const field of ['p2Main','p2Sub']) $(field).oninput = () => { savedDraft = { main: $('p2Main').value, sub: $('p2Sub').value }; scheduleSave(); };
  for (const field of ['ratio','b-platform','selRenderMode']) $(field).onchange = () => { refreshGeneration(); scheduleSave(); };
  for (const field of ['p2Subject','generation-count']) $(field).oninput = scheduleSave;
  $('generate-cover').onclick = () => createBatch();
  $('load-cover-example').onclick = () => loadDemo();
  $('load-editor-sample').onclick = () => loadDemo(true);
  $('new-style').onclick = () => { $('dnaPrompt').textContent = kb.prompts.dnaExtractor; $('dna-dialog').showModal(); };
  $('import-dna').onchange = async event => {
    try {
      const dna = await readJSON(event.target);
      if (!dna) return;
      if (!textOf(dna.style_name) || !dna.observed || typeof dna.observed !== 'object' ||
          !['inferred','unknown','forbidden_copy_elements'].every(key => Array.isArray(dna[key]) && dna[key].every(x => typeof x === 'string'))) throw Error('DNA 需要样式名、观察、推断、未知与禁用资产字段。');
      state.dna = dna; state.styles = ['CUSTOM_REF']; state.library = 'styles';
      $('dna-dialog').close(); refreshGeneration(); scheduleSave();
    } catch (error) { notify(error.message); }
  };
  $('compile-prompt').onclick = () => {
    if (!state.useLock) { notify('编译正式出图指令前，请载入已确认文案。'); return; }
    try {
      const lock = state.lock, style = state.styles[0] || 'ST-01';
      const result = renderInstruction({ ...lock, style, ratio: $('ratio').value, mode: mode(), subject: $('p2Subject').value,
        dna: style === 'CUSTOM_REF' ? state.dna : null });
      $('outPhase2Prompt').textContent = result; $('outPhase2Prompt').hidden = false;
    } catch (error) { notify(error.message); }
  };
  document.querySelectorAll('[data-library]').forEach(btn => btn.onclick = () => { state.library = btn.dataset.library; $('style-filter').value = ''; renderLibrary(); });
  $('style-search').oninput = renderLibrary; $('style-filter').onchange = renderLibrary;
  for (const field of ['upload-b','upload-replace']) $(field).onchange = async event => { const files = [...event.target.files]; event.target.value = ''; await addMedia(files); };
  const drop = $('source-drop');
  drop.ondragover = event => { event.preventDefault(); drop.dataset.drag = 'true'; };
  drop.ondragleave = () => delete drop.dataset.drag;
  drop.ondrop = event => { event.preventDefault(); delete drop.dataset.drag; addMedia(event.dataTransfer.files); };
  $('clear-source').onclick = () => { state.media = state.media.filter(item => item.id !== state.mediaId); state.mediaId = state.media.at(-1)?.id || ''; drawMaterials(); scheduleSave(); };
  const moveLayer = delta => {
    const from = state.media.findIndex(item => item.id === state.mediaId), to = from + delta;
    if (from < 0 || to < 0 || to >= state.media.length) return;
    [state.media[from], state.media[to]] = [state.media[to], state.media[from]]; drawMaterials(); scheduleSave();
  };
  $('back-layer').onclick = () => moveLayer(-1); $('front-layer').onclick = () => moveLayer(1);
  $('media-scale').oninput = () => { const item = state.media.find(item => item.id === state.mediaId); if (item) { item.scale = Number($('media-scale').value) / 100; drawMaterials(); scheduleSave(); } };
  const canvas = $('b-media-canvas');
  canvas.onpointerdown = event => {
    const bounds = canvas.getBoundingClientRect();
    const found = mediaAt(sourceRecipe(), (event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
    if (!found) return;
    state.mediaId = found.id;
    const item = state.media.find(row => row.id === found.id);
    materialDrag = { bounds, item, x: item.x, y: item.y, cx: event.clientX, cy: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  };
  canvas.onpointermove = event => {
    if (!materialDrag) return;
    const d = materialDrag;
    d.item.x = clamp(d.x + (event.clientX - d.cx) / d.bounds.width, -.9,.9);
    d.item.y = clamp(d.y + (event.clientY - d.cy) / d.bounds.height, -.9,.9);
    drawMaterials();
  };
  canvas.onlostpointercapture = () => { materialDrag = null; drawMaterials(); scheduleSave(); };
}

loadPlanFields(); resetFact();
edit = createEditor({ state, $, make, button, readJSON, downloadJSON, download, scheduleSave, renderResults, notify, go });
bind();
const previous = await restore();
if (previous && !assetFromUrl) {
  Object.assign(state, previous.state);
  savedDraft = previous.savedDraft;
  if (validRoute(previous.route)) assignRoute(previous.route);
  Object.entries(previous.inputs).forEach(([field, value]) => { if ($(field)) $(field).value = value; });
}
if (assetFromUrl) loadTitleExample(assetFromUrl);
refreshPlan();
go(sections.includes(location.hash.slice(1)) ? location.hash.slice(1) : (assetFromUrl ? 'plan' : 'generate'), { focus: false, updateUrl: false });
if (!state.results.length && !assetFromUrl) seedDemo().catch(() => {});
window.addEventListener('hashchange', () => go(location.hash.slice(1) || 'generate', { updateUrl: false }));
