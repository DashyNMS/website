// The home page: the falling device tiles, the Desktop tour, the copy buttons,
// old section links, and which download to offer.

(function () {
  const all = (selector) => [...document.querySelectorAll(selector)];

  // Tiles live in the "Know what is wrong" list. At the top of the page they're
  // lifted into the hero, then fall back into the list as you scroll.
  const tiles = all(".tile");
  let falls = [];
  let running = false;

  function centre(node) {
    const box = node.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + scrollY + box.height / 2, size: box.width };
  }

  function measure() {
    falls = tiles.map((tile, i) => {
      const anchor = document.querySelector(".an" + i);
      const from = centre(anchor);
      const to = centre(tile.parentNode);
      return {
        tile,
        index: i,
        dx: from.x - to.x,
        dy: from.y - to.y,
        startAngle: Number(anchor.dataset.r),
        endAngle: parseFloat(tile.style.getPropertyValue("--r")),
        scale: from.size / to.size,
        landsAt: to.y - innerHeight * (0.66 - 0.03 * (i % 3)),
        progress: 0,
        speed: 0,
      };
    });
  }

  function target(fall) {
    const start = 20 * fall.index;
    return Math.min(1, Math.max(0, (scrollY - start) / (fall.landsAt - start)));
  }

  function draw(fall) {
    const p = fall.progress;
    const left = 1 - p;
    const height = 1 - Math.pow(Math.max(0, p), 1.25);
    const tumble = Math.sin(p * Math.PI) * (fall.index % 2 ? 70 : -55);
    const angle = fall.endAngle + (fall.startAngle - fall.endAngle) * left + tumble;
    fall.tile.style.transform = `translate(${fall.dx * left}px, ${fall.dy * height}px) rotate(${angle}deg) scale(${1 + (fall.scale - 1) * left})`;
  }

  // A light spring, so tiles overshoot slightly rather than stopping dead.
  function tick() {
    running = false;
    for (const fall of falls) {
      const goal = target(fall);
      fall.speed = (fall.speed + (goal - fall.progress) * 0.09) * 0.78;
      fall.progress += fall.speed;
      if (Math.abs(goal - fall.progress) > 0.0004 || Math.abs(fall.speed) > 0.0004) running = true;
      else fall.progress = goal;
      draw(fall);
    }
    if (running) requestAnimationFrame(tick);
  }

  function place() {
    measure();
    for (const fall of falls) {
      fall.progress = target(fall);
      draw(fall);
    }
  }

  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    addEventListener("load", place);
    addEventListener("resize", place);
    addEventListener(
      "scroll",
      () => {
        if (running) return;
        running = true;
        requestAnimationFrame(tick);
      },
      { passive: true },
    );
  }

  // The Desktop tour.
  const topics = all(".tb button");
  const shots = all(".scr .win img");
  topics.forEach((topic, i) =>
    topic.addEventListener("click", () => {
      topics.forEach((other, j) => other.setAttribute("aria-expanded", String(i === j)));
      shots.forEach((shot, j) => {
        shot.hidden = i !== j;
      });
    }),
  );

  // Copy buttons select the command instead if the clipboard is blocked.
  all("[data-copy]").forEach((button) =>
    button.addEventListener("click", async () => {
      const command = button.previousElementSibling;
      try {
        await navigator.clipboard.writeText(command.textContent);
        button.textContent = "Copied";
      } catch {
        getSelection().selectAllChildren(command);
        button.textContent = "Selected";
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
