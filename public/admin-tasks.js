function getRecurringRootTasks(tasks) {
  const seenSeries = new Set();
  return tasks.filter(task => {
    if (!task.recurring || task.recurring === "none") return false;
    const seriesId = task.seriesId || task.id;
    if (seenSeries.has(seriesId)) return false;
    seenSeries.add(seriesId);
    return true;
  });
}

function reorderTasksByVisibleRows(activeTasks, visibleTasks, oldIndex, newIndex) {
  const displayed = visibleTasks.slice();
  const moved = displayed.splice(oldIndex, 1)[0];
  displayed.splice(newIndex, 0, moved);
  const visibleIds = new Set(visibleTasks.map(task => task.id));
  let next = 0;
  return activeTasks.map(task => visibleIds.has(task.id) ? displayed[next++] : task);
}

function reorderRecurringTaskSeries(activeTasks, displayedTasks, oldIndex, newIndex) {
  const displayed = displayedTasks.slice();
  const moved = displayed.splice(oldIndex, 1)[0];
  displayed.splice(newIndex, 0, moved);

  const grouped = activeTasks.reduce((map, task) => {
    const seriesId = task.seriesId || task.id;
    if (!map.has(seriesId)) map.set(seriesId, []);
    map.get(seriesId).push(task);
    return map;
  }, new Map());

  const seriesOrder = [...new Set(displayed.map(task => task.seriesId || task.id))];
  const reordered = [];
  const usedSeries = new Set();

  seriesOrder.forEach(seriesId => {
    grouped.get(seriesId)?.forEach(task => reordered.push(task));
    usedSeries.add(seriesId);
  });
  activeTasks.forEach(task => {
    const seriesId = task.seriesId || task.id;
    if (usedSeries.has(seriesId)) return;
    grouped.get(seriesId)?.forEach(item => reordered.push(item));
    usedSeries.add(seriesId);
  });

  return reordered;
}

const helpers = {
  getRecurringRootTasks,
  reorderRecurringTaskSeries,
  reorderTasksByVisibleRows
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = helpers;
}
if (typeof globalThis !== "undefined") {
  globalThis.MMAdminTasks = helpers;
}
