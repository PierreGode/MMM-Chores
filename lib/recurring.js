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

function hasRecurringInstance(tasks, templateTask, date) {
  const seriesId = getSeriesId(templateTask);
  return tasks.some(task =>
    getSeriesId(task) === seriesId &&
    task.date === date
  );
}

module.exports = {
  getLatestRecurringInstance,
  getNextDate,
  getSeriesId,
  hasRecurringInstance
};
