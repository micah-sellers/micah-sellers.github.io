/* Background model for a project page, from the bake named in <body data-frames>: a still
   frame that decodes out of noise on load, same language as the index preview.
   Glyphs near text fade toward the paper in whole-character steps: the art is split into
   one <pre> per step, each holding only the glyphs at that step's colour. */
(() => {
  const box = document.getElementById("bg"), url = document.body.dataset.frames;
  if (!box || !url) return;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MIX = [6, 22, 42, 66, 100];                      // % of --faint per step, nearest text first
  const REACH = 4;                                       // cells from text until full strength
  const TEXT = "h1, article h2, .lead, section h3, section p, .next, footer a";
  const GIB = "!@#$%^&*=+[]{}|;:<>?/~";
  const hash = (a, b) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  const layers = MIX.map((m) => {
    const p = document.createElement("pre");
    p.style.color = m === 100 ? "var(--faint)" : `color-mix(in oklab, var(--faint) ${m}%, var(--paper))`;
    box.appendChild(p); return p;
  });
  const shown = layers.map(() => "");

  let B = null, mask = null, swapT = REDUCED ? 1 : 0, last = 0, raf = 0, frame = "";

  // step index for every character slot (rows x (cols + 1), the +1 being the newline)
  function measure() {
    if (!B) return;
    const W = B.cols + 1, r = box.getBoundingClientRect(), cw = r.width / B.cols, ch = r.height / B.rows;
    const rects = [];
    const range = document.createRange();
    for (const el of document.querySelectorAll(TEXT)) {
      range.selectNodeContents(el);
      for (const q of range.getClientRects()) if (q.width && q.bottom > 0 && q.top < innerHeight) rects.push(q);
    }
    mask = new Uint8Array(B.rows * W);
    const top = MIX.length - 1;
    for (let y = 0; y < B.rows; y++) {
      const cy = r.top + (y + .5) * ch;
      if (cy < -ch || cy > innerHeight + ch) { mask.fill(top, y * W, y * W + W); continue; }
      for (let x = 0; x < B.cols; x++) {
        const cx = r.left + (x + .5) * cw;
        let d = Infinity;
        for (const q of rects) {
          const dx = Math.max(q.left - cx, 0, cx - q.right) / cw, dy = Math.max(q.top - cy, 0, cy - q.bottom) / ch;
          d = Math.min(d, Math.hypot(dx, dy));
        }
        mask[y * W + x] = d <= 0 ? 0 : Math.min(top, 1 + Math.floor(d / REACH * (top - 1)));
      }
    }
    paint(true);
  }

  function paint(force) {
    if (!frame || !mask) return;
    const out = layers.map(() => []);
    for (let i = 0; i < frame.length; i++) {
      const c = frame[i];
      if (c === "\n" || c === " ") { for (const o of out) o.push(c); continue; }
      const k = mask[i] ?? MIX.length - 1;
      for (let j = 0; j < out.length; j++) out[j].push(j === k ? c : " ");
    }
    out.forEach((o, j) => { const s = o.join(""); if (force || s !== shown[j]) { layers[j].textContent = s; shown[j] = s; } });
  }

  // A random still frame per visit. Two small signs of life, both off under reduced motion:
  // hovering the project title turns the model a little (or, for a video bake with <body data-hover="clip">,
  // plays a short clip at real speed and stops there), and every 20-30 s a few glyphs scramble and settle.
  const SPIN = 2.6;                                      // seconds the hover turn takes
  const NUDGE = .08;                                     // share of a full rotation per hover
  const CLIP = 3;                                        // seconds of video per hover
  const IS_CLIP = document.body.dataset.hover === "clip";
  const GLITCH = { every: [20, 30], len: .9, share: .05 };   // seconds between, seconds long, share of glyphs hit
  let good = [], at = 0, spin = null, glitch = null;
  function pickFrames() {                                // skip near-empty frames (the thermal video has blank stretches)
    const n = B.frames.map((f) => f.length - (f.match(/[ \n]/g) || []).length), max = Math.max(...n);
    good = n.flatMap((c, i) => c >= max * .4 ? [i] : []);
    at = Math.floor(Math.random() * good.length);
  }
  function startSpin() { if (!REDUCED && good.length && !spin) { spin = { from: at, t0: performance.now() }; kick(); } }
  function scheduleGlitch() {
    if (REDUCED) return;
    const [a, b] = GLITCH.every;
    setTimeout(() => { if (!document.hidden && !spin) { glitch = { t0: performance.now(), seed: Math.random() * 1e9 | 0 }; kick(); } scheduleGlitch(); },
      (a + Math.random() * (b - a)) * 1000);
  }

  function draw(now) {
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    swapT = Math.min(1, swapT + dt / .6);
    if (spin) {
      const sec = (now - spin.t0) / 1000;
      if (IS_CLIP) {                                     // real-time playback, ends on a new still
        at = (spin.from + Math.floor(Math.min(sec, CLIP) * B.fps)) % good.length;
        if (sec >= CLIP) spin = null;
      } else {
        const p = Math.min(1, sec / SPIN), e = p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;   // ease in-out
        at = (spin.from + Math.round(e * good.length * NUDGE)) % good.length;   // a small turn, eased in and out
        if (p >= 1) spin = null;
      }
    }
    let s = B.frames[good[at % good.length]];
    const tick = Math.floor(now / 50);
    if (swapT < 1) {
      s = Array.from(s, (ch, i) => ch === " " || ch === "\n" || hash(i, 7) <= swapT ? ch : GIB[Math.floor(hash(i, tick) * GIB.length)]).join("");
    } else if (glitch) {
      const p = (now - glitch.t0) / 1000 / GLITCH.len, hit = GLITCH.share * (1 - p);   // fewer glyphs stay scrambled as it settles
      if (p >= 1) glitch = null;
      else s = Array.from(s, (ch, i) => ch === " " || ch === "\n" || hash(i, glitch.seed) >= hit ? ch : GIB[Math.floor(hash(i, tick) * GIB.length)]).join("");
    }
    if (s !== frame) { frame = s; paint(false); }
  }
  function loop(now) {
    raf = 0;
    if (document.hidden || !B) { last = 0; return; }
    draw(now);
    if (swapT < 1 || spin || glitch) raf = requestAnimationFrame(loop); else last = 0;
  }
  const kick = () => { if (!raf && B && !document.hidden) raf = requestAnimationFrame(loop); };

  let pending = 0;                                       // re-measure at most once per frame
  const remeasure = () => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; measure(); }); };

  fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((j) => { B = j; box.style.setProperty("--cols", B.cols); box.style.setProperty("--rows", B.rows); pickFrames(); measure(); kick(); })
    .catch((e) => console.warn("background: could not load", url, e));
  addEventListener("scroll", remeasure, { passive: true });
  document.querySelector("article h2")?.addEventListener("pointerenter", startSpin);
  scheduleGlitch();
  addEventListener("resize", remeasure);
  document.fonts?.ready.then(remeasure);
  document.addEventListener("visibilitychange", kick);
})();

/* The empty margin left of the text is a link back to the index; the footer's "back" covers
   keyboards and screens too narrow to have a margin. */
(() => {
  const main = document.querySelector("main");
  const a = Object.assign(document.createElement("a"), { className: "gutter", href: "../", tabIndex: -1 });
  a.setAttribute("aria-hidden", "true");
  document.body.appendChild(a);
  function size() {                                      // from the screen edge to where the text starts
    const edge = main.getBoundingClientRect().left + parseFloat(getComputedStyle(main).paddingLeft);
    a.style.width = edge + "px";
    a.hidden = edge < 64;
  }
  addEventListener("resize", size);
  size();
})();

/* Pictures in the text (<a class="pic" href="..." title="caption">). A plain click opens the
   picture in a lightbox over the page; modified clicks still open it in a new tab as a normal link.
   Click or tap anywhere, or press Esc, to close; arrow keys step through the page's pictures. */
(() => {
  const pics = () => [...document.querySelectorAll("a.pic")];
  const caption = (a) => (a.title || a.textContent).trim();
  for (const a of pics()) if (!a.textContent.trim() && !a.getAttribute("aria-label"))
    a.setAttribute("aria-label", caption(a) ? "picture: " + caption(a) : "picture");

  let box, img, cap, count, at = 0, from = null;
  function build() {
    box = document.createElement("dialog");
    box.className = "lightbox";
    box.setAttribute("aria-label", "picture");
    box.innerHTML = '<figure><img alt=""><figcaption><span class="cap"></span><span class="count"></span></figcaption></figure>';
    img = box.querySelector("img"); cap = box.querySelector(".cap"); count = box.querySelector(".count");
    img.addEventListener("load", () => img.classList.add("ready"));
    img.addEventListener("error", () => { cap.textContent = "couldn't load " + decodeURI(img.src.split("/").slice(-2).join("/")); cap.className = "cap err"; });
    box.addEventListener("click", () => box.close());
    box.addEventListener("close", () => { img.removeAttribute("src"); from?.focus({ preventScroll: true }); });
    box.addEventListener("keydown", (e) => {
      const list = pics();
      if (list.length < 2) return;
      if (e.key === "ArrowRight") show(list, (at + 1) % list.length);
      else if (e.key === "ArrowLeft") show(list, (at - 1 + list.length) % list.length);
    });
    document.body.appendChild(box);
  }
  function show(list, i) {
    at = i; from = list[i];
    img.classList.remove("ready");
    cap.className = "cap";
    cap.textContent = caption(list[i]);
    img.alt = caption(list[i]);
    count.textContent = list.length > 1 ? `${i + 1} / ${list.length}` : "";
    img.src = list[i].href;
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a.pic");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!box) build();
    show(pics(), pics().indexOf(a));
    box.showModal();
  });
})();
