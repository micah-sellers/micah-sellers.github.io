/* Fetch a page's HTML the moment a link to it is hovered, focused or touched, so the click
   lands on a warm cache. Same-origin pages only, each once; off when the visitor saves data. */
(() => {
  if (navigator.connection?.saveData) return;
  const seen = new Set([location.href.split("#")[0]]);
  function warm(e) {
    const a = e.target.closest?.("a[href]");
    if (!a || a.origin !== location.origin || a.hasAttribute("download")) return;
    const url = a.href.split("#")[0];
    if (seen.has(url)) return;
    seen.add(url);
    document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: url }));
  }
  for (const type of ["pointerover", "focusin", "touchstart"]) document.addEventListener(type, warm, { passive: true });
})();
