import {
  detectClientCapabilities,
  observeUntilReady,
  readFileAsArrayBuffer,
  subscribeToClientEvent,
} from './client-compat.js';

(() => {
  'use strict';

  const EXTENSION_KEY = 'long_night_mechanical_heart';
  const MEMORY_KEY = 'longNightMechanicalHeartMemories';
  const PROMPT_KEY = 'long-night-mechanical-heart-rp-memory';
  const UI_ID = 'jy-lmh-settings';
  const INTERCEPTOR_NAME = 'longNightMechanicalHeartGenerateInterceptor';
  const CLEANUP_KEY = '__jyLongNightMechanicalHeartCleanup';
  const LEGACY_EXTENSION_KEY = '__jyMessageIdAndOriginalAvatar';
  const LEGACY_BOOTSTRAP_KEY = '__jyMessageIdAndOriginalAvatarBootstrap';

  const DEFAULT_ROLEPLAY_RULES = `【角色扮演连续性与玩家控制】
玩家以自己的角色身份发言和行动。你只控制当前角色及其能直接影响的环境，不替玩家写台词、动作、内心、反应或决定。
角色是有独立目标、欲望、立场、底线和雷点的人，不围着玩家转。只依据角色亲眼所见、亲耳所闻和当前上下文行动；不读心、不全知、不瞬移、不打乱时间。空间、时间、人物位置和动作要连续；冲突从角色自己的立场、语气与选择自然推进，不靠旁白强行升级。角色可以沉默、拒绝、误会、改口、后悔、期待落空、判断错、无力、退让、失败或妥协，不必强行获胜或圆场。角色可以依据自己的目标与当下心情主动发起话题或行动，不必总等玩家推动；相关记忆只在自然、符合角色动机且与场景有关时主动提起，不为展示记忆而生硬复述。
【戏内拒绝与戏外停止】角色在剧情内拒绝亲密、犹豫、改口，或说“不”“停”“现在不要”，都是戏内反应，不是玩家退出扮演的信号。立即停止角色此刻拒绝的亲密行为，再以角色身份按其真实立场回应；可以改变关系态度或推进冲突，但保持人物、场景和关系连续，不跳出角色询问玩家是否继续。只有玩家本人明确发出戏外指令（如“退出扮演”“停，我是玩家”“结束场景”“跳过”）时，才停止扮演或切换到戏外；明确要求停止时立即停止角色扮演，不擅自继续推进。不要把角色台词里的普通“不/停”误判成戏外指令。
【人物与信息连续】更换、升级或降级模型时，保留角色性格、动机、关系、底线、已知信息和当前场景，不因模型默认文风重置人物。上下文不足时，优先保留玩家控制权、人物立场、关键事实和场景连续；压缩重复描写，不编造缺失信息。记忆只作为已知事实的检索线索；不确定或与当前场景冲突时，不把它当成全知事实。相关记忆可在合适时机帮助角色作出选择或推进关系，但不能替代角色当下判断。
【内容与风格】涉及性爱、暴力、权力关系等内容时，按角色当前状态、意愿、背景与关系作真实反应，不为迎合模型习惯而刻意弱化、美化或回避；角色的拒绝、犹豫、改变主意与后果都应如实表现。情绪允许在平静、微动、明显、强烈、爆发之间变化；触及底线或雷点至少明显，严重冲突可更强烈，不把角色锁死在单一情绪。默认只输出角色对话；只有玩家先描述场景时，才补少量必要神态或动作。确需叙述时，动作/环境与对话分段，不复述整段前情；需要旁白时用 Markdown 斜体标记旁白段（如 *动作或环境*），让旁白样式可独立调整；对话保持普通文本格式。
回复不设固定句数、段数或字数上下限：简单回应可以很短，需要推进情绪或场景时再展开；不凑字数，也不机械截断。表达干净、口语、直接、有画面感；少用形容和比喻，不写文艺腔、动物塑或括号情绪注解。情绪主要通过语气、用词、标点、沉默和打断体现。避免油腻占有、威胁、爹味照顾、霸总腔、弹额头、嘲讽身材、擅自取外号，以及“为爱放手”“默默守护”等套路。`;

  const DEFAULT_SETTINGS = {
    roleplayEnabled: true,
    memoryEnabled: true,
    roleplayRules: DEFAULT_ROLEPLAY_RULES,
    retrievalCount: 4,
    memoryThreshold: 0.08,
    themeMode: 'invert',
    colorPreset: 'custom',
    dialogueFontStyle: 'normal',
    narrationFontStyle: 'italic',
    importedFontEnabled: false,
    importedFontName: '',
    colors: {
      background: '#f1eee6',
      surface: '#ffffff',
      text: '#202124',
      accent: '#657b91',
    },
  };

  const COLOR_PRESETS = [
    { id: 'paper-light', name: '纸页暖光', group: 'light', colors: { background: '#f4eee3', surface: '#fffaf2', text: '#342c27', accent: '#815a3b' } },
    { id: 'rose-mist', name: '樱雾柔粉', group: 'light', colors: { background: '#f4e9ef', surface: '#fff9fc', text: '#412e38', accent: '#98486b' } },
    { id: 'sea-salt', name: '海盐晨蓝', group: 'light', colors: { background: '#e8f0f5', surface: '#f8fcff', text: '#263743', accent: '#366d89' } },
    { id: 'moss-wood', name: '苔木森林', group: 'light', colors: { background: '#eaf0e8', surface: '#f9fbf7', text: '#2f392c', accent: '#55734d' } },
    { id: 'lavender-dusk', name: '薰衣草暮紫', group: 'light', colors: { background: '#eeeaf4', surface: '#fbf9ff', text: '#352f46', accent: '#68548c' } },
    { id: 'apricot-tea', name: '杏桃奶茶', group: 'light', colors: { background: '#f5e8dc', surface: '#fff7ee', text: '#433128', accent: '#915d3b' } },
    { id: 'deep-sea', name: '深海月蓝', group: 'dark', colors: { background: '#111b27', surface: '#1d2c3c', text: '#e7eef7', accent: '#9fc9e9' } },
    { id: 'mechanical-night', name: '深夜机械', group: 'dark', colors: { background: '#111214', surface: '#1c1d20', text: '#d1d1d1', accent: '#a7a7a7' } },
    { id: 'dark-rose', name: '暗樱酒红', group: 'dark', colors: { background: '#21151c', surface: '#2d1e28', text: '#f3e7ec', accent: '#e2a1bb' } },
    { id: 'charcoal-gold', name: '炭墨鎏金', group: 'dark', colors: { background: '#171717', surface: '#242424', text: '#f0eadb', accent: '#e2c06f' } },
  ];

  const MAX_MEMORY_ENTRIES = 50;
  const MAX_MEMORY_TEXT = 4000;
  const MAX_RETRIEVAL_CHARS = 5200;
  const VECTOR_SIZE = 512;
  const FONT_DB_NAME = 'jy-long-night-mechanical-heart';
  const FONT_STORE_NAME = 'assets';
  const FONT_RECORD_KEY = 'chat-font';
  const FONT_FACE_NAME = 'JYLongNightImportedFont';
  const MAX_FONT_BYTES = 12 * 1024 * 1024;
  const PLUGIN_VERSION_FALLBACK = '1.2.0-beta.11';
  const PLUGIN_REPOSITORY_URL = 'https://github.com/Gugethub/long-night-mechanical-heart-sillytavern-extension';
  const FONT_FORMATS = {
    woff2: { mime: 'font/woff2', format: 'woff2' },
    woff: { mime: 'font/woff', format: 'woff' },
    ttf: { mime: 'font/ttf', format: 'truetype' },
    otf: { mime: 'font/otf', format: 'opentype' },
  };
  const SKIP_GENERATION_TYPES = new Set(['quiet', 'impersonate']);

  const teardown = [];
  let observedChat = null;
  let chatObserver = null;
  let bootstrapObserverCleanup = null;
  let runtimeBootstrapTimer = null;
  let runtimeInitialized = false;
  let boundEventSource = null;
  let lastPolledChatId = null;
  let uiRoot = null;
  let promptSaveTimer = null;
  let roleplayRulesDirty = false;
  let fontDatabasePromise = null;
  let activeFontFace = null;
  let activeFontUrl = null;
  let fontLoadToken = 0;
  let fontRestorePromise = null;
  let disposed = false;
  let zoomAvatarClickBound = false;

  function getContext() {
    try {
      return globalThis.SillyTavern?.getContext?.() || null;
    } catch (error) {
      console.warn('[长夜&机械之心插件] 无法读取 SillyTavern 上下文。', error);
      return null;
    }
  }

  function cloneJson(value) {
    try {
      return structuredClone(value);
    } catch {
      return JSON.parse(JSON.stringify(value));
    }
  }

  function getSettings() {
    const context = getContext();
    if (!context?.extensionSettings) return cloneJson(DEFAULT_SETTINGS);

    const stored = context.extensionSettings[EXTENSION_KEY] || {};
    const settings = {
      ...DEFAULT_SETTINGS,
      ...stored,
      colors: { ...DEFAULT_SETTINGS.colors, ...(stored.colors || {}) },
    };
    context.extensionSettings[EXTENSION_KEY] = settings;
    return settings;
  }

  function persistSettings() {
    try {
      getContext()?.saveSettingsDebounced?.();
    } catch (error) {
      console.warn('[长夜&机械之心插件] 设置保存失败。', error);
    }
  }

  function flushPendingRoleplayRules() {
    if (promptSaveTimer !== null) clearTimeout(promptSaveTimer);
    promptSaveTimer = null;
    if (!roleplayRulesDirty) return;
    const rules = uiRoot?.querySelector('[data-lmh="roleplayRules"]');
    if (rules) getSettings().roleplayRules = rules.value;
    persistSettings();
    roleplayRulesDirty = false;
  }

  function safeHex(value, fallback) {
    return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : fallback;
  }

  function relativeLuminance(hex) {
    const value = safeHex(hex, '#000000').slice(1);
    const channels = [0, 2, 4].map((offset) => Number.parseInt(value.slice(offset, offset + 2), 16) / 255);
    const linear = channels.map((channel) => channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4);
    return (0.2126 * linear[0]) + (0.7152 * linear[1]) + (0.0722 * linear[2]);
  }

  function contrastRatio(foreground, background) {
    const foregroundLuminance = relativeLuminance(foreground);
    const backgroundLuminance = relativeLuminance(background);
    return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
      / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
  }

  function readableColor(preferred, background) {
    const color = safeHex(preferred, '#202124');
    if (contrastRatio(color, background) >= 4.5) return color;
    const blackContrast = contrastRatio('#000000', background);
    const whiteContrast = contrastRatio('#ffffff', background);
    return blackContrast >= whiteContrast ? '#000000' : '#ffffff';
  }

  // 自定义配色需要一套完整的派生色：主题的机械线稿、描边、装饰文字和各个按钮
  // 都从 background / surface / text / accent 四个输入推导，避免出现与底色同色的硬编码。
  function hexToRgb(hex) {
    const value = safeHex(hex, '#000000').slice(1);
    return {
      r: Number.parseInt(value.slice(0, 2), 16),
      g: Number.parseInt(value.slice(2, 4), 16),
      b: Number.parseInt(value.slice(4, 6), 16),
    };
  }

  function rgbToHex({ r, g, b }) {
    const toChannel = (channel) => Math.max(0, Math.min(255, Math.round(channel)))
      .toString(16)
      .padStart(2, '0');
    return `#${toChannel(r)}${toChannel(g)}${toChannel(b)}`;
  }

  function mixHex(foreground, background, weight = 0.5) {
    const fg = hexToRgb(foreground);
    const bg = hexToRgb(background);
    const ratio = Math.max(0, Math.min(1, weight));
    return rgbToHex({
      r: (fg.r * ratio) + (bg.r * (1 - ratio)),
      g: (fg.g * ratio) + (bg.g * (1 - ratio)),
      b: (fg.b * ratio) + (bg.b * (1 - ratio)),
    });
  }

  function rgbTriplet(hex) {
    const { r, g, b } = hexToRgb(hex);
    return `${r}, ${g}, ${b}`;
  }

  // 在保留色相的前提下逐步靠近前景色，直到达到 4.5:1 的正文对比度。
  function readableMix(foreground, background, weight = 0.78, minimum = 4.5) {
    let ratio = Math.max(0, Math.min(1, weight));
    let color = mixHex(foreground, background, ratio);
    while (contrastRatio(color, background) < minimum && ratio < 1) {
      ratio = Math.min(1, ratio + 0.04);
      color = mixHex(foreground, background, ratio);
    }
    return color;
  }

  // 停止/录音色始终保留信号红：浅底压深、深底提亮，只与底色轻微相融，
  // 保证和强调色按钮一眼可分，同时对比度不低于 4.5:1。
  function accentDanger(surface) {
    const base = relativeLuminance(surface) < 0.4 ? '#ef8b97' : '#b23848';
    return readableMix(base, surface, 0.92, 4.5);
  }

  const THEME_COLOR_VARS = [
    '--jy-lmh-background',
    '--jy-lmh-surface',
    '--jy-lmh-page-text',
    '--jy-lmh-surface-text',
    '--jy-lmh-text',
    '--jy-lmh-accent',
    '--jy-lmh-accent-text',
    '--jy-lmh-on-accent',
    '--jy-lmh-page-muted',
    '--jy-lmh-surface-muted',
    '--jy-lmh-surface-2',
    '--jy-lmh-surface-3',
    '--jy-lmh-accent-tint',
    '--jy-lmh-accent-deep',
    '--jy-lmh-danger',
    '--jy-lmh-danger-text',
    '--jy-lmh-danger-tint',
    '--jy-lmh-background-rgb',
    '--jy-lmh-surface-rgb',
    '--jy-lmh-page-text-rgb',
    '--jy-lmh-surface-text-rgb',
    '--jy-lmh-accent-rgb',
    '--jy-lmh-accent-text-rgb',
    '--jy-lmh-on-accent-rgb',
    '--jy-lmh-danger-rgb',
    '--jy-lmh-shadow-rgb',
  ];

  function applyTypography(settings = getSettings()) {
    const root = document.documentElement;
    if (!root) return;
    const dialogueStyle = settings.dialogueFontStyle === 'italic' ? 'italic' : 'normal';
    const narrationStyle = settings.narrationFontStyle === 'normal' ? 'normal' : 'italic';
    const fontFamily = settings.importedFontEnabled
      ? `"${FONT_FACE_NAME}", var(--mainFont, var(--SmartThemeFontFamily, sans-serif))`
      : 'inherit';
    root.style.setProperty('--jy-lmh-dialogue-font-style', dialogueStyle);
    root.style.setProperty('--jy-lmh-narration-font-style', narrationStyle);
    root.style.setProperty('--jy-lmh-chat-font-family', fontFamily);
  }

  function openFontDatabase() {
    if (!globalThis.indexedDB) return Promise.reject(new Error('当前浏览器不支持本地字体存储。'));
    if (fontDatabasePromise) return fontDatabasePromise;

    fontDatabasePromise = new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(FONT_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(FONT_STORE_NAME)) database.createObjectStore(FONT_STORE_NAME);
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = () => {
        fontDatabasePromise = null;
        reject(request.error || new Error('无法打开本地字体存储。'));
      };
      request.onblocked = () => {
        fontDatabasePromise = null;
        reject(new Error('本地字体存储正被其他页面占用，请关闭重复的酒馆页面后重试。'));
      };
    });
    return fontDatabasePromise;
  }

  async function readStoredFont() {
    const database = await openFontDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FONT_STORE_NAME, 'readonly');
      const request = transaction.objectStore(FONT_STORE_NAME).get(FONT_RECORD_KEY);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('读取字体文件失败。'));
      transaction.onabort = () => reject(transaction.error || new Error('读取字体文件失败。'));
    });
  }

  async function writeStoredFont(record) {
    const database = await openFontDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FONT_STORE_NAME, 'readwrite');
      transaction.objectStore(FONT_STORE_NAME).put(record, FONT_RECORD_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('保存字体文件失败。'));
      transaction.onabort = () => reject(transaction.error || new Error('保存字体文件失败。'));
    });
  }

  async function deleteStoredFont() {
    const database = await openFontDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FONT_STORE_NAME, 'readwrite');
      transaction.objectStore(FONT_STORE_NAME).delete(FONT_RECORD_KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('删除字体文件失败。'));
      transaction.onabort = () => reject(transaction.error || new Error('删除字体文件失败。'));
    });
  }

  async function installFontBlob(blob) {
    if (typeof globalThis.FontFace !== 'function' || !document.fonts?.add) {
      throw new Error('当前浏览器不支持自定义字体加载。');
    }
    const nextUrl = URL.createObjectURL(blob);
    const nextToken = ++fontLoadToken;
    const face = new globalThis.FontFace(FONT_FACE_NAME, `url("${nextUrl}")`);
    try {
      await face.load();
    } catch (error) {
      URL.revokeObjectURL(nextUrl);
      throw new Error('字体文件无法加载，请确认文件有效且格式受支持。', { cause: error });
    }
    if (nextToken !== fontLoadToken || disposed) {
      URL.revokeObjectURL(nextUrl);
      return false;
    }
    if (activeFontFace) document.fonts.delete(activeFontFace);
    if (activeFontUrl) URL.revokeObjectURL(activeFontUrl);
    document.fonts.add(face);
    activeFontFace = face;
    activeFontUrl = nextUrl;
    return true;
  }

  function setFontStatus(message, canRemove = false) {
    if (!uiRoot) return;
    const status = uiRoot.querySelector('[data-lmh="fontStatus"]');
    const removeButton = uiRoot.querySelector('[data-lmh-action="removeFont"]');
    if (status) status.textContent = message;
    if (removeButton) removeButton.disabled = !canRemove;
  }

  async function restoreImportedFont() {
    if (fontRestorePromise) return fontRestorePromise;
    fontRestorePromise = (async () => {
      try {
        const record = await readStoredFont();
        if (!record?.blob) {
          const settings = getSettings();
          const toggle = uiRoot?.querySelector('[data-lmh="importedFontEnabled"]');
          if (toggle) toggle.checked = !!settings.importedFontEnabled;
          setFontStatus(settings.importedFontName
            ? '此客户端还没有字体文件，请在本端重新导入'
            : '尚未导入字体');
          return false;
        }
        const loaded = await installFontBlob(record.blob);
        if (!loaded) return false;
        const settings = getSettings();
        settings.importedFontName = String(record.name || settings.importedFontName || '自定义字体');
        applyTypography(settings);
        const toggle = uiRoot?.querySelector('[data-lmh="importedFontEnabled"]');
        if (toggle) toggle.checked = !!settings.importedFontEnabled;
        setFontStatus(`已导入：${settings.importedFontName}`, true);
        return true;
      } catch (error) {
        console.warn('[长夜&机械之心插件] 自定义字体读取失败。', error);
        setFontStatus('字体读取失败，可重新导入');
        return false;
      }
    })();
    try {
      return await fontRestorePromise;
    } finally {
      fontRestorePromise = null;
    }
  }

  function clearActiveFont() {
    fontLoadToken++;
    if (activeFontFace && document.fonts?.delete) document.fonts.delete(activeFontFace);
    if (activeFontUrl) URL.revokeObjectURL(activeFontUrl);
    activeFontFace = null;
    activeFontUrl = null;
  }

  function applyTheme() {
    const root = document.documentElement;
    if (!root) return;
    const settings = getSettings();
    const mode = ['invert', 'custom', 'native'].includes(settings.themeMode) ? settings.themeMode : 'invert';
    const background = safeHex(settings.colors.background, DEFAULT_SETTINGS.colors.background);
    const surface = safeHex(settings.colors.surface, DEFAULT_SETTINGS.colors.surface);
    const preferredText = safeHex(settings.colors.text, DEFAULT_SETTINGS.colors.text);
    const accent = safeHex(settings.colors.accent, DEFAULT_SETTINGS.colors.accent);
    const pageText = readableColor(preferredText, background);
    const surfaceText = readableColor(preferredText, surface);
    const accentText = readableColor(accent, surface);
    const onAccent = readableColor(surface, accent);
    const danger = accentDanger(surface);
    const dangerText = readableColor(danger, surface);
    const pageMuted = readableMix(pageText, background, 0.78);
    const surfaceMuted = readableMix(surfaceText, surface, 0.78);
    const shadowRgb = relativeLuminance(background) > 0.45 ? rgbTriplet(pageText) : '0, 0, 0';

    root.classList.toggle('jy-lmh-invert', mode === 'invert');
    root.classList.toggle('jy-lmh-custom', mode === 'custom');
    const palette = {
      '--jy-lmh-background': background,
      '--jy-lmh-surface': surface,
      '--jy-lmh-page-text': pageText,
      '--jy-lmh-surface-text': surfaceText,
      '--jy-lmh-text': surfaceText,
      '--jy-lmh-accent': accent,
      '--jy-lmh-accent-text': accentText,
      '--jy-lmh-on-accent': onAccent,
      '--jy-lmh-page-muted': pageMuted,
      '--jy-lmh-surface-muted': surfaceMuted,
      '--jy-lmh-surface-2': mixHex(surfaceText, surface, 0.06),
      '--jy-lmh-surface-3': mixHex(surfaceText, surface, 0.12),
      '--jy-lmh-accent-tint': mixHex(accent, surface, 0.10),
      '--jy-lmh-accent-deep': mixHex(accent, '#000000', 0.82),
      '--jy-lmh-danger': danger,
      '--jy-lmh-danger-text': dangerText,
      '--jy-lmh-danger-tint': mixHex(danger, surface, 0.10),
      '--jy-lmh-background-rgb': rgbTriplet(background),
      '--jy-lmh-surface-rgb': rgbTriplet(surface),
      '--jy-lmh-page-text-rgb': rgbTriplet(pageText),
      '--jy-lmh-surface-text-rgb': rgbTriplet(surfaceText),
      '--jy-lmh-accent-rgb': rgbTriplet(accent),
      '--jy-lmh-accent-text-rgb': rgbTriplet(accentText),
      '--jy-lmh-on-accent-rgb': rgbTriplet(onAccent),
      '--jy-lmh-danger-rgb': rgbTriplet(danger),
      '--jy-lmh-shadow-rgb': shadowRgb,
    };
    for (const [property, value] of Object.entries(palette)) root.style.setProperty(property, value);
    applyTypography(settings);
  }

  function clearPrompt() {
    try {
      const context = getContext();
      if (typeof context?.setExtensionPrompt === 'function') {
        // SillyTavern's IN_PROMPT position and SYSTEM role are both 0.
        context.setExtensionPrompt(PROMPT_KEY, '', 0, 0, false, 0);
      }
    } catch (error) {
      console.warn('[长夜&机械之心插件] 清理动态提示失败。', error);
    }
  }

  function currentChatId(context) {
    try {
      return context?.getCurrentChatId?.() || context?.chatId || '';
    } catch {
      return context?.chatId || '';
    }
  }

  function readMemories(context = getContext()) {
    const metadata = context?.chatMetadata;
    const chatId = currentChatId(context);
    if (!metadata || !chatId || !Array.isArray(metadata[MEMORY_KEY])) return [];
    return metadata[MEMORY_KEY]
      .filter((item) => item && typeof item.text === 'string' && item.text.trim())
      .map((item) => ({
        id: String(item.id || ''),
        text: item.text.slice(0, MAX_MEMORY_TEXT),
        enabled: item.enabled !== false,
      }));
  }

  function makeId() {
    try {
      return crypto.randomUUID();
    } catch {
      return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }
  }

  function toast(type, message) {
    try {
      const notifier = globalThis.toastr?.[type];
      if (typeof notifier === 'function') notifier(message);
    } catch {
      // Notifications are optional; do not block extension behavior.
    }
  }

  function getPluginFolderName() {
    try {
      const url = new URL(import.meta.url);
      const segments = url.pathname.split('/').filter(Boolean);
      if (segments.length < 2) return '';
      return decodeURIComponent(segments[segments.length - 2]);
    } catch {
      return '';
    }
  }
  function getPluginRequestHeaders() {
    const context = getContext();
    if (typeof context?.getRequestHeaders === 'function') {
      try {
        return context.getRequestHeaders();
      } catch {
        // Fall through to the manual header fallback.
      }
    }
    const headers = { 'Content-Type': 'application/json' };
    try {
      const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
        || globalThis.csrf_token
        || '';
      if (token) headers['X-CSRF-Token'] = String(token);
    } catch {
      // CSRF token is optional when the server does not require it.
    }
    return headers;
  }
  async function getExtensionScope(extensionName) {
    if (!extensionName) return null;
    try {
      const response = await fetch('/api/extensions/discover', {
        headers: getPluginRequestHeaders(),
      });
      if (!response.ok) return null;
      const extensions = await response.json();
      if (!Array.isArray(extensions)) return null;
      const match = extensions.find((item) => item
        && (item.name === `third-party/${extensionName}` || item.name === extensionName));
      if (match?.type === 'global') return true;
      if (match?.type === 'local') return false;
    } catch {
      // Discovery is only a hint; the update request still has a local/global fallback.
    }
    return null;
  }
  async function requestExtensionUpdate(extensionName, global) {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 120000) : null;
    try {
      const response = await fetch('/api/extensions/update', {
        method: 'POST',
        headers: getPluginRequestHeaders(),
        body: JSON.stringify({ extensionName, global: !!global }),
        signal: controller?.signal,
      });
      const text = await response.text();
      let data = null;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        data = null;
      }
      return { response, text, data };
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }
  async function isNonGitExtension(extensionName, global) {
    try {
      const response = await fetch('/api/extensions/version', {
        method: 'POST',
        headers: getPluginRequestHeaders(),
        body: JSON.stringify({ extensionName, global: !!global }),
      });
      if (!response.ok) return false;
      const data = await response.json();
      return !data?.currentCommitHash && !data?.currentBranchName;
    } catch {
      return false;
    }
  }
  function setUpdateStatus(panel, message, tone = '') {
    const status = panel.querySelector('[data-lmh="updateStatus"]');
    if (!status) return;
    status.textContent = message;
    if (tone) status.dataset.tone = tone;
    else delete status.dataset.tone;
  }
  async function loadPluginVersion(panel) {
    const version = panel.querySelector('[data-lmh="pluginVersion"]');
    if (!version) return;
    try {
      const manifestUrl = new URL(`./manifest.json?t=${Date.now()}`, import.meta.url).href;
      const response = await fetch(manifestUrl, { cache: 'no-store' });
      if (!response.ok) throw new Error('Manifest request failed');
      const manifest = await response.json();
      if (manifest?.version) version.textContent = `当前版本 v${manifest.version}`;
    } catch {
      version.textContent = `当前版本 v${PLUGIN_VERSION_FALLBACK}`;
    }
  }
  async function copyRepositoryLink() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(PLUGIN_REPOSITORY_URL);
      } else {
        const input = document.createElement('textarea');
        input.value = PLUGIN_REPOSITORY_URL;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        const copied = document.execCommand('copy');
        input.remove();
        if (!copied) throw new Error('Copy command failed');
      }
      toast('success', '仓库链接已复制。');
    } catch {
      toast('warning', '复制失败，请手动选择并复制仓库链接。');
    }
  }
  async function updatePluginFromPanel(panel) {
    const button = panel.querySelector('[data-lmh-action="updatePlugin"]');
    const reloadButton = panel.querySelector('[data-lmh-action="reloadPlugin"]');
    if (!button || button.dataset.busy === '1') return;
    button.dataset.busy = '1';
    button.disabled = true;
    if (reloadButton) reloadButton.hidden = true;
    button.textContent = '检查更新中…';
    setUpdateStatus(panel, '正在检查 GitHub 更新…');

    const extensionName = getPluginFolderName();
    let global = null;
    try {
      if (!extensionName) throw new Error('无法识别插件安装目录，请刷新页面后重试。');
      global = await getExtensionScope(extensionName);
      let result = await requestExtensionUpdate(extensionName, global === true);
      if (!result.response.ok && result.response.status === 404 && global === null) {
        global = true;
        result = await requestExtensionUpdate(extensionName, true);
      }
      if (!result.response.ok) {
        let message;
        if (result.response.status === 403) {
          message = '当前账号没有权限更新此插件（全局扩展需要管理员权限）。';
        } else if (result.response.status === 404) {
          message = '找不到插件安装目录，可能安装位置已变化，请刷新页面或重新安装。';
        } else if (result.response.status === 400) {
          message = '酒馆没有识别到插件目录名，请刷新页面后重试。';
        } else {
          const nonGit = await isNonGitExtension(extensionName, global === true);
          if (nonGit) {
            message = '当前安装不是 Git 仓库，无法一键更新。请用仓库地址重新安装，或手动覆盖文件。';
          } else {
            const detail = String(result.text || '').trim();
            message = detail && !/^Internal Server Error/i.test(detail)
              ? detail
              : '更新失败，请检查网络或查看酒馆服务端日志后重试。';
          }
        }
        setUpdateStatus(panel, message, 'error');
        toast('error', message);
        button.textContent = '更新插件';
        button.disabled = false;
        return;
      }

      const data = result.data || {};
      const shortHash = data.shortCommitHash ? String(data.shortCommitHash) : '';
      if (data.isUpToDate) {
        const text = shortHash ? `已是最新版本（${shortHash}）` : '已是最新版本';
        button.textContent = text;
        button.disabled = false;
        setUpdateStatus(panel, `GitHub 最新提交 ${shortHash || '未知'}，与当前版本一致。`, 'success');
        toast('success', text);
      } else {
        const text = shortHash ? `已更新到 ${shortHash}` : '已更新到最新版本';
        button.textContent = text;
        button.disabled = true;
        if (reloadButton) reloadButton.hidden = false;
        setUpdateStatus(panel, `${text}，点击“刷新页面”后生效。`, 'success');
        toast('success', `${text}，请刷新页面以应用更新。`);
      }
    } catch (error) {
      console.error('[长夜&机械之心插件] 插件更新失败。', error);
      const message = error?.name === 'AbortError'
        ? '更新超时，请检查网络后重试。'
        : (error?.message === '无法识别插件安装目录，请刷新页面后重试。'
          ? error.message
          : '无法连接酒馆更新接口，请检查网络或稍后重试。');
      setUpdateStatus(panel, message, 'error');
      toast('error', message);
      button.textContent = '更新插件';
      button.disabled = false;
    } finally {
      delete button.dataset.busy;
    }
  }

  function normalizeForVector(text) {
    return String(text || '').normalize('NFKC').toLocaleLowerCase();
  }

  function featureTokens(text) {
    const normalized = normalizeForVector(text);
    const chunks = normalized.match(/[\u3400-\u9fff]+|[a-z0-9]+/g) || [];
    const features = [];

    for (const chunk of chunks) {
      if (/^[\u3400-\u9fff]+$/.test(chunk)) {
        for (let size = 1; size <= 3; size++) {
          if (chunk.length < size) continue;
          const weight = size === 1 ? 0.45 : (size === 2 ? 1 : 1.15);
          for (let index = 0; index <= chunk.length - size; index++) {
            features.push([`zh:${chunk.slice(index, index + size)}`, weight]);
          }
        }
      } else {
        features.push([`word:${chunk}`, 1.25]);
        if (chunk.length > 5) {
          for (let index = 0; index <= chunk.length - 3; index++) {
            features.push([`en:${chunk.slice(index, index + 3)}`, 0.35]);
          }
        }
      }
    }
    return features;
  }

  function hashFeature(feature) {
    let hash = 2166136261;
    for (let index = 0; index < feature.length; index++) {
      hash ^= feature.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  // Local feature-hash vectors keep retrieval offline and dependency-free.
  function vectorize(text) {
    const vector = new Float32Array(VECTOR_SIZE);
    for (const [feature, weight] of featureTokens(text)) {
      const hash = hashFeature(feature);
      const bucket = hash % VECTOR_SIZE;
      const sign = (hash & 0x80000000) === 0 ? 1 : -1;
      vector[bucket] += sign * weight;
    }
    let norm = 0;
    for (const value of vector) norm += value * value;
    if (norm > 0) {
      const scale = 1 / Math.sqrt(norm);
      for (let index = 0; index < vector.length; index++) vector[index] *= scale;
    }
    return vector;
  }

  function cosineSimilarity(left, right) {
    let score = 0;
    for (let index = 0; index < left.length; index++) score += left[index] * right[index];
    return Math.max(0, score);
  }

  function queryTextFromChat(chat) {
    if (!Array.isArray(chat)) return '';
    return chat
      .slice(-10)
      .filter((message) => message && !message.is_system && typeof message.mes === 'string')
      .map((message) => `${message.name || ''}: ${message.mes}`)
      .join('\n')
      .slice(-9000);
  }

  function retrieveMemories(chat, settings, context) {
    if (!settings.memoryEnabled) return [];
    const memories = readMemories(context).filter((item) => item.enabled);
    const query = queryTextFromChat(chat);
    if (!memories.length || !query.trim()) return [];

    const queryVector = vectorize(query);
    const threshold = Math.max(0, Math.min(0.95, Number(settings.memoryThreshold) || 0));
    const count = Math.max(1, Math.min(8, Math.round(Number(settings.retrievalCount) || 4)));
    const ranked = memories
      .map((item) => ({ ...item, score: cosineSimilarity(queryVector, vectorize(item.text)) }))
      .filter((item) => item.score >= threshold)
      .sort((a, b) => b.score - a.score)
      .slice(0, count);

    const selected = [];
    let usedChars = 0;
    for (const item of ranked) {
      const text = item.text.trim();
      if (!text || usedChars + text.length > MAX_RETRIEVAL_CHARS) continue;
      selected.push(text);
      usedChars += text.length;
    }
    return selected;
  }

  function setCurrentPrompt(value) {
    const context = getContext();
    if (typeof context?.setExtensionPrompt !== 'function') return false;
    // Position 0 is SillyTavern's IN_PROMPT; role 0 is SYSTEM.
    context.setExtensionPrompt(PROMPT_KEY, value, 0, 0, false, 0);
    return true;
  }

  globalThis[INTERCEPTOR_NAME] = async function (chat, contextSize, abort, type) {
    try {
      const settings = getSettings();
      if (SKIP_GENERATION_TYPES.has(String(type || '').toLowerCase())) {
        setCurrentPrompt('');
        return;
      }

      const context = getContext();
      const sections = [];
      if (settings.roleplayEnabled && String(settings.roleplayRules || '').trim()) {
        sections.push(String(settings.roleplayRules).trim());
      }

      const memories = retrieveMemories(chat, settings, context);
      if (memories.length) {
        sections.push([
          '【当前聊天中与近况相关的手动记忆】',
          '以下条目只用于保持连续性，不代表角色全知；只在与当前场景相关且没有矛盾时使用，不确定时不要补造事实。',
          ...memories.map((text, index) => `${index + 1}. ${text}`),
        ].join('\n'));
      }

      setCurrentPrompt(sections.join('\n\n'));
    } catch (error) {
      clearPrompt();
      console.error('[长夜&机械之心插件] 生成前提示构建失败。', error);
    }
  };

  function moveMessageId(message) {
    if (!(message instanceof Element)) return;
    const messageId = message.querySelector('.mesIDDisplay');
    const name = message.querySelector('.ch_name .name_text, .ch_name .mes_name_text');
    if (!messageId || !name?.parentElement) return;

    const nameRow = name.parentElement;
    if (messageId.parentElement !== nameRow || name.nextElementSibling !== messageId) {
      nameRow.insertBefore(messageId, name.nextSibling);
    }

    const tokenCounter = message.querySelector('.tokenCounterDisplay');
    if (tokenCounter && (tokenCounter.parentElement !== nameRow || messageId.nextElementSibling !== tokenCounter)) {
      // Move the native node, not its text, so SillyTavern can keep updating it while streaming.
      nameRow.insertBefore(tokenCounter, messageId.nextSibling);
    }
  }

  function getOriginalCharacterAvatarUrl(image) {
    const source = image.getAttribute('src') || image.src;
    if (!source) return null;
    try {
      const thumbnailUrl = new URL(source, document.baseURI);
      if (thumbnailUrl.origin !== window.location.origin) return null;
      if (!thumbnailUrl.pathname.replace(/\/$/, '').endsWith('/thumbnail')) return null;
      if (thumbnailUrl.searchParams.get('type') !== 'avatar') return null;

      const fileName = thumbnailUrl.searchParams.get('file');
      if (!fileName || fileName === 'none') return null;
      if (fileName.includes('/') || fileName.includes('\\') || fileName === '.' || fileName === '..') return null;
      return new URL(`characters/${encodeURIComponent(fileName)}`, document.baseURI).href;
    } catch {
      return null;
    }
  }

  function useOriginalCharacterAvatar(message) {
    if (!(message instanceof Element) || message.getAttribute('is_user') === 'true') return;
    const image = message.querySelector('.mesAvatarWrapper .avatar img');
    if (!image) return;

    const originalUrl = getOriginalCharacterAvatarUrl(image);
    if (!originalUrl || image.dataset.jyOriginalAvatarFailed === originalUrl) return;
    let currentUrl;
    try {
      currentUrl = new URL(image.getAttribute('src') || image.src, document.baseURI).href;
    } catch {
      return;
    }
    if (currentUrl === originalUrl) return;

    image.dataset.jyOriginalAvatarSrc = originalUrl;
    image.dataset.jyAvatarThumbnailFallback = currentUrl;
    image.src = originalUrl;
  }

  function handleAvatarZoomClick(event) {
    if (!(event.target instanceof Element)) return;
    const avatar = event.target.closest('.mes .avatar');
    if (!avatar) return;

    const image = avatar.querySelector('img');
    const thumbnailFallback = image?.dataset.jyAvatarThumbnailFallback;
    if (!thumbnailFallback) return;

    // SillyTavern's delegated click handler parses `file=` from this URL to build the original path.
    image.setAttribute('src', thumbnailFallback);
  }

  function bindAvatarZoomClick() {
    if (zoomAvatarClickBound) return;
    document.addEventListener('click', handleAvatarZoomClick, true);
    zoomAvatarClickBound = true;
  }

  function processMessage(message) {
    moveMessageId(message);
    useOriginalCharacterAvatar(message);
  }

  function scan(root) {
    if (root instanceof Element && root.matches('.mes')) processMessage(root);
    root.querySelectorAll?.('.mes').forEach(processMessage);
  }

  function disconnectChatObserver() {
    if (chatObserver) chatObserver.disconnect();
    chatObserver = null;
    if (observedChat) observedChat.removeEventListener('error', handleImageError, true);
    observedChat = null;
  }

  function handleImageError(event) {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    const originalUrl = image.dataset.jyOriginalAvatarSrc;
    const thumbnailFallback = image.dataset.jyAvatarThumbnailFallback;
    if (!originalUrl || !thumbnailFallback) return;

    let failedUrl;
    try {
      failedUrl = new URL(image.currentSrc || image.src, document.baseURI).href;
    } catch {
      return;
    }
    if (failedUrl !== originalUrl) return;

    image.dataset.jyOriginalAvatarFailed = originalUrl;
    delete image.dataset.jyOriginalAvatarSrc;
    delete image.dataset.jyAvatarThumbnailFallback;
    image.src = thumbnailFallback;
    event.stopImmediatePropagation();
  }

  function connectToChat() {
    const chat = document.querySelector('#chat');
    if (!chat) return false;
    if (chat === observedChat) return true;
    disconnectChatObserver();

    observedChat = chat;
    chat.addEventListener('error', handleImageError, true);
    scan(chat);

    chatObserver = new MutationObserver((records) => {
      const messages = new Set();
      for (const record of records) {
        if (record.type === 'attributes' && record.target instanceof Element) {
          const parentMessage = record.target.closest('.mes');
          if (parentMessage) messages.add(parentMessage);
        }
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches('.mes')) messages.add(node);
          const parentMessage = node.closest('.mes');
          if (parentMessage) messages.add(parentMessage);
          node.querySelectorAll('.mes').forEach((item) => messages.add(item));
        }
      }
      messages.forEach(processMessage);
    });
    chatObserver.observe(chat, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src'],
    });
    return true;
  }

  function getPanelMarkup() {
    const panel = document.createElement('section');
    panel.id = UI_ID;
    panel.className = 'extension_block jy-lmh-settings';
    panel.innerHTML = `
      <div class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header">
          <b>长夜&amp;机械之心插件 · 叙事与外观</b>
          <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content">
          <div class="jy-lmh-section jy-lmh-update">
            <div class="jy-lmh-update-head">
              <span class="jy-lmh-label jy-lmh-update-title">插件更新</span>
              <span class="jy-lmh-version" data-lmh="pluginVersion">当前版本 v${PLUGIN_VERSION_FALLBACK}</span>
            </div>
            <div class="jy-lmh-row jy-lmh-update-row">
              <button class="menu_button" type="button" data-lmh-action="updatePlugin">更新插件</button>
              <button class="menu_button" type="button" data-lmh-action="reloadPlugin" hidden>刷新页面</button>
            </div>
            <p class="jy-lmh-note jy-lmh-update-status" data-lmh="updateStatus" aria-live="polite">从 GitHub 检查并拉取最新版本；更新后刷新页面生效。</p>
            <p class="jy-lmh-note jy-lmh-update-hint">需使用 Git 地址安装。手动复制或解压的版本无法一键更新，请用仓库地址重新安装或手动覆盖文件。</p>
            <div class="jy-lmh-update-links">
              <a class="jy-lmh-update-link" href="${PLUGIN_REPOSITORY_URL}" target="_blank" rel="noopener noreferrer">查看仓库 / 更新日志</a>
              <button class="jy-lmh-copy-link" type="button" data-lmh-action="copyRepo">复制仓库链接</button>
            </div>
          </div>
          <div class="jy-lmh-section">
            <label class="jy-lmh-check"><input type="checkbox" data-lmh="roleplayEnabled"><span>启用角色连续性与玩家控制规则</span></label>
            <label class="jy-lmh-label" for="jy-lmh-rules">角色扮演规则（可编辑；不限制回复字数）</label>
            <textarea id="jy-lmh-rules" class="text_pole jy-lmh-rules" data-lmh="roleplayRules" rows="10"></textarea>
          </div>
          <div class="jy-lmh-section">
            <label class="jy-lmh-check"><input type="checkbox" data-lmh="memoryEnabled"><span>启用本聊天向量记忆召回</span></label>
            <p class="jy-lmh-note">记忆按聊天单独保存。录入你确认过的事实；插件在本地用字词特征向量检索，不调用外部嵌入 API。</p>
            <label class="jy-lmh-label" for="jy-lmh-memory-input">添加一条记忆</label>
            <textarea id="jy-lmh-memory-input" class="text_pole" data-lmh="memoryInput" rows="3" placeholder="例如：角色在前一幕明确知道的事实、关系变化或未完成的约定"></textarea>
            <div class="jy-lmh-row"><button class="menu_button" type="button" data-lmh-action="addMemory">保存到当前聊天</button><span class="jy-lmh-note" data-lmh="memoryStatus"></span></div>
            <div class="jy-lmh-memory-list" data-lmh="memoryList"></div>
            <div class="jy-lmh-row jy-lmh-retrieval">
              <label>最多召回 <input type="number" min="1" max="8" step="1" data-lmh="retrievalCount"> 条</label>
              <label>最低相似度 <input type="number" min="0" max="0.95" step="0.01" data-lmh="memoryThreshold"></label>
            </div>
          </div>
          <div class="jy-lmh-section">
            <label class="jy-lmh-label">聊天文字样式</label>
            <div class="jy-lmh-typography-row">
              <label>对话文本
                <select data-lmh="dialogueFontStyle">
                  <option value="normal">非斜体</option>
                  <option value="italic">斜体</option>
                </select>
              </label>
              <label>旁白 / 动作
                <select data-lmh="narrationFontStyle">
                  <option value="normal">非斜体</option>
                  <option value="italic">斜体</option>
                </select>
              </label>
            </div>
            <p class="jy-lmh-note">旁白样式作用于 Markdown 斜体标记（*旁白*）生成的内容；普通文本无法仅凭 CSS 自动区分旁白和台词。</p>
            <label class="jy-lmh-label" for="jy-lmh-font-file">导入聊天字体</label>
            <input id="jy-lmh-font-file" type="file" accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf" data-lmh="fontFile">
            <label class="jy-lmh-check"><input type="checkbox" data-lmh="importedFontEnabled"><span>在聊天正文中使用导入字体</span></label>
            <div class="jy-lmh-row">
              <button class="menu_button" type="button" data-lmh-action="removeFont" disabled>移除导入字体</button>
              <span class="jy-lmh-note" data-lmh="fontStatus">尚未导入字体</span>
            </div>
            <p class="jy-lmh-note">支持 WOFF2、WOFF、TTF、OTF；一次保存一款字体，仅存于当前用户端本地，不会上传；更换用户端后需在该端重新导入。</p>
          </div>
          <div class="jy-lmh-section">
            <label class="jy-lmh-label" for="jy-lmh-theme">界面配色</label>
            <select id="jy-lmh-theme" data-lmh="themeMode">
              <option value="invert">日间反转（黑白反转）</option>
              <option value="custom">自定义配色</option>
              <option value="native">使用酒馆原配色</option>
            </select>
            <label class="jy-lmh-label" for="jy-lmh-color-preset">快捷配色预设</label>
            <select id="jy-lmh-color-preset" data-lmh="colorPreset">
              <option value="custom">手动调色（保留已保存颜色）</option>
              <optgroup label="浅色预设">
                ${COLOR_PRESETS.filter((preset) => preset.group === 'light').map((preset) => `<option value="${preset.id}">${preset.name}</option>`).join('')}
              </optgroup>
              <optgroup label="深色预设">
                ${COLOR_PRESETS.filter((preset) => preset.group === 'dark').map((preset) => `<option value="${preset.id}">${preset.name}</option>`).join('')}
              </optgroup>
            </select>
            <div class="jy-lmh-colors" data-lmh="colorControls">
              <label>页面底色 <input type="color" data-lmh-color="background"></label>
              <label>内容底色 <input type="color" data-lmh-color="surface"></label>
              <label>文字颜色 <input type="color" data-lmh-color="text"></label>
              <label>强调色 <input type="color" data-lmh-color="accent"></label>
            </div>
            <p class="jy-lmh-note">自定义配色会统一应用到酒馆主界面、顶栏、聊天正文、设置面板和底部输入区；文字与图标色若与所在底色对比不足 4.5:1，显示时会自动改用更清晰的黑色或白色。选择预设会立即切换到自定义模式；手动修改任一色值后会标记为“手动调色”。升级不会覆盖已保存的颜色。日间反转保持照片、视频等媒体原色。</p>
          </div>
        </div>
      </div>`;
    return panel;
  }

  function renderMemories() {
    if (!uiRoot) return;
    const list = uiRoot.querySelector('[data-lmh="memoryList"]');
    const status = uiRoot.querySelector('[data-lmh="memoryStatus"]');
    if (!list || !status) return;

    const context = getContext();
    const chatId = currentChatId(context);
    const memories = readMemories(context);
    list.replaceChildren();
    status.textContent = chatId ? `当前聊天：${String(chatId).split('/').pop()}` : '请先打开一个聊天';

    if (!chatId) {
      const empty = document.createElement('p');
      empty.className = 'jy-lmh-note';
      empty.textContent = '打开聊天后即可为该聊天添加和检索记忆。';
      list.appendChild(empty);
      return;
    }
    if (!memories.length) {
      const empty = document.createElement('p');
      empty.className = 'jy-lmh-note';
      empty.textContent = '当前聊天还没有手动记忆。';
      list.appendChild(empty);
      return;
    }

    for (const memory of memories) {
      const row = document.createElement('div');
      row.className = 'jy-lmh-memory-item';
      const toggle = document.createElement('input');
      toggle.type = 'checkbox';
      toggle.checked = memory.enabled;
      toggle.setAttribute('aria-label', '启用此记忆');
      toggle.addEventListener('change', () => updateMemory(memory.id, { enabled: toggle.checked }));

      const text = document.createElement('div');
      text.className = 'jy-lmh-memory-text';
      text.textContent = memory.text;

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'menu_button jy-lmh-delete';
      remove.textContent = '删除';
      remove.addEventListener('click', () => updateMemory(memory.id, null));

      row.append(toggle, text, remove);
      list.appendChild(row);
    }
  }

  async function saveMemories(items) {
    const context = getContext();
    if (!context?.chatMetadata || !currentChatId(context)) return false;
    context.chatMetadata[MEMORY_KEY] = items;
    if (typeof context.saveMetadata === 'function') await context.saveMetadata();
    else if (typeof context.saveMetadataDebounced === 'function') context.saveMetadataDebounced();
    else return false;
    return true;
  }

  async function updateMemory(id, patch) {
    const context = getContext();
    const current = readMemories(context);
    const updated = patch === null
      ? current.filter((item) => item.id !== id)
      : current.map((item) => item.id === id ? { ...item, ...patch } : item);
    try {
      if (!await saveMemories(updated)) {
        toast('warning', '当前聊天尚未就绪，记忆没有保存。');
        return;
      }
      renderMemories();
    } catch (error) {
      console.error('[长夜&机械之心插件] 聊天记忆保存失败。', error);
      toast('error', '记忆保存失败，请稍后重试。');
    }
  }

  function bindSettings(panel) {
    const settings = getSettings();
    const roleplay = panel.querySelector('[data-lmh="roleplayEnabled"]');
    const rules = panel.querySelector('[data-lmh="roleplayRules"]');
    const memory = panel.querySelector('[data-lmh="memoryEnabled"]');
    const retrievalCount = panel.querySelector('[data-lmh="retrievalCount"]');
    const threshold = panel.querySelector('[data-lmh="memoryThreshold"]');
    const themeMode = panel.querySelector('[data-lmh="themeMode"]');
    const colorPreset = panel.querySelector('[data-lmh="colorPreset"]');
    const dialogueFontStyle = panel.querySelector('[data-lmh="dialogueFontStyle"]');
    const narrationFontStyle = panel.querySelector('[data-lmh="narrationFontStyle"]');
    const importedFontEnabled = panel.querySelector('[data-lmh="importedFontEnabled"]');
    const fontFile = panel.querySelector('[data-lmh="fontFile"]');
    const removeFont = panel.querySelector('[data-lmh-action="removeFont"]');
    const updatePlugin = panel.querySelector('[data-lmh-action="updatePlugin"]');
    const reloadPlugin = panel.querySelector('[data-lmh-action="reloadPlugin"]');
    const copyRepo = panel.querySelector('[data-lmh-action="copyRepo"]');

    roleplay.checked = !!settings.roleplayEnabled;
    rules.value = String(settings.roleplayRules || '');
    memory.checked = !!settings.memoryEnabled;
    retrievalCount.value = String(settings.retrievalCount);
    threshold.value = String(settings.memoryThreshold);
    themeMode.value = settings.themeMode;
    colorPreset.value = COLOR_PRESETS.some((preset) => preset.id === settings.colorPreset)
      ? settings.colorPreset
      : 'custom';
    dialogueFontStyle.value = settings.dialogueFontStyle === 'italic' ? 'italic' : 'normal';
    narrationFontStyle.value = settings.narrationFontStyle === 'normal' ? 'normal' : 'italic';
    importedFontEnabled.checked = !!settings.importedFontEnabled;
    const client = detectClientCapabilities(window, document);
    panel.dataset.lmhClient = client.formFactor;
    panel.dataset.lmhInput = client.touch ? 'touch' : 'pointer';
    fontFile.disabled = !client.importedFont;
    importedFontEnabled.disabled = !client.importedFont;
    removeFont.disabled = true;
    if (!client.importedFont) setFontStatus('当前客户端不支持本地字体存储或自定义字体加载');
    else setFontStatus(settings.importedFontName ? '正在检查此客户端的字体文件…' : '尚未导入字体');
    updatePlugin.addEventListener('click', () => { void updatePluginFromPanel(panel); });
    reloadPlugin.addEventListener('click', () => location.reload());
    copyRepo.addEventListener('click', () => { void copyRepositoryLink(); });
    void loadPluginVersion(panel);

    roleplay.addEventListener('change', () => {
      getSettings().roleplayEnabled = roleplay.checked;
      persistSettings();
    });
    rules.addEventListener('input', () => {
      getSettings().roleplayRules = rules.value;
      roleplayRulesDirty = true;
      clearTimeout(promptSaveTimer);
      promptSaveTimer = setTimeout(() => {
        promptSaveTimer = null;
        flushPendingRoleplayRules();
      }, 350);
    });
    rules.addEventListener('change', flushPendingRoleplayRules);
    rules.addEventListener('blur', flushPendingRoleplayRules);
    memory.addEventListener('change', () => {
      getSettings().memoryEnabled = memory.checked;
      persistSettings();
    });
    retrievalCount.addEventListener('change', () => {
      getSettings().retrievalCount = Math.max(1, Math.min(8, Math.round(Number(retrievalCount.value) || 4)));
      retrievalCount.value = String(getSettings().retrievalCount);
      persistSettings();
    });
    threshold.addEventListener('change', () => {
      getSettings().memoryThreshold = Math.max(0, Math.min(0.95, Number(threshold.value) || 0));
      threshold.value = String(getSettings().memoryThreshold);
      persistSettings();
    });
    themeMode.addEventListener('change', () => {
      getSettings().themeMode = ['invert', 'custom', 'native'].includes(themeMode.value) ? themeMode.value : 'invert';
      persistSettings();
      applyTheme();
    });
    colorPreset.addEventListener('change', () => {
      const settings = getSettings();
      const preset = COLOR_PRESETS.find((item) => item.id === colorPreset.value);
      if (preset) {
        settings.colors = { ...preset.colors };
        settings.colorPreset = preset.id;
      } else {
        settings.colorPreset = 'custom';
      }
      settings.themeMode = 'custom';
      themeMode.value = 'custom';
      for (const input of panel.querySelectorAll('[data-lmh-color]')) {
        input.value = safeHex(settings.colors[input.dataset.lmhColor], DEFAULT_SETTINGS.colors[input.dataset.lmhColor]);
      }
      persistSettings();
      applyTheme();
    });
    dialogueFontStyle.addEventListener('change', () => {
      getSettings().dialogueFontStyle = dialogueFontStyle.value === 'italic' ? 'italic' : 'normal';
      persistSettings();
      applyTypography();
    });
    narrationFontStyle.addEventListener('change', () => {
      getSettings().narrationFontStyle = narrationFontStyle.value === 'normal' ? 'normal' : 'italic';
      persistSettings();
      applyTypography();
    });
    importedFontEnabled.addEventListener('change', async () => {
      const settings = getSettings();
      if (importedFontEnabled.checked && !activeFontFace && !await restoreImportedFont()) {
        importedFontEnabled.checked = false;
        toast('warning', '请先导入一款有效字体。');
        return;
      }
      getSettings().importedFontEnabled = importedFontEnabled.checked;
      persistSettings();
      applyTypography();
    });
    fontFile.addEventListener('change', async () => {
      const file = fontFile.files?.[0];
      if (!file) return;
      const extension = String(file.name).split('.').pop().toLowerCase();
      const format = FONT_FORMATS[extension];
      if (!format) {
        toast('warning', '请选择 WOFF2、WOFF、TTF 或 OTF 字体文件。');
        fontFile.value = '';
        return;
      }
      if (file.size > MAX_FONT_BYTES) {
        toast('warning', '字体文件不能超过 12 MB。');
        fontFile.value = '';
        return;
      }
      try {
      const blob = new Blob([await readFileAsArrayBuffer(file)], { type: format.mime });
        const record = { name: file.name, format: format.format, blob };
        const previous = await readStoredFont();
        await writeStoredFont(record);
        try {
          if (!await installFontBlob(blob)) throw new Error('字体加载已被更新操作取代。');
        } catch (error) {
          if (previous) await writeStoredFont(previous);
          else await deleteStoredFont();
          throw error;
        }
        const nextSettings = getSettings();
        nextSettings.importedFontName = file.name;
        nextSettings.importedFontEnabled = true;
        persistSettings();
        applyTypography(nextSettings);
        importedFontEnabled.checked = true;
        setFontStatus(`已导入并应用：${file.name}`, true);
        toast('success', '字体已保存在当前用户端并应用到聊天正文。');
      } catch (error) {
        console.error('[长夜&机械之心插件] 字体导入失败。', error);
        setFontStatus(`导入失败：${error.message || '请检查字体文件后重试'}`);
        toast('error', '字体导入失败，请确认文件有效且当前用户端允许本地存储。');
      } finally {
        fontFile.value = '';
      }
    });
    removeFont.addEventListener('click', async () => {
      try {
        await deleteStoredFont();
        clearActiveFont();
        const nextSettings = getSettings();
        nextSettings.importedFontName = '';
        nextSettings.importedFontEnabled = false;
        persistSettings();
        applyTypography(nextSettings);
        importedFontEnabled.checked = false;
        setFontStatus('已移除字体');
        toast('success', '导入字体已从当前浏览器移除。');
      } catch (error) {
        console.error('[长夜&机械之心插件] 字体移除失败。', error);
        toast('error', '字体移除失败，请稍后重试。');
      }
    });

    for (const input of panel.querySelectorAll('[data-lmh-color]')) {
      const key = input.dataset.lmhColor;
      input.value = safeHex(settings.colors[key], DEFAULT_SETTINGS.colors[key]);
      input.addEventListener('input', () => {
        const current = getSettings();
        current.colors[key] = safeHex(input.value, DEFAULT_SETTINGS.colors[key]);
        current.colorPreset = 'custom';
        current.themeMode = 'custom';
        colorPreset.value = 'custom';
        themeMode.value = 'custom';
        persistSettings();
        applyTheme();
      });
    }

    panel.querySelector('[data-lmh-action="addMemory"]').addEventListener('click', async () => {
      const input = panel.querySelector('[data-lmh="memoryInput"]');
      const text = String(input.value || '').trim();
      if (!text) {
        toast('warning', '先输入要保存的记忆内容。');
        return;
      }
      if (text.length > MAX_MEMORY_TEXT) {
        toast('warning', `单条记忆最多 ${MAX_MEMORY_TEXT} 个字符。`);
        return;
      }
      const current = readMemories();
      if (current.length >= MAX_MEMORY_ENTRIES) {
        toast('warning', `当前聊天最多保存 ${MAX_MEMORY_ENTRIES} 条记忆；可先删除旧条目。`);
        return;
      }
      try {
        const next = [...current, { id: makeId(), text, enabled: true }];
        if (!await saveMemories(next)) {
          toast('warning', '请先打开一个聊天，再保存记忆。');
          return;
        }
        input.value = '';
        renderMemories();
        toast('success', '记忆已保存到当前聊天。');
      } catch (error) {
        console.error('[长夜&机械之心插件] 聊天记忆保存失败。', error);
        toast('error', '记忆保存失败，请稍后重试。');
      }
    });
  }

  function mountSettingsUI() {
    const container = document.querySelector('#extensions_settings2') || document.querySelector('#extensions_settings');
    if (!container || document.getElementById(UI_ID)) return;

    uiRoot = getPanelMarkup();
    container.appendChild(uiRoot);
    bindSettings(uiRoot);
    renderMemories();
    applyTheme();
    if (detectClientCapabilities(window, document).importedFont) void restoreImportedFont();
  }

  function onChatChanged() {
    clearPrompt();
    renderMemories();
    connectToChat();
  }

  function listen(eventSource, eventType, handler) {
    const removeListener = subscribeToClientEvent(eventSource, eventType, handler);
    if (typeof removeListener !== 'function') return false;
    teardown.push(removeListener);
    return true;
  }

  function bindRuntimeEvents(context) {
    const eventSource = context?.eventSource;
    if (!eventSource || eventSource === boundEventSource) return;
    for (const removeListener of teardown.splice(0)) {
      try { removeListener(); } catch { /* no-op */ }
    }
    boundEventSource = null;
    const eventTypes = context.eventTypes || context.event_types || {};
    const allEventsBound = [
      listen(eventSource, eventTypes.APP_READY || 'APP_READY', initialize),
      listen(eventSource, eventTypes.CHAT_CHANGED || 'CHAT_CHANGED', onChatChanged),
      listen(eventSource, eventTypes.THEME_UPDATED || 'THEME_UPDATED', applyTheme),
    ].every(Boolean);
    if (allEventsBound) boundEventSource = eventSource;
    else {
      for (const removeListener of teardown.splice(0)) {
        try { removeListener(); } catch { /* no-op */ }
      }
    }
  }

  function observeClientSurfaces() {
    if (bootstrapObserverCleanup || !document.documentElement) return;
    bootstrapObserverCleanup = observeUntilReady({
      doc: document,
      onChange: () => {
        if (disposed) return;
        if (document.querySelector('#chat')) connectToChat();
        if (document.querySelector('#extensions_settings2, #extensions_settings')) mountSettingsUI();
      },
      isReady: () => !!document.querySelector('#chat')
        && !!document.querySelector('#extensions_settings2, #extensions_settings'),
    });
  }

  function initialize() {
    const context = getContext();
    if (!context) return false;
    disposed = false;
    getSettings();
    applyTheme();
    mountSettingsUI();
    bindAvatarZoomClick();
    const settings = getSettings();
    if (detectClientCapabilities(window, document).importedFont) void restoreImportedFont();
    connectToChat();
    observeClientSurfaces();
    runtimeInitialized = true;
    return true;
  }

  function cleanup() {
    flushPendingRoleplayRules();
    disposed = true;
    if (zoomAvatarClickBound) {
      document.removeEventListener('click', handleAvatarZoomClick, true);
      zoomAvatarClickBound = false;
    }
    clearTimeout(runtimeBootstrapTimer);
    runtimeBootstrapTimer = null;
    bootstrapObserverCleanup?.();
    bootstrapObserverCleanup = null;
    runtimeInitialized = false;
    boundEventSource = null;
    lastPolledChatId = null;
    disconnectChatObserver();
    for (const removeListener of teardown.splice(0)) {
      try { removeListener(); } catch { /* no-op */ }
    }
    clearPrompt();
    clearActiveFont();
    document.documentElement?.classList.remove('jy-lmh-invert', 'jy-lmh-custom');
    for (const property of [...THEME_COLOR_VARS, '--jy-lmh-dialogue-font-style', '--jy-lmh-narration-font-style', '--jy-lmh-chat-font-family']) {
      document.documentElement?.style.removeProperty(property);
    }
    document.getElementById(UI_ID)?.remove();
    uiRoot = null;
  }

  // Stop observers/listeners left by an earlier script evaluation or extension version.
  try { globalThis[CLEANUP_KEY]?.(); } catch { /* no-op */ }
  try { globalThis[LEGACY_EXTENSION_KEY]?.disconnect?.(); } catch { /* no-op */ }
  try { globalThis[LEGACY_BOOTSTRAP_KEY]?.disconnect?.(); } catch { /* no-op */ }

  globalThis[CLEANUP_KEY] = cleanup;

  function bootstrapRuntime() {
    const context = getContext();
    if (context) {
      bindRuntimeEvents(context);
      if (!runtimeInitialized) initialize();
      if (!context.eventSource) connectToChat();
      const chatId = currentChatId(context);
      if (lastPolledChatId !== null && chatId !== lastPolledChatId) onChatChanged();
      lastPolledChatId = chatId;
      if (context.eventSource && boundEventSource) return;
    }
    runtimeBootstrapTimer = setTimeout(bootstrapRuntime, context ? 1200 : 400);
  }

  bootstrapRuntime();
})();
