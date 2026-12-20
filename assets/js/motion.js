/* Megan Sterling: motion. GSAP 3 (ScrollTrigger, SplitText) and Lenis, vendored in assets/js/vendor/.
   One moving thing per screen, transform, opacity and clip-path only, every move once.
   Under prefers-reduced-motion nothing here runs, and the boot script in <head> never adds
   html.js-motion, so the CSS shows every element at its end state. Without scripts the same.

   What moves:
   - Smooth scroll (Lenis, lerp 0.09), native scrollbar.
   - Display heads [data-split]: lines rise inside a mask, 0.9 s, expo out, 70 ms apart.
   - The first photograph [data-hero-photo]: a clip-path wipe from the bottom, 1.1 s, the image settling from 1.08 to 1.
   - Photographs [data-drift]: drift 6% against the scroll. Never text.
   - Secondary blocks [data-rise]: fade and a 18 px rise, 0.6 s, once 15% is in view.
   - Rows [data-row] (concerts, tracks, offerings, photographs): the same rise, 40 ms apart.
   - The page ground eases between paper, pale sky and sky as [data-tone] sections arrive, 0.6 s. */
(function () {
  "use strict";
  const root = document.documentElement;
  if (!root.classList.contains("js-motion")) return;
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) { root.classList.remove("js-motion"); return; }
  window.__megMotion = true;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const SplitText = window.SplitText;
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const css = getComputedStyle(root);
  const ms = (name, fallback) => (parseFloat(css.getPropertyValue(name)) || fallback) / 1000;
  const EASE = "expo.out"; // the CSS --ease-out, cubic-bezier(0.16, 1, 0.3, 1)
  const D = {
    lines: ms("--dur-lines", 900), image: ms("--dur-image", 1100), rise: ms("--dur-in", 600),
    ground: ms("--dur-ground", 600), staggerLines: ms("--stagger-lines", 70), staggerRows: ms("--stagger-rows", 40),
  };

  // ---- Smooth scroll. Lenis drives ScrollTrigger from GSAP's ticker.
  if (window.Lenis) {
    const lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, anchors: true });
    window.__megLenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // ---- The first photograph: clip-path wipe up from the bottom edge while the image settles.
  document.querySelectorAll("[data-hero-photo], [data-wipe]").forEach((fig) => {
    const img = fig.querySelector("img");
    gsap.timeline({ defaults: { duration: D.image, ease: EASE } })
      .fromTo(fig, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, 0.05)
      .fromTo(img, { scale: 1.08 }, { scale: 1 }, 0.05);
  });
  const heroAside = document.querySelector("[data-hero-aside]");
  if (heroAside) gsap.fromTo(heroAside, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: D.rise, ease: EASE, delay: 0.55 });

  // ---- Display heads: lines rise inside a mask, once. The first screen plays on load.
  const splitHeads = () => {
    document.querySelectorAll("[data-split]").forEach((el) => {
      const onLoad = el.dataset.split === "hero" || el.getBoundingClientRect().top < window.innerHeight * 0.9;
      SplitText.create(el, {
        type: "lines",
        mask: "lines",
        linesClass: "split-line",
        autoSplit: true,
        onSplit(self) {
          el.classList.add("is-split");
          return gsap.fromTo(self.lines, { yPercent: 110 }, {
            yPercent: 0, duration: D.lines, ease: EASE, stagger: D.staggerLines,
            delay: onLoad ? 0.15 : 0,
            scrollTrigger: onLoad ? undefined : { trigger: el, start: "top 85%", once: true },
          });
        },
      });
    });
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(splitHeads); else splitHeads();

  // ---- Secondary blocks and rows: fade and rise once about 15% is in view.
  const rise = (selector, stagger) => ScrollTrigger.batch(selector, {
    start: "top 85%",
    once: true,
    onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: D.rise, ease: EASE, stagger, overwrite: true }),
  });
  rise("[data-rise]", 0.06);
  rise("[data-row]", D.staggerRows);

  // ---- Photographs drift against the scroll: 6% of their height, scrubbed.
  document.querySelectorAll("[data-drift]").forEach((fig) => {
    const inner = fig.querySelector(".photo__move");
    if (!inner) return;
    gsap.fromTo(inner, { yPercent: -6 }, {
      yPercent: 6, ease: "none",
      scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true },
    });
  });

  // ---- The page ground eases into each section's tone as it arrives.
  //      Light tones only: the cobalt band keeps its own solid ground, so its text never loses contrast.
  const tones = {
    paper: css.getPropertyValue("--color-paper").trim(),
    pale: css.getPropertyValue("--color-pale").trim(),
    sky: css.getPropertyValue("--color-sky").trim(),
  };
  const ground = (tone) => gsap.to(document.body, { backgroundColor: tones[tone], duration: D.ground, ease: "power2.inOut", overwrite: "auto" });
  root.classList.add("ground-eases");
  // Start on the tone of whatever section sits at the reading line, so nothing flashes on load.
  const atLine = Array.from(document.querySelectorAll("[data-tone]")).find((el) => el.getBoundingClientRect().bottom > window.innerHeight * 0.55);
  gsap.set(document.body, { backgroundColor: tones[(atLine && atLine.dataset.tone) || "paper"] || tones.paper });
  document.querySelectorAll("[data-tone]").forEach((section) => {
    const tone = section.dataset.tone;
    if (!tones[tone]) return;
    ScrollTrigger.create({
      trigger: section,
      start: "top 55%",
      end: "bottom 55%",
      onEnter: () => ground(tone),
      onEnterBack: () => ground(tone),
    });
  });
  // Footer and anything after the last section sits on paper.
  const footer = document.querySelector(".footer");
  if (footer) ScrollTrigger.create({ trigger: footer, start: "top 55%", onEnter: () => ground("paper") });

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
