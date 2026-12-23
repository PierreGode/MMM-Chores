(function exposeRewardsHelpers(root) {
  function getVisibleRewards(rewards) {
    if (!Array.isArray(rewards)) return [];
    return rewards
      .filter(reward => reward.active !== false)
      .slice()
      .sort((rewardA, rewardB) => rewardA.pointCost - rewardB.pointCost);
  }

  function getShowRewardsOnMirror(previousSettings, config) {
    return previousSettings?.showRewardsOnMirror ?? config?.showRewardsOnMirror ?? false;
  }

  const helpers = {
    getShowRewardsOnMirror,
    getVisibleRewards
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = helpers;
  }
  root.MMRewards = helpers;
})(typeof globalThis !== "undefined" ? globalThis : this);
