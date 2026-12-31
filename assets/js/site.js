// Shared interactive helpers for ancillary pages: copy buttons, setup tabs, and FAQ deep links.

(function () {
  const all = (selector) => [...document.querySelectorAll(selector)];

  const announcer = document.createElement("span");
  announcer.className = "sr-only";
  announcer.setAttribute("aria-live", "polite");
  document.body.append(announcer);

  // Copy buttons for .cmd and .code-box blocks.
  all("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      const target = button.closest(".code-box")?.querySelector("code") || button.previousElementSibling;
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent);
        button.textContent = "Copied";
        announcer.textContent = "Command copied to clipboard.";
      } catch {
        getSelection().selectAllChildren(target);
        button.textContent = "Selected";
        announcer.textContent = "Command selected.";
      }
      setTimeout(() => {
        button.textContent = "Copy";
      }, 1800);
    });
  });

  // Accessible tabbed client setup (MCP support) with roving tabindex and arrow keys.
  all("[data-tabs]").forEach((group, gIdx) => {
    const tabs = [...group.querySelectorAll('[role="tab"]')];
    const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
    tabs.forEach((tab, i) => {
      if (!tab.id) tab.id = `tab-${gIdx}-${i}`;
      tab.tabIndex = tab.getAttribute("aria-selected") === "true" ? 0 : -1;
      if (panels[i]) panels[i].setAttribute("aria-labelledby", tab.id);
    });
    const activate = (idx, focusTab) => {
      tabs.forEach((t, j) => {
        const on = idx === j;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach((p, j) => {
        if (p) p.hidden = idx !== j;
      });
      if (focusTab) tabs[idx]?.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener("click", () => activate(i, false));
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
        else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        if (next !== null) {
          e.preventDefault();
          activate(next, true);
        }
      });
    });
  });

  // Open a FAQ <details> automatically when linked by hash (e.g. #smartscreen).
  function openHash() {
    if (!location.hash || location.hash.length < 2) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el && el.tagName === "DETAILS") {
      el.open = true;
    }
  }
  openHash();
  addEventListener("hashchange", openHash);
})();
