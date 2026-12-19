/* Video detail page. The build renders the first video; this swaps in the one
   named by ?id= and rebuilds the rail of the others. Data: window.MEG_VIDEOS,
   written into video.html by the build from content/videos.json. */
(function () {
  "use strict";
  const VIDEOS = window.MEG_VIDEOS || [];
  const id = new URLSearchParams(window.location.search).get("id");
  const video = VIDEOS.find((v) => v.id === id);
  if (!video) return; // no id, or an unknown one: the first video stays

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  document.title = video.title + " · Megan Sterling";

  const iframe = document.getElementById("vd-iframe");
  if (iframe) {
    iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(video.id) + "?rel=0";
    iframe.title = video.title;
  }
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
