const assert = require("node:assert/strict");
const test = require("node:test");

const {
  filterTasksByDoneCutoff,
  getRecurringRootTasks,
  normalizeDoneCutoff,
  reorderRecurringTaskSeries,
  reorderTasksByVisibleRows
} = require("../public/admin-tasks");

test("normalizeDoneCutoff defaults to all time", () => {
  assert.equal(normalizeDoneCutoff(null), "");
  assert.equal(normalizeDoneCutoff("invalid"), "");
  assert.equal(normalizeDoneCutoff("7"), "7");
  assert.equal(normalizeDoneCutoff("none"), "none");
});

test("filterTasksByDoneCutoff uses local day boundaries", () => {
  const now = new Date(2026, 11, 23, 10, 0);
  const tasks = [
    { id: 1, done: true, finished: new Date(2026, 11, 22, 1, 0).toISOString() },
    { id: 2, done: true, finished: new Date(2026, 11, 21, 23, 59).toISOString() },
    { id: 3, done: false }
  ];

  assert.deepEqual(
    filterTasksByDoneCutoff(tasks, "1", now).map(task => task.id),
    [1, 3]
  );
});

test("filterTasksByDoneCutoff supports no completed tasks without mutation", () => {
  const tasks = [
    { id: 1, done: true },
    { id: 2, done: false }
  ];
  const original = tasks.slice();

  assert.deepEqual(filterTasksByDoneCutoff(tasks, "none").map(task => task.id), [2]);
  assert.deepEqual(tasks, original);
});

test("reorderTasksByVisibleRows keeps hidden tasks in their slots", () => {
  const activeTasks = [
    { id: 1 },
    { id: 2 },
    { id: 3 },
    { id: 4 },
    { id: 5 }
  ];
  const visibleTasks = [activeTasks[1], activeTasks[3]];

  assert.deepEqual(
    reorderTasksByVisibleRows(activeTasks, visibleTasks, 0, 1).map(task => task.id),
    [1, 4, 3, 2, 5]
  );
});

test("getRecurringRootTasks returns one row per recurring series", () => {
  const tasks = [
    { id: 1, seriesId: 10, recurring: "daily" },
    { id: 2, seriesId: 10, recurring: "daily" },
    { id: 3, seriesId: 20, recurring: "weekly" },
    { id: 4, recurring: "none" }
  ];

  assert.deepEqual(getRecurringRootTasks(tasks).map(task => task.id), [1, 3]);
});

test("reorderRecurringTaskSeries includes every task exactly once", () => {
  const activeTasks = [
    { id: 1, seriesId: 10, recurring: "daily" },
    { id: 2, seriesId: 10, recurring: "daily" },
    { id: 3, seriesId: 20, recurring: "daily" },
    { id: 4, seriesId: 30, recurring: "daily" },
    { id: 5, seriesId: 30, recurring: "daily" }
  ];
  const displayedTasks = [activeTasks[0], activeTasks[2], activeTasks[3]];
  const reordered = reorderRecurringTaskSeries(activeTasks, displayedTasks, 0, 1);
  const ids = reordered.map(task => task.id);

  assert.deepEqual(ids, [3, 1, 2, 4, 5]);
  assert.equal(new Set(ids).size, ids.length);
});
