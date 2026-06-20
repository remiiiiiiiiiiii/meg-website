/* =========================================================
   Megan Sterling — interactions
   - Mobile nav toggle
   - Audio player (single-track exclusive playback + active row)
   - Gallery lightbox
   - Newsletter / contact form (front-end stub)
   - Scroll reveal (IntersectionObserver)
   - Hero entrance
   ========================================================= */
(function () {
  "use strict";

  // ---- Hero — Darkroom entrance sequence ----------------------------
  //
  //  t = 0ms       page paints; image is blurred + heavy grain (darkroom state)
  //  t = 200ms     trigger: blur begins clearing (1.8s ease-out), grain begins settling
  //  t = 1600ms    trigger: artist name slides up + fades in
  //
  const hero = document.querySelector(".hero");
  if (hero) {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      hero.classList.add("hero--darkroom-start", "hero--loaded");
    } else {
      // Fire on the very next frame — no artificial delay
      requestAnimationFrame(() => {
        hero.classList.add("hero--darkroom-start", "hero--loaded");
      });
    }
  }

  // ---- Scroll reveal -----------------------------------------------
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!prefersReduced) {
    const revealEls = document.querySelectorAll(".reveal");

    if (revealEls.length) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-revealed");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
    }
  } else {
    // Instantly reveal all for users who prefer no motion
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-revealed"));
  }

  // ---- Mobile nav ---------------------------------------------------
  const nav = document.querySelector("[data-nav]");
  const toggle = document.querySelector("[data-nav-toggle]");
  if (nav && toggle) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      })
    );
  }

  // ---- Audio player -------------------------------------------------
  const players = document.querySelectorAll("[data-audio]");
  let currentAudio = null;
  let currentRow = null;

  const playIcon  = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`;
  const pauseIcon = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>`;

  players.forEach((row) => {
    const btn   = row.querySelector("[data-audio-play]");
    const audio = row.querySelector("audio");
    if (!btn || !audio) return;

    btn.innerHTML = playIcon;

    btn.addEventListener("click", () => {
      // Pause previous track
      if (currentAudio && currentAudio !== audio) {
        currentAudio.pause();
      }
      audio.paused ? audio.play().catch(() => {}) : audio.pause();
    });

    audio.addEventListener("play", () => {
      // Clear previous active row
      if (currentRow && currentRow !== row) {
        currentRow.classList.remove("is-active");
        const prevBtn = currentRow.querySelector("[data-audio-play]");
        if (prevBtn) { prevBtn.innerHTML = playIcon; prevBtn.classList.remove("is-playing"); }
      }
      currentAudio = audio;
      currentRow   = row;
      btn.innerHTML = pauseIcon;
      btn.classList.add("is-playing");
      row.classList.add("is-active");
    });

    audio.addEventListener("pause", () => {
      btn.innerHTML = playIcon;
      btn.classList.remove("is-playing");
      row.classList.remove("is-active");
    });

    audio.addEventListener("ended", () => {
      btn.innerHTML = playIcon;
      btn.classList.remove("is-playing");
      row.classList.remove("is-active");
    });
  });

  // ---- Lightbox ------------------------------------------------------
  const lightbox = document.querySelector("[data-lightbox]");
  if (lightbox) {
    const img   = lightbox.querySelector("img");
    const close = lightbox.querySelector("[data-lightbox-close]");

    document.querySelectorAll("[data-lightbox-trigger]").forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        e.preventDefault();
        const src = trigger.getAttribute("href") || trigger.dataset.src;
        if (!src) return;
        img.src = src;
        img.alt = trigger.querySelector("img")?.alt || "";
        lightbox.classList.add("is-open");
        document.body.style.overflow = "hidden";
        close.focus();
      });
    });

    const closeBox = () => {
      lightbox.classList.remove("is-open");
      document.body.style.overflow = "";
      setTimeout(() => { img.src = ""; }, 300);
    };

    close.addEventListener("click", closeBox);
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeBox(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBox(); });
  }

  // ---- Forms --------------------------------------------------------
  document.querySelectorAll("[data-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const confirm = form.querySelector("[data-form-confirm]");
      form.querySelectorAll("input, textarea, select, button[type='submit']")
        .forEach((el) => (el.disabled = true));
      if (confirm) {
        confirm.hidden = false;
        confirm.focus();
      }
    });
  });

  // ---- Copyright year -----------------------------------------------
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = new Date().getFullYear();
  });

  // ---- Hero identity — GPU-smooth scroll fade -------------------------
  //
  //  Emil Kowalski principles applied:
  //  · position:fixed means NO transform ever changes — CSS centres it
  //    statically; JS is forbidden from touching it.
  //  · Only `opacity` is written per frame — fully GPU-composited,
  //    zero layout, zero paint cost.
  //  · All layout reads are hoisted outside the hot path (navHeight
  //    cached once; no getBoundingClientRect inside the handler).
  //  · rAF ticking: one write per animation frame regardless of how
  //    many scroll events the browser fires.
  //
  //  Fade curve (quadratic ease-out, slow start):
  //    0 – 100px scroll  → opacity 1   (text holds at full visibility)
  //    100 – 500px scroll → opacity 1-t² (slow, graceful fade)
  //    ≥ 500px scroll     → opacity 0
  //
  //  At ≈ scroll 486px the album section (z-index:2) naturally slides
  //  over the fixed text (z-index:1), providing backup visual cover.
  const heroIdentityEl = document.querySelector(".hero-identity");
  if (heroIdentityEl) {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      heroIdentityEl.style.opacity = "1";
    } else {
      const HOLD     = 100;
      const FADE_END = 500;
      const RANGE    = FADE_END - HOLD; // 400px

      let rafPending = false;

      const updateOpacity = () => {
        rafPending = false;
        const s = window.scrollY;
        let opacity;
        if (s <= HOLD) {
          opacity = 1;
        } else if (s >= FADE_END) {
          opacity = 0;
        } else {
          const t = (s - HOLD) / RANGE;
          opacity = 1 - t * t; // quadratic ease-out
        }
        heroIdentityEl.style.opacity = opacity;
      };

      const onScroll = () => {
        if (!rafPending) {
          rafPending = true;
          requestAnimationFrame(updateOpacity);
        }
      };

      window.addEventListener("scroll", onScroll, { passive: true });
      updateOpacity(); // correct value on initial load
    }
  }

  // ---- Album section — entrance + depth parallax ----------------------
  //
  //  Two independent systems:
  //
  //  1. Entrance observer: adds `is-entered` to the section at the first
  //     intersection (threshold 5%). This triggers all the CSS clip-path,
  //     badge, and text animations via pure CSS transitions.
  //
  //  2. Depth parallax: while the section is visible, the art panel's
  //     inner wrapper moves at ~30% of the page scroll rate, creating
  //     a layered depth effect. Only `transform` is written (GPU-only).
  //     rAF-throttled, cached geometry, zero layout reads in hot path.
  //
  const albumSection   = document.querySelector(".album-feature");
  const artParallaxEl  = document.querySelector(".album-feature__art-parallax");

  if (albumSection) {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // 1. One-shot entrance observer ─ triggers CSS animations
    const enterObserver = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        albumSection.classList.add("is-entered");
        enterObserver.disconnect();
      }
    }, { threshold: 0.05 });
    enterObserver.observe(albumSection);

    // 2. Depth parallax on art ─ only when motion is welcome
    if (artParallaxEl && !prefersReduced) {
      let rafPending   = false;
      let artVisible   = false;

      // Track visibility with a generous rootMargin so parallax is
      // pre-computed before the section reaches the viewport edge
      const visObserver = new IntersectionObserver(([entry]) => {
        artVisible = entry.isIntersecting;
        if (artVisible) scheduleParallax(); // update as soon as visible
      }, { rootMargin: "150px 0px 150px 0px" });
      visObserver.observe(albumSection);

      // Geometry cached once — recalculated only on resize
      let sectionH = albumSection.offsetHeight;
      window.addEventListener("resize", () => {
        sectionH = albumSection.offsetHeight;
      }, { passive: true });

      const updateParallax = () => {
        rafPending = false;
        const rect     = albumSection.getBoundingClientRect();
        const vH       = window.innerHeight;
        // progress: 0 when section top at vp bottom, 1 when bottom at vp top
        const progress = (vH - rect.top) / (vH + sectionH);
        const clamped  = Math.max(0, Math.min(1, progress));
        // Art moves ±28px — just enough depth without distraction
        const offset   = (clamped - 0.5) * 56;
        artParallaxEl.style.transform = `translateY(${offset.toFixed(2)}px)`;
      };

      const scheduleParallax = () => {
        if (!artVisible || rafPending) return;
        rafPending = true;
        requestAnimationFrame(updateParallax);
      };

      window.addEventListener("scroll", scheduleParallax, { passive: true });
      updateParallax(); // set initial resting position
    }
  }

  // ---- Transparent nav — homepage only --------------------------------
  //  Nav is transparent over the hero photograph.
  //  Once the first content section (.intro) has scrolled up to
  //  within navHeight of the top, the frosted paper background fades in.
  const navEl = document.querySelector("[data-nav]");
  const heroEl = document.querySelector(".hero");
  const firstSection = document.querySelector(".intro, .album-feature, .page-header");

  if (navEl && heroEl && firstSection) {
    const navH = navEl.offsetHeight;

    const syncNavAppearance = () => {
      // getBoundingClientRect().top is relative to the viewport
      const sectionTop = firstSection.getBoundingClientRect().top;
      if (sectionTop <= navH + 8) {
        navEl.classList.remove("nav--transparent");
      } else {
        navEl.classList.add("nav--transparent");
      }
    };

    // Set immediately on load (no flash of wrong state)
    syncNavAppearance();
    window.addEventListener("scroll", syncNavAppearance, { passive: true });
    window.addEventListener("resize", syncNavAppearance, { passive: true });
  }

  // ---- "More" dropdown toggle (aria-expanded for accessibility) ------
  document.querySelectorAll("[data-more-toggle]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
    });
  });
  document.addEventListener("click", () => {
    document.querySelectorAll("[data-more-toggle]")
      .forEach((btn) => btn.setAttribute("aria-expanded", "false"));
  });

  // ---- Video carousel -----------------------------------------------
  //  CSS scroll-snap does the scrolling. JS only wires the arrows
  //  and keeps their disabled state in sync.
  const vcTrack = document.querySelector("[data-vc-track]");
  const vcPrev  = document.querySelector("[data-vc-prev]");
  const vcNext  = document.querySelector("[data-vc-next]");

  if (vcTrack && vcPrev && vcNext) {
    const getItemWidth = () => {
      const item = vcTrack.firstElementChild;
      if (!item) return 0;
      const gap = parseFloat(getComputedStyle(vcTrack).gap) || 0;
      return item.getBoundingClientRect().width + gap;
    };

    const updateButtons = () => {
      vcPrev.disabled = vcTrack.scrollLeft <= 1;
      vcNext.disabled =
        vcTrack.scrollLeft + vcTrack.clientWidth >= vcTrack.scrollWidth - 1;
    };

    vcPrev.addEventListener("click", () => {
      vcTrack.scrollBy({ left: -getItemWidth(), behavior: "smooth" });
    });

    vcNext.addEventListener("click", () => {
      vcTrack.scrollBy({ left: getItemWidth(), behavior: "smooth" });
    });

    vcTrack.addEventListener("scroll", updateButtons, { passive: true });
    updateButtons();
  }

  // ---- Active nav link ----------------------------------------------
  const path = window.location.pathname.replace(/\/$/, "").split("/").pop() || "index.html";
  document.querySelectorAll("[data-nav] a").forEach((a) => {
    const href = a.getAttribute("href");
    if (!href) return;
    const last = href.split("/").pop();
    if (last === path || (path === "" && last === "index.html")) {
      a.setAttribute("aria-current", "page");
    }
  });

  // ---- Concert list — loaded from /data/concerts.json ---------------
  //  Homepage (#concert-list-home): shows the next 3 upcoming concerts.
  //  Schedule page (#concert-list-full): shows all upcoming concerts.
  //  Past concerts remain static in the schedule page <details> block.
  const homeList = document.getElementById("concert-list-home");
  const fullList = document.getElementById("concert-list-full");

  if (homeList || fullList) {
    const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

    function fmtDate(iso) {
      const [y, m, d] = iso.split("-").map(Number);
      return { day: String(d).padStart(2, "0"), month: MONTHS[m - 1], year: String(y) };
    }

    function homeConcertHTML(c) {
      const { day, month, year } = fmtDate(c.date);
      const ext = c.url.startsWith("http") ? ' rel="noopener"' : "";
      return `<li class="concert is-revealed">
        <div class="concert__date">${day} ${month}<small>${year} · ${c.time}</small></div>
        <div class="concert__body"><h3>${c.title}</h3><p>${c.venue}</p></div>
        <a class="concert__cta" href="${c.url}"${ext}>${c.cta} →</a>
      </li>`;
    }

    function schedConcertHTML(c) {
      const { day, month, year } = fmtDate(c.date);
      const ext = c.url.startsWith("http") ? ' rel="noopener"' : "";
      return `<li class="sched-item is-revealed">
        <span class="sched-date">${day} ${month} ${year}</span>
        <div class="sched-body">
          <p class="sched-title">${c.title}</p>
          <p class="sched-meta">${c.venue} · ${c.time}</p>
          <a class="sched-link" href="${c.url}"${ext}>${c.cta}</a>
        </div>
      </li>`;
    }

    const emptyNote = `<li class="sched-item sched-empty is-revealed">Further dates to be announced. <a href="contact.html" style="border-bottom:1px solid var(--clay);">Subscribe</a> for updates.</li>`;

    fetch("/data/concerts.json")
      .then((r) => r.json())
      .then(({ concerts }) => {
        const today = new Date().toISOString().slice(0, 10);
        const upcoming = concerts
          .filter((c) => c.date >= today)
          .sort((a, b) => a.date.localeCompare(b.date));

        if (homeList) {
          homeList.innerHTML = upcoming.length
            ? upcoming.slice(0, 3).map(homeConcertHTML).join("")
            : `<li class="concert is-revealed"><p style="color:var(--muted);font-style:italic;">No upcoming concerts at this time.</p></li>`;
        }

        if (fullList) {
          fullList.innerHTML = upcoming.length
            ? upcoming.map(schedConcertHTML).join("") + emptyNote
            : `<li class="sched-item sched-empty is-revealed">No upcoming concerts at this time. <a href="contact.html">Subscribe</a> for updates.</li>`;
        }
      })
      .catch(() => {
        if (homeList) homeList.innerHTML = `<li class="concert is-revealed"><p style="color:var(--muted);font-style:italic;">Schedule unavailable.</p></li>`;
        if (fullList) fullList.innerHTML = `<li class="sched-item sched-empty is-revealed">Schedule unavailable. <a href="contact.html">Contact directly →</a></li>`;
      });
  }

})();
