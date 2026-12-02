
/* =========================================
   EDUNEST PREMIUM APP
   Navigation | Favorites | Search | Theme
========================================= */

(() => {
  "use strict";

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  const KEYS = {
    favorites: "edunest_favorites",
    theme: "edunest_theme"
  };

  // Add your approved server URLs here later.
  const platforms = {
    pw: {
      name: "Physics Wallah", logo: "PW", css: "pw",
      servers: [
        { name: "Server 1", url: "https://pw.delta-verse.xyz/study/batches" },
        { name: "Server 2", url: "https://stream.aryavidya.cc/#/batches" },
        { name: "Server 3", url: "" },
        { name: "Server 4", url: "" },
        { name: "Server 5", url: "" }
      ]
    },
    unacademy: {
      name: "Unacademy", logo: "UA", css: "ua",
      servers: [
        { name: "Server 1", url: "" },
        { name: "Server 2", url: "" },
        { name: "Server 3", url: "" },
        { name: "Server 4", url: "" },
        { name: "Server 5", url: "" }
      ]
    },
    vedantu: {
      name: "Vedantu", logo: "V", css: "ved",
      servers: [
        { name: "Server 1", url: "" },
        { name: "Server 2", url: "" },
        { name: "Server 3", url: "" },
        { name: "Server 4", url: "" },
        { name: "Server 5", url: "" }
      ]
    },
    khan: {
      name: "Khan Academy", logo: "K", css: "khan",
      servers: [
        { name: "Server 1", url: "" },
        { name: "Server 2", url: "" },
        { name: "Server 3", url: "" },
        { name: "Server 4", url: "" },
        { name: "Server 5", url: "" }
      ]
    },
    doubtnut: {
      name: "Doubtnut", logo: "D", css: "doubt",
      servers: [
        { name: "Server 1", url: "" },
        { name: "Server 2", url: "" },
        { name: "Server 3", url: "" },
        { name: "Server 4", url: "" },
        { name: "Server 5", url: "" }
      ]
    },
    adda: {
      name: "Adda247", logo: "A", css: "adda",
      servers: [
        { name: "Server 1", url: "" },
        { name: "Server 2", url: "" },
        { name: "Server 3", url: "" },
        { name: "Server 4", url: "" },
        { name: "Server 5", url: "" }
      ]
    },
    ncert: {
      name: "NCERT", logo: "N", css: "ncert",
      servers: [
        { name: "Official NCERT", url: "" },
        { name: "Textbooks", url: "" },
        { name: "Resources", url: "" }
      ]
    },
    more: {
      name: "More Platforms", logo: "+", css: "more",
      servers: [
        { name: "Coming soon", url: "" }
      ]
    }
  };

  const modal = $("#serverModal");
  const modalTitle = $("#modalTitle");
  const serverList = $("#serverList");
  const savedList = $("#savedList");
  const emptySaved = $("#emptySaved");

  let activePlatform = null;
  let previousFocus = null;

  // SAFE STORAGE

  function read(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  let favorites = read(KEYS.favorites, []);

  if (!Array.isArray(favorites)) favorites = [];

  // HAPTIC FEEDBACK

  function vibrate(ms = 12) {
    try {
      if (window.Native && window.Native.vibrate) {
        window.Native.vibrate(ms);
      } else if (navigator.vibrate) {
        navigator.vibrate(ms);
      }
    } catch (_) {}
  }

  // AUTOMATIC THEME

  let theme = "system";

  try {
    theme = localStorage.getItem(KEYS.theme) || "system";
  } catch (_) {}

  function applyTheme(choice) {
    const systemDark = window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;

    const dark = choice === "dark" ||
      (choice === "system" && systemDark);

    document.documentElement.dataset.theme =
      dark ? "dark" : "light";

    const select = $("#themeSelect");

    if (select) select.value = choice;
  }

  if (!["system", "light", "dark"].includes(theme)) {
    theme = "system";
  }

  applyTheme(theme);

  const systemTheme = window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

  if (systemTheme) {
    const updateSystemTheme = () => {
      if (theme === "system") applyTheme("system");
    };

    if (systemTheme.addEventListener) {
      systemTheme.addEventListener("change", updateSystemTheme);
    } else if (systemTheme.addListener) {
      systemTheme.addListener(updateSystemTheme);
    }
  }

  $("#themeSelect").addEventListener("change", function () {
    theme = this.value;

    try {
      localStorage.setItem(KEYS.theme, theme);
    } catch (_) {}

    applyTheme(theme);
    vibrate();
  });

  // THREE-TAB NAVIGATION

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
      button.setAttribute(
        "aria-current",
        active ? "page" : "false"
      );
    });

    if (name === "saved") renderFavorites();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  $$(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
      vibrate();
    });
  });

  // EXPLORE BUTTON

  $("#exploreButton").addEventListener("click", () => {
    $("#platformGrid").scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    vibrate();
  });

  // FAVORITES

  function isFavorite(id) {
    return favorites.includes(id);
  }

  function toggleFavorite(id) {
    if (isFavorite(id)) {
      favorites = favorites.filter(item => item !== id);
    } else {
      favorites.push(id);
    }

    save(KEYS.favorites, favorites);

    renderFavorites();
    renderServers();

    vibrate(18);
  }

  function renderFavorites() {
    if (!savedList || !emptySaved) return;

    savedList.textContent = "";

    const valid = favorites.filter(id => platforms[id]);

    emptySaved.hidden = valid.length > 0;

    valid.forEach(id => {
      const platform = platforms[id];

      const item = document.createElement("div");
      item.className = "saved-item";

      const logo = document.createElement("span");
      logo.className = "platform-logo " + platform.css;
      logo.textContent = platform.logo;

      const info = document.createElement("div");

      const title = document.createElement("strong");
      title.textContent = platform.name;

      const subtitle = document.createElement("small");
      subtitle.textContent = "Saved learning platform";

      info.append(title, subtitle);

      const open = document.createElement("button");
      open.textContent = "›";
      open.setAttribute("aria-label", "Open " + platform.name);

      open.addEventListener("click", () => {
        openPlatform(id);
      });

      const remove = document.createElement("button");
      remove.textContent = "♥";
      remove.setAttribute("aria-label", "Remove favorite");

      remove.addEventListener("click", () => {
        toggleFavorite(id);
      });

      item.append(logo, info, open, remove);
      savedList.appendChild(item);
    });
  }

  // SERVER SELECTION

  function openPlatform(id, trigger) {
    const platform = platforms[id];

    if (!platform) return;

    activePlatform = id;
    previousFocus = trigger || document.activeElement;

    modalTitle.textContent = platform.name;

    renderServers();

    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");

    document.body.style.overflow = "hidden";

    vibrate(15);

    const first = $(".server-option", serverList);

    if (first) first.focus();
  }

  function renderServers() {
    if (!activePlatform) return;

    const platform = platforms[activePlatform];

    serverList.textContent = "";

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

      open.addEventListener("click", () => {
        openServer(activePlatform, index);
      });

      const favorite = document.createElement("button");

      favorite.type = "button";
      favorite.className = "server-save";
      favorite.textContent = isFavorite(activePlatform) ? "♥" : "♡";

      favorite.setAttribute("aria-label", "Toggle saved platform");

      favorite.addEventListener("click", () => {
        toggleFavorite(activePlatform);
      });

      row.append(open, favorite);
      serverList.appendChild(row);
    });
  }

  // CLOSE SERVER MODAL

  function closeModal() {
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");

    document.body.style.overflow = "";

    if (previousFocus && previousFocus.focus) {
      previousFocus.focus();
    }
  }

  $("#closeModal").addEventListener("click", closeModal);

  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
  });

  document.addEventListener("keydown", event => {
    if (
      event.key === "Escape" &&
      modal.classList.contains("active")
    ) {
      closeModal();
    }
  });

  // SAME-WINDOW WEBVIEW NAVIGATION

  function openServer(platformId, index) {
    const platform = platforms[platformId];
    const server = platform && platform.servers[index];

    if (!server || !server.url) {
      alert(
        "This server link has not been added yet. Please add its approved URL first."
      );
      return;
    }

    let destination;

    try {
      destination = new URL(server.url);

      if (
        destination.protocol !== "https:" &&
        destination.protocol !== "http:"
      ) {
        throw new Error("Unsupported URL protocol");
      }
    } catch (_) {
      alert("This server URL is invalid.");
      return;
    }

    closeModal();

    // Same-window navigation allows the Android WebView
    // to keep the destination inside the EduNest app.
    window.location.assign(destination.href);
  }

  // PLATFORM EVENTS

  $$(".platform-card").forEach(card => {
    card.addEventListener("click", () => {
      openPlatform(card.dataset.platform, card);
    });
  });

  // LIVE PLATFORM SEARCH

  function filterPlatforms(query) {
    const search = query.trim().toLowerCase();
    let count = 0;

    $$(".platform-card").forEach(card => {
      const name = $("strong", card).textContent.toLowerCase();
      const visible = !search || name.includes(search);

      card.hidden = !visible;

      if (visible) count++;
    });

    $("#platformCount").textContent =
      String(count).padStart(2, "0") + " PLATFORMS";
  }

  $("#platformSearch").addEventListener("input", function () {
    filterPlatforms(this.value);
  });

  // PROFILE SHORTCUT

  $("#profileButton").addEventListener("click", () => {
    showPage("settings");
    vibrate();
  });

  // INITIALIZE

  renderFavorites();
  showPage("home");

  // Public app information
  window.EduNest = {
    version: "1.0.0",
    platforms: Object.keys(platforms),
    openPlatform
  };

  console.log("EduNest initialized successfully.");

})();
  
