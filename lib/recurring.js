function getSeriesId(task) {
  if (!task) return null;
  return task.seriesId || task.id;
}

function getNextDate(dateStr, recurring) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return null;

  const addDays = days => date.setDate(date.getDate() + days);
  const isWeekend = day => day === 0 || day === 6;

  if (recurring === "daily") {
    addDays(1);
  } else if (recurring === "weekly") {
    addDays(7);
  } else if (recurring === "weekdays") {
    do {
      addDays(1);
    } while (isWeekend(date.getDay()));
  } else if (recurring === "weekends") {
    do {
      addDays(1);
    } while (!isWeekend(date.getDay()));
  } else if (recurring === "monthly") {
    date.setMonth(date.getMonth() + 1);
  } else if (recurring === "yearly") {
    date.setFullYear(date.getFullYear() + 1);
  } else if (recurring === "first_monday_month") {
    date.setMonth(date.getMonth() + 1);
    date.setDate(1);
    while (date.getDay() !== 1) {
      addDays(1);
    }
  } else if (recurring && recurring.startsWith("every_")) {
    const parts = recurring.split("_");
    if (parts[1] === "X" && parts[2] === "days") {
      const days = parseInt(parts[3], 10) || 2;
      addDays(days);
    } else if (parts[1] === "X" && parts[2] === "weeks") {
      const weeks = parseInt(parts[3], 10) || 2;
      addDays(weeks * 7);
    } else {
      return null;
    }
  } else {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function getLatestRecurringInstance(tasks) {
  const datedTasks = tasks.filter(task => task?.date);
  if (!datedTasks.length) return null;

  const latestDate = datedTasks.reduce(
    (latest, task) => task.date > latest ? task.date : latest,
    datedTasks[0].date
  );
  const latestTasks = datedTasks.filter(task => task.date === latestDate);
  return latestTasks.find(task => !task.deleted) || latestTasks[0];
}

function getSeriesEndDate(tasks, templateTask) {
  const seriesId = getSeriesId(templateTask);
  const endDates = tasks
    .filter(task => getSeriesId(task) === seriesId && task.seriesEndDate)
    .map(task => task.seriesEndDate);
  if (templateTask.seriesEndDate) endDates.push(templateTask.seriesEndDate);
  return endDates.length ? endDates.reduce((endDate, candidate) => candidate < endDate ? candidate : endDate) : null;
}

function hasRecurringInstance(tasks, templateTask, date) {
  const seriesId = getSeriesId(templateTask);
  return tasks.some(task =>
    getSeriesId(task) === seriesId &&
    task.date === date
  );
}

function isRecurringDateAllowed(tasks, templateTask, date) {
  const endDate = getSeriesEndDate(tasks, templateTask);
  return !endDate || date <= endDate;
}

function endRecurringSeries(tasks, templateTask) {
  const seriesId = getSeriesId(templateTask);
  const endDate = templateTask.date;
  if (!endDate) return false;

  tasks.forEach(task => {
    if (getSeriesId(task) !== seriesId) return;
    task.seriesEndDate = endDate;
    if (task.date >= endDate) task.deleted = true;
  });
  return true;
}

/**
 * Date of the occurrence to create before a task leaves its series, so the series
 * continues. Returns null when the series already has a later task. Skips dates before
 * today and dates that already have an occurrence, deleted or not.
 */
function getFollowUpDate(tasks, task, today) {
  const seriesId = getSeriesId(task);
  const hasLaterTask = tasks.some(other =>
    !other.deleted &&
    other.recurring && other.recurring !== "none" &&
    getSeriesId(other) === seriesId &&
    other.date > task.date
  );
  if (hasLaterTask) return null;

  let date = task.date;
  do {
    const nextDate = getNextDate(date, task.recurring);
    if (!nextDate || nextDate <= date) return null;
    date = nextDate;
  } while (date < today || hasRecurringInstance(tasks, task, date));
  return date;
}

module.exports = {
  endRecurringSeries,
  getFollowUpDate,
  getLatestRecurringInstance,
  getNextDate,
  getSeriesEndDate,
  getSeriesId,
  hasRecurringInstance,
  isRecurringDateAllowed
};
