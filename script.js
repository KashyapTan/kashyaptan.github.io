import { createJourney } from "./journey.js";
import { measureStage, path, ease, clamp } from "./flight.js";
const root = document.documentElement;
const $ = (s) => document.querySelector(s);
const sections = [...document.querySelectorAll("main section")];
const stages = sections.map((el) => el.querySelector(".stage"));
const footer = $("footer");
const links = [...document.querySelectorAll("nav a")];
const fly = $("#fly"),
  canvas = $("canvas"),
  motion = $("#motion"),
  menu = $("#menu");
const reduced = matchMedia("(prefers-reduced-motion:reduce)");
let paused = reduced.matches;
try {
  paused ||= sessionStorage.getItem("portfolio-motion-paused") === "true";
} catch {}
let universe,
  smooth,
  Lenis,
  frame = 0,
  last = 0,
  time = 0,
  dirty = true,
  active = -1,
  selected = 0,
  scale,
  baseScale,
  detailScale,
  detailLimit,
  stableFrames = 0,
  oldTop = scrollY,
  speed = 0,
  slowFrames = 0,
  lastScaleChange = 0,
  layout,
  flight,
  progress = 0;
const pointer = { x: 0, y: 0 },
  mouse = { x: 0, y: 0 };
function refresh() {
  dirty = true;
  if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
}
const journey = createJourney(refresh, visit);
root.classList.add("enhanced");
function setMotion(value) {
  paused = value;
  root.classList.toggle("paused", paused);
  motion.title = paused ? "Resume motion" : "Pause motion";
  motion.setAttribute("aria-label", motion.title);
  motion.setAttribute("aria-pressed", String(paused));
  if (paused || !universe) {
    smooth?.destroy();
    smooth = null;
  } else if (!smooth && Lenis) {
    smooth = new Lenis({ autoRaf: false, lerp: 0.16, anchors: false });
  }
  refresh();
}
motion.onclick = () => {
  setMotion(!paused);
  try {
    sessionStorage.setItem("portfolio-motion-paused", String(paused));
  } catch {}
};
reduced.onchange = (e) => setMotion(e.matches);
setMotion(paused);
import("./vendor/lenis.mjs")
  .then((module) => {
    Lenis = module.default;
    setMotion(paused);
  })
  .catch(() => {});
for (const dialog of [journey.viewer, journey.info]) {
  dialog.addEventListener("toggle", () => {
    if (dialog.open) smooth?.stop();
    else if (!journey.info.open && !journey.viewer.open) smooth?.start();
    refresh();
  });
}
function setMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  root.classList.toggle("menu-open", open);
}
menu.onclick = () => setMenu(!root.classList.contains("menu-open"));
document.addEventListener("click", (e) => {
  if (!menu.contains(e.target)) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && root.classList.contains("menu-open")) {
    setMenu(false);
    menu.focus();
  }
});
// Each section reserves a scrolling interval for orbiting its landmarks
// and a separate interval for the passage to the next system.
const runs = [1.1, 2.05, 2.6, 1.64, 0],
  bridges = [1.04, 0.91, 0.96, 1.1, 0];
const stacked = matchMedia(
  "(max-width: 1100px) and (orientation: portrait), (max-width: 530px)",
);
function resize() {
  const w = innerWidth,
    h = innerHeight;
  // Safari can clamp scrollY before reporting rotation or a toolbar resize.
  // Recover the last painted position in the old chapter, then remap it.
  const prior =
    flight && flight.findLastIndex((track) => track.top <= oldTop + 0.51);
  const track = flight?.[prior];
  const fraction = track
    ? clamp((oldTop - track.top) / (track.end - track.top))
    : 0;
  layout = sections.map((el, i) => {
    const nodes = journey.nodes[i],
      stage = measureStage(i, w, h, nodes.length);
    el.style.height =
      (i === 4 ? h : Math.round((runs[i] + bridges[i]) * h)) + "px";
    nodes.forEach((node, j) => {
      node.classList.toggle(
        "left",
        i === 2 ? stage.orientation.portrait && j % 2 === 0 : j >= 3,
      );
      node.classList.toggle("upper", i === 2 && j % 2 === 0);
      node.style.setProperty(
        "--lead",
        Math.round(Math.min(w * 0.089, h * 0.156)) + "px",
      );
      node.style.removeProperty("--reach");
      if (i === 3)
        node.style.setProperty(
          "--tint",
          ["#a5c6ff", "#8ed9ff", "#ffaf89", "#ff997f", "#ffd5a6"][j],
        );
      if (i === 2)
        node.style.setProperty(
          "--tint",
          ["#ffae83", "#ff9cb2", "#57eeff", "#84bcff", "#ffbc7d", "#ff97ad"][j],
        );
    });
    el.querySelector(".object").style.top = stage.cy + "px";
    return stage;
  });
  flight = sections.map((el, i) => ({
    top: el.offsetTop,
    length: runs[i] * h,
    end: el.offsetTop + el.offsetHeight,
  }));
  // Fine structures in the three middle systems need smaller physical pixels.
  // Keep a separate budget so their cost never downgrades the bookend scenes.
  baseScale = Math.min(devicePixelRatio, 1.7, Math.sqrt(2100000 / (w * h)));
  detailLimit = Math.min(devicePixelRatio, 2, Math.sqrt(6200000 / (w * h)));
  detailScale = detailLimit;
  stableFrames = slowFrames = 0;
  scale = active > 0 && active < 4 ? detailScale : baseScale;
  universe?.resize(scale);
  if (track && track.end !== flight[prior].end) {
    const next = flight[prior];
    oldTop =
      prior === 4 ? next.top : next.top + fraction * (next.end - next.top);
    window.scrollTo(0, oldTop);
    speed = 0;
  }
  smooth?.resize();
  refresh();
}
function moveTo(top, instant = false) {
  if (smooth)
    smooth.scrollTo(top, {
      immediate: instant,
      force: true,
      duration: Math.min(
        3.1,
        0.74 + (Math.abs(scrollY - top) / innerHeight) * 0.54,
      ),
      easing: (t) => t * t * (3 - 2 * t),
    });
  else window.scrollTo(0, top);
  refresh();
}
function go(i) {
  const id = "#" + sections[i].id;
  if (location.hash !== id) history.pushState(null, "", id);
  moveTo(flight[i].top);
}
for (const link of document.querySelectorAll('header a[href^="#"]')) {
  link.onclick = (e) => {
    e.preventDefault();
    go(sections.findIndex((s) => "#" + s.id === link.hash));
  };
}
$("#continue").onclick = () => go((active + 1) % 5);
fly.onclick = () => {
  const n = journey.nodes[active].length;
  if (!n || selected === n - 1) go(active + 1);
  else
    moveTo(
      flight[active].top + ((selected + 1) * flight[active].length) / (n - 1),
    );
};
// Synchronize native scroll so closing the reader returns to the selected star.
function visit(i, j) {
  const f = j / (journey.nodes[i].length - 1);

  moveTo(flight[i].top + f * flight[i].length, true);
}
function mark(i, j) {
  if (active !== i) {
    stages.forEach((el, k) => {
      el.classList.toggle("live", k === i);
      el.inert = k !== i;
      if (k === i) links[k].setAttribute("aria-current", "location");
      else links[k].removeAttribute("aria-current");
    });

    $("#continue span").textContent =
      i === 4 ? "Back to top" : "Scroll to explore";
    $("#continue").classList.toggle("return", i === 4);
    active = i;
    selected = -1;
  }
  if (selected !== j) {
    selected = j;

    journey.nodes[i].forEach((el, k) => {
      if (k === j) el.setAttribute("aria-current", "true");
      else el.removeAttribute("aria-current");
    });
  }
}
function draw(now) {
  frame = 0;
  if (document.hidden) return;
  // Advance scrolling before sampling the camera for this same frame.
  smooth?.raf(now);
  const dt = last ? now - last : 0;
  if (!dirty && dt < 15) {
    frame = requestAnimationFrame(draw);
    return;
  }
  last = now;
  const top = Math.max(0, scrollY),
    w = innerWidth,
    h = innerHeight;
  if (!paused) {
    time += Math.min(0.05, dt * 0.001);
    mouse.x += (pointer.x - mouse.x) * 0.065;
    mouse.y += (pointer.y - mouse.y) * 0.065;
  }
  speed = paused
    ? 0
    : speed * 0.77 +
      0.23 *
        clamp((Math.abs(top - oldTop) * 17) / (Math.max(8, dt) * h * 0.04));
  oldTop = top;
  const leg = Math.max(
      0,
      flight.findLastIndex((x) => x.top <= top + 0.51),
    ),
    track = flight[leg];
  const u =
    leg === 4
      ? 0
      : clamp(
          (top - track.top - track.length) /
            (track.end - track.top - track.length),
        );
  const next = u >= 0.5;
  const i = leg + Number(next);
  progress =
    next || !track.length ? 0 : clamp((top - track.top) / track.length);
  const count = journey.nodes[i].length,
    phase = progress * Math.max(0, count - 1);
  const j = Math.round(phase);
  mark(i, j);
  const fade = next
    ? ease((u - (leg === 3 ? 0.765 : 0.57)) / (leg === 3 ? 0.21 : 0.4))
    : 1 - ease((u - 0.025) / 0.26);
  stages[i].style.opacity = fade;
  stages[i].style.transform =
    "translateY(" + (next ? 1 : -1) * (1 - fade) * 28 + "px)";
  footer.style.opacity = 1 - 0.74 * Math.sin(u * Math.PI) ** 2;
  stages[i].inert = fade < 0.4;
  const stage = layout[i],
    view = journey.views[i];
  const presence = next ? ease((u - 0.5) / 0.43) : 1 - ease((u - 0.09) / 0.41);
  const radius =
    stage.radius * (leg === 0 && !next ? 1 + 1.9 * ease(u / 0.57) : 1);
  // Evaluate the moving sites for both ends of a passage before
  // sampling the ship. HTML hit targets use the identical projection.
  const front = { roll: 0, pitch: 0 };
  if (!universe) layout[i].update(2, front, { x: 0, y: 0 });
  else layout[leg].update(time, journey.views[leg], mouse);
  if (u > 0 && universe)
    layout[leg + 1].update(time, journey.views[leg + 1], mouse);
  if (fade > 0 && !journey.info.open && !journey.viewer.open)
    journey.nodes[i].forEach((node, k) => {
      const q = stage.anchors[k];
      // Let the callout shorten before the moving label hits a viewport edge.
      if (i === 2 && !stage.orientation.portrait) {
        const room =
          Math.min(q.y, h - q.y) -
          (h <= 620 ? 76 : Math.max(63, h * 0.09) + 66);
        node.style.setProperty(
          "--reach",
          Math.round(
            Math.max(h <= 620 ? 8 : 20, Math.min(h * 0.137, w * 0.1, room)),
          ) + "px",
        );
      } else {
        const room = node.classList.contains("left") ? q.x : w - q.x;
        node.style.setProperty("--room", Math.round(room - w * 0.018) + "px");
      }
      node.style.transform =
        "translate3d(" + q.x + "px," + q.y + "px,0) translate(-50%,-50%)";
    });
  const params = {
    x: w / 2,
    y: stage.cy,
    radius,
    angle: view.roll,
    tilt: view.pitch,
    body: i,
    stage,
    project: j,
    tool: j - 1,
    px: mouse.x,
    py: mouse.y,
    time,
    speed,
    travel: leg + u,
    opacity: presence,
    fade,
    progress,
    phase,
    leg,
    u,
    dock: leg === 4 ? 1 : leg === 3 ? ease((u - 0.77) / 0.23) : 0,
    ship: path(layout, leg, u, next ? 1 : progress, time, w, h),
  };
  const ship = params.ship;
  fly.hidden = !universe || u > 0 || i === 4;
  if (!fly.hidden) {
    fly.style.transform =
      "translate3d(" + ship.x + "px," + ship.y + "px,0) translate(-50%,-50%)";
    fly.style.setProperty("--length", ship.length + "px");
    fly.style.setProperty("--bank", ship.angle + "rad");
  }
  if (journey.info.open) {
    const art = journey.art;
    const entry = Number(journey.info.dataset.entry);
    const small = stacked.matches;
    const section = Number(journey.info.dataset.page);
    const projectModel = section === 2;
    const diameter = small
      ? Math.min(w * 0.82, h * (w >= 700 ? 0.39 : 0.322))
      : Math.min(h * 0.78, w * (w <= 900 ? 0.45 : 0.535));
    Object.assign(params, {
      detail: true,
      body: section,
      stage: layout[section],
      projectModel,
      x: small
        ? w / 2
        : w <= 900
          ? w * 0.245
          : w / 2 - Math.min(w * 0.22, Math.max(465, h * 0.32)),
      y: h * (small ? (w >= 700 ? 0.22 : 0.185) : 0.5),
      project: entry,
      phase: entry,
      tool: entry - 1,
      leg: 0,
      u: 0,
      fade: 0,
      opacity: 1,
      angle: art.roll,
      tilt: art.pitch,
      radius: diameter * [0.18, 0.29, 0.315, 0.322, 0.3][section],
    });
  }
  if (journey.viewer.open) {
    const lens = journey.lens;
    const model = lens.projectModel;
    layout[lens.body].update(time, lens, mouse);
    const portraitWings = !model && layout[lens.body].orientation.portrait;
    const dualRows = w <= 540;
    const viewerHeight = Math.max(h * 0.55, h - (dualRows ? 174 : 105));
    Object.assign(params, {
      body: lens.body,
      stage: layout[lens.body],
      projectModel: model,
      leg: 0,
      x: w * 0.5,
      phase: 0,
      tool: -1,
      y: h * 0.5 - (dualRows ? 24 : 0),
      radius: portraitWings
        ? Math.min(0.34 * w, 0.24 * viewerHeight) * lens.zoom
        : Math.min(
            w * (model ? 0.291 : [0.17, 0.31, 0.264, 0.32, 0.26][lens.body]),
            (h <= 620 || dualRows ? viewerHeight : h) *
              (model ? 0.347 : [0.27, 0.316, 0.39, 0.33, 0.36][lens.body]),
          ) * lens.zoom,
      angle: lens.roll,
      tilt: lens.pitch,
      project: lens.project,
      expanded: true,
      opacity: 1,
      fade: 0,
      u: 0,
    });
  }
  if (universe) {
    const fine = params.body > 0 && params.body < 4;
    // A slow passage should not leave a settled scene permanently soft.
    // Retry one quality step only after sustained headroom, away from scroll.
    if (
      fine &&
      detailScale < detailLimit &&
      !paused &&
      dt > 0 &&
      dt < 19 &&
      params.u === 0 &&
      speed < 0.01
    ) {
      if (++stableFrames >= 240 && now - lastScaleChange > 8000) {
        detailScale = Math.min(detailLimit, detailScale * 1.15);
        lastScaleChange = now;
        stableFrames = 0;
      }
    } else stableFrames = 0;
    const targetScale = fine ? detailScale : baseScale;
    if (scale !== targetScale) {
      scale = targetScale;
      universe.resize(scale);
      slowFrames = 0;
    }
    universe.render(params);
    slowFrames =
      !paused && dt > 23 && dt < 150
        ? slowFrames + 2
        : Math.max(0, slowFrames - 1);
    if (slowFrames >= 12 && scale > 0.76 && now - lastScaleChange > 1200) {
      lastScaleChange = now;
      scale = Math.max(0.75, scale * 0.8);
      if (fine) detailScale = scale;
      else baseScale = scale;
      universe.resize(scale);
      slowFrames = 0;
    }
    if (!paused) frame = requestAnimationFrame(draw);
  } else {
    fallback(params);
  }
  dirty = false;
}
addEventListener(
  "pointermove",
  (e) => {
    if (e.pointerType !== "touch" && !paused) {
      pointer.x = e.clientX / innerWidth - 0.5;
      pointer.y = e.clientY / innerHeight - 0.5;
    }
  },
  { passive: true },
);
addEventListener("scroll", refresh, { passive: true });
addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => {
  cancelAnimationFrame(frame);
  frame = last = 0;
  refresh();
});
function fallback({
  body,
  x,
  y,
  project,
  projectModel,
  radius,
  opacity,
  stage,
}) {
  const s = $("#cosmos").style;
  const file = "dust-" + (projectModel ? "model-" + project : body);
  s.setProperty(
    "--orientation",
    stage.orientation.portrait && !projectModel
      ? "rotate(90deg) scaleY(-1)"
      : "rotate(0deg)",
  );
  s.setProperty("--scene", "url(images/" + file + ".webp)");
  s.setProperty("--size", radius * 8 + "px");
  s.setProperty("--cy", y + "px");
  s.setProperty("--cx", x + "px");
  s.setProperty("--visibility", opacity);
}
function disableGraphics() {
  journey.viewer.close();
  universe = undefined;
  setMotion(paused);
  root.classList.add("fallback");
  refresh();
}
function enableGraphics(instance) {
  universe = instance;
  setMotion(paused);
  root.classList.remove("fallback");
  resize();
}
async function init() {
  try {
    const { createUniverse } = await import("./orbital.js");
    enableGraphics(createUniverse(canvas, refresh));
  } catch (error) {
    console.warn("Using static sky.", error);
    disableGraphics();
  }
}
// Three restores its renderer in the same context. Reuse the scene graph
// and repopulate the cached starfield once its restore listener has run.
let suspended;
canvas.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  suspended = universe;
  disableGraphics();
});
canvas.addEventListener("webglcontextrestored", () => {
  requestAnimationFrame(() => {
    if (suspended) {
      enableGraphics(suspended);
      suspended = undefined;
    } else init();
  });
});
resize();
init();

// Preserve the existing EmailJS service. A message is sent only on visitor submit.
const form = document.getElementById("contact-form");
const formStatus = document.getElementById("form-status");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const submit = form.querySelector('button[type="submit"]');
  if (submit.disabled) return;
  const fields = new FormData(form);
  const data = Object.fromEntries(
    ["name", "email", "message"].map((key) => [
      key,
      String(fields.get(key) || "").trim(),
    ]),
  );
  if (Object.values(data).some((value) => !value)) {
    formStatus.textContent = "Please fill out all three fields before sending.";
    return;
  }
  submit.disabled = true;
  const label = submit.innerHTML;
  submit.textContent = "Sending…";
  formStatus.textContent = "";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(
      "https://api.emailjs.com/api/v1.0/email/send",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          service_id: "service_h4cc44g",
          template_id: "template_2uics96",
          user_id: "424qbLl1CEmdoa7bU",
          template_params: data,
        }),
      },
    );
    if (!response.ok) throw new Error("Message service unavailable");
    form.reset();
    formStatus.textContent = "Message sent. Thanks for reaching out!";
  } catch {
    formStatus.textContent =
      "Couldn’t send right now. Your message is still here. Please try again or use the email link.";
  } finally {
    clearTimeout(timeout);
    submit.disabled = false;
    submit.innerHTML = label;
  }
});
