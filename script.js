let tasks = [];
let currentFilter = "all";
let searchQuery = "";
let draggedItem = null;

const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const dueDateInput = document.getElementById("dueDateInput");
const taskList = document.getElementById("taskList");
const taskCount = document.getElementById("taskCount");
const searchInput = document.getElementById("searchInput");
const darkModeToggle = document.getElementById("darkModeToggle");
const clearCompletedBtn = document.getElementById("clearCompleted");

function saveToLocalStorage() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

function loadFromLocalStorage() {
  const stored = localStorage.getItem("tasks");
  tasks = stored ? JSON.parse(stored) : [];
}

function updateTaskCount() {
  const total = tasks.length;
  const active = tasks.filter(t => !t.completed).length;
  if (currentFilter === "active") {
    taskCount.textContent = `${active} task${active !== 1 ? "s" : ""}`;
  } else if (currentFilter === "completed") {
    const completed = tasks.filter(t => t.completed).length;
    taskCount.textContent = `${completed} task${completed !== 1 ? "s" : ""}`;
  } else {
    taskCount.textContent = `${total} task${total !== 1 ? "s" : ""}`;
  }
}

function getFilteredTasks() {
  let filtered = tasks;
  if (currentFilter === "active") {
    filtered = tasks.filter(t => !t.completed);
  } else if (currentFilter === "completed") {
    filtered = tasks.filter(t => t.completed);
  }
  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    filtered = filtered.filter(t => t.text.toLowerCase().includes(q));
  }
  return filtered;
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function isOverdue(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(dateStr + "T00:00:00") < today;
}

function displayTasks() {
  const filtered = getFilteredTasks();
  if (filtered.length === 0) {
    taskList.innerHTML = `<li class="empty-state">${
      searchQuery.trim() ? "No tasks match your search." :
      currentFilter === "active" ? "No active tasks. Great work!" :
      currentFilter === "completed" ? "No completed tasks yet." :
      "No tasks yet. Add one above!"
    }</li>`;
    updateTaskCount();
    return;
  }

  taskList.innerHTML = "";
  filtered.forEach(task => {
    const li = document.createElement("li");
    li.className = `task-item${task.completed ? " completed" : ""}`;
    li.dataset.id = task.id;
    li.draggable = true;

    const dueDateStr = task.dueDate ? formatDate(task.dueDate) : "";
    const overdue = task.dueDate && isOverdue(task.dueDate) && !task.completed;

    li.innerHTML = `
      <button class="task-check${task.completed ? " checked" : ""}">${task.completed ? "✓" : ""}</button>
      <div class="task-content">
        <div class="task-text">${escapeHtml(task.text)}</div>
        ${dueDateStr ? `<div class="task-due${overdue ? " overdue" : ""}">📅 ${dueDateStr}${overdue ? " (overdue)" : ""}</div>` : ""}
      </div>
      <div class="task-actions">
        <button class="task-btn edit-btn" title="Edit">✏️</button>
        <button class="task-btn delete-btn" title="Delete">🗑️</button>
      </div>
    `;

    li.addEventListener("dragstart", onDragStart);
    li.addEventListener("dragend", onDragEnd);
    li.addEventListener("dragover", onDragOver);
    li.addEventListener("dragenter", onDragEnter);
    li.addEventListener("dragleave", onDragLeave);
    li.addEventListener("drop", onDrop);

    taskList.appendChild(li);
  });
  updateTaskCount();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function addTask(e) {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;

  const task = {
    id: Date.now(),
    text,
    completed: false,
    dueDate: dueDateInput.value || ""
  };
  tasks.push(task);
  saveToLocalStorage();
  taskInput.value = "";
  dueDateInput.value = "";
  taskInput.focus();
  displayTasks();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveToLocalStorage();
  displayTasks();
}

function toggleComplete(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveToLocalStorage();
    displayTasks();
  }
}

function startEdit(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const li = document.querySelector(`.task-item[data-id="${id}"]`);
  if (!li) return;

  const content = li.querySelector(".task-content");
  const actions = li.querySelector(".task-actions");

  content.innerHTML = `
    <input type="text" class="task-edit-input" value="${escapeHtml(task.text)}">
  `;

  actions.innerHTML = `
    <div class="task-edit-actions">
      <button class="save-btn">Save</button>
      <button class="cancel-btn">Cancel</button>
    </div>
  `;

  const input = content.querySelector(".task-edit-input");
  input.focus();
  input.select();

  actions.querySelector(".save-btn").addEventListener("click", () => saveEdit(id));
  actions.querySelector(".cancel-btn").addEventListener("click", () => displayTasks());
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") saveEdit(id);
    if (e.key === "Escape") displayTasks();
  });
}

function saveEdit(id) {
  const li = document.querySelector(`.task-item[data-id="${id}"]`);
  if (!li) return;
  const input = li.querySelector(".task-edit-input");
  const text = input.value.trim();
  if (!text) return;

  const task = tasks.find(t => t.id === id);
  if (task) {
    task.text = text;
    saveToLocalStorage();
    displayTasks();
  }
}

function filterTasks(type) {
  currentFilter = type;
  document.querySelectorAll(".filter-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.filter === type);
  });
  displayTasks();
}

function clearCompleted() {
  tasks = tasks.filter(t => !t.completed);
  saveToLocalStorage();
  displayTasks();
}

function toggleDarkMode() {
  document.body.classList.toggle("dark");
  darkModeToggle.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
  localStorage.setItem("darkMode", document.body.classList.contains("dark"));
}

function loadDarkMode() {
  const dark = localStorage.getItem("darkMode") === "true";
  if (dark) {
    document.body.classList.add("dark");
    darkModeToggle.textContent = "☀️";
  }
}

function onDragStart(e) {
  draggedItem = this;
  this.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
  e.dataTransfer.setData("text/plain", this.dataset.id);
}

function onDragEnd() {
  this.classList.remove("dragging");
  document.querySelectorAll(".task-item").forEach(el => el.classList.remove("drag-over"));
  draggedItem = null;
}

function onDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
}

function onDragEnter(e) {
  e.preventDefault();
  if (this !== draggedItem) {
    this.classList.add("drag-over");
  }
}

function onDragLeave() {
  this.classList.remove("drag-over");
}

function onDrop(e) {
  e.preventDefault();
  this.classList.remove("drag-over");
  if (this === draggedItem || !draggedItem) return;

  const fromId = Number(draggedItem.dataset.id);
  const toId = Number(this.dataset.id);
  if (fromId === toId) return;

  const filtered = getFilteredTasks();
  const fromIndex = tasks.findIndex(t => t.id === fromId);
  const toIndex = tasks.findIndex(t => t.id === toId);
  if (fromIndex === -1 || toIndex === -1) return;

  const [removed] = tasks.splice(fromIndex, 1);
  const newToIndex = tasks.findIndex(t => t.id === toId);
  tasks.splice(newToIndex, 0, removed);
  saveToLocalStorage();
  displayTasks();
}

taskForm.addEventListener("submit", addTask);

taskList.addEventListener("click", (e) => {
  const li = e.target.closest(".task-item");
  if (!li) return;
  const id = Number(li.dataset.id);

  if (e.target.closest(".delete-btn")) {
    deleteTask(id);
  } else if (e.target.closest(".edit-btn")) {
    startEdit(id);
  } else if (e.target.closest(".task-check")) {
    toggleComplete(id);
  }
});

document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => filterTasks(btn.dataset.filter));
});

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value;
  displayTasks();
});

clearCompletedBtn.addEventListener("click", clearCompleted);
darkModeToggle.addEventListener("click", toggleDarkMode);

loadFromLocalStorage();
loadDarkMode();
displayTasks();
