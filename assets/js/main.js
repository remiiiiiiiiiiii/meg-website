/* Megan Sterling: page behaviour.
   Every block checks for its own markup, so one file serves every page.
   With scripting off the pages still read in full: nothing here reveals content.
   Motion (line reveals, the hero wipe, block and row rises) lives in motion.js. The page scrolls natively. */
(function () {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Nav bar. It sits in the page flow, so it never covers the first photograph.
  //      Past the first screen, scrolling up brings a copy of the bar down from the top;
  //      scrolling down or returning to the top puts it back in the flow.
  const nav = document.querySelector("[data-nav]");
  const bar = document.querySelector("[data-nav-bar]");
  const toggle = document.querySelector("[data-nav-toggle]");
  if (nav && toggle) {
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      document.documentElement.classList.toggle("menu-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
    nav.querySelectorAll(".nav__menu a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
    // The open menu closes when focus moves out of the nav, and a tap outside it only closes it,
    // so neither a Tab nor a tap lands on the locked page behind the menu.
    nav.addEventListener("focusout", (e) => {
      if (nav.classList.contains("is-open") && e.relatedTarget && !nav.contains(e.relatedTarget)) setOpen(false);
    });
    document.addEventListener("click", (e) => {
      if (!nav.classList.contains("is-open") || nav.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }, true);
    window.matchMedia("(min-width: 60.0625rem)").addEventListener("change", (e) => { if (e.matches) setOpen(false); });
  }
  if (nav && bar) {
    // The pinned copy never comes down while the page's first photograph is on screen,
    // so the photograph is never under the bar.
    let heroSeen = false;
    const heroPhoto = document.querySelector("[data-hero-photo]");
    if (heroPhoto && "IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { heroSeen = e.isIntersecting; if (heroSeen) nav.classList.remove("is-shown"); }).observe(heroPhoto);
    }
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const goingUp = y < lastY - 2;
      const goingDown = y > lastY + 2;
      const open = nav.classList.contains("is-open");
      if (y <= nav.offsetHeight) {
        nav.classList.remove("is-pinned", "is-shown", "was-shown");
      } else if (y > Math.max(window.innerHeight, 600)) {
        nav.classList.add("is-pinned");
      }
      if (nav.classList.contains("is-pinned") && !open) {
        if (goingUp && !heroSeen) nav.classList.add("is-shown", "was-shown");
        else if (goingDown || heroSeen) nav.classList.remove("is-shown");
      }
      lastY = y;
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  }

  // ---- A film that loops: plays only on screen, has a pause button. It starts loading before it scrolls into view,
  // and it does not pause under the pointer, so scrolling past it never freezes the picture. Phones never show it.
  document.querySelectorAll("[data-loop]").forEach((el) => {
    const v = el.querySelector("video");
    const btn = el.querySelector("[data-loop-toggle]");
    if (!v) return;
    const s = { seen: false, held: reduced };
    // A film the stylesheet hides (phones, under 40rem) has no box: it never loads and never plays there.
    const shown = () => el.getClientRects().length > 0;
    const warm = () => { if (shown() && v.preload !== "auto") { v.preload = "auto"; if (v.readyState === 0) v.load(); } };
    const sync = () => {
      const run = s.seen && !s.held && shown();
      if (run) { warm(); if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
      el.classList.toggle("is-running", run);
      if (btn) btn.setAttribute("aria-label", s.held ? "Play the film" : "Pause the film");
      el.classList.toggle("is-held", s.held);
    };
    if (btn) {
      btn.addEventListener("click", () => { s.held = !s.held; sync(); });
    }
    if ("IntersectionObserver" in window) {
      // load the film about a screen before it arrives, so it is ready to play when it does
      const near = new IntersectionObserver(([e]) => { if (e.isIntersecting && !reduced) { warm(); near.disconnect(); } }, { rootMargin: "100% 0px" });
      near.observe(el);
      new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; sync(); }, { threshold: 0.25 }).observe(el);
    }
    sync();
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

  // ---- Gallery lightbox, a native <dialog>. The photograph shows at full size, true colours.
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
        box.classList.remove("is-closing");
        box.showModal();
        close.focus();
      });
    });
    // Close when the exit animation ends (180 ms, a fifth shorter than the 220 ms entrance), with a timer as backstop.
    const shut = () => {
      if (reduced || !box.open) { box.close(); return; }
      if (box.classList.contains("is-closing")) return;
      box.classList.add("is-closing");
      let done = false;
      const finish = () => { if (done) return; done = true; box.close(); box.classList.remove("is-closing"); };
      box.addEventListener("animationend", (e) => { if (e.target === box) finish(); }, { once: true });
      setTimeout(finish, 260);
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
  //      "Today" is the date in Hong Kong, the site's zone (admin/rules.js SITE_ZONE), for every visitor.
  const today = (function () {
    try {
      const p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Hong_Kong", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
      const get = (t) => p.find((x) => x.type === t).value;
      return get("year") + "-" + get("month") + "-" + get("day");
    } catch (e) {
      return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10); // Hong Kong is UTC+8 all year
    }
  })();
  document.querySelectorAll("#concert-list-home, #concert-list-full").forEach((list) => {
    const limit = Number(list.dataset.limit) || Infinity;
    let shown = 0;
    list.querySelectorAll("[data-concert-date]").forEach((row) => {
      const show = row.dataset.concertDate >= today && shown < limit;
      row.hidden = !show;
      if (show) shown += 1;
    });
    const scope = list.closest("[data-concert-scope], .dates") || document;
    const more = scope.querySelector("[data-concert-more]");
    list.hidden = shown === 0;
    scope.querySelectorAll("[data-concert-empty]").forEach((el) => { el.hidden = shown > 0; });
    if (more) more.hidden = shown === 0;
  });
  document.querySelectorAll("[data-concert-past]").forEach((list) => {
    const limit = Number(list.dataset.limit) || Infinity;
    let shown = 0;
    list.querySelectorAll("[data-concert-date]").forEach((row) => {
      const show = row.dataset.concertDate < today && shown < limit;
      row.hidden = !show;
      if (show) shown += 1;
    });
  });
})();
