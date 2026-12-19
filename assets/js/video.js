/* =========================================================
   Video detail page — populates a single video.html template
   from a ?id= URL parameter. The video list is window.MEG_VIDEOS,
   written into video.html by scripts/build.mjs from content/videos.json.
   ========================================================= */
(function () {
  "use strict";

  // Video data comes from content/videos.json, written into the page by the build.
  const VIDEOS = window.MEG_VIDEOS || [];

  // ---- Render the current video page ---------------------------------
  const params = new URLSearchParams(window.location.search);
  const requestedId = params.get("id");
  const video = VIDEOS.find((v) => v.id === requestedId) || VIDEOS[0];

  // Page title
  document.title = `${video.title} · Megan Sterling`;

  // Iframe
  const iframe = document.getElementById("vd-iframe");
  if (iframe) {
    iframe.src = `https://www.youtube.com/embed/${video.id}?rel=0`;
    iframe.title = video.title;
  }

  // Info panel
  const set = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };
  set("vd-channel", video.channel);
  set("vd-title", video.title);
  set("vd-duration", video.duration);
  set("vd-sub", video.sub);

  const desc = document.getElementById("vd-description");
  if (desc) {
    // Preserve paragraph breaks; each blank line becomes a new <p>
    desc.innerHTML = video.description
      .split(/\n\s*\n/)
      .map(
        (block) =>
          "<p>" +
          block
            .split("\n")
            .map((line) => line.trim())
            .join("<br>") +
          "</p>"
      )
      .join("");
  }

  // ---- Build the carousel of OTHER videos ----------------------------
  const track = document.getElementById("vd-carousel");
  if (track) {
    const others = VIDEOS.filter((v) => v.id !== video.id);
    others.forEach((v) => {
      const a = document.createElement("a");
      a.className = "vc-item";
      a.href = `video?id=${v.id}`;
      a.innerHTML = `
        <div class="vc-thumb">
          <img src="https://img.youtube.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy">
          <span class="vc-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
        </div>
        <p class="vc-title"><em>${v.title}</em></p>
        <p class="vc-sub">${v.sub}</p>`;
      track.appendChild(a);
    });

    // Nudge main.js's carousel arrow state-tracker now that items exist
    track.dispatchEvent(new Event("scroll"));
  }
})();
