(() => {
  const extensionKey = '__jyMessageIdAndOriginalAvatar';
  const bootstrapKey = '__jyMessageIdAndOriginalAvatarBootstrap';

  // 重新载入脚本时清理旧观察器，避免重复运行。
  globalThis[extensionKey]?.disconnect?.();
  globalThis[bootstrapKey]?.disconnect?.();

  function moveMessageId(message) {
    if (!(message instanceof Element)) return;

    const messageId = message.querySelector('.mesIDDisplay');
    const name = message.querySelector('.ch_name .name_text, .ch_name .mes_name_text');
    if (!messageId || !name?.parentElement) return;

    // 贴在名字后面；同一元素仍由 SillyTavern 更新编号文本。
    const nameRow = name.parentElement;
    if (messageId.parentElement !== nameRow || name.nextElementSibling !== messageId) {
      nameRow.insertBefore(messageId, name.nextSibling);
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

      // 与 SillyTavern 官方 formatCharacterAvatar 的 characters/<filename> 路径一致。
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

    const currentUrl = new URL(image.getAttribute('src') || image.src, document.baseURI).href;
    if (currentUrl === originalUrl) return;

    // 记录原缩略图作为安全回退；若原图不存在则恢复缩略图。
    image.dataset.jyOriginalAvatarSrc = originalUrl;
    image.dataset.jyAvatarThumbnailFallback = currentUrl;
    image.src = originalUrl;
  }

  function processMessage(message) {
    moveMessageId(message);
    useOriginalCharacterAvatar(message);
  }

  function scan(root) {
    if (root instanceof Element && root.matches('.mes')) processMessage(root);
    root.querySelectorAll?.('.mes').forEach(processMessage);
  }

  function connectToChat() {
    const chat = document.querySelector('#chat');
    if (!chat) return false;

    const handleImageError = (event) => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement)) return;

      const originalUrl = image.dataset.jyOriginalAvatarSrc;
      const thumbnailFallback = image.dataset.jyAvatarThumbnailFallback;
      if (!originalUrl || !thumbnailFallback) return;

      const failedUrl = new URL(image.currentSrc || image.src, document.baseURI).href;
      if (failedUrl !== originalUrl) return;

      image.dataset.jyOriginalAvatarFailed = originalUrl;
      delete image.dataset.jyOriginalAvatarSrc;
      delete image.dataset.jyAvatarThumbnailFallback;
      image.src = thumbnailFallback;
      // 让 SillyTavern 的缺失图片处理只在缩略图也加载失败时运行。
      event.stopImmediatePropagation();
    };

    chat.addEventListener('error', handleImageError, true);
    scan(chat);

    const observer = new MutationObserver((records) => {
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
    observer.observe(chat, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['src'],
    });

    globalThis[extensionKey] = {
      observer,
      disconnect() {
        observer.disconnect();
        chat.removeEventListener('error', handleImageError, true);
      },
    };
    return true;
  }

  if (!connectToChat()) {
    const bootstrap = new MutationObserver(() => {
      if (connectToChat()) bootstrap.disconnect();
    });
    bootstrap.observe(document.documentElement, { childList: true, subtree: true });
    globalThis[bootstrapKey] = bootstrap;
  }
})();
