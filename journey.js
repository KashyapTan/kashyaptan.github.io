const $ = (s) => document.querySelector(s);
const all = (s) => [...document.querySelectorAll(s)];
const names = [
  "Black hole",
  "Magnetar",
  "Butterfly Nebula",
  "Supernova remnant",
  "Spiral galaxy",
];
const descriptions = [
  "Desktop AI assistant",
  "Agent coordination",
  "Local search",
  "Web data extraction",
  "Basketball analytics",
  "Film discovery",
];
const titleOf = (el) => el.querySelector("h3").firstChild.textContent.trim();

// Keep the readable HTML lists as the source of truth for the static site.
const aliases = {
  "Apache Spark": "spark",
  "C#": "csharp",
  ".NET": "dotnet",
  "C++": "cplusplus",
};
function technologyList(names) {
  const group = document.createElement("div");
  group.className = "technologies";
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "Technologies");
  const caption = document.createElement("span");
  caption.className = "tech-name";
  caption.setAttribute("aria-hidden", "true");
  let pinned;
  function show(button) {
    caption.textContent = button?.getAttribute("aria-label") || "";
    if (!button) return;
    const center = button.offsetLeft + button.offsetWidth / 2;
    const half = caption.offsetWidth / 2;
    caption.style.left =
      Math.max(half, Math.min(group.clientWidth - half, center)) + "px";
  }
  for (const name of names.flatMap((item) => item.split(" / "))) {
    const id = aliases[name] || name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", name);
    button.setAttribute("aria-pressed", "false");
    button.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="icons/technology.svg#' +
      id +
      '"/></svg>';
    button.onpointerenter = () => show(button);
    button.onpointerleave = () => show(pinned);
    button.onfocus = () => {
      show(button);
      if (button.matches(":focus-visible"))
        caption.scrollIntoView({ block: "nearest" });
    };
    button.onblur = () => show(pinned);
    button.onclick = () => {
      pinned?.setAttribute("aria-pressed", "false");
      pinned = pinned === button ? undefined : button;
      pinned?.setAttribute("aria-pressed", "true");
      show(pinned);
      if (pinned) caption.scrollIntoView({ block: "nearest" });
    };
    group.append(button);
  }
  group.append(caption);
  return group;
}

export function createJourney(refresh, visit) {
  const info = $("#info"),
    viewer = $("#viewer"),
    content = $(".info-content");
  const views = names.map(() => ({ roll: 0, pitch: 0 }));
  const jobs = all(".jobs details"),
    projects = all("#collection article"),
    tools = all(".toolkit details");
  const records = [
    [],
    jobs.map((job) => [
      titleOf(job),
      job.querySelector("summary > span").textContent,
    ]),
    projects.map((card, i) => [titleOf(card), descriptions[i]]),
    [
      ["My story"],
      ...tools.map((tool) => [tool.querySelector("summary").textContent]),
    ],
    [],
  ];
  const nodes = all(".nodes").map((container, section) =>
    records[section].map(([title, description], i) => {
      const button = document.createElement("button");
      button.className = "node";
      button.setAttribute("aria-haspopup", "dialog");
      button.innerHTML =
        '<span class="thread" aria-hidden="true"></span><span class="node-label"></span>';
      const label = button.lastChild;
      label.textContent = title;
      label.insertAdjacentHTML(
        "beforeend",
        '<svg class="icon" aria-hidden="true"><use href="#external"/></svg>',
      );
      if (description) {
        const sub = document.createElement("small");
        sub.textContent = description;
        label.append(sub);
      }
      button.onclick = () => details(section, i);
      container.append(button);
      return button;
    }),
  );
  const form = $("#contact-form");
  const text = (tag, value, cls) => {
    const el = document.createElement(tag);
    el.textContent = value;
    if (cls) el.className = cls;
    content.append(el);
    return el;
  };
  let page = 0,
    entry = 0;
  function details(section, index = 0) {
    page = section;
    entry = index;
    const list = records[page];
    content.replaceChildren();
    $(".steps").hidden = !list.length;
    const target = nodes[page][entry];
    if (target) visit(section, entry);
    info.dataset.page = page;
    info.dataset.entry = entry;
    info.style.setProperty(
      "--hue",
      target?.style.getPropertyValue("--tint") || "#a5c6ff",
    );
    art.roll = 0;
    art.pitch = 0;
    const title =
      list[entry]?.[0] ||
      ["Kashyap Tanuku", null, null, null, "Get in touch"][page];
    text(
      "span",
      ["Software engineer", "Experience", "Project", "About me", "Contact"][
        page
      ],
      "eyebrow",
    );
    if (list.length)
      content.firstChild.textContent +=
        "   /   " +
        String(index + 1).padStart(2, "0") +
        "   —   0" +
        list.length;
    text("h2", title).id = "info-title";
    if (page === 0 || (page === 3 && entry === 0)) {
      content.append($(".about-body").cloneNode(true));
      content.append($(".social-links").cloneNode(true));
    } else if (page === 1 || page === 2) {
      if (page === 1)
        text("h3", list[entry][1] + (entry === 0 ? " · Current" : ""));
      const record = page === 1 ? jobs[entry] : projects[entry];
      for (const el of record.querySelectorAll("p,.tags,a,.project-note")) {
        content.append(
          el.matches(".tags")
            ? technologyList(
                [...el.children].map((item) => item.textContent.trim()),
              )
            : el.cloneNode(true),
        );
      }
    } else if (page === 3) {
      content.append(
        technologyList(
          tools[entry - 1]
            .querySelector("p")
            .textContent.split("·")
            .map((name) => name.trim()),
        ),
      );
    } else {
      content.append(
        $(".email-link").cloneNode(true),
        $(".social-links").cloneNode(true),
        form,
      );
    }
    if (!info.open) info.showModal();
    info.scrollTop = 0;
    $(".reader").scrollTop = 0;
    refresh();
  }
  function step(d) {
    const n = records[page].length;
    if (n) details(page, (entry + n + d) % n);
  }
  $("#info .prev").onclick = () => step(-1);
  $("#info .next").onclick = () => step(1);
  $("#info .close").onclick = () => info.close();
  info.addEventListener("click", (e) => {
    if (e.target === info) info.close();
  });
  info.onkeydown = (e) => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  };
  $("#home .intro-action").onclick = () => details(0);
  $("#contact .intro-action").onclick = () => details(4);
  $("#contact .object").onclick = () => details(4);
  const lens = { body: 0, project: 0, roll: 0, pitch: 0, zoom: 1 };
  function caption() {
    $("#view-title").textContent = lens.projectModel
      ? records[2][lens.project][0]
      : names[lens.body];
  }
  function open(i, fromReader = false) {
    Object.assign(lens, fromReader ? art : views[i], {
      projectModel: fromReader && i === 2,
      body: i,
      project: fromReader ? entry : 0,
      zoom: 1,
    });
    caption();
    viewer.showModal();
    refresh();
  }
  function cycle(d) {
    if (lens.projectModel)
      lens.project = (lens.project + d + projects.length) % projects.length;
    else lens.body = (lens.body + d + names.length) % names.length;
    caption();
    reset();
  }
  function reset() {
    Object.assign(lens, { roll: 0, pitch: 0, zoom: 1 });
    refresh();
  }
  function zoom(f) {
    lens.zoom = Math.max(0.5, Math.min(2.6, lens.zoom * f));
    refresh();
  }
  $("#close-view").onclick = () => viewer.close();
  $("#viewer .prev").onclick = () => cycle(-1);
  $("#viewer .next").onclick = () => cycle(1);
  $("#zoom-in").onclick = () => zoom(1.2);
  $("#zoom-out").onclick = () => zoom(1 / 1.2);
  $("#reset-view").onclick = reset;
  viewer.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * 0.001));
    },
    { passive: false },
  );
  viewer.onkeydown = (e) => {
    if (e.key === "+" || e.key === "=") zoom(1.2);
    if (e.key === "-") zoom(1 / 1.2);
    if (e.target !== $(".viewport")) {
      if (e.key === "ArrowLeft") cycle(-1);
      if (e.key === "ArrowRight") cycle(1);
    }
  };
  function bindRotation(slot, current, expandView) {
    let movement = 0;
    let drag = null;
    function rotate(x, y) {
      const state = current();
      state.roll += x;
      state.pitch = Math.min(1.28, Math.max(-1.28, state.pitch + y));
      refresh();
    }
    slot.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      slot.setPointerCapture(e.pointerId);
      movement = 0;
      drag = [e.clientX, e.clientY];
    });
    slot.addEventListener("pointermove", (e) => {
      if (!drag || !slot.hasPointerCapture(e.pointerId)) return;
      const sensitivity = 3 / Math.min(slot.clientWidth, innerHeight);
      movement += Math.hypot(e.clientX - drag[0], e.clientY - drag[1]);
      rotate(
        (e.clientX - drag[0]) * sensitivity,
        (e.clientY - drag[1]) * sensitivity * 0.59,
      );
      drag = [e.clientX, e.clientY];
    });
    slot.addEventListener("lostpointercapture", () => (drag = null));
    if (expandView)
      slot.addEventListener("click", () => {
        if (movement < 5) expandView();
      });
    slot.addEventListener("keydown", (e) => {
      const offsets = {
        ArrowLeft: [-0.16, 0],
        ArrowRight: [0.16, 0],
        ArrowUp: [0, 0.05],
        ArrowDown: [0, -0.05],
      }[e.key];
      if (offsets) {
        e.preventDefault();
        rotate(...offsets);
      }
      if (expandView && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        expandView();
      }
      if (e.key === "Home") {
        e.preventDefault();
        Object.assign(current(), { roll: 0, pitch: 0 });
        refresh();
      }
    });
  }
  all(".object")
    .slice(0, 4)
    .forEach((el, i) =>
      bindRotation(
        el,
        () => views[i],
        () => open(i),
      ),
    );
  bindRotation($(".viewport"), () => lens);
  const art = { roll: 0, pitch: 0 };
  bindRotation(
    $(".art-view"),
    () => art,
    () => open(page, true),
  );
  viewer.addEventListener("close", () => {
    if (info.open && lens.projectModel && entry !== lens.project)
      details(2, lens.project);
    refresh();
  });

  return {
    viewer,
    art,
    info,
    lens,
    nodes,
    views,
    details,
  };
}
