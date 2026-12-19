// Bounds in each uncropped image, expressed as percentages (left, top, width, height).
(() => {
  const regions = {
    filters: ['library-first-page', 16, 13, 55, 10],
    grid: ['library-first-page', 16, 25, 82, 64],
    tags: ['library-first-cards', 20, 17, 56, 9],
    logos: ['library-first-cards', 3, 3, 15, 23],
    cutoff: ['library-first-page', 22, 79, 21, 5],
    names: ['library-final-cards', 13, 5, 30, 13],
    search: ['library-final-page', 15, 21, 69, 6],
    'smaller-logos': ['library-final-cards', 4.6, 4.3, 9.6, 14.5],
    star: ['library-final-cards', 88, 73, 8, 12],
    favorites: ['library-final-page', 25, 15, 8, 6],
    metrics: ['summary-0', 16.5, 26, 42.5, 19],
    charts: ['summary-0', 16.5, 47, 42.5, 30],
    comparison: ['summary-0', 61, 22.5, 36, 75],
    modes: ['summary-1', 23, 41, 57, 43],
    code: ['summary-2', 23, 43, 57, 42],
    performance: ['benchmark-revised', 8, 57, 88, 42],
    table: ['benchmark-revised', 8, 63, 50, 36.5],
    bars: ['benchmark-revised', 31.5, 33, 64, 23.5],
    compatibility: ['benchmark-revised', 8, 33, 23.5, 23.5],
    guide: ['benchmark-experiment', 45, 19, 53, 52.5],
    sample: ['benchmark-experiment', 46, 29, 51, 42],
    benchmarks: ['benchmark-experiment', 5.5, 19, 39, 53],
    sdk: ['popup-0', 8.5, 31, 81, 55],
    prompt: ['popup-1', 55, 28, 35, 56.5],
    implement: ['popup-0', 7, 14, 42, 6],
    generate: ['popup-1', 49, 14, 42, 6],
    'prompt-window': ['popup-1', 6.6, 20.2, 84.6, 71]
  };

  const modal = document.querySelector('dialog');
  const artwork = modal.querySelector('.artwork');
  modal.addEventListener('close', () => artwork.querySelector('.note-regions')?.remove());

  function outline([, x, y, w, h]) {
    const box = document.createElement('span');
    box.className = 'region';
    box.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + w + '%;height:' + h + '%';
    return box;
  }

  for (const rows of document.querySelectorAll('.rows')) {
    const marker = document.createElement('span');
    marker.className = 'note-regions';
    marker.setAttribute('aria-hidden', 'true');
    const targets = new Set();
    let currentFrame;

    function clear() {
      marker.remove();
      rows.querySelector('[aria-current]')?.removeAttribute('aria-current');
      currentFrame = null;
    }

    function mark(button, activate = false) {
      clear();
      if (!button || !rows.getClientRects().length) return;
      const key = button.dataset.region;
      const frame = document.getElementById(regions[key][0]);
      marker.replaceChildren(outline(regions[key]));
      if (!canPreview.matches) {
        // Stacked layouts open the target in the existing viewer, keeping the scroll position.
        if (activate) {
          frame.querySelector('.guide-media').click();
          artwork.append(marker.cloneNode(true));
        }
        return;
      }
      const gallery = frame.closest('.sequence');
      if (gallery) frame.dispatchEvent(new Event('preview-frame', {bubbles:true}));
      const surface = gallery ? gallery.querySelector('.sequence-preview button') : frame.querySelector('.guide-media');
      surface.append(marker);
      button.setAttribute('aria-current', 'true');
      currentFrame = frame;
    }

    const sync = () => mark(rows.querySelector('details[open] [data-region]'));
    for (const row of rows.querySelectorAll('details')) row.addEventListener('toggle', sync);
    for (const button of rows.querySelectorAll('[data-region]')) {
      const id = regions[button.dataset.region][0];
      const frame = document.getElementById(id);
      targets.add(frame);
      button.setAttribute('aria-controls', id);
      button.addEventListener('pointerenter', event => {
        if (event.pointerType !== 'touch') mark(button);
      });
      button.addEventListener('focus', () => mark(button));
      button.addEventListener('click', () => mark(button, true));
    }
    for (const frame of targets) {
      if (frame.closest('.sequence')) {
        frame.addEventListener('pointerenter', clear);
        frame.addEventListener('focusin', clear);
      }
      frame.addEventListener('click', () => {
        if (currentFrame === frame && modal.open) artwork.append(marker.cloneNode(true));
      });
    }
    if (document.body.hasAttribute('data-view')) window.addEventListener('hashchange', sync);
    canPreview.addEventListener('change', sync);
    sync();
  }
})();

// Refer back to Deploy without interrupting the Chat Interface narrative.
(() => {
  const trigger = document.getElementById('prompt-reference');
  if (!trigger) return;
  const preview = document.getElementById('prompt-preview');
  const windowArt = document.querySelector('#popup-1 .prompt-window').cloneNode(true);
  const image = windowArt.querySelector('img');
  image.loading = 'eager';
  image.alt = 'Implement Prompt in the Deployment Guide, with project questions and the generated prompt.';
  preview.append(windowArt);
  let closeTimer;

  function position() {
    const rect = trigger.getBoundingClientRect();
    const paragraph = trigger.parentElement.getBoundingClientRect();
    // Keep the paragraph readable, with a short path from the phrase to the preview.
    const below = innerHeight - Math.min(paragraph.bottom, rect.bottom + 64);
    const above = Math.max(paragraph.top, rect.top - 64);
    const available = Math.max(above, below) - 16;
    preview.style.maxWidth = available * Number(image.getAttribute('width')) / Number(image.getAttribute('height')) + 'px';
    preview.hidden = false;
    const {width, height} = preview.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    preview.style.left = Math.max(12, Math.min(center - width / 2, document.documentElement.clientWidth - width - 12)) + 'px';
    preview.style.top = (below >= above ? innerHeight - below + 4 : above - height - 4) + 'px';
  }
  function open() {
    clearTimeout(closeTimer);
    if (!preview.hidden) return;
    position();
    trigger.setAttribute('aria-expanded', 'true');
  }
  function close() {
    focusObserver.disconnect();
    clearTimeout(closeTimer);
    preview.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
  for (const element of [trigger, preview]) {
    element.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') open();
    });
    element.addEventListener('pointerleave', event => {
      if (event.pointerType !== 'touch' && !trigger.matches(':focus-visible')) closeTimer = setTimeout(close, 200);
    });
  }
  // Tab navigation may start a smooth scroll from several screens away.
  const focusObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && trigger.matches(':focus-visible')) open();
  }, {threshold: 0.5});
  trigger.addEventListener('focus', () => {
    if (trigger.matches(':focus-visible')) focusObserver.observe(trigger);
  });
  trigger.addEventListener('blur', close);
  trigger.addEventListener('click', () => preview.hidden ? open() : close());
  document.addEventListener('pointerdown', event => {
    if (!preview.hidden && !preview.contains(event.target) && event.target !== trigger) close();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  window.addEventListener('scroll', () => {
    if (preview.hidden) return;
    const rect = trigger.getBoundingClientRect();
    if (trigger.matches(':focus-visible') && rect.bottom > 0 && rect.top < innerHeight) position();
    else close();
  }, {passive:true});
  window.addEventListener('resize', close);
})();
