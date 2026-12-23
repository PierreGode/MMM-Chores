const assert = require("node:assert/strict");
const test = require("node:test");

const {
  getLatestRecurringInstance,
  getNextDate,
  getSeriesId,
  hasRecurringInstance
} = require("../lib/recurring");

test("getSeriesId prefers the recurring series id", () => {
  assert.equal(getSeriesId({ id: 12, seriesId: 7 }), 7);
  assert.equal(getSeriesId({ id: 12 }), 12);
  assert.equal(getSeriesId(null), null);
});

test("getNextDate advances standard recurrence patterns", () => {
  assert.equal(getNextDate("2026-06-12", "daily"), "2026-06-13");
  assert.equal(getNextDate("2026-06-12", "weekly"), "2026-06-19");
  assert.equal(getNextDate("2026-06-15", "monthly"), "2026-07-15");
  assert.equal(getNextDate("2024-02-29", "yearly"), "2025-03-01");
});

test("getNextDate skips days outside weekday and weekend patterns", () => {
  assert.equal(getNextDate("2026-06-12", "weekdays"), "2026-06-15");
  assert.equal(getNextDate("2026-06-12", "weekends"), "2026-06-13");
  assert.equal(getNextDate("2026-06-13", "weekends"), "2026-06-14");
});

test("getNextDate supports custom recurrence patterns", () => {
  assert.equal(getNextDate("2026-06-12", "every_X_days_3"), "2026-06-15");
  assert.equal(getNextDate("2026-06-12", "every_X_weeks_2"), "2026-06-26");
  assert.equal(getNextDate("2026-06-12", "first_monday_month"), "2026-07-06");
});

test("getNextDate rejects invalid dates and recurrence patterns", () => {
  assert.equal(getNextDate("invalid", "daily"), null);
  assert.equal(getNextDate("2026-06-12", "none"), null);
  assert.equal(getNextDate("2026-06-12", "every_X_hours_3"), null);
});

test("hasRecurringInstance detects duplicates in the same series", () => {
  const tasks = [{ id: 11, seriesId: 4, date: "2026-06-12" }];
  const renamedInstance = { id: 12, seriesId: 4, name: "New name" };

  assert.equal(hasRecurringInstance(tasks, renamedInstance, "2026-06-12"), true);
});

test("hasRecurringInstance keeps distinct series separate", () => {
  const tasks = [{
    id: 11,
    seriesId: 4,
    name: "Take out trash",
    assignedTo: 3,
    date: "2026-06-12"
  }];
  const otherSeries = {
    id: 12,
    seriesId: 5,
    name: "Take out trash",
    assignedTo: 3
  };

  assert.equal(hasRecurringInstance(tasks, otherSeries, "2026-06-12"), false);
});

test("hasRecurringInstance treats deleted instances as tombstones", () => {
  const tasks = [{ id: 11, seriesId: 4, date: "2026-06-12", deleted: true }];

  assert.equal(hasRecurringInstance(tasks, { seriesId: 4 }, "2026-06-12"), true);
});

test("getLatestRecurringInstance selects a deleted latest occurrence", () => {
  const deleted = { id: 12, seriesId: 4, date: "2026-06-13", deleted: true };
  const tasks = [
    { id: 11, seriesId: 4, date: "2026-06-12" },
    deleted
  ];

  assert.equal(getLatestRecurringInstance(tasks), deleted);
});

test("getLatestRecurringInstance prefers a live task on a duplicated date", () => {
  const live = { id: 13, seriesId: 4, date: "2026-06-13" };
  const tasks = [
    { id: 11, seriesId: 4, date: "2026-06-12" },
    { id: 12, seriesId: 4, date: "2026-06-13", deleted: true },
    live
  ];

  assert.equal(getLatestRecurringInstance(tasks), live);
});

test("getLatestRecurringInstance ignores tasks without dates", () => {
  assert.equal(getLatestRecurringInstance([]), null);
  assert.equal(getLatestRecurringInstance([{ id: 11, seriesId: 4 }]), null);
});
