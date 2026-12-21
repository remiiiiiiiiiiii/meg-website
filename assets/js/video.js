/* Video detail page. The build renders the first video; this swaps in the one
   named by ?id= and rebuilds the rail of the others. Data: the JSON block
   <script type="application/json" id="meg-videos">, written into video.html by the
   build from content/videos.json (a data block, not a script, so the CSP allows it). */
(function () {
  "use strict";
  let VIDEOS = [];
  try {
    const block = document.getElementById("meg-videos");
    VIDEOS = block ? JSON.parse(block.textContent) : [];
  } catch (e) { VIDEOS = []; }
  const id = new URLSearchParams(window.location.search).get("id");
  const video = VIDEOS.find((v) => v.id === id) || VIDEOS[0];
  if (!video) return;

  // The player loads only when asked: a poster link opens YouTube with scripts off,
  // and with scripts on a click swaps it for the embedded player.
  const poster = document.getElementById("vd-play");
  if (poster) {
    poster.href = "https://www.youtube.com/watch?v=" + encodeURIComponent(video.id);
    const thumb = document.getElementById("vd-thumb");
    if (thumb) thumb.src = "https://img.youtube.com/vi/" + encodeURIComponent(video.id) + "/hqdefault.jpg";
    const lbl = document.getElementById("vd-play-label");
    if (lbl) lbl.textContent = "Play " + video.title;
    poster.addEventListener("click", (e) => {
      e.preventDefault();
      const f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(video.id) + "?rel=0&autoplay=1";
      f.title = video.title;
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.allowFullscreen = true;
      poster.replaceWith(f);
      f.focus();
    });
  }
  if (!id || video.id !== id) return; // the first video is already on the page

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  document.title = video.title + " · Megan Sterling";

  const set = (elId, txt) => { const el = document.getElementById(elId); if (el) el.textContent = txt; };
  set("vd-title", video.title);
  set("vd-sub", video.sub);
  set("vd-channel", video.channel);
  set("vd-duration", video.duration);

  const desc = document.getElementById("vd-description");
  if (desc) {
    desc.innerHTML = String(video.description || "")
      .split(/\n\s*\n/)
      .map((block) => "<p>" + block.split("\n").map((l) => esc(l.trim())).join("<br>") + "</p>")
      .join("");
  }

  const track = document.getElementById("vd-carousel");
  if (track) {
    const play = track.querySelector(".clip__play");
    const playSvg = play ? play.innerHTML : "";
    track.innerHTML = VIDEOS.filter((v) => v.id !== video.id).map((v) => {
      const sub = String(v.card_sub || "").split(/\s+·\s+/).map(esc).join("<br>");
      return '<li class="clip"><a class="clip__link" href="video?id=' + encodeURIComponent(v.id) + '">' +
        '<span class="clip__thumb"><img src="https://img.youtube.com/vi/' + encodeURIComponent(v.id) + '/hqdefault.jpg" width="480" height="360" alt="" loading="lazy" decoding="async"><span class="clip__play">' + playSvg + "</span></span>" +
        '<span class="clip__title">' + esc(v.card_title) + "</span>" +
        '<span class="clip__sub">' + sub + "</span></a></li>";
    }).join("");
    track.scrollLeft = 0;
    track.dispatchEvent(new Event("scroll"));
  }
})();
