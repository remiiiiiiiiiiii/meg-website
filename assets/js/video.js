/* =========================================================
   Video detail page — populates a single video.html template
   from a ?id= URL parameter. All 16 videos with full credits
   reproduced from sterlingflute.com/watch-listen.
   ========================================================= */
(function () {
  "use strict";

  const VIDEOS = [
    {
      id: "8wKrzaEDbWc",
      title: "Shostakovich: Symphony No. 10",
      channel: "HKPhilharmonic",
      duration: "4:35",
      sub: "Hong Kong Philharmonic · Jaap van Zweden, 2019",
      description:
        "Shostakovich: Symphony No. 10\n\n" +
        "Conductor: Jaap van Zweden\n" +
        "Orchestra: Hong Kong Philharmonic Orchestra\n" +
        "Hong Kong, Cultural Centre Concert Hall"
    },
    {
      id: "5IlpdY5McQ0",
      title: "Shostakovich: Symphony No. 9",
      channel: "HKPhilharmonic",
      duration: "29:26",
      sub: "Hong Kong Philharmonic · Jaap van Zweden, 2019",
      description:
        "Shostakovich: Symphony No. 9\n\n" +
        "Conductor: Jaap van Zweden\n" +
        "Orchestra: Hong Kong Philharmonic Orchestra\n" +
        "Hong Kong, Cultural Centre Concert Hall"
    },
    {
      id: "67vaOnqzQ4w",
      title: "HK Phil Swire Symphony Under The Stars 2014: The Concert",
      channel: "HKPhilharmonic",
      duration: "1:26:29",
      sub: "Hong Kong Philharmonic",
      description:
        "Hong Kong Philharmonic Orchestra\nSwire Symphony Under The Stars 2014\n\n" +
        "Venue: The New Central Harbourfront\n" +
        "Conductor: Perry So\n" +
        "Soprano: Xi Wang\n\n" +
        "Programme\n" +
        "01:32 WAGNER The Flying Dutchman Overture · 華格納 《漂泊的荷蘭人》序曲\n" +
        "14:00 BRAHMS Hungarian Dance no. 6 in D (orch. Martin Schmeling) · 布拉姆斯 D大調第六匈牙利舞曲\n" +
        "19:08 MOZART The Abduction from the Seraglio Overture · 莫扎特 《後宮誘逃》序曲\n" +
        "25:44 OFFENBACH Orpheus in the Underworld: Infernal Galop (Can-Can) · 奥芬巴赫\n" +
        "29:20 STRAVINSKY The Firebird Suite (1919 version): Infernal Dance of King Kashchei, Berceuse, Finale · 史達拉汶斯基 《火鳥》組曲\n" +
        "40:55 ROSSINI William Tell Overture · 羅西尼 《威廉‧泰爾》序曲\n" +
        "53:33 VERDI Rigoletto: Caro nome (Sweet name) · 威爾第 《弄臣》\n" +
        "1:01:11 GOUNOD Romeo and Juliet: Ah! Je veux vivre dans ce rêve · 古諾 《羅密歐與茱麗葉》\n" +
        "1:05:47 PUCCINI Gianni Schicchi: O mio babbino caro · 浦契尼\n" +
        "1:11:01 TCHAIKOVSKY 1812 Overture · 柴可夫斯基 《1812序曲》"
    },
    {
      id: "TkgTn9iYUg4",
      title: "Meet Megan Sterling, Principal Flute of the HK Phil",
      channel: "HKPhilharmonic",
      duration: "6:24",
      sub: "Interview, Principal Flute · Hong Kong Philharmonic",
      description:
        "Our principal flute Megan Sterling will showcase her virtuosity through the dazzling Reinecke flute concerto in our upcoming concert, together with the Hong Kong Philharmonic Orchestra. The concert will also feature Belshazzar's Feast, William Walton's riveting work for huge orchestra, massed choir and bass-baritone soloist Jonathan Lemalu.\n\n" +
        "Belshazzar's Feast\n" +
        "29 & 30 April 2016, Fri & Sat, 8pm\n" +
        "Hong Kong Cultural Centre Concert Hall\n\n" +
        "BEETHOVEN Leonore Overture no. 2\n" +
        "REINECKE Flute Concerto\n" +
        "WALTON Belshazzar's Feast\n\n" +
        "Courtney Lewis, conductor\n" +
        "Jonathan Lemalu, bass-baritone\n" +
        "Megan Sterling, flute\n" +
        "The Hong Kong Philharmonic Chorus, chorus"
    },
    {
      id: "Pxzwlvb1Cms",
      title: "#PhilYourLifeWithMusic 6 — Christian Goldsmith and Megan Sterling",
      channel: "HKPhilharmonic",
      duration: "3:17",
      sub: "With Christian Goldsmith, trombone · HK Phil",
      description:
        "Staying at home for too long and starting to forget how the sun smells? Our Trombonist Christian Goldsmith spent a day out with his wife, our Principal Flute Megan Sterling and their daughter Charlotte at the Inspiration Lake. Watch till the end for the wonderful excerpt that Meg & Christian have prepared.\n\n" +
        "Top 4 health hacks from Meg & Christian\n" +
        "1. Keep fit. Get into nature and explore Hong Kong's fantastic trails and hikes.\n" +
        "2. Eat healthy food. Cook at home with fresh produce.\n" +
        "3. Spend time with family. Great for spiritual health and bonding.\n" +
        "4. Play a wind instrument. Great for keeping the respiratory system healthy.\n\n" +
        "Recommended listening: a favourite composer of ours, Richard Strauss, wrote music inspired by the beauty of nature, family and the joys of living. His music is some of the most uplifting and beautiful music we have ever heard."
    },
    {
      id: "2GQ94cJVbrg",
      title: "Berio: Folk Songs — MISA Festival Shanghai 2019",
      channel: "Lorenzo Antonio Iosco",
      duration: "22:46",
      sub: "MISA Festival, Shanghai 2019",
      description:
        "Luciano Berio: Folk Songs\nMISA Festival, Shanghai 2019\n\n" +
        "Silvia Vajente, soprano\n" +
        "Lorenzo Antonio Iosco, conductor\n" +
        "Andrew Ling, viola\n" +
        "Richard Bamping, cello\n" +
        "Zhiyang Sun, harp\n" +
        "Andrew Simon, clarinet\n" +
        "Megan Sterling, flute\n" +
        "Aziz Barnard Luce, Rieko Koyama, percussion"
    },
    {
      id: "NHHrYGgAnhY",
      title: "James Boznos: Zoon (2020), op. 11F",
      channel: "James Boznos",
      duration: "9:03",
      sub: "Solo flute · 當代作品",
      description:
        "OZNO: Zoon (2020) op.11F for flute and mp3\n" +
        "Megan Sterling, flute\n" +
        "(OZNO is the pen-name of James Boznos · jamesboznos.com)\n\n" +
        "ZOON, noun {zoh-on}: any individual, or the individuals collectively, produced from a single egg. The word can have other meanings: the famous Dutch flautist, the sound of a drone, or even an anagram of OZNO.\n\n" +
        "The Zoon Project is an instrumental prism; a spectral hearing of the same thing, yet refracted through disparate lenses of color, realized through different instrumentations. Similar to Berio's Sequenzas or Davidovsky's Synchronisms, this is a collection of solo works, but with the different instrumentalists playing the same piece, adjusted accordingly. There is a version for almost every instrument in the orchestra. The mp3 for each work is slightly different, but in each, layers of material from the solo part are transformed as premonitions or echoes and mixed with drones.\n\n" +
        "The three movements are played attacca:\n" +
        "I. Rubix, a mathematical drone of permutations like a Rubik's Cube; a constant shift of the equations.\n" +
        "II. Nisia, a form of music from the Greek Islands, the drone of water arriving to the beach in waves; a force of nature that comes in and out of our attention.\n" +
        "III. The Glass, the drone of a mirror reflecting an empty room, of that which is both there and not there."
    },
    {
      id: "00jWUHywsbc",
      title: "Meet Our Principals · 與首席約會 — Epi 06",
      channel: "HKPhilharmonic",
      duration: "32:56",
      sub: "Portrait series · Hong Kong Philharmonic",
      description:
        "HK Phil Principal Flute Megan Sterling teams up with renowned pianist Rachel Cheung to present a sublime recital. The performance starts and ends with music by French composers Benjamin Godard and François Borne. The opening Suite is perhaps Godard's most popular work and showcases the brilliance of the flute in three well-crafted movements. Being both a flautist and an educator, Borne was an expert on flute design who contributed significantly to the flute repertoire. His Fantaisie Brillante on Themes from Bizet's Carmen is his most celebrated composition. Between these French works comes Mozart's delightful Andante in C.\n\n" +
        "Programme\n" +
        "01:47 GODARD Suite de trois morceaux, op. 116 · 高達 長笛及鋼琴組曲\n" +
        "13:21 MOZART Andante in C, K. 315 · 莫扎特 C大調行板\n" +
        "20:19 BORNE Fantaisie brillante sur Carmen · 波爾尼 《卡門幻想曲》"
    },
    {
      id: "U8F6uSIjBZQ",
      title: "Megan Sterling (flute) and Kristian Chong (piano) in recital at HKUST",
      channel: "Kristian Chong",
      duration: "1:18:00",
      sub: "HKUST · October 2018",
      description:
        "Hong Kong University of Science and Technology, Hong Kong\nOctober 2018\n\n" +
        "Programme\n" +
        "TAKTAKISHIVLLI · Sonata for Flute & Piano\n" +
        "POULENC · Sonata for Flute & Piano\n" +
        "MARTIN · Ballade\n" +
        "Miriam HYDE · 5 Pieces for Flute & Piano\n" +
        "JOLIVET · Chant de Linos"
    },
    {
      id: "TCbj9iwNThg",
      title: "Megan Sterling — LIEDership Conversation",
      channel: "Lied Center of Kansas",
      duration: "28:12",
      sub: "Interview · Megan Sterling",
      description:
        "Megan Sterling has been the Principal Flute for the Hong Kong Philharmonic Orchestra since 2002. She and Derek discuss measures the orchestra has taken to remain vibrant and relevant during the pandemic.\n\n" +
        "Hong Kong Philharmonic: hkphil.org\n" +
        "PhilYourLifeWithMusic: facebook.com/watch/HKPhil\n" +
        "Lied Center events: lied.ku.edu/calendar"
    },
    {
      id: "n1M3wXRSe7A",
      title: "Tai Kwun × HK Phil: Social Distancing — composed by OZNO",
      channel: "HKPhilharmonic",
      duration: "13:52",
      sub: "James Boznos, composer · 大館舞台",
      description:
        "While live performances were on pause, the Hong Kong Philharmonic Orchestra and Tai Kwun jointly recorded the music video Social Distancing, composed by OZNO, HK Phil's Principal Timpanist James Boznos. Alongside multimedia artist Oliver Shing, Boznos collaborated with his colleagues at the HK Phil to perform the work in the unique architectural spaces of JC Contemporary, Tai Kwun.\n\n" +
        "Music is always a medium that connects people's hearts regardless of distance. Through the internet, we hope to bring music to every audience during the pandemic.\n\n" +
        "在沒有現場演出的時刻，香港管弦樂團與大館聯手錄製了短片形式的《社交距離》，由作曲家兼首席定音鼓龐樂思，聯同一眾港樂樂師及多媒體藝術家成博民於大館賽馬會藝方的獨特空間內進行拍攝。"
    },
    {
      id: "26kOObFsZW4",
      title: "Bach: Goldberg Variations BWV 988, No. 5",
      channel: "Wang Liang's Violin Channel",
      duration: "0:51",
      sub: "Violin and flute duet · Wang Liang and Megan Sterling",
      description:
        "Bach: Goldberg Variations BWV 988, No. 5\n\n" +
        "Violin: Wang Liang\n" +
        "Flute: Megan Sterling"
    },
    {
      id: "rYUFjEMKWPo",
      title: "Mozart: Flute Quartet No. 1 in D, K.285 — First movement, Allegro",
      channel: "rodney2marsh",
      duration: "7:09",
      sub: "Artists of the Hong Kong Philharmonic",
      description:
        "Mozart: Flute Quartet No. 1 in D, K.285 — First movement (Allegro)\n" +
        "莫扎特 D大調第一長笛四重奏 K.285 · 第一樂章（快板）\n\n" +
        "Artists of the Hong Kong Philharmonic\n" +
        "Megan Sterling, flute · 長笛\n" +
        "GUI Li 桂麗, violin · 小提琴\n" +
        "LI Jiali 李嘉黎, viola · 中提琴\n" +
        "CHEN Yi-chun 陳怡君, cello · 大提琴\n\n" +
        "RTHK Fresh Airs, Fine Music on Broadcast Drive\n" +
        "香港電台 · 我們在乎你音樂會\n" +
        "28 June 2020"
    },
    {
      id: "BOBOvaUR-Ag",
      title: "Tsz Shan Monastery × HK Phil: Music brightens your heart (Part 1)",
      channel: "HKPhilharmonic",
      duration: "22:02",
      sub: "慈山寺 x 港樂 · Collaborative concert",
      description:
        "Tsz Shan Monastery in collaboration with the Hong Kong Philharmonic Orchestra presents a beautiful programme for a brighter 2021. Prayers for the celebration of the new year — may blessings be showered upon everyone and bestow upon each of us a healthy and peaceful new year.\n\n" +
        "慈山寺 x 港樂: 「音樂•讓世界靜美」 (第一集)\n\n" +
        "Programme\n" +
        "00:10 DEBUSSY Syrinx · 德布西 《牧神之笛》 — Megan Sterling, flute\n" +
        "04:20 BACH Orchestral Suite no. 3: Air · 巴赫 第三管弦組曲：G弦之歌\n" +
        "10:30 TAN Dun Eight Colors for String Quartet: Zen · 譚盾 《弦樂四重奏的八種顏色》：禪 — Jing Wang and Wang Liang (violin), Andrew Ling (viola), Richard Bamping (cello)\n" +
        "14:10 BACH (arr. F. Ferrari) Cello Suite no. 1 in G, BWV 1007: Sarabande · 巴赫（費華利改編） — Lorenzo Iosco, bass clarinet\n" +
        "17:05 DEBUSSY (arr. Luck) Clair de lune · 德布西（陸克改編） 《月光》"
    },
    {
      id: "ZSYzm6jCN1E",
      title: "Bach: Brandenburg Concerto No. 4 in G, BWV 1049",
      channel: "Premiere Performances of Hong Kong",
      duration: "15:46",
      sub: "Beare's Premiere Music Festival, January 2020",
      description:
        "Beare's Premiere Music Festival Opening: The Complete Brandenburg Concertos\n" +
        "Brandenburg Concerto No. 4 in G Major, BWV 1049\n\n" +
        "Performers\n" +
        "Arnaud Sussman, violin\n" +
        "Emily Beynon, flute\n" +
        "Megan Sterling, flute\n" +
        "Aaron Boyd, violin\n" +
        "Kitty Cheung, violin\n" +
        "Paul Neubauer, viola\n" +
        "Torleif Thedéen, cello\n" +
        "DaXun Zhang, double bass\n" +
        "Mahan Esfahani, harpsichord\n\n" +
        "8 January 2020 (Wednesday) 7:30 pm\n" +
        "Concert Hall, Hong Kong City Hall"
    },
    {
      id: "8cCYfnAEoHQ",
      title: "Bach: Brandenburg Concerto No. 2 in F, BWV 1047",
      channel: "Premiere Performances of Hong Kong",
      duration: "11:39",
      sub: "Beare's Premiere Music Festival, January 2020",
      description:
        "Beare's Premiere Music Festival Opening: The Complete Brandenburg Concertos\n" +
        "Brandenburg Concerto No. 2 in F Major, BWV 1047\n\n" +
        "Performers\n" +
        "Nicholas Kitchen, violin\n" +
        "Megan Sterling, flute\n" +
        "Gordon Hunt, oboe\n" +
        "David Washburn, trumpet\n" +
        "Romer String Quartet\n" +
        "DaXun Zhang, double bass\n" +
        "Mahan Esfahani, harpsichord\n\n" +
        "8 January 2020 (Wednesday) 7:30 pm\n" +
        "Concert Hall, Hong Kong City Hall"
    }
  ];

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
