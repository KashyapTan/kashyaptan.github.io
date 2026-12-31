"use strict";

const one = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const header = one("header");
const menu = one(".menu");
const links = all("nav [data-section]");
const motion = matchMedia("(prefers-reduced-motion: reduce)");

function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  header.classList.toggle("open", open);
}
menu.addEventListener("click", () => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  setMenu(open);
  if (open) links[0].focus({ preventScroll: true });
});
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("focusin", event => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && header.classList.contains("open")) {
    setMenu(false);
    menu.focus();
  }
});

function plainClick(event) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
}

const views = all("[data-view]");
function showView(name) {
  for (const button of views) button.setAttribute("aria-pressed", String(button.dataset.view === name));
  for (const image of all("[data-shot]")) image.hidden = image.dataset.shot !== name;
  for (const caption of all("[data-caption]")) caption.hidden = caption.dataset.caption !== name;
}
views.forEach((button, index) => {
  button.addEventListener("click", () => showView(button.dataset.view));
  button.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const offset = event.key === "ArrowLeft" ? -1 : 1;
    const next = views[(index + offset + views.length) % views.length];
    next.focus({ preventScroll: true });
    next.click();
  });
});

// Each clean path also has a static entry point for direct visits on GitHub Pages.
const paths = new Map(all("[data-section]").map(link => [link.dataset.section, link.pathname]));
const oldViews = new Map([["team", "graph"], ["messages", "inbox"], ["files", "pr"], ["work", "tasks"]]);
function goTo(section, action) {
  const target = document.getElementById(section);
  const url = new URL(location.href);
  url.pathname = paths.get(section);
  url.searchParams.delete("section");
  url.hash = "";
  if (action === "push" && url.href !== location.href) history.pushState(null, "", url);
  else if (url.href !== location.href) history.replaceState(null, "", url);
  if (section === "top") header.querySelector(".brand").focus({ preventScroll: true });
  else target.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: action === "push" && !motion.matches ? "smooth" : "instant" });
}
function restoreSection() {
  const old = location.hash.slice(1);
  if (oldViews.has(old)) {
    showView(oldViews.get(old));
    goTo("workspace", "replace");
    return;
  }
  const section = old || new URLSearchParams(location.search).get("section") ||
    [...paths.keys()].find(name => paths.get(name) === location.pathname);
  if (paths.has(section)) goTo(section, "replace");
}
all("a[data-section]").forEach(link => link.addEventListener("click", event => {
  if (!plainClick(event)) return;
  event.preventDefault();
  setMenu(false);
  goTo(link.dataset.section, "push");
}));
history.scrollRestoration = "manual";
window.addEventListener("popstate", restoreSection);
window.addEventListener("hashchange", restoreSection);
if (location.hash || new URLSearchParams(location.search).has("section")) {
  restoreSection();
  // WebKit can restore a deep link before the web font and responsive grids settle.
  const path = location.pathname;
  window.addEventListener("load", async () => {
    await document.fonts.ready;
    requestAnimationFrame(() => {
      if (path === location.pathname && [...paths.values()].includes(path)) restoreSection();
    });
  }, { once: true });
}

function updateHeader() {
  header.classList.toggle("scrolled", scrollY > 16);
  const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const current = bottom ? links.at(-1) : links.findLast(link =>
    document.getElementById(link.dataset.section).getBoundingClientRect().top <= header.offsetHeight + 40);
  for (const link of links) {
    if (link === current) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("resize", updateHeader);
updateHeader();

// Keep the full-resolution movie off the network until someone requests it.
const viewer = one("#viewer");
const player = viewer.querySelector("video");
const still = viewer.querySelector("img");
const pan = viewer.querySelector(".pan");
const zoom = viewer.querySelector(".zoom");
function setZoom(enabled, x = .5, y = .5) {
  pan.classList.toggle("zoomed", enabled);
  zoom.setAttribute("aria-pressed", String(enabled));
  zoom.textContent = enabled ? "Zoom out" : "Zoom in";
  if (enabled) {
    pan.scrollLeft = pan.scrollWidth * x - pan.clientWidth / 2;
    pan.scrollTop = pan.scrollHeight * y - pan.clientHeight / 2;
  }
}
zoom.addEventListener("click", () => setZoom(!pan.classList.contains("zoomed")));
still.addEventListener("click", event => {
  if (zoom.hidden) return;
  setZoom(!pan.classList.contains("zoomed"), event.offsetX / still.width, event.offsetY / still.height);
});
const dismiss = viewer.querySelector(".dismiss");
all("[data-film], .shot, .detail").forEach(link => link.addEventListener("click", event => {
  if (!plainClick(event) || !viewer.showModal) return;
  event.preventDefault();
  const film = link.hasAttribute("data-film");
  player.hidden = !film;
  pan.hidden = film;
  zoom.hidden = true;
  if (film) {
    player.src = link.href;
    viewer.setAttribute("aria-label", "Multplx introduction");
  } else {
    still.src = link.href;
    still.alt = link.querySelector("img").alt;
    viewer.setAttribute("aria-label", still.alt);
  }
  viewer.showModal();
  if (film) {
    player.play().catch(() => { /* Native controls remain available. */ });
  } else {
    still.decode().then(() => {
      zoom.hidden = still.naturalWidth <= still.width && still.naturalHeight <= still.height;
      still.style.cursor = zoom.hidden ? "default" : "";
    }).catch(() => { /* The preview may have closed while loading. */ });
  }
}));
player.addEventListener("error", () => {
  if (viewer.open && player.hasAttribute("src")) {
    viewer.close();
    location.assign(player.src);
  }
});
dismiss.addEventListener("click", () => viewer.close());
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener("close", () => {
  if (player.hasAttribute("src")) {
    player.pause();
    player.removeAttribute("src");
    player.load();
  }
  setZoom(false);
  still.removeAttribute("src");
});

const library = one("#widget-library");
one(".browse-widgets").addEventListener("click", () => library.showModal());
library.addEventListener("click", event => {
  if (event.target === library) library.close();
});

const checklist = one(".checklist");
const steps = all(".checklist input");
function updateProgress() {
  const count = steps.filter(step => step.checked).length;
  checklist.querySelector("output").textContent = count + " of " + steps.length;
  checklist.querySelector("circle:last-child").setAttribute("stroke-dasharray", count + " " + steps.length);
}
checklist.addEventListener("change", updateProgress);
updateProgress();

function enableCopy(button, getContent, getLabel) {
  const label = button.querySelector("span");
  const icon = button.querySelector("use");
  let timer;
  function resetCopy() {
    clearTimeout(timer);
    label.textContent = getLabel();
    icon.setAttribute("href", "#copy");
  }
  button.addEventListener("click", async () => {
    const content = getContent();
    try {
      await navigator.clipboard.writeText(content.textContent);
      if (getContent() !== content) return;
      label.textContent = "Copied";
      icon.setAttribute("href", "#check");
    } catch {
      if (getContent() !== content) return;
      const range = document.createRange();
      range.selectNodeContents(content);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = "Press ⌘C";
    }
    clearTimeout(timer);
    timer = setTimeout(resetCopy, 2400);
  });
  return resetCopy;
}
enableCopy(one(".copy-example"), () => one(".example-request p"), () => "Copy prompt");

const tabs = all(".install-bar [role=tab]");
let panel = one(".terminal [role=tabpanel]:not([hidden])");
const resetCopy = enableCopy(one("#copy-command"), () => panel.querySelector("code, .prompt"), () => panel.dataset.copy);
tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    for (const button of tabs) {
      button.setAttribute("aria-selected", String(button === tab));
      button.tabIndex = button === tab ? 0 : -1;
    }
    panel.hidden = true;
    panel = document.getElementById(tab.getAttribute("aria-controls"));
    panel.hidden = false;
    resetCopy();
  });
  tab.addEventListener("keydown", event => {
    const targets = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0, End: tabs.length - 1
    };
    const next = tabs[targets[event.key]];
    if (!next) return;
    event.preventDefault();
    next.focus();
    next.click();
  });
});
