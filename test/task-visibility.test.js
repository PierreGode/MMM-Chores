const assert = require("node:assert/strict");
const test = require("node:test");

const {
  filterVisibleAdminTasks,
  isCompletedBeforeToday
} = require("../public/task-visibility");

const today = new Date(2026, 0, 15, 12, 0, 0);

test("completed tasks from a previous local day are hidden", () => {
  const task = { done: true, finished: new Date(2026, 0, 14, 23, 59).toISOString() };

  assert.equal(isCompletedBeforeToday(task, today), true);
});

test("tasks completed today remain visible", () => {
  const task = { done: true, finished: new Date(2026, 0, 15, 0, 1).toISOString() };

  assert.equal(isCompletedBeforeToday(task, today), false);
});

test("unfinished tasks and invalid timestamps remain visible", () => {
  assert.equal(isCompletedBeforeToday({ done: false, finished: "2026-01-14T10:00:00Z" }, today), false);
  assert.equal(isCompletedBeforeToday({ done: true }, today), false);
  assert.equal(isCompletedBeforeToday({ done: true, finished: "invalid" }, today), false);
});

test("filterVisibleAdminTasks respects the setting", () => {
  const previousDay = { id: 1, done: true, finished: new Date(2026, 0, 14, 10).toISOString() };
  const currentDay = { id: 2, done: true, finished: new Date(2026, 0, 15, 10).toISOString() };
  const tasks = [previousDay, currentDay];

  assert.deepEqual(filterVisibleAdminTasks(tasks, false, today), tasks);
  assert.deepEqual(filterVisibleAdminTasks(tasks, true, today), [currentDay]);
});
