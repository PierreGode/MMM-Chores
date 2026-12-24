const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function createElement(tagName) {
  return {
    tagName,
    children: [],
    events: {},
    style: {},
    addEventListener(name, callback) { this.events[name] = callback; },
    appendChild(child) { this.children.push(child); },
    setAttribute() {}
  };
}

function createTheme({ stored = null, systemDark = false } = {}) {
  const storage = new Map();
  if (stored) storage.set("mmm-chores-theme", stored);
  const root = createElement("html");
  root.dataset = {};
  root.setAttribute = (name, value) => {
    if (name === "data-theme") {
      root.dataset.theme = value;
    }
  };
  const elements = {
    themeToggle: createElement("button"),
    themeIcon: createElement("i")
  };
  const mediaListeners = [];
  const media = {
    matches: systemDark,
    addEventListener: (_name, callback) => mediaListeners.push(callback)
  };
  const context = vm.createContext({
    Audio: function Audio() {},
    LANGUAGES: {
      en: {
        themeLabels: { system: "Theme: system", light: "Theme: light", dark: "Theme: dark" }
      }
    },
    MMAdminTasks: { normalizeDoneCutoff: () => "" },
    document: {
      addEventListener() {},
      body: createElement("body"),
      createElement,
      documentElement: root,
      getElementById: id => elements[id] || createElement("div")
    },
    localStorage: {
      getItem: key => storage.get(key) || null,
      setItem: (key, value) => storage.set(key, value)
    },
    window: { matchMedia: () => media }
  });
  vm.runInContext(
    fs.readFileSync(path.join(__dirname, "../public/admin.js"), "utf8"),
    context
  );

  return { elements, media, mediaListeners, root, storage };
}

test("system is the default and follows the operating system", () => {
  const light = createTheme();
  assert.equal(light.root.dataset.theme, "light");
  assert.equal(light.storage.get("mmm-chores-theme"), "system");
  assert.equal(light.elements.themeIcon.className, "bi bi-circle-half");

  const dark = createTheme({ systemDark: true });
  assert.equal(dark.root.dataset.theme, "dark");
  dark.media.matches = false;
  dark.mediaListeners[0]();
  assert.equal(dark.root.dataset.theme, "light");
});

test("theme button cycles system, light and dark and persists the choice", () => {
  const state = createTheme();
  const click = state.elements.themeToggle.events.click;

  click();
  assert.equal(state.root.dataset.theme, "light");
  assert.equal(state.storage.get("mmm-chores-theme"), "light");
  assert.equal(state.elements.themeToggle.title, "Theme: light");

  click();
  assert.equal(state.root.dataset.theme, "dark");
  assert.equal(state.storage.get("mmm-chores-theme"), "dark");
  assert.equal(state.elements.themeToggle.title, "Theme: dark");

  click();
  assert.equal(state.root.dataset.theme, "light");
  assert.equal(state.storage.get("mmm-chores-theme"), "system");
  assert.equal(state.elements.themeIcon.className, "bi bi-circle-half");
});

test("an existing explicit theme remains selected", () => {
  const state = createTheme({ stored: "dark", systemDark: false });
  assert.equal(state.root.dataset.theme, "dark");
  assert.equal(state.elements.themeIcon.className, "bi bi-moon-stars-fill");
});
