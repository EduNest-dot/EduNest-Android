(() => {
"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const platforms = {
  pw: {
    name: "Pee Dablu",
    logo: "PW",
    css: "pw",
    servers: [
      { name: "Server 1", url: "https://pw.delta-verse.xyz/study/batches" },
      { name: "Server 2", url: "https://stream.aryavidya.cc/#/batches" },
      { name: "Server 3", url: "" },
      { name: "Server 4", url: "" },
      { name: "Server 5", url: "" }
    ]
  },
  nt: { name: "NXT Toper", logo: "NT", css: "nt" },
  unacademy: { name: "Unacademy", logo: "UA", css: "ua" },
  vedantu: { name: "Vedantu", logo: "V", css: "ved" },
  khan: { name: "Khan Academy", logo: "K", css: "khan" },
  doubtnut: { name: "Doubtnut", logo: "D", css: "doubt" },
  adda: { name: "Adda247", logo: "A", css: "adda" },
  ncert: { name: "NCERT", logo: "N", css: "ncert" },
  more: { name: "More Platforms", logo: "+", css: "more" }
};

Object.keys(platforms).forEach(id => {
  if (!platforms[id].servers) {
    platforms[id].servers = [
      { name: "Server 1", url: "" },
      { name: "Server 2", url: "" }
    ];
  }
});

const modal = $("#serverModal");
const serverList = $("#serverList");
const modalTitle = $("#modalTitle");

let activePlatform = null;
let favorites = [];

function get(key, def) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : def;
  } catch (e) {
    return def;
  }
}

function set(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {}
}

favorites = get("edunest_favorites", []);
if (!Array.isArray(favorites)) favorites = [];

function showPage(name) {
  const pages = {
    home: $("#homePage"),
    saved: $("#savedPage"),
    settings: $("#settingsPage")
  };

  if (!pages[name]) return;

  Object.entries(pages).forEach(([key, page]) => {
    page.classList.toggle("active", key === name);
  });

  $$(".nav-item").forEach(button => {
    const active = button.dataset.page === name;
    button.classList.toggle("active", active);
    button.setAttribute("aria-current", active ? "page" : "false");
  });

  if (name === "saved") renderFavorites();
  window.scrollTo(0, 0);
}

function isSaved(id) {
  return favorites.includes(id);
}

function renderFavorites() {
  const list = $("#savedList");
  const empty = $("#emptySaved");

  list.replaceChildren();

  const ids = favorites.filter(id => platforms[id]);
  empty.hidden = ids.length > 0;

  ids.forEach(id => {
    const platform = platforms[id];
    const row = document.createElement("div");
    row.className = "saved-item";

    const logo = document.createElement("i");
    logo.className = "logo " + platform.css;
    logo.textContent = platform.logo;

    const copy = document.createElement("div");
    copy.className = "saved-copy";

    const title = document.createElement("b");
    title.textContent = platform.name;

    const small = document.createElement("small");
    small.textContent = "Saved learning platform";

    copy.append(title, small);

    const open = document.createElement("button");
    open.type = "button";
    open.textContent = "↗";
    open.addEventListener("click", () => openPlatform(id));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "♥";
    remove.addEventListener("click", () => toggleFavorite(id));

    row.append(logo, copy, open, remove);
    list.append(row);
  });
}

function toggleFavorite(id) {
  favorites = isSaved(id)
    ? favorites.filter(x => x !== id)
    : [...favorites, id];

  set("edunest_favorites", favorites);
  renderFavorites();

  if (activePlatform) renderServers();
}

function renderServers() {
  serverList.replaceChildren();

  const platform = platforms[activePlatform];

  platform.servers.forEach((server, index) => {
    const row = document.createElement("div");
    row.className = "server-row";

    const open = document.createElement("button");
    open.type = "button";
    open.className = "server-option";

    const name = document.createElement("span");
    name.textContent = server.name;

    const arrow = document.createElement("span");
    arrow.textContent = "↗";

    open.append(name, arrow);
    open.addEventListener("click", () => openServer(index));

    const save = document.createElement("button");
    save.type = "button";
    save.className = "server-save";
    save.textContent = isSaved(activePlatform) ? "♥" : "♡";
    save.setAttribute("aria-label", "Save platform");
    save.addEventListener("click", () => toggleFavorite(activePlatform));

    row.append(open, save);
    serverList.append(row);
  });
}

function openPlatform(id) {
  if (!platforms[id]) return;

  activePlatform = id;
  modalTitle.textContent = platforms[id].name;

  renderServers();

  modal.classList.add("active");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modal.classList.remove("active");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function openServer(index) {
  const server = platforms[activePlatform].servers[index];

  if (!server.url) {
    alert("This server link has not been added yet. Please add its approved URL first.");
    return;
  }

  let url;

  try {
    url = new URL(server.url);

    if (!["http:", "https:"].includes(url.protocol)) {
      throw Error();
    }
  } catch (e) {
    alert("This server URL is invalid.");
    return;
  }

  closeModal();
  window.location.href = url.href;
}

// Platform cards click handler
$("#platformGrid").addEventListener("click", event => {
  const card = event.target.closest(".platform-card");

  if (card && $("#platformGrid").contains(card)) {
    openPlatform(card.dataset.platform);
  }
});

// Bottom navigation
$$(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

// Explore button
$("#exploreButton").addEventListener("click", () => {
  $("#platformSection").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});

// Profile button
$("#profileButton").addEventListener("click", () => {
  showPage("settings");
});

// Home logo
$("#brandHome").addEventListener("click", event => {
  event.preventDefault();
  showPage("home");
});

// Modal controls
$("#closeModal").addEventListener("click", closeModal);

modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && modal.classList.contains("active")) {
    closeModal();
  }
});

// Search
$("#platformSearch").addEventListener("input", event => {
  const query = event.target.value.trim().toLowerCase();
  let count = 0;

  $$(".platform-card").forEach(card => {
    const visible = card.textContent.toLowerCase().includes(query);
    card.hidden = !visible;
    if (visible) count++;
  });

  $("#platformCount").textContent =
    String(count).padStart(2, "0") + " PLATFORMS";
});

// Theme settings
const theme = $("#themeSelect");
let choice = get("edunest_theme", "system");

if (!["system", "light", "dark"].includes(choice)) {
  choice = "system";
}

function applyTheme(value) {
  const dark =
    value === "dark" ||
    (
      value === "system" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );

  document.documentElement.dataset.theme = dark ? "dark" : "light";
  theme.value = value;
}

theme.addEventListener("change", () => {
  choice = theme.value;
  set("edunest_theme", choice);
  applyTheme(choice);
});

applyTheme(choice);

// Initialize
renderFavorites();
showPage("home");

window.EduNest = {
  version: "1.0.1",
  platforms: Object.keys(platforms),
  openPlatform
};

console.log("EduNest initialized successfully");

})();
