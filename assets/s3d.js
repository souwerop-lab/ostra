// Hero stack: depth from flat layers (assets/img/s3d). hero.jpg is split into a PARTITION: 5 plate layers + a soft glow layer + a blurred under-glow that fills the gaps whose weights sum to 1
// at every pixel, so screen-blending the layers gives hero.jpg back and no pixel exists twice (no double edges).
// Motion: parallax around the vertical axis of the stack (upper plates one way, lower plates the other, centre plate fixed) + a tiny rotateY,
// a sheen that slides over the lit glass, and a collapse on scroll (plates slide together top to bottom, stack shrinks and dims).
// Reduced motion / ?static: nothing runs, the photo stays. Variants for comparison: ?v=1 (calm, default) / ?v=2 (stronger).
(() => {
  const img = document.querySelector(".hero__img");
  if (!img || matchMedia("(prefers-reduced-motion: reduce)").matches || /[?&]static\b/.test(location.search)) return;
  const V = (new URLSearchParams(location.search).get("v") || "1") === "2" ? { A: 10, B: 5, R: 3.5, RX: 2 } : { A: 6, B: 3, R: 2.5, RX: 1.5 };
  const FW = 1671, FH = 941, P = 1800, STEP = 77, fine = matchMedia("(hover:hover) and (pointer:fine)").matches, DIR = "assets/img/s3d/";
  const L = [[410, 179, 853, 288], [411, 349, 851, 202], [412, 426, 849, 209], [413, 503, 847, 216], [414, 580, 845, 223]];
  const load = src => new Promise((res, rej) => { const i = new Image(); i.decoding = "async"; i.onload = () => res(i); i.onerror = rej; i.src = DIR + src; });
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  Promise.all([load("under.webp"), load("base.webp"), ...L.map((_, k) => load(`p${k}.webp`))]).then(ims => {
    const box = document.createElement("div"); box.className = img.className + " s3d"; box.setAttribute("aria-hidden", "true");
    const rig = document.createElement("div"); rig.className = "s3d__r"; box.appendChild(rig);
    const mk = (im, x, y, w, h) => { const d = document.createElement("div"); d.className = "s3d__l"; d.style.cssText = `left:${x / FW * 100}%;top:${y / FH * 100}%;width:${w / FW * 100}%;height:${h / FH * 100}%`; im.draggable = false; d.appendChild(im); rig.appendChild(d); return d; };
    const under = mk(ims[0], 0, 0, FW, FH), base = mk(ims[1], 0, 0, FW, FH), plates = L.map(([x, y, w, h], k) => mk(ims[k + 2], x, y, w, h));
    const sheen = document.createElement("i"); sheen.className = "s3d__s"; rig.appendChild(sheen);
    img.parentNode.insertBefore(box, img.nextSibling);
    let tx = 0, ty = 0, cx = 0, cy = 0, last = performance.now(), vis = true, raf = 0, shown = false;
    const frame = now => {
      raf = 0; const dt = Math.min(64, now - last); last = now;
      if (!fine) { tx = Math.sin(now / 3300) * 0.85; ty = Math.sin(now / 5100) * 0.35; }
      const a = 1 - Math.exp(-dt / 130); cx += (tx - cx) * a; cy += (ty - cy) * a;
      const sc = box.clientWidth / FW, p = clamp(scrollY / (box.parentNode.clientHeight * 0.85)), ps = ease(p);
      rig.style.transform = `perspective(${P}px) rotateY(${(cx * V.R).toFixed(3)}deg) rotateX(${(-cy * V.RX).toFixed(3)}deg) scale(${(1 - 0.2 * ps).toFixed(4)})`;
      let qs = 0;
      plates.forEach((el, k) => {
        const q = ease(clamp((p - 0.07 * k) / 0.6)); qs += q;
        const dx = (k - 2) * V.A * cx * sc, dy = ((k - 2) * V.B * cy + (2 - k) * STEP * q) * sc;
        el.style.transform = `translate3d(${dx.toFixed(2)}px,${dy.toFixed(2)}px,0)`;
        el.style.opacity = (1 - 0.7 * q).toFixed(3);
      });
      base.style.opacity = (1 - qs / 5 * 0.95).toFixed(3); under.style.opacity = (1 - qs / 5 * 0.8).toFixed(3);
      sheen.style.backgroundPosition = `${(50 - cx * 38).toFixed(1)}% 50%`; sheen.style.opacity = (1 - ps).toFixed(3);
      if (!shown) { shown = true; requestAnimationFrame(() => { img.style.visibility = "hidden"; img.style.opacity = "0"; document.documentElement.classList.add("s3d-on"); }); }
      if (vis) raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf && vis) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) kick(); }, { rootMargin: "40px" }).observe(document.querySelector(".hero"));
    if (fine) {
      addEventListener("pointermove", e => { tx = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); ty = clamp(e.clientY / innerHeight * 2 - 1, -1, 1); }, { passive: true });
      document.addEventListener("pointerleave", () => { tx = 0; ty = 0; });
    }
    addEventListener("scroll", kick, { passive: true });
    kick();
  }).catch(() => {});
})();
