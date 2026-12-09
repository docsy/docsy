// predictygraph plugin entry: configures the vendored library from the
// companion's config block and draws the page's `pdg` code blocks. The library
// follows Docsy's light/dark toggle (`data-bs-theme`) by itself, redrawing
// diagrams that have a `darkTheme`.
(function () {
  'use strict';

  const pdg = window.pdg;
  if (!pdg) return;

  const block = document.querySelector(
    'script[type="application/json"][data-docsy-plugin="predictygraph"]',
  );
  let options = {};
  try {
    options = JSON.parse(block?.textContent || '{}');
  } catch (err) {
    console.error('predictygraph: invalid options', err);
  }
  pdg.initialize({ ...options, startOnLoad: false });

  // Draw on `load`: text is measured with the page's fonts, which are in by
  // then. A block's whole code-listing wrapper goes, copy button included.
  const draw = () => {
    for (const code of document.querySelectorAll('code.language-pdg')) {
      const holder = document.createElement('div');
      holder.className = 'pdg';
      holder.textContent = code.textContent;
      (code.closest('.highlight') ?? code.parentElement).replaceWith(holder);
    }
    pdg.run({ selector: 'div.pdg' });
  };
  if (document.readyState === 'complete') draw();
  else window.addEventListener('load', draw, { once: true });
})();
