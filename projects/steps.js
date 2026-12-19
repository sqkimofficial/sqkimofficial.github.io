// Keep each screenshot in the page and use its original zoom button for the preview.
const canPreview = matchMedia('(min-width:810px) and (hover:hover)');
for (const group of document.querySelectorAll('.sequence')) {
  const frames = [...group.querySelectorAll('.plate')];
  const preview = document.createElement('div');
  preview.className = 'sequence-preview';
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.className = 'guide-media';
  preview.append(zoom);
  let current;

  function show(frame) {
    if (!canPreview.matches || current === frame.querySelector("button")) return;
    current?.removeAttribute('aria-current');
    current = frame.querySelector('button');
    current.setAttribute('aria-current', 'true');
    preview.classList.toggle('screen-shot', frame.classList.contains('screen-shot'));
    zoom.setAttribute('aria-label', current.getAttribute('aria-label'));
    const artwork = current.querySelector('.artwork') || current.querySelector('img');
    zoom.replaceChildren(artwork.cloneNode(true));
  }

  function layout() {
    if (canPreview.matches) {
      show(frames[0]);
      group.prepend(preview);
    } else {
      preview.remove();
      current?.removeAttribute('aria-current');
      current = null;
    }
  }

  for (const frame of frames) {
    frame.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'touch') show(frame);
    });
    frame.addEventListener('focusin', () => show(frame));
  }
  // Allow an in-text reference to preview the same frame without moving focus.
  group.addEventListener('preview-frame', event => {
    if (frames.includes(event.target)) show(event.target);
  });
  zoom.addEventListener('click', () => current.click());
  canPreview.addEventListener('change', layout);
  layout();
}
