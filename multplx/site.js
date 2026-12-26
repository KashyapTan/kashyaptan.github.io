"use strict";

const find = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);

const menu = find(".menu");
function setMenu(open) {
  find("header").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
}
menu.addEventListener("click", () => setMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menu.focus();
  }
});

// These sample conversations stay on the page, with one decision shared by all four views.
const agents = {
  lead: ["Orchestrator", "Codex", "I split the launch review across four leads. Privacy needs your decision before we can finalize how private events appear."],
  privacy: ["Privacy", "Claude Code", "I found private event titles in the shared calendar. Should people see a busy block or should we hide the event?"],
  invites: ["Invites", "Cursor", "I'm testing the invitation flow from opening the email to accepting an event on a second device."],
  offline: ["Offline", "Codex", "I turned off the network, edited a meeting and reconnected. Both devices showed the updated time."],
  sync: ["Sync", "Claude Code", "I'm checking whether retrying an interrupted sync can create duplicate meetings."],
  events: ["Events", "Codex", "I traced the shared calendar preview to the same event details used in the owner’s view."],
  access: ["Access", "Cursor", "I checked calendar permissions for guests. They can see free time but can’t edit someone else’s event."],
  links: ["Links", "Codex", "The invitation opens the correct event. Next I’ll check what happens if the host cancels it."],
  email: ["Email", "Claude Code", "I’m checking the subject and preview text for private meeting details."],
  retry: ["Retries", "Cursor", "I'm replaying a failed request to see whether the server remembers the first invitation."]
};
const agentDialog = find("#agent");
const screenshot = find("#screenshot");
let answer;

function showView(id) {
  if (agentDialog.open) agentDialog.close();
  all(".view").forEach(view => { view.hidden = view.id !== id; });
  all("[data-view]").forEach(tab => {
    const selected = tab.dataset.view === id;
    tab.setAttribute("aria-pressed", String(selected));
    if (selected) tab.focus({ preventScroll: true });
  });
}
all("[data-view], [data-go]").forEach(button => {
  button.addEventListener("click", () => showView(button.dataset.view || button.dataset.go));
});
all("[data-agent]").forEach(button => {
  button.addEventListener("click", () => {
    const id = button.dataset.agent;
    const [name, provider, update] = agents[id];
    find("#provider").textContent = provider;
    find("#agent-title").textContent = name;
    find("#update").textContent = answer && ["lead", "privacy"].includes(id)
      ? find("#summary").textContent : update;
    const next = agentDialog.querySelector("[data-go]");
    const privacy = id === "privacy" || id === "lead";
    next.dataset.go = privacy ? (answer ? "files" : "messages") : "work";
    next.querySelector("span").textContent = privacy ? (answer ? "Review changes" : "Answer in Inbox") : "See tasks";
    agentDialog.showModal();
  });
});
all("[data-answer]").forEach(button => {
  button.addEventListener("click", () => {
    answer = button.dataset.answer;
    all("[data-answer]").forEach(option => option.setAttribute("aria-pressed", String(option === button)));
    find("#question").textContent = "Reply sent in the demo. Privacy has a change ready for you.";
    find("#privacy-state").textContent = "Needs review";
    find("#messages [data-go]").hidden = false;
    const busy = answer === "busy";
    find("#change").textContent = busy ? "+     return .busy" : "+     return .hidden";
    find("#summary").textContent = busy
      ? "The updated preview shows when you’re busy and keeps the meeting details private."
      : "The updated preview leaves private events off the shared calendar entirely.";
  });
});
find(".preview").addEventListener("click", () => screenshot.showModal());
all("dialog").forEach(dialog => {
  dialog.querySelector(".dismiss").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
});

let resetFeedback;
all(".command button").forEach(button => {
  button.addEventListener("click", async () => {
    const command = button.previousElementSibling;
    const feedback = find("#feedback");
    const icon = button.querySelector("use");
    try {
      await navigator.clipboard.writeText(command.textContent);
      feedback.textContent = "Command copied";
      icon.setAttribute("href", "#check");
      setTimeout(() => icon.setAttribute("href", "#copy"), 1800);
    } catch {
      const range = document.createRange();
      range.selectNodeContents(command);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = "Command selected. Use Copy to save it.";
    }
    clearTimeout(resetFeedback);
    resetFeedback = setTimeout(() => { feedback.textContent = ""; }, 2600);
  });
});

// A small, capped canvas adds moving grains above a static high-resolution disk.
function animateHorizon() {
  const canvas = find("#dust");
  const context = canvas.getContext("2d");
  if (!context) return;
  const motion = find(".motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  canvas.width = 1200;
  canvas.height = 800;
  context.translate(600, 400);
  context.rotate(-.39);
  context.fillStyle = "white";
  const grains = Array.from({ length: 1500 }, (_, i) => ({
    orbit: i < 550,
    t: Math.random(),
    spread: (Math.random() + Math.random() + Math.random() - 1.5),
    rate: .016 + Math.random() * .045,
    size: .5 + Math.random() ** 4 * 1.55,
  }));
  let time = 0;
  let last = 0;
  let frame = 0;
  let visible = false;
  let paused = false;
  function paint() {
    context.clearRect(-750, -750, 1500, 1500);
    for (const { orbit, t, rate, spread, size } of grains) {
      const phase = (t + rate * time) % 1;
      const angle = phase * Math.PI * 2;
      const radius = 154 + spread * 46;
      const x = orbit ? Math.cos(angle) * radius : (phase - .5) * 1020;
      const y = orbit ? Math.sin(angle) * radius : spread * (13 + .075 * Math.abs(x)) + 6;
      const brightness = .5 + .46 * Math.sin(t * 83 + time * (1 + t));
      context.globalAlpha = brightness * (orbit ? .63 : Math.sin(phase * Math.PI));
      context.fillRect(x, y, size, size);
    }
  }
  function render(now) {
    if (now - last >= 1000 / 30) {
      time += Math.min(.08, (now - last) / 1000);
      last = now;
      paint();
    }
    frame = requestAnimationFrame(render);
  }
  function syncMotion() {
    cancelAnimationFrame(frame);
    motion.hidden = reduced.matches;
    if (visible && !document.hidden && !paused && !reduced.matches) {
      frame = requestAnimationFrame(render);
    }
  }
  motion.addEventListener("click", () => {
    paused = !paused;
    motion.setAttribute("aria-label", paused ? "Play motion" : "Pause motion");
    motion.querySelector("path").setAttribute("d", paused ? "M8 6v12l10-6z" : "M9 6v12m6-12v12");
    syncMotion();
  });
  paint();
  reduced.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  }).observe(canvas);
}
animateHorizon();
