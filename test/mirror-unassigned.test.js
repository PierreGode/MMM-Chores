const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

class Element {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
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

  addEventListener() {}
}

function createModule({ assignmentEnabled = false, grouped = false } = {}) {
  let definition;
  const context = {
    document: {
      createElement: tagName => new Element(tagName),
      createTextNode: textContent => ({ textContent })
    },
    Log: { log() {}, warn() {}, error() {} },
    Module: { register: (_name, module) => { definition = module; } },
    MMRewards: { getVisibleRewards: rewards => rewards || [] },
    window: {},
    setTimeout
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, "../MMM-Chores.js"), "utf8"),
    context
  );

  const module = Object.assign(Object.create(definition), {
    config: {
      ...definition.defaults,
      analyticsCards: [],
      groupPerUserOnMirror: grouped,
      showAnalyticsOnMirror: false,
      showDays: 1,
      allowUnassignedTaskAssignmentOnMirror: assignmentEnabled,
      textMirrorSize: "small",
      voiceAssistant: { enabled: false }
    },
    people: [{ id: 7, name: "Alex" }],
    redemptions: [],
    rewards: [],
    tasks: [{
      assignedTo: null,
      date: new Date().toISOString().slice(0, 10),
      done: false,
      id: 1,
      name: "Kitchen"
    }]
  });
  return module;
}

function elements(node) {
  return [node, ...node.children.flatMap(child => child.children ? elements(child) : [child])];
}

test("unassigned tasks remain visible when assignment is disabled", () => {
  const flat = elements(createModule().getDom());
  assert.ok(flat.some(element => element.textContent?.startsWith("Kitchen ")));
  assert.equal(flat.filter(element => element.className === "assign-select").length, 0);

  const grouped = elements(createModule({ grouped: true }).getDom());
  assert.ok(grouped.some(element => element.textContent === "Unassigned"));
  assert.equal(grouped.filter(element => element.className === "assign-select").length, 0);
});

test("enabling assignment adds a person selector", () => {
  const rendered = elements(createModule({ assignmentEnabled: true }).getDom());
  const select = rendered.find(element => element.className === "assign-select");

  assert.ok(select);
  assert.deepEqual(Array.from(select.children, option => option.textContent), ["Assign…", "Alex"]);
});
