const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

class Element {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.disabled = false;
    this.listeners = {};
    this.style = {};
    this.classList = { add() {}, remove() {} };
  }

  appendChild(child) {
    this.children.push(child);
    return child;
  }

  append(...children) {
    this.children.push(...children);
  }

  addEventListener(name, callback) {
    this.listeners[name] = callback;
  }

  setAttribute(name, value) {
    this[name] = value;
  }
}

function createModule() {
  let definition;
  const context = {
    document: {
      createElement: tagName => new Element(tagName),
      createTextNode: textContent => ({ textContent })
    },
    Log: { log() {}, warn() {}, error() {} },
    Module: { register: (_name, module) => { definition = module; } },
    MMRewards: { getVisibleRewards: rewards => rewards || [] },
    setTimeout: () => {},
    window: { confirm: () => true }
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../MMM-Chores.js"), "utf8"),
    context
  );

  const module = Object.assign(Object.create(definition), {
    config: {
      ...definition.defaults,
      analyticsCards: [],
      showAnalyticsOnMirror: false,
      showDeleteOnMirror: true,
      showPast: false,
      textMirrorSize: "small",
      voiceAssistant: { enabled: false }
    },
    people: [{ id: 7, name: "Alex" }],
    redemptions: [],
    rewards: [],
    tasks: []
  });
  module.sendSocketNotification = (...args) => { module.sent = args; };
  module.updateDom = () => { module.updated = true; };
  return { context, module };
}

function yesterday() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().slice(0, 10);
}

function task(overrides = {}) {
  return {
    assignedTo: 7,
    date: yesterday(),
    done: false,
    id: 1,
    name: "Kitchen",
    ...overrides
  };
}

test("delete mode does not override showPast", () => {
  const { module } = createModule();

  assert.equal(module.shouldShowTask(task()), false);
  assert.equal(module.shouldShowTask(task({ assignedTo: null })), false);
  assert.equal(module.shouldShowTask(task({ done: true })), false);

  module.config.showPast = true;
  assert.equal(module.shouldShowTask(task()), true);
  assert.equal(module.shouldShowTask(task({ assignedTo: null })), true);
  assert.equal(module.shouldShowTask(task({ done: true })), false);
});

test("delete requires confirmation before sending the action", () => {
  const { context, module } = createModule();
  const item = module.renderTaskItem(task());
  const button = item.children.find(child => child.className === "chore-delete-btn");
  const event = { stopPropagation() {} };

  context.window.confirm = () => false;
  button.listeners.click(event);
  assert.equal(module.sent, undefined);
  assert.equal(button.disabled, false);

  context.window.confirm = () => true;
  button.listeners.click(event);
  assert.equal(module.sent[0], "USER_DELETE_CHORE");
  assert.equal(module.sent[1].id, 1);
  assert.equal(button.disabled, true);
});

test("failed deletes show feedback and trigger a DOM refresh", () => {
  const { module } = createModule();

  module.socketNotificationReceived("USER_DELETE_CHORE_RESULT", {
    id: 1,
    success: false,
    error: "HTTP 500"
  });

  assert.equal(module.deleteErrorMessage, "Could not delete task. Please try again.");
  assert.equal(module.updated, true);
});
