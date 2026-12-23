const assert = require("node:assert/strict");
const test = require("node:test");

const {
  getShowRewardsOnMirror,
  getVisibleRewards
} = require("../lib/rewards");

test("getVisibleRewards filters inactive rewards and sorts by cost", () => {
  const rewards = [
    { id: 1, pointCost: 30 },
    { id: 2, pointCost: 10, active: false },
    { id: 3, pointCost: 20, active: true }
  ];

  assert.deepEqual(
    getVisibleRewards(rewards).map(reward => reward.id),
    [3, 1]
  );
});

test("getVisibleRewards does not mutate the original reward list", () => {
  const rewards = [
    { id: 1, pointCost: 30 },
    { id: 2, pointCost: 20 }
  ];

  getVisibleRewards(rewards);

  assert.deepEqual(rewards.map(reward => reward.id), [1, 2]);
});

test("getVisibleRewards handles missing reward data", () => {
  assert.deepEqual(getVisibleRewards(), []);
  assert.deepEqual(getVisibleRewards(null), []);
});

test("getShowRewardsOnMirror preserves persisted settings first", () => {
  assert.equal(getShowRewardsOnMirror({ showRewardsOnMirror: false }, { showRewardsOnMirror: true }), false);
  assert.equal(getShowRewardsOnMirror({ showRewardsOnMirror: true }, { showRewardsOnMirror: false }), true);
});

test("getShowRewardsOnMirror falls back to config and false", () => {
  assert.equal(getShowRewardsOnMirror({}, { showRewardsOnMirror: true }), true);
  assert.equal(getShowRewardsOnMirror({}, {}), false);
});
