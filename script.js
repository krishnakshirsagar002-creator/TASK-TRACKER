const STORAGE_KEY = "my_habit_tracker_v1";

const taskForm = document.getElementById("taskForm");
const taskNameInput = document.getElementById("taskName");
const startDateInput = document.getElementById("startDate");
const durationInput = document.getElementById("duration");
const customDurationWrap = document.getElementById("customDurationWrap");
const customDurationInput = document.getElementById("customDuration");
const tasksList = document.getElementById("tasksList");
const emptyState = document.getElementById("emptyState");
const formMessage = document.getElementById("formMessage");

let tasks = loadTasks();

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(dateString, numberOfDays) {
  const date = parseLocalDate(dateString);
  date.setDate(date.getDate() + numberOfDays);
  return date;
}

function formatDate(date) {
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

startDateInput.value = localDateString();

durationInput.addEventListener("change", () => {
  customDurationWrap.classList.toggle("hidden", durationInput.value !== "custom");
});

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = taskNameInput.value.trim();
  const start = startDateInput.value;
  const duration = durationInput.value === "custom"
    ? Number(customDurationInput.value)
    : Number(durationInput.value);

  if (!name) {
    formMessage.textContent = "Please enter a task name.";
    return;
  }
  if (!start) {
    formMessage.textContent = "Please select a start date.";
    return;
  }
  if (!Number.isInteger(duration) || duration < 1 || duration > 365) {
    formMessage.textContent = "Duration must be between 1 and 365 days.";
    return;
  }

  tasks.push({
    id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())),
    name,
    start,
    duration,
    done: []
  });

  saveTasks();
  taskForm.reset();
  startDateInput.value = localDateString();
  durationInput.value = "30";
  customDurationWrap.classList.add("hidden");
  formMessage.textContent = "Task added successfully!";
  renderTasks();
});

function currentStreak(task) {
  const today = parseLocalDate(localDateString());
  const start = parseLocalDate(task.start);
  const elapsed = Math.max(0, Math.min(task.duration, Math.floor((today - start) / 86400000) + 1));
  let streak = 0;
  for (let day = elapsed - 1; day >= 0; day--) {
    if (task.done.includes(day)) streak++;
    else break;
  }
  return streak;
}

function createDayButton(task, dayIndex) {
  const date = addDays(task.start, dayIndex);
  const dateString = localDateString(date);
  const isDone = task.done.includes(dayIndex);
  const isFuture = dateString > localDateString();

  const button = document.createElement("button");
  button.type = "button";
  button.className = `day${isDone ? " done" : ""}`;
  button.disabled = isFuture;
  button.title = `Day ${dayIndex + 1} — ${formatDate(date)}${isFuture ? " (future day)" : ""}`;

  const number = document.createElement("span");
  number.className = "day-number";
  number.textContent = isDone ? "✓" : String(dayIndex + 1);

  const weekday = document.createElement("span");
  weekday.className = "day-weekday";
  weekday.textContent = date.toLocaleDateString(undefined, { weekday: "short" });

  button.append(number, weekday);
  button.addEventListener("click", () => {
    if (task.done.includes(dayIndex)) {
      task.done = task.done.filter((item) => item !== dayIndex);
    } else {
      task.done.push(dayIndex);
      task.done.sort((a, b) => a - b);
    }
    saveTasks();
    renderTasks();
  });
  return button;
}

function deleteTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) return;
  if (!confirm(`Delete "${task.name}" and all its progress?`)) return;
  tasks = tasks.filter((item) => item.id !== taskId);
  saveTasks();
  renderTasks();
}

function renderTasks() {
  tasksList.innerHTML = "";
  emptyState.classList.toggle("hidden", tasks.length > 0);

  let completedTotal = 0;
  let possibleTotal = 0;

  tasks.forEach((task) => {
    completedTotal += task.done.length;
    possibleTotal += task.duration;

    const percentage = Math.round((task.done.length / task.duration) * 100);
    const endDate = addDays(task.start, task.duration - 1);

    const card = document.createElement("article");
    card.className = "task-card";

    const head = document.createElement("div");
    head.className = "task-head";

    const info = document.createElement("div");
    const name = document.createElement("div");
    name.className = "task-name";
    name.textContent = task.name;

    const dates = document.createElement("div");
    dates.className = "task-dates";
    dates.textContent = `${formatDate(parseLocalDate(task.start))} – ${formatDate(endDate)} · ${task.duration} days`;
    info.append(name, dates);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));
    head.append(info, deleteButton);

    const progressLine = document.createElement("div");
    progressLine.className = "progress-line";
    const count = document.createElement("span");
    count.textContent = `${task.done.length} / ${task.duration} completed`;
    const percent = document.createElement("strong");
    percent.textContent = `${percentage}%`;
    progressLine.append(count, percent);

    const track = document.createElement("div");
    track.className = "progress-track";
    const fill = document.createElement("div");
    fill.className = "progress-fill";
    fill.style.width = `${percentage}%`;
    track.append(fill);

    const streak = document.createElement("p");
    streak.className = "streak";
    streak.textContent = `🔥 Current streak: ${currentStreak(task)} day(s)`;

    const grid = document.createElement("div");
    grid.className = "days-grid";
    for (let i = 0; i < task.duration; i++) {
      grid.append(createDayButton(task, i));
    }

    card.append(head, progressLine, track, streak, grid);
    tasksList.append(card);
  });

  document.getElementById("taskTotal").textContent = tasks.length;
  document.getElementById("completedTotal").textContent = completedTotal;
  document.getElementById("overallProgress").textContent =
    possibleTotal ? `${Math.round((completedTotal / possibleTotal) * 100)}%` : "0%";
}

renderTasks();
