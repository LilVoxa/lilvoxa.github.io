/* Lil Voxa — portfolio interactions. No build step, no framework: HTMX + vanilla JS. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // clean addresses: the home page lives at the bare address and the pages without ".html"
  // (GitHub Pages serves work.html at /work); an old link is tidied in place
  const tidy = location.pathname.replace(/\/index\.html$/, "/").replace(/\/(work|about|cv|contact)\.html$/, "/$1");
  if (tidy !== location.pathname) history.replaceState(history.state, "", tidy + location.search + location.hash);

  // the site used to be one long page: an old link to one of its sections opens that section's page
  if ($(".landing") && location.hash.length > 1) {
    const id = location.hash.slice(1);
    if (id === "top") history.replaceState(history.state, "", location.pathname + location.search);
    else { location.replace(id === "work" || id === "contact" ? id : "about"); return; }
  }

  const hx = window.htmx;
  if (hx) {
    hx.config.globalViewTransitions = true;
    hx.config.scrollIntoViewOnBoost = false;
  }

  /* ---------- days writing Rust, since 1 June 2023 ---------- */
  const since = new Date("2023-06-01T00:00:00+02:00");
  const rustDays = () => Math.max(1, Math.floor((Date.now() - since) / 864e5));

  /* ---------- per-content init (runs on first load and after every HTMX swap) ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: .08 });

  const init = (scope) => {
    $$(".reveal", scope).forEach((el) => io.observe(el));
    $$("[data-rust-days]", scope).forEach((el) => (el.textContent = rustDays().toLocaleString("en")));

    // magnetic buttons: a gentle pull towards the pointer
    if (fine && !reduce) $$(".magnetic", scope).forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .14}px, ${(e.clientY - r.top - r.height / 2) * .2}px)`;
      });
      b.addEventListener("pointerleave", () => (b.style.transform = ""));
    });

    // count-up numbers (the target is read on every frame: it may change while counting)
    $$("[data-count]", scope).forEach((el) => {
      const dec = +(el.dataset.dec || 0);
      const ob = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return; ob.disconnect();
        const t0 = performance.now(), dur = 1600;
        const f = (t) => { const p = Math.min(1, (t - t0) / dur), v = +el.dataset.count * (1 - Math.pow(1 - p, 4));
          el.textContent = v.toFixed(dec); if (p < 1) requestAnimationFrame(f); else el.counted = true; };
        requestAnimationFrame(f);
      });
      ob.observe(el);
    });

    // language bars grow in
    $$("[data-bar]", scope).forEach((el) => {
      const ob = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.style.width = el.dataset.bar + "%"; ob.disconnect(); } });
      ob.observe(el);
    });

    liveGitHub(scope);
    langStats(scope);
  };

  /* ---------- live data ---------- */
  async function liveGitHub(scope) {
    const els = $$("[data-gh]", scope);
    if (!els.length) return;
    // storage that never throws (blocked storage reads as empty); no value = read
    const keep = (area, k, v) => {
      try { const s = window[area]; if (v === undefined) return JSON.parse(s.getItem(k) || "null"); s.setItem(k, JSON.stringify(v)); } catch { return null; }
    };
    // what the page knew when it was committed: the fallback when GitHub refuses and nothing is remembered
    const base = {};
    els.forEach((el) => {
      const k = el.dataset.gh, v = el.dataset.known;
      if (k === "pushed" && v && !isNaN(Date.parse(v))) base.pushed = v;
      if (k === "repos" && /^\d+$/.test(v || "")) base.repos = +v;
    });
    const at = (d) => (d && d.pushed && !isNaN(Date.parse(d.pushed)) ? Date.parse(d.pushed) : null);
    // a last push only moves forward: the latest timestamp wins;
    // the repo count comes from the first answer that has one
    const merge = (...ds) => {
      const top = ds.filter((d) => at(d) != null).sort((a, b) => at(a) - at(b)).pop();
      return { repos: ds.map((d) => d && d.repos).find((n) => n != null), pushed: top && top.pushed };
    };
    const show = (d) => d && els.forEach((el) => {
      const k = el.dataset.gh;
      if (k === "pushed" && d.pushed) {
        const m = Math.max(1, Math.floor((Date.now() - new Date(d.pushed)) / 6e4)), h = Math.max(1, Math.round(m / 60));
        const [n, unit] = m < 60 ? [m, "min ago"] : h < 48 ? [h, "h ago"] : [Math.round(h / 24), "days ago"];
        el.textContent = n; // the number big, the unit small: the text still reads "N min ago"
        const u = document.createElement("span");
        u.className = "stat-unit"; u.textContent = " " + unit;
        el.append(u);
      } else if (k === "repos" && d.repos != null) el.textContent = d.repos;
    });
    let last = keep("localStorage", "gh-last"), data = keep("sessionStorage", "gh");
    if (!data) {
      show(merge(last, base)); // the last good answer or the page's own, while GitHub is asked (it may refuse: 60 calls an hour per IP)
      try {
        const res = await fetch("https://api.github.com/users/LilVoxa/repos?per_page=100&sort=pushed");
        const r = res.ok ? await res.json() : null;
        if (Array.isArray(r)) {
          const top = r.filter((x) => x && x.pushed_at && !isNaN(Date.parse(x.pushed_at))).sort((a, b) => Date.parse(a.pushed_at) - Date.parse(b.pushed_at)).pop();
          keep("sessionStorage", "gh", data = { repos: r.length, pushed: top && top.pushed_at });
        }
      } catch {}
    }
    if (data) keep("localStorage", "gh-last", last = merge(data, last)); // remembered only from a live answer
    show(merge(data, last, base));
  }

  // language percentages from languages.txt in the profile repository (rewritten daily there); the values typed into the page are the fallback
  async function langStats(scope) {
    const card = $("[data-lang-rust]", scope), grid = $("[data-langs]", scope);
    if (!card && !grid) return;
    const keep = (v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem("langs") || "null"); sessionStorage.setItem("langs", JSON.stringify({ at: Date.now(), rows: v })); } catch { return null; } };
    const ok = (rows) => Array.isArray(rows) && rows.length > 0 && rows.every((r) => r && typeof r.name === "string" && r.name && Number.isFinite(r.pct) && r.pct >= 0 && r.pct <= 100)
      && rows.reduce((s, r) => s + r.pct, 0) <= 100.5 ? rows : null;
    const parse = (txt) => {
      const lines = txt.split(/\r?\n/), at = lines.findIndex((l) => l.trim().endsWith("@github:~$ cat languages.txt")), rows = [];
      if (at < 0) return null;
      for (const l of lines.slice(at + 1)) {
        if (!l.trim()) break;
        const m = l.match(/^\s*(\S.*?)\s+(\d+(?:\.\d+)?)%/);
        if (!m) return null;
        rows.push({ name: m[1], pct: +m[2] });
      }
      return ok(rows);
    };
    const saved = keep(), old = ok(Array.isArray(saved) ? saved : saved && saved.rows); // a bare array is the older format: no time, so expired
    let rows = old && saved.at > Date.now() - 300000 ? old : null; // kept 5 minutes, so moving between pages does not refetch
    if (!rows) {
      try {
        const res = await fetch("https://raw.githubusercontent.com/LilVoxa/LilVoxa/main/languages.txt", { cache: "no-store" });
        rows = res.ok ? parse(await res.text()) : null;
      } catch {}
      if (rows) keep(rows);
      else if (!(rows = old)) return; // GitHub unreachable: the last copy whatever its age, else the values typed into the page
    }
    const rust = rows.find((r) => r.name === "Rust");
    if (card && rust) { card.dataset.count = rust.pct.toFixed(1); if (card.counted) card.textContent = rust.pct.toFixed(1); }
    if (grid) [...grid.children].forEach((row, i) => {
      const r = rows[i];
      if (!r) { row.style.display = "none"; return; }
      const [name, pct] = $$("span", row), bar = $("[data-bar]", row);
      if (name) name.textContent = r.name;
      if (pct) pct.textContent = r.pct.toFixed(1) + "%";
      if (bar) {
        bar.dataset.bar = r.pct; bar.classList.toggle("is-rust", r.name === "Rust"); // red for Rust, grey for the rest
        if (bar.style.width) bar.style.width = r.pct + "%"; // already grown: go straight to the new width
      }
    });
  }

  if (hx) hx.onLoad(init); else init(document.body);

  /* ---------- top bar: open at the very top, a pill once scrolled; the current page marked ---------- */
  // landing <-> pages are full page loads (the landing has no top bar); between pages HTMX swaps #page
  // and keeps the history, so the mark and the title follow every swap, back and forward
  const barState = () => { const bar = $(".topbar"); if (bar) bar.dataset.top = scrollY < 24 ? "true" : "false"; };
  addEventListener("scroll", barState, { passive: true });
  barState();

  const current = () => (location.pathname.match(/\/(work|about|cv|contact)(?:\.html)?$/) || [])[1] || "";
  const markNav = () => $$(".topbar [data-nav]").forEach((a) => {
    if (a.getAttribute("href") === current()) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  markNav();
  ["htmx:pushedIntoHistory", "htmx:historyRestore", "htmx:afterSettle"].forEach((t) => document.addEventListener(t, markNav));
  addEventListener("popstate", () => setTimeout(markNav));
  // a boosted swap brings the new page's title along
  document.addEventListener("htmx:afterSwap", (e) => {
    const x = e.detail.xhr;
    if (!e.detail.boosted || !x) return;
    const t = new DOMParser().parseFromString(x.responseText, "text/html").title;
    if (t) document.title = t;
  });

  /* ---------- project modal (content loaded by HTMX) ---------- */
  document.addEventListener("htmx:beforeRequest", (e) => {
    const m = $("#modal");
    if (m && e.detail.target.id === "modal-body" && !m.open) m.showModal();
  });
  document.addEventListener("click", (e) => {
    const m = $("#modal");
    if (m && e.target === m) m.close();
    if (e.target.closest("[data-close]")) e.target.closest("dialog")?.close();
  });

  /* ---------- command palette: Ctrl/⌘ + K ---------- */
  const commands = [
    { k: "home", d: "The front page", run: () => go("./") },
    { k: "work", d: "Things I shipped", run: () => go("work") },
    { k: "about", d: "Who I am, in numbers and tools", run: () => go("about") },
    { k: "cv", d: "Open the CV (print-ready)", run: () => go("cv") },
    { k: "print cv", d: "Save the CV as PDF", run: () => go("cv?print=1") },
    { k: "contact", d: "Get in touch", run: () => go("contact") },
    { k: "x", d: "x.com/lilvoxa", run: () => open("https://x.com/lilvoxa", "_blank") },
    { k: "kick", d: "kick.com/lilvoxa", run: () => open("https://kick.com/lilvoxa", "_blank") },
    { k: "twitch", d: "twitch.tv/lilvoxa", run: () => open("https://www.twitch.tv/lilvoxa", "_blank") },
    { k: "tiktok", d: "tiktok.com/@lilvoxa", run: () => open("https://www.tiktok.com/@lilvoxa", "_blank") },
    { k: "github", d: "github.com/LilVoxa", run: () => open("https://github.com/LilVoxa", "_blank") },
    { k: "rust", d: "Rewrite it in Rust", run: () => crabs() },
  ];
  // on a page with the top bar, its own link does the move (the same HTMX swap); otherwise a normal load
  const go = (page) => {
    const a = $$(".topbar [data-nav]").find((l) => l.getAttribute("href") === page);
    if (a && hx) a.click();
    else location.href = page;
  };
  const pal = $("#palette");
  if (pal) {
    const input = $("input", pal), list = $("ul", pal);
    let sel = 0, shown = commands;
    const render = () => {
      const q = input.value.trim().toLowerCase();
      shown = commands.filter((c) => (c.k + " " + c.d).toLowerCase().includes(q));
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      list.innerHTML = shown.map((c, i) => `<li data-i="${i}" class="pal-item${i === sel ? " is-sel" : ""}">
        <span class="k">${c.k}</span><span class="d">${c.d}</span></li>`).join("");
      if (!shown.length) {
        const li = document.createElement("li");
        li.className = "pal-empty"; li.textContent = "command not found: " + input.value; // typed text stays text
        list.replaceChildren(li);
      }
    };
    const openPal = () => { input.value = ""; sel = 0; render(); pal.showModal(); input.focus(); };
    input.addEventListener("input", () => { sel = 0; render(); });
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { sel = (sel + 1) % shown.length; render(); e.preventDefault(); }
      if (e.key === "ArrowUp") { sel = (sel - 1 + shown.length) % shown.length; render(); e.preventDefault(); }
      if (e.key === "Enter" && shown[sel]) { pal.close(); shown[sel].run(); }
    });
    list.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) { pal.close(); shown[+li.dataset.i].run(); } });
    addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); pal.open ? pal.close() : openPal(); }
    });
    document.addEventListener("click", (e) => { if (e.target.closest("[data-palette]")) openPal(); if (e.target === pal) pal.close(); });
  }

  /* ---------- easter egg: type "rust" anywhere ---------- */
  let buf = "";
  addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea")) return;
    buf = (buf + e.key.toLowerCase()).slice(-4);
    if (buf === "rust") crabs();
  });
  function crabs() {
    if (reduce) return;
    for (let i = 0; i < 40; i++) {
      const c = document.createElement("div");
      c.className = "crab"; c.textContent = "🦀";
      c.style.left = Math.random() * 100 + "vw";
      c.style.animationDuration = 2.5 + Math.random() * 2.5 + "s";
      c.style.animationDelay = Math.random() * 1.2 + "s";
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 6500);
    }
    const t = $("#toast");
    if (t) { t.classList.remove("opacity-0", "translate-y-4"); setTimeout(() => t.classList.add("opacity-0", "translate-y-4"), 3200); }
  }

  /* ---------- CV: ?print=1 opens the print dialog ---------- */
  if (/print=1/.test(location.search) && $(".sheet")) setTimeout(() => print(), 900);
})();
