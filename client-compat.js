export function detectClientCapabilities(win = globalThis, doc = win.document) {
  let coarsePointer = false;
  try {
    coarsePointer = !!win.matchMedia?.('(pointer: coarse)')?.matches;
  } catch {
    // Some embedded webviews expose matchMedia but reject individual media queries.
  }

  const width = Number(
    win.visualViewport?.width
      || doc?.documentElement?.clientWidth
      || win.innerWidth
      || 0,
  );
  const touch = coarsePointer || Number(win.navigator?.maxTouchPoints || 0) > 0;
  const formFactor = width > 0 && width <= 640
    ? 'phone'
    : width > 0 && width <= 1024
      ? 'tablet'
      : 'desktop';
  let indexedDB = false;
  let fontLoading = false;
  try {
    indexedDB = typeof win.indexedDB?.open === 'function';
    fontLoading = typeof win.FontFace === 'function'
      && typeof doc?.fonts?.add === 'function'
      && typeof win.URL?.createObjectURL === 'function';
  } catch {
    // Privacy-restricted webviews may throw when exposing storage-related APIs.
  }

  return {
    formFactor,
    touch,
    indexedDB,
    fontLoading,
    importedFont: indexedDB && fontLoading,
  };
}

export function subscribeToClientEvent(source, type, handler) {
  if (!source || !type || typeof handler !== 'function') return null;

  const removeEmitterListener = typeof source.removeListener === 'function'
    ? source.removeListener
    : source.off;
  if (typeof source.on === 'function' && typeof removeEmitterListener === 'function') {
    try {
      source.on(type, handler);
      return () => removeEmitterListener.call(source, type, handler);
    } catch {
      // Try the DOM event API below when an emitter-shaped adapter rejects this event.
    }
  }

  if (typeof source.addEventListener === 'function' && typeof source.removeEventListener === 'function') {
    try {
      source.addEventListener(type, handler);
      return () => source.removeEventListener(type, handler);
    } catch {
      // Unsupported event sources fall back to the extension's runtime polling.
    }
  }

  return null;
}

export function readFileAsArrayBuffer(file, win = globalThis) {
  if (typeof file?.arrayBuffer === 'function') return file.arrayBuffer();

  const Reader = win.FileReader;
  if (typeof Reader !== 'function') {
    return Promise.reject(new Error('当前客户端无法读取所选文件。'));
  }

  return new Promise((resolve, reject) => {
    const reader = new Reader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('读取文件失败。'));
    reader.onabort = () => reject(new Error('文件读取已取消。'));
    reader.readAsArrayBuffer(file);
  });
}

export function observeUntilReady({
  doc = globalThis.document,
  isReady,
  onChange,
  pollInterval = 400,
}) {
  let stopped = false;
  let observer = null;
  let timer = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    observer?.disconnect();
    if (timer !== null) globalThis.clearInterval(timer);
    observer = null;
    timer = null;
  };

  const check = () => {
    if (stopped) return;
    try {
      onChange?.();
      if (isReady?.()) stop();
    } catch (error) {
      console.warn('[长夜&机械之心插件] 等待客户端界面时发生错误。', error);
    }
  };

  const root = doc?.documentElement;
  const Observer = doc?.defaultView?.MutationObserver || globalThis.MutationObserver;
  if (root && typeof Observer === 'function') {
    observer = new Observer(check);
    observer.observe(root, { childList: true, subtree: true });
  } else {
    timer = globalThis.setInterval(check, Math.max(100, pollInterval));
  }

  check();
  return stop;
}
