/* Audio rows on /listen. The build loads this file only when at least one
   recording in content/recordings.json has its MP3 in the project. */
(function () {
  "use strict";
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

})();
