/* Megan Sterling: motion. GSAP 3 (ScrollTrigger, SplitText), vendored in assets/js/vendor/.
   The page scrolls natively: nothing here touches scrolling, and nothing is tied to the scroll position.
   Every move plays once, on transform, opacity and clip-path only, with a strong ease-out.
   Under prefers-reduced-motion nothing here runs, and the boot script in <head> never adds
   html.js-motion, so the CSS shows every element at its end state. Without scripts the same.

   What moves:
   - The first photograph [data-hero-photo]: a clip-path wipe from the bottom, 0.8 s, the image settling from 1.04 to 1.
   - Display heads [data-split]: lines rise inside a mask, 0.7 s, 50 ms apart, as their top passes 90% of the screen.
   - Blocks [data-rise]: fade and a 12 px rise, 0.55 s, at the same point.
   - Rows [data-row] (concerts, tracks, offerings, photographs): the same rise, 40 ms apart.
   - Home tiles are [data-rise] blocks: each rises whole, 50 ms after its neighbour, once; the rows inside stay put.
   Links slide their underline on hover and buttons press to 0.97 in CSS; pages crossfade with a view transition. */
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
  // Quart out, close to the CSS --ease-out, cubic-bezier(0.23, 1, 0.32, 1): a fast start, a short settle, no overshoot.
  const EASE = "power4.out";
  const START = "top 90%";
  const RISE = 12;
  const D = {
    lines: ms("--dur-lines", 700), image: ms("--dur-image", 800), rise: ms("--dur-in", 550),
    staggerLines: ms("--stagger-lines", 50), staggerRows: ms("--stagger-rows", 40),
  };

  // ---- The first photograph: clip-path wipe up from the bottom edge while the image settles.
  document.querySelectorAll("[data-hero-photo]").forEach((fig) => {
    const img = fig.querySelector("img");
    gsap.timeline({ defaults: { duration: D.image, ease: EASE } })
      .fromTo(fig, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)" }, 0)
      .fromTo(img, { scale: 1.04 }, { scale: 1 }, 0);
  });
  const heroAside = document.querySelector("[data-hero-aside]");
  if (heroAside) gsap.fromTo(heroAside, { autoAlpha: 0, y: RISE }, { autoAlpha: 1, y: 0, duration: D.rise, ease: EASE, delay: 0.3 });

  // ---- Display heads: lines rise inside a mask, once. The first screen plays on load.
  let split = false;
  const splitHeads = () => {
    if (split) return;
    split = true;
    document.querySelectorAll("[data-split]").forEach((el) => {
      const onLoad = el.dataset.split === "hero" || el.getBoundingClientRect().top < window.innerHeight * 0.9;
      SplitText.create(el, {
        type: "lines",
        mask: "lines",
        linesClass: "split-line",
        autoSplit: true,
        onSplit(self) {
          el.classList.add("is-split");
          return gsap.fromTo(self.lines, { yPercent: 105 }, {
            yPercent: 0, duration: D.lines, ease: EASE, stagger: D.staggerLines,
            delay: onLoad ? 0.1 : 0,
            scrollTrigger: onLoad ? undefined : { trigger: el, start: START, once: true },
          });
        },
      });
    });
  };
  // Split once the fonts are in, but never hold a heading hidden for a slow font:
  // after 800 ms it splits anyway, and autoSplit splits again when the font arrives.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(splitHeads);
    setTimeout(splitHeads, 800);
  } else splitHeads();

  // ---- Blocks and rows: fade and rise once their top passes 90% of the screen.
  const rise = (selector, stagger) => ScrollTrigger.batch(selector, {
    start: START,
    interval: 0.05, // gather rows that enter together for 50 ms, not the default 100 ms
    once: true,
    onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: RISE }, { autoAlpha: 1, y: 0, duration: D.rise, ease: EASE, stagger, overwrite: true }),
  });
  rise("[data-rise]", D.staggerLines);
  // Rows inside a home tile rise with their tile, as one unit, never on their own.
  const rows = [...document.querySelectorAll("[data-row]")].filter((el) => !el.closest(".tile"));
  if (rows.length) rise(rows, D.staggerRows);

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
