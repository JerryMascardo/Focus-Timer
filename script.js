const DURATIONS = {
  focus: 25 * 60,
  break: 5 * 60,
};

const sessionLabelEl = document.getElementById("sessionLabel");
const motivationTextEl = document.getElementById("motivationText");
const timerDisplayEl = document.getElementById("timerDisplay");
const progressTrackEl = document.querySelector(".progress-track");
const progressBarEl = document.getElementById("progressBar");
const startPauseBtn = document.getElementById("startPauseBtn");
const resetBtn = document.getElementById("resetBtn");
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskListEl = document.getElementById("taskList");

let currentMode = "focus";
let secondsLeft = DURATIONS[currentMode];
let totalSeconds = DURATIONS[currentMode];
let timerId = null;
let isRunning = false;
let hasStarted = false;

const tasks = [];
let activeTaskId = null;

function formatTime(total) {
  const minutes = String(Math.floor(total / 60)).padStart(2, "0");
  const seconds = String(total % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function setMode(mode) {
  currentMode = mode;
  totalSeconds = DURATIONS[mode];
  secondsLeft = totalSeconds;

  const isFocus = mode === "focus";
  sessionLabelEl.textContent = isFocus ? "Focus" : "Break";
  motivationTextEl.textContent = isFocus ? "Stay focused 💪" : "Take a break ☕";
  sessionLabelEl.classList.toggle("focus", isFocus);
  sessionLabelEl.classList.toggle("break", !isFocus);
  progressBarEl.style.background = isFocus
    ? "linear-gradient(90deg, #3b82f6, #60a5fa)"
    : "linear-gradient(90deg, #14b8a6, #2dd4bf)";

  if (isFocus) {
    autoPickActiveTask();
  }

  updateTimerUI();
}

function updateTimerUI() {
  timerDisplayEl.textContent = formatTime(secondsLeft);
  const completedPercent = ((totalSeconds - secondsLeft) / totalSeconds) * 100;
  const clamped = Math.min(100, Math.max(0, completedPercent));
  progressBarEl.style.width = `${clamped}%`;
  progressTrackEl.setAttribute("aria-valuenow", String(Math.round(clamped)));
}

function updateStartButton() {
  if (!hasStarted) {
    startPauseBtn.textContent = "Start";
    startPauseBtn.classList.add("primary");
    return;
  }

  if (isRunning) {
    startPauseBtn.textContent = "Pause";
    startPauseBtn.classList.remove("primary");
  } else {
    startPauseBtn.textContent = "Resume";
    startPauseBtn.classList.add("primary");
  }
}

function playBeep() {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.value = 880;
  gain.gain.value = 0.0001;

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.start();
  gain.gain.exponentialRampToValueAtTime(0.18, audioContext.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.45);
  oscillator.stop(audioContext.currentTime + 0.46);

  oscillator.onended = () => {
    audioContext.close();
  };
}

function switchSession() {
  playBeep();
  const next = currentMode === "focus" ? "break" : "focus";
  setMode(next);
}

function tick() {
  if (secondsLeft > 0) {
    secondsLeft -= 1;
    updateTimerUI();
    return;
  }

  switchSession();
}

function startTimer() {
  if (timerId) {
    clearInterval(timerId);
  }
  timerId = setInterval(tick, 1000);
  isRunning = true;
  hasStarted = true;
  updateStartButton();
}

function pauseTimer() {
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  isRunning = false;
  updateStartButton();
}

function resetTimer() {
  pauseTimer();
  hasStarted = false;
  setMode(currentMode);
  updateStartButton();
}

function onStartPause() {
  if (!hasStarted) {
    startTimer();
    return;
  }

  if (isRunning) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function addTask(text) {
  const task = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    text,
    completed: false,
  };
  tasks.push(task);

  if (activeTaskId === null) {
    activeTaskId = task.id;
  }

  renderTasks();
}

function autoPickActiveTask() {
  const activeTask = tasks.find((task) => task.id === activeTaskId);
  if (activeTask && !activeTask.completed) {
    return;
  }

  const nextActive = tasks.find((task) => !task.completed);
  activeTaskId = nextActive ? nextActive.id : null;
  renderTasks();
}

function toggleTaskCompleted(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task) {
    return;
  }

  task.completed = !task.completed;
  if (task.completed && activeTaskId === taskId) {
    autoPickActiveTask();
  }
  renderTasks();
}

function deleteTask(taskId) {
  const taskIndex = tasks.findIndex((item) => item.id === taskId);
  if (taskIndex === -1) {
    return;
  }

  tasks.splice(taskIndex, 1);
  if (activeTaskId === taskId) {
    autoPickActiveTask();
  }
  renderTasks();
}

function setActiveTask(taskId) {
  const task = tasks.find((item) => item.id === taskId);
  if (!task || task.completed) {
    return;
  }
  activeTaskId = taskId;
  renderTasks();
}

function renderTasks() {
  taskListEl.innerHTML = "";

  if (tasks.length === 0) {
    const emptyEl = document.createElement("li");
    emptyEl.className = "task-item";
    emptyEl.innerHTML = '<span class="task-text">No tasks yet. Add one to begin.</span>';
    taskListEl.appendChild(emptyEl);
    return;
  }

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = "task-item";
    if (task.completed) {
      item.classList.add("completed");
    }
    if (task.id === activeTaskId && !task.completed) {
      item.classList.add("active");
    }

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-toggle";
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", () => toggleTaskCompleted(task.id));

    const text = document.createElement("button");
    text.type = "button";
    text.className = "task-text btn";
    text.textContent = task.text;
    text.style.border = "none";
    text.style.background = "transparent";
    text.style.padding = "0";
    text.style.textAlign = "left";
    text.style.cursor = task.completed ? "default" : "pointer";
    text.addEventListener("click", () => setActiveTask(task.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "✕";
    deleteBtn.setAttribute("aria-label", `Delete ${task.text}`);
    deleteBtn.addEventListener("click", () => deleteTask(task.id));

    item.append(checkbox, text, deleteBtn);
    taskListEl.appendChild(item);
  });
}

startPauseBtn.addEventListener("click", onStartPause);
resetBtn.addEventListener("click", resetTimer);

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = taskInput.value.trim();
  if (!text) {
    return;
  }
  addTask(text);
  taskInput.value = "";
  taskInput.focus();
});

updateTimerUI();
updateStartButton();
renderTasks();
