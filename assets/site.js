(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fixed = /[?&]static\b/.test(location.search);
  if (fixed) document.documentElement.classList.add("static");

  // reveal: line masks and soft rise, once per block
  const blocks = document.querySelectorAll("section");
  if (reduce || fixed || !("IntersectionObserver" in window)) {
    blocks.forEach(b => b.classList.add("in"));
  } else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -18% 0px" });
    blocks.forEach(b => io.observe(b));
    requestAnimationFrame(() => document.querySelector(".hero").classList.add("in"));
  }

  // slow approach of the glass frames while scrolling
  if (!reduce && !fixed) {
    const frames = [...document.querySelectorAll(".frame")];
    const hero = document.querySelector(".hero__img");
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = innerHeight;
      frames.forEach(f => {
        const r = f.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * .5 + r.height * .5)));
        f.style.setProperty("--p", p.toFixed(3));
      });
      if (hero) hero.style.setProperty("--h", Math.min(1, scrollY / vh).toFixed(3));
    };
    addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener("resize", update);
    update();
  }

  // email check shared by both demo forms (they send nothing)
  const checkEmail = v => !v.trim() ? "Enter your\u00a0work email." : (!/^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v.trim()) ? "That doesn\u2019t look like an\u00a0email address. Use\u00a0the\u00a0form name@company.com." : "");
  const wire = (input, errEl) => {
    input.addEventListener("input", () => { if (!checkEmail(input.value)) { input.removeAttribute("aria-invalid"); errEl.textContent = ""; } });
    return () => {
      const m = checkEmail(input.value);
      if (m) { input.setAttribute("aria-invalid", "true"); input.setAttribute("aria-describedby", errEl.id); errEl.textContent = m; input.focus(); return false; }
      return true;
    };
  };

  // waitlist form
  const form = document.getElementById("form"), email = document.getElementById("email"),
        err = document.getElementById("email-err"), ok = document.getElementById("ok"),
        sys = document.getElementById("sys"), again = document.getElementById("again"),
        sub = form.querySelector('button[type="submit"]'), validate = wire(email, err);
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!validate()) return;
    ok.hidden = false; sub.disabled = true; email.readOnly = true; sys.disabled = true;
    form.classList.add("done"); sub.textContent = "Joined"; ok.focus();
  });
  again.addEventListener("click", () => {
    email.readOnly = false; email.value = ""; sys.disabled = false; sys.value = ""; sub.disabled = false;
    sub.textContent = "Join the\u00a0waitlist"; form.classList.remove("done"); ok.hidden = true; email.focus();
  });

  // security pack request (demo)
  const pb = document.getElementById("packbtn"), pf = document.getElementById("packform");
  if (pb && pf) {
    const pe = document.getElementById("pemail"), perr = document.getElementById("pemail-err"), pd = document.getElementById("pdone"), pv = wire(pe, perr);
    pb.addEventListener("click", () => { pf.hidden = !pf.hidden; pb.setAttribute("aria-expanded", String(!pf.hidden)); if (!pf.hidden) pe.focus(); });
    pf.addEventListener("submit", e => { e.preventDefault(); if (!pv()) return; pd.hidden = false; pe.readOnly = true; pf.querySelector('button[type="submit"]').disabled = true; });
  }

  // review queue demo: approve, undo, open the source of each line, resolve the held line
  const q = document.getElementById("q");
  if (q) {
    const rows = [...q.querySelectorAll(".q__row")], cnt = document.getElementById("qcount"), src = document.getElementById("qsrc"),
          ap = document.getElementById("appr"), undo = document.getElementById("undo");
    const L = [
      { doc: "Northwind_INV-2041.pdf \u00b7 page 2", a: ["Invoice total", "$4,280.00"], b: ["Bank line, 12 Mar", "\u2212$4,280.00"] },
      { doc: "Cobalt_MSA.pdf \u00b7 page 7", a: ["Order form, per month", "$1,950.00"], b: ["Bank line, 3 Mar", "\u2212$1,950.00"] },
      { doc: "Harbor_INV-0917.pdf \u00b7 page 1", a: ["Invoice total", "$612.40"], b: ["Bank line, 9 Mar", "\u2212$612.40"] },
      { doc: "", a: ["Bank line, 31 Mar", "\u2212$35.00"], b: ["Description", "Account fee"] }
    ];
    const E = ["Dr Freight / Cr Payables", "Dr Software / Cr Payables", "Dr Office supplies / Cr Payables", "Dr Bank fees / Cr Bank"];
    const st = ["matched", "matched", "matched", "held"], label = { matched: "Matched", approved: "Approved", held: "Held", skipped: "Skipped" };
    let sel = -1, hold = "held";
    const n = k => st.filter(x => x === k).length;
    const doc = i => `<div class="doc"><div class="doc__t">${L[i].doc || "No document found"}</div><div class="doc__l"><span>${L[i].a[0]}</span><mark>${L[i].a[1]}</mark></div><div class="doc__l"><span>${L[i].b[0]}</span><mark>${L[i].b[1]}</mark></div><div class="doc__l doc__e"><span>Draft entry</span><span>${E[i]}</span></div></div>`;
    const showSrc = () => {
      if (sel < 0) { src.innerHTML = '<p class="q__hint">Select a\u00a0line to\u00a0open its\u00a0source page.</p>'; return; }
      let h = doc(sel);
      if (sel === 3 && st[3] === "held") h += '<p class="q__why">Nothing in\u00a0the\u00a0mailbox or\u00a0the\u00a0shared drive matches this line.</p><div class="q__fix"><button type="button" class="q__btn2" data-act="attach">Attach a\u00a0document</button><button type="button" class="q__btn2" data-act="skip">Skip for\u00a0this close</button></div>';
      if (sel === 3 && st[3] === "skipped") h += '<p class="q__why">Skipped. It\u00a0stays out\u00a0of\u00a0this close.</p>';
      src.innerHTML = h;
    };
    const render = () => {
      rows.forEach((r, i) => {
        const t = r.querySelector("i"); t.textContent = label[st[i]]; t.className = st[i] === "matched" || st[i] === "approved" ? "ok" : "";
        r.parentElement.classList.toggle("hold", st[i] === "held" || st[i] === "skipped");
        r.parentElement.classList.toggle("done", st[i] === "approved");
        r.setAttribute("aria-expanded", String(i === sel));
      });
      const a = n("approved"), m = n("matched"), h = n("held"), s2 = n("skipped");
      cnt.textContent = a ? `${a} approved` + (h ? `, ${h} held` : "") + (s2 ? `, ${s2} skipped` : "") : `${m} of 4 matched` + (h ? "" : s2 ? `, ${s2} skipped` : "");
      ap.textContent = m ? `Approve ${m}` : (a ? "Approved" : "Nothing to\u00a0approve"); ap.disabled = !m; undo.hidden = !a;
      showSrc();
    };
    rows.forEach((r, i) => r.addEventListener("click", () => { sel = sel === i ? -1 : i; render(); }));
    ap.addEventListener("click", () => { st.forEach((x, i) => { if (x === "matched") st[i] = "approved"; }); render(); undo.focus(); });
    undo.addEventListener("click", () => { st.forEach((x, i) => { if (x === "approved") st[i] = "matched"; }); render(); ap.focus(); });
    src.addEventListener("click", e => {
      const b = e.target.closest("[data-act]"); if (!b) return;
      if (b.dataset.act === "attach") { st[3] = "matched"; L[3] = { doc: "Bank_fee_notice_Mar.pdf \u00b7 page 1 (example)", a: ["Fee charged", "$35.00"], b: ["Bank line, 31 Mar", "\u2212$35.00"] }; }
      else st[3] = "skipped";
      render();
    });
    render();
  }
// live hero image (the glass stack photo): slow breathing and a light sweep are CSS; here only a small pointer parallax on desktop
if (!reduce && !fixed && matchMedia("(hover:hover) and (min-width:901px)").matches) {
  const hero = document.querySelector(".hero__media");
  let raf = 0, x = 0, y = 0;
  addEventListener("pointermove", e => { x = e.clientX / innerWidth - 0.5; y = e.clientY / innerHeight - 0.5; if (!raf) raf = requestAnimationFrame(() => { raf = 0; hero.style.setProperty("--px", x.toFixed(3)); hero.style.setProperty("--py", y.toFixed(3)); }); }, { passive: true });
}
  // phone: the header button appears only after the hero button has scrolled away (one button on screen at a time)
  { const bar = document.querySelector(".bar"), act = document.querySelector(".hero .actions");
    if (bar && act && "IntersectionObserver" in window) new IntersectionObserver(es => bar.classList.toggle("cta", !es[0].isIntersecting)).observe(act); }
  // phone menu
  const mb = document.querySelector(".menu"), mn = document.getElementById("mnav");
  if (mb) {
    document.addEventListener("keydown", e => { if (e.key === "Escape" && mn.classList.contains("open")) { setMenu(false); mb.focus(); } });
    const setMenu = o => { mn.classList.toggle("open", o); mb.setAttribute("aria-expanded", String(o)); mb.textContent = o ? "Close" : "Menu"; };
    mb.addEventListener("click", () => setMenu(!mn.classList.contains("open")));
    document.addEventListener("pointerdown", e => { if (mn.classList.contains("open") && !e.target.closest("#mnav, .menu")) setMenu(false); });
    mn.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
  }
})();
