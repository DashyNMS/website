// The home page: the falling device tiles, the alert story, the Desktop tour, the
// copy buttons, old section links, and which download to offer.

(function () {
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced) document.documentElement.classList.add("live");
  const still = reduced;

  // Tiles tumble out of the hero as you leave it, and land, mended, at the end.
  const loose = all(".art .tile");
  const angles = loose.map((t) => parseFloat(getComputedStyle(t).getPropertyValue("--r")));
  function tumble() {
    const y = Math.min(scrollY, 1100);
    loose.forEach((t, i) => {
      const go = Math.max(0, y - 40 - i * 22);
      t.style.transform = `translateY(${(go * go) / 620}px) rotate(${angles[i] + go * (i % 2 ? 0.13 : -0.1)}deg)`;
    });
  }
  const pile = $(".pile");
  new IntersectionObserver(
    (e, o) => {
      if (e[0].isIntersecting) {
        pile.classList.add("in");
        o.disconnect();
      }
    },
    { threshold: 0.35 },
  ).observe(pile);

  // One alert, start to finish. Example readings: [share of the chart, °C].
  const temps = [
    [0, 61],
    [0.07, 62.5],
    [0.14, 67],
    [0.2, 71],
    [0.3, 73.4],
    [0.4, 74],
    [0.5, 73.8],
    [0.6, 73.5],
    [0.68, 72.6],
    [0.74, 70.8],
    [0.8, 68],
    [0.9, 63.6],
    [1, 62],
  ];
  const events = [0.2, 0.4, 0.6, 0.8];
  const START = 0.22;
  const story = $(".story"),
    plot = $(".plot"),
    svg = $("#line"),
    rider = $(".rider"),
    now = $(".now b"),
    beats = all(".beat");
  const at = (x) => {
    const i = Math.max(
        1,
        temps.findIndex((p) => p[0] >= x),
      ),
      [a, b] = [temps[i - 1], temps[i]];
    const k = (x - a[0]) / (b[0] - a[0]);
    return a[1] + (b[1] - a[1]) * k + Math.sin(x * 91) * 0.16;
  };
  let shown = -1;
  function draw(p) {
    const w = plot.clientWidth,
      h = plot.clientHeight,
      y = (t) => h - ((t - 58) / 19) * h;
    let out = `<line x1="0" x2="${w}" y1="${y(70)}" y2="${y(70)}" class="limit"/><text x="${w}" y="${y(70) - 13}" text-anchor="end">Limit 70 °C</text>`;
    const cuts = [0, ...events, 1];
    for (let s = 0; s < 5; s++) {
      if (p <= cuts[s]) break;
      const end = Math.min(p, cuts[s + 1]),
        pts = [];
      for (let x = cuts[s]; x < end; x += 0.004) pts.push(`${x * w},${y(at(x))}`);
      pts.push(`${end * w},${y(at(end))}`);
      out += `<polyline points="${pts.join(" ")}" class="s${s}"/>`;
      if (s && innerWidth > 800)
        out += `<line x1="${cuts[s] * w}" x2="${cuts[s] * w}" y1="${y(at(cuts[s]))}" y2="${h + 14}"/>`;
    }
    svg.innerHTML = out;
    const x = Math.min(p * w, w - 30);
    rider.style.transform = `translate(${x}px, ${y(at(p))}px) rotate(${(at(Math.min(1, p + 0.02)) - at(p)) * -7}deg)`;
    now.textContent = Math.round(at(p)) + " °C";
    const state = events.filter((e) => p >= e).length;
    if (state !== shown) {
      shown = state;
      story.dataset.s = state;
      beats.forEach((b, i) => {
        b.classList.toggle("on", i < state);
        b.classList.toggle("past", i < state - 1);
      });
    }
  }
  let p = START,
    busy = false;
  const goal = () => {
    if (still || innerHeight < 620) return 1;
    const r = story.getBoundingClientRect(),
      span = r.height - innerHeight;
    if (span <= 0) return 1;
    const k = -r.top / span;
    return Math.min(1, Math.max(START, START + k * (1 - START + 0.08)));
  };
  function tick() {
    const d = goal() - p;
    p += Math.abs(d) < 0.0005 ? d : d * 0.16;
    draw(p);
    busy = goal() !== p;
    if (busy) requestAnimationFrame(tick);
  }
  const wake = () => {
    if (!still) tumble();
    if (!busy) {
      busy = true;
      requestAnimationFrame(tick);
    }
  };
  addEventListener("scroll", wake, { passive: true });
  new ResizeObserver(() => draw(p)).observe(plot);
  p = goal();
  draw(p);
  if (!still) tumble();

  // The Desktop tour.
  const topics = all(".tb button"),
    shots = all(".scr .win img");
  // On phones, hold the tapped topic still while the one above it closes, then
  // bring its text into view, so it never slips behind the pinned screenshot.
  function hold(t, top) {
    const until = performance.now() + 480;
    const step = () => {
      scrollBy({ top: t.getBoundingClientRect().top - top, behavior: "instant" });
      if (performance.now() < until) return requestAnimationFrame(step);
      const hidden = t.nextElementSibling.getBoundingClientRect().bottom + 12 - innerHeight;
      if (hidden > 0) scrollBy({ top: hidden, behavior: still ? "instant" : "smooth" });
    };
    step();
  }
  topics.forEach((t, i) =>
    t.addEventListener("click", () => {
      if (innerWidth <= 800) hold(t, t.getBoundingClientRect().top);
      topics.forEach((o, j) => o.setAttribute("aria-expanded", String(i === j)));
      shots.forEach((s, j) => {
        s.hidden = i !== j;
      });
      $(".scr").dataset.n = i;
    }),
  );
  // One alert you can deal with yourself.
  $("#ack").addEventListener("click", (e) => {
    if (e.target.getAttribute("aria-disabled") === "true") return;
    e.target.textContent = "Acknowledged";
    e.target.setAttribute("aria-disabled", "true");
    $("#ackmsg").textContent = "It's yours now. Good luck.";
  });

  // Polite live region for copy announcements.
  const announcer = document.createElement("span");
  announcer.className = "sr-only";
  announcer.setAttribute("aria-live", "polite");
  document.body.append(announcer);

  // Copy buttons select the command instead if the clipboard is blocked.
  all("[data-copy]").forEach((button) =>
    button.addEventListener("click", async () => {
      const command = button.previousElementSibling;
      try {
        await navigator.clipboard.writeText(command.textContent);
        button.textContent = "Copied";
        announcer.textContent = "Command copied to clipboard.";
      } catch {
        getSelection().selectAllChildren(command);
        button.textContent = "Selected";
        announcer.textContent = "Command selected.";
      }
      setTimeout(() => {
        button.textContent = "Copy";
      }, 1800);
    }),
  );

  // Section links from earlier versions of the site.
  const moved = {
    "#get": "#download",
    "#apps": "#download",
    "#requirements": "#download",
    "#features": "#desktop",
    "#how": "#desktop",
    "#devices": "#desktop",
    "#alerts": "#desktop",
    "#notifications": "#desktop",
    "#more": "#desktop",
  }[location.hash];
  if (moved) history.replaceState(null, "", moved);

  // Jump straight to the section: a smooth scroll can be cancelled while the page is loading.
  if (/^#[a-z]+$/.test(location.hash)) {
    addEventListener("load", () => {
      document.querySelector(location.hash)?.scrollIntoView({ behavior: "instant" });
    });
  }

  function system() {
    const agent = navigator.userAgent;
    // iPadOS says it's a Mac, but no Mac has a touchscreen.
    const iPad = /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;
    if (/Android/.test(agent)) return "android";
    if (/iPhone|iPad/.test(agent) || iPad) return "ios";
    if (/Windows/.test(agent)) return "windows";
    if (/Mac/.test(agent)) return "mac";
    if (/Linux/.test(agent)) return "linux";
    return "";
  }

  async function architecture() {
    try {
      const { architecture } = await navigator.userAgentData.getHighEntropyValues(["architecture"]);
      return architecture;
    } catch {
      return "";
    }
  }

  // Offer the right download. Safari and Firefox don't give the processor, so on
  // a Mac or Linux computer they lead to the list instead of guessing.
  async function offerDownload() {
    const os = system();
    const buttons = all("[data-dl]");
    const files = all(".fl");
    const name = { windows: "Windows", mac: "macOS", linux: "Linux" }[os];
    if (name)
      buttons.forEach((button) => {
        button.lastElementChild.textContent = "Download for " + name;
      });

    if (os === "ios") {
      const store = document.querySelector("[data-ios]");
      buttons[0].href = store.href;
      buttons[0].lastElementChild.textContent = "Get it on the App Store";
      store.remove();
    }

    let key = os;
    if (os === "mac" || os === "linux") {
      const chip = await architecture();
      key = chip ? os + (chip === "arm" ? "-arm" : "-x64") : "";
    }
    const mine = files.find((file) => file.dataset.os === key);
    mine?.classList.add("me");

    // Without this, each link still leads to the latest release on GitHub.
    const response = await fetch("https://api.github.com/repos/DashyNMS/desktop/releases/latest");
    if (!response.ok) return;
    const release = await response.json();
    for (const file of files) {
      const asset = release.assets.find((a) => a.name.endsWith(file.dataset.file));
      if (!asset?.browser_download_url.startsWith("https://github.com/DashyNMS/")) continue;
      file.href = asset.browser_download_url;
      file.querySelector("i").textContent = Math.round(asset.size / 1048576) + " MB";
    }
    if (mine)
      buttons.forEach((button) => {
        button.href = mine.href;
      });
  }

  offerDownload().catch(() => {});
})();
