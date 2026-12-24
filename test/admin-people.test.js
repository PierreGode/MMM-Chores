const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../public/admin.js"), "utf8");

function createElement(tagName) {
  return {
    tagName,
    children: [],
    style: {},
    appendChild(child) { this.children.push(child); },
    addEventListener() {},
    setAttribute() {},
    get childElementCount() { return this.children.length; }
  };
}

function getPersonButtons({ settingsMode, permission = "write" }) {
  const elements = Object.fromEntries([
    "peopleList", "personForm", "taskForm", "editTaskForm", "addChartSelect", "themeToggle", "themeIcon"
  ].map(id => [id, createElement("div")]));
  elements.useCoinSystem = { checked: true };

  const context = vm.createContext({
    Audio: function Audio() {},
    LANGUAGES: { en: { editCoinsModalTitle: "Edit Coins", redeemReward: "Redeem Reward", remove: "Remove" } },
    MMAdminTasks: { normalizeDoneCutoff: () => "" },
    document: {
      createElement,
      documentElement: createElement("html"),
      getElementById: id => elements[id] || null,
      addEventListener() {}
    },
    localStorage: { getItem: () => null, setItem() {} },
    window: {}
  });
  vm.runInContext(source, context);
  vm.runInContext(`
    peopleCache = [{ id: 1, name: "Alex", points: 5 }];
    userPermission = ${JSON.stringify(permission)};
    settingsMode = ${JSON.stringify(settingsMode)};
    renderPeople();
  `, context);

  return elements.peopleList.children[0].children
    .flatMap(child => child.children)
    .filter(child => child.tagName === "button")
    .map(button => button.title);
}

test("coin editing is available when the settings are unlocked", () => {
  assert.deepEqual(getPersonButtons({ settingsMode: "unlocked" }), ["Edit Coins", "Redeem Reward", "Remove"]);
});

test("coin editing is hidden while the settings are locked or need a PIN", () => {
  assert.deepEqual(getPersonButtons({ settingsMode: "locked" }), ["Redeem Reward", "Remove"]);
  assert.deepEqual(getPersonButtons({ settingsMode: "123456" }), ["Redeem Reward", "Remove"]);
});

test("regular users cannot edit coins even when the settings are unlocked", () => {
  assert.deepEqual(getPersonButtons({ settingsMode: "unlocked", permission: "regular" }), ["Redeem Reward"]);
});
