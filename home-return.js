// On a logo return keep the current drawing surface from the first pixel of
// the wipe through the end of the fade. Use the real home page as the source
// of the markup, styles and script order so the two entry paths stay in sync.
export async function prepareHome(url, signal) {
  const response = await fetch(url, {signal});
  if (!response.ok || response.redirected) throw new Error('Home page unavailable');
  const html = await response.text();
  const page = new DOMParser().parseFromString(html, 'text/html');
  if (!page.querySelector('main .hero .intro')) throw new Error('Missing home scene');

  const asset = (node, name) => new URL(node.getAttribute(name), url).href;
  const existing = [...document.querySelectorAll('link[rel="stylesheet"]')];
  const styles = [...page.querySelectorAll('link[rel="stylesheet"]')].map(node => {
    const sheet = document.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = asset(node, 'href');
    sheet.media = 'not all';
    return sheet;
  });
  const scripts = [...page.querySelectorAll('script[defer][src], script[data-zoom]')];
  const load = node => new Promise((resolve, reject) => {
    node.onload = resolve;
    node.onerror = () => reject(new Error('Could not load ' + (node.src || node.href)));
    document.head.append(node);
  });
  signal.throwIfAborted();
  signal.addEventListener('abort', () => styles.forEach(sheet => sheet.remove()), {once:true});
  await Promise.all(styles.map(load));

  return async () => {
    signal.throwIfAborted();
    document.dispatchEvent(new Event('portfolio-unmount'));
    for (const video of document.querySelectorAll('video')) video.pause();
    history.pushState(null, '', url);
    document.title = page.title;
    document.body.replaceWith(document.importNode(page.body, true));
    for (const sheet of styles) sheet.media = 'all';
    for (const sheet of existing) sheet.remove();
    scrollTo({top:0, behavior:'instant'});

    // Ordered classic scripts share the drawing helpers and edit controls.
    await Promise.all(scripts.map(source => {
      if (source.hasAttribute('data-zoom') && window.createDitherZoom) return;
      const script = document.createElement('script');
      script.async = false;
      script.src = asset(source, 'src');
      return load(script);
    }));
  };
}
