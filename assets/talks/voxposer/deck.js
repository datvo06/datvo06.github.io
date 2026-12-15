window.initVoxposerDeck = function initVoxposerDeck({
  mergedSlides = {},
  sections = [],
  onReady = null,
} = {}) {
  function redirectMergedHash() {
    const linkedSlide = location.hash.split('/')[1];
    if (!linkedSlide || !Object.hasOwn(mergedSlides, linkedSlide)) return false;
    const target = mergedSlides[linkedSlide];
    if (target.includes('.html')) {
      window.location.replace(target);
      return true;
    }
    history.replaceState(null, '', `#/${target}`);
    return false;
  }

  if (redirectMergedHash()) return;
  window.addEventListener('hashchange', redirectMergedHash);

  Reveal.initialize({
    controls: true,
    progress: true,
    hash: true,
    slideNumber: 'c/t',
    transition: 'none',
    width: 1280,
    height: 760,
    margin: 0.05,
    plugins: [RevealHighlight, RevealNotes],
  }).then(() => {
    const position = document.querySelector('.research-position');
    if (position) {
      const slides = Array.from(document.querySelectorAll('.slides > section'));
      function showPosition() {
        const current = slides.indexOf(Reveal.getCurrentSlide());
        const stage = sections.findLast(([id]) => {
          const idx = slides.findIndex(slide => slide.id === id);
          return idx !== -1 && idx <= current;
        });
        position.hidden = !stage;
        position.textContent = stage ? `${stage[1]} · Map` : '';
      }
      Reveal.on('slidechanged', showPosition);
      showPosition();
    }

    // Synchronized video playback controls
    document.querySelectorAll('[data-play-together]').forEach(button => {
      button.addEventListener('click', async () => {
        const videos = [...button.closest('section').querySelectorAll('video')];
        videos.forEach(video => { video.currentTime = 0; video.playbackRate = 1; });
        const results = await Promise.allSettled(videos.map(video => video.play()));
        button.textContent = results.some(result => result.status === 'rejected')
          ? 'Playback blocked: use video controls' : 'Restart together';
      });
    });
    document.querySelectorAll('[data-pause-together]').forEach(button => {
      button.addEventListener('click', () => {
        button.closest('section').querySelectorAll('video').forEach(video => video.pause());
      });
    });

    // Inline keep-track-style code reference panels
    const references = Array.from(document.querySelectorAll('.code-reference'));
    function setRefOpen(reference, open) {
      reference.classList.toggle('open', open);
      reference.classList.toggle('dismissed', !open && reference.matches(':hover'));
      const btn = reference.querySelector('button');
      if (btn) btn.setAttribute('aria-expanded', String(open));
    }
    for (const reference of references) {
      setRefOpen(reference, false);
      reference.addEventListener('mouseleave', () => reference.classList.remove('dismissed'));
      const btn = reference.querySelector('button');
      if (btn) {
        btn.addEventListener('click', event => {
          event.stopPropagation();
          setRefOpen(reference, !reference.classList.contains('open'));
        });
      }
    }
    document.addEventListener('click', event => {
      for (const reference of references) {
        if (reference.classList.contains('open') && !reference.contains(event.target)) {
          setRefOpen(reference, false);
        }
      }
    });

    // Floating multi-block JSON code inspector
    const codePanel = document.getElementById('code-panel');
    let closeCode = () => {};
    if (codePanel) {
      const codeContent = document.getElementById('code-content');
      const codeBlock = document.getElementById('code-block');
      const codeStatus = document.getElementById('code-panel-status');
      const codePin = document.getElementById('code-pin');
      const codeCache = new Map();
      let codeTrigger, codeBlocks = [], codePinned = false, codeHideTimer, codeRequest = 0;

      document.querySelectorAll('a[href*="generated-code"]').forEach(link => {
        if (!link.dataset.codeSource) {
          link.dataset.codeSource = link.getAttribute('href').replace(/\.txt$/, '.json');
        }
        if (!link.dataset.codeTitle) {
          link.dataset.codeTitle = 'Generated code';
        }
      });

      function pinCode() {
        codePinned = true;
        clearTimeout(codeHideTimer);
        codePin.textContent = 'Kept open';
        codePin.disabled = true;
        codeStatus.textContent = 'Saved code. Select a block to inspect; Escape or Close dismisses the panel.';
      }

      closeCode = function closeCodeFn(restoreFocus = false) {
        clearTimeout(codeHideTimer);
        codeRequest++;
        if (codePanel.matches(':popover-open')) codePanel.hidePopover();
        codeTrigger?.setAttribute('aria-expanded', 'false');
        codePinned = false;
        if (restoreFocus) codeTrigger?.focus({ preventScroll: true });
      };

      function scheduleCodeClose() {
        if (!codePinned) codeHideTimer = setTimeout(() => closeCode(), 250);
      }

      function showCodeBlock() {
        const block = codeBlocks[Number(codeBlock.value)];
        codeContent.textContent = block.code;
        codeContent.className = `language-${block.language || 'python'}`;
        delete codeContent.dataset.highlighted;
        if (window.hljs) hljs.highlightElement(codeContent);
        codeContent.parentElement.scrollTop = 0;
      }

      function positionCodePanel() {
        const rect = codeTrigger.getBoundingClientRect();
        const below = innerHeight - rect.bottom;
        const useBelow = below > rect.top;
        codePanel.style.top = `${useBelow ? rect.bottom + 8 : 8}px`;
        codePanel.style.bottom = 'auto';
        codePanel.style.maxHeight = `${Math.max(180, (useBelow ? below : rect.top) - 16)}px`;
      }

      async function openCode(trigger, pin) {
        clearTimeout(codeHideTimer);
        if (codePinned && !pin) return;
        codeTrigger?.setAttribute('aria-expanded', 'false');
        codeTrigger = trigger;
        trigger.setAttribute('aria-expanded', 'true');
        const request = ++codeRequest;
        const source = trigger.dataset.codeSource;
        document.getElementById('code-panel-title').textContent = trigger.dataset.codeTitle || 'Saved source';
        document.getElementById('code-download').href = source;
        codeBlock.replaceChildren();
        codeContent.textContent = 'Loading saved code...';
        codePinned = false;
        codePin.disabled = false;
        codePin.textContent = 'Keep open';
        codeStatus.textContent = 'Hover to preview. Click trigger or Keep open to read and scroll.';
        positionCodePanel();
        codePanel.showPopover();
        if (pin) { pinCode(); document.getElementById('code-close').focus(); }
        try {
          if (!codeCache.has(source)) {
            const response = await fetch(source, { cache: 'no-cache' });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const decoded = response.headers.get('Content-Encoding') === 'gzip';
            const body = source.endsWith('.gz') && !decoded
              ? response.body.pipeThrough(new DecompressionStream('gzip'))
              : response.body;
            codeCache.set(source, await new Response(body).json());
          }
          if (request !== codeRequest) return;
          const loaded = codeCache.get(source);
          const key = trigger.dataset.codeKey;
          if (key && !(key in loaded)) throw new Error(`no saved code for ${key}`);
          codeBlocks = key ? loaded[key] : loaded;
          codeBlock.replaceChildren(...codeBlocks.map((block, index) => new Option(`${index + 1}. ${block.generator}`, index)));
          const run = trigger.dataset.codeRun;
          const index = run ? codeBlocks.findIndex(block => block.run === run) : Number(trigger.dataset.codeBlock || 0);
          if (!Number.isInteger(index) || index < 0 || index >= codeBlocks.length) {
            throw new Error(`no saved code for ${run ?? trigger.dataset.codeBlock}`);
          }
          codeBlock.value = String(index);
          showCodeBlock();
        } catch (error) {
          if (request !== codeRequest) return;
          codeContent.textContent = `Could not load saved code (${error.message}). Use the download link.`;
        }
      }

      document.querySelectorAll('[data-code-source]').forEach(trigger => {
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-controls', 'code-panel');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') openCode(trigger, false); });
        trigger.addEventListener('pointerleave', scheduleCodeClose);
        trigger.addEventListener('click', event => { event.preventDefault(); openCode(trigger, true); });
      });
      codePanel.addEventListener('pointerenter', () => clearTimeout(codeHideTimer));
      codePanel.addEventListener('pointerleave', scheduleCodeClose);
      codePanel.addEventListener('keydown', event => event.stopPropagation());
      codeBlock.addEventListener('change', showCodeBlock);
      codePin.addEventListener('click', pinCode);
      document.getElementById('code-close').addEventListener('click', () => closeCode(true));
      document.addEventListener('pointerdown', event => {
        if (codePanel.matches(':popover-open') && !codePanel.contains(event.target) && !event.target.closest('[data-code-source]')) closeCode();
      });
      window.addEventListener('resize', () => { if (codePanel.matches(':popover-open')) positionCodePanel(); });
    }

    window.addEventListener('keydown', event => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        if (codePanel && codePanel.matches(':popover-open')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          closeCode(true);
          return;
        }
        const open = references.filter(r => r.classList.contains('open'));
        if (open.length) {
          for (const ref of open) {
            const focusInside = ref.contains(document.activeElement);
            setRefOpen(ref, false);
            if (focusInside) ref.querySelector('button')?.focus();
          }
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }
    }, true);

    Reveal.on('slidechanged', () => {
      references.forEach(ref => setRefOpen(ref, false));
      closeCode();
    });

    if (typeof onReady === 'function') {
      onReady(Reveal, { closeCode });
    }
    Reveal.layout();
  });
};
