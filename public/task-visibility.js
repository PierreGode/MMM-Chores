function isCompletedBeforeToday(task, now = new Date()) {
  if (!task || !task.done || !task.finished) return false;

  const finished = new Date(task.finished);
  if (Number.isNaN(finished.getTime())) return false;

  const finishedDay = new Date(
    finished.getFullYear(),
    finished.getMonth(),
    finished.getDate()
  ).getTime();
  const today = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();

  return finishedDay < today;
}

function filterVisibleAdminTasks(tasks, hideCompletedFromPreviousDays, now = new Date()) {
  if (!hideCompletedFromPreviousDays) return tasks;
  return tasks.filter(task => !isCompletedBeforeToday(task, now));
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    filterVisibleAdminTasks,
    isCompletedBeforeToday
  };
}
