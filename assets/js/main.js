/* Megan Sterling: page behaviour.
   Every block checks for its own markup, so one file serves every page.
   With scripting off the pages still read in full: nothing here reveals content. */
(function () {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- The one reveal: tiles and photographs settle in once, 30 ms apart.
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length && !reduced && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  // ---- Nav: menu on phones; the bar turns to card stock once the hero has passed.
  const nav = document.querySelector("[data-nav]");
  const toggle = document.querySelector("[data-nav-toggle]");
  if (nav && toggle) {
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
    nav.querySelectorAll(".nav__menu a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  }
  const hero = document.querySelector(".hero");
  if (nav && hero && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => nav.classList.toggle("is-over-hero", e.isIntersecting), { rootMargin: "-72px 0px 0px 0px" }).observe(hero);
  }

  // ---- A film that loops: plays only on screen, pauses on hover and focus, has a pause button.
  document.querySelectorAll("[data-loop]").forEach((el) => {
    const v = el.querySelector("video");
    const btn = el.querySelector("[data-loop-toggle]");
    if (!v) return;
    const s = { seen: false, hover: false, focus: false, held: reduced };
    const sync = () => {
      const run = s.seen && !s.hover && !s.focus && !s.held;
      if (run) { if (v.preload === "none") v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
      el.classList.toggle("is-running", run);
      if (btn) btn.setAttribute("aria-label", s.held ? "Play the film" : "Pause the film");
      el.classList.toggle("is-held", s.held);
    };
    if (btn) btn.addEventListener("click", () => { s.held = !s.held; sync(); });
    el.addEventListener("pointerenter", () => { s.hover = true; sync(); });
    el.addEventListener("pointerleave", () => { s.hover = false; sync(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; sync(); }, { threshold: 0.25 }).observe(el);
    }
    sync();
  });

  // ---- Audio rows (only rows whose file exists carry a play button).
  let current = null;
  document.querySelectorAll("[data-audio]").forEach((row) => {
    const btn = row.querySelector("[data-audio-play]");
    const audio = row.querySelector("audio");
    if (!btn || !audio) return;
    const name = btn.getAttribute("aria-label").replace(/^Play /, "");
    btn.addEventListener("click", () => {
      if (current && current !== audio) current.pause();
      audio.paused ? audio.play().catch(() => {}) : audio.pause();
    });
    audio.addEventListener("play", () => { current = audio; row.classList.add("is-playing"); btn.setAttribute("aria-label", "Pause " + name); });
    const stop = () => { row.classList.remove("is-playing"); btn.setAttribute("aria-label", "Play " + name); };
    audio.addEventListener("pause", stop);
    audio.addEventListener("ended", stop);
  });

  // ---- Rails: previous and next buttons, kept in step with the scroll position.
  document.querySelectorAll("[data-rail-ctl]").forEach((ctl) => {
    const rail = document.getElementById(ctl.dataset.railCtl);
    const prev = ctl.querySelector("[data-rail-prev]");
    const next = ctl.querySelector("[data-rail-next]");
    if (!rail || !prev || !next) return;
    const step = () => {
      const item = rail.firstElementChild;
      const gap = parseFloat(getComputedStyle(rail).columnGap) || 0;
      return item ? item.getBoundingClientRect().width + gap : rail.clientWidth * 0.8;
    };
    const update = () => {
      prev.disabled = rail.scrollLeft <= 1;
      next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
    };
    const behavior = reduced ? "auto" : "smooth";
    prev.addEventListener("click", () => rail.scrollBy({ left: -step(), behavior }));
    next.addEventListener("click", () => rail.scrollBy({ left: step(), behavior }));
    rail.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  });

  // ---- Gallery lightbox, a native <dialog>.
  const box = document.querySelector("[data-lightbox]");
  if (box && typeof box.showModal === "function") {
    const img = box.querySelector("[data-lightbox-img]");
    const close = box.querySelector("[data-lightbox-close]");
    let opener = null;
    document.querySelectorAll("[data-lightbox-trigger]").forEach((a) => {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        opener = a;
        const src = a.querySelector("img");
        img.src = a.getAttribute("href");
        img.alt = src ? src.alt : "";
        if (src) { img.width = src.naturalWidth || src.width; img.height = src.naturalHeight || src.height; }
        box.showModal();
        box.classList.remove("is-closing");
        close.focus();
      });
    });
    const shut = () => {
      if (reduced) { box.close(); return; }
      box.classList.add("is-closing");
      setTimeout(() => { box.close(); box.classList.remove("is-closing"); }, 160);
    };
    close.addEventListener("click", shut);
    box.addEventListener("click", (e) => { if (e.target === box) shut(); });
    box.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });
    box.addEventListener("close", () => { if (opener) opener.focus(); });
  }

  // ---- Contact form. With a delivery address set in the admin it posts there;
  //      without one it opens the visitor's email app with the message written out.
  document.querySelectorAll("[data-form]").forEach((form) => {
    const help = form.querySelector("[data-form-help]");
    const thanks = form.querySelector("[data-form-confirm]");
    const submit = form.querySelector("button[type='submit']");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fields = Array.from(form.querySelectorAll("input[required], textarea[required]"));
      fields.forEach((f) => f.toggleAttribute("aria-invalid", !f.checkValidity()));
      const bad = fields.find((f) => !f.checkValidity());
      if (bad) {
        help.textContent = bad.type === "email" && bad.value ? "That email address looks incomplete. Write it as name@example.com." : "Please fill in every field.";
        bad.setAttribute("aria-describedby", "form-help");
        bad.focus();
        return;
      }
      if (form.company && form.company.value) return; // the hidden field only robots fill in
      const data = new FormData(form);
      const name = (data.get("first-name") + " " + data.get("last-name")).trim();
      const endpoint = form.dataset.endpoint;
      if (!endpoint) {
        const body = data.get("message") + "\n\n" + name + "\n" + data.get("email");
        const href = "mailto:" + form.dataset.mailto + "?subject=" + encodeURIComponent(data.get("subject") + ", from " + name) + "&body=" + encodeURIComponent(body);
        help.textContent = "Your email app opens with this message to " + form.dataset.mailto + ". Press send there to deliver it.";
        window.location.href = href;
        return;
      }
      submit.disabled = true;
      submit.setAttribute("aria-busy", "true");
      help.textContent = "Sending…";
      fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          form.querySelectorAll(".field, .field-row, .letterpress__send").forEach((el) => { el.hidden = true; });
          thanks.hidden = false;
          thanks.focus();
        })
        .catch(() => {
          help.textContent = "That did not go through. Try again in a minute, or write to " + form.dataset.mailto + ".";
          submit.disabled = false;
          submit.removeAttribute("aria-busy");
        });
    });
  });

  // ---- Copyright year.
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });

  // ---- Concerts. The build sorts rows by its own date; this re-checks against
  //      today so a finished concert never shows as upcoming, and moves it to the past list.
  const today = new Date().toISOString().slice(0, 10);
  document.querySelectorAll("#concert-list-home, #concert-list-full").forEach((list) => {
    const limit = Number(list.dataset.limit) || Infinity;
    let shown = 0;
    list.querySelectorAll("[data-concert-date]").forEach((row) => {
      const show = row.dataset.concertDate >= today && shown < limit;
      row.hidden = !show;
      if (show) shown += 1;
    });
    const scope = list.closest(".tile, .dates") || document;
    const empty = scope.querySelector("[data-concert-empty]");
    const more = scope.querySelector("[data-concert-more]");
    if (list.id === "concert-list-full") list.hidden = shown === 0;
    if (empty) empty.hidden = shown > 0;
    if (more) more.hidden = shown === 0;
  });
  document.querySelectorAll("#concert-list-past [data-concert-date]").forEach((row) => {
    row.hidden = row.dataset.concertDate >= today;
  });
})();
