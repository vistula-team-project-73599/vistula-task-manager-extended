// Task Manager Extended - talks to the Supabase REST API (PostgREST) with fetch().
// Base URL: https://<project>.supabase.co/rest/v1   Tables: /tasks and /categories

let BASE = "";        // e.g. https://abc.supabase.co/rest/v1
let HEADERS = {};     // apikey + Authorization with the PUBLIC publishable key
let editingId = null; // id of the task being edited, or null when creating
let categories = [];  // cached list of categories: [{id, name}, ...]

const $ = (id) => document.getElementById(id);
const form = $("task-form");
const titleInput = $("task-title");
const descInput = $("task-description");
const categorySelect = $("task-category");
const colorInput = $("task-color");
const submitBtn = $("task-submit");
const cancelBtn = $("task-cancel");
const list = $("task-list");
const statusEl = $("status-message");
const filterCategory = $("filter-category");
const filterStatus = $("filter-status");

function showStatus(msg, isError = false) {
  statusEl.textContent = msg;
  statusEl.className = isError ? "error" : "";
}

// One helper for every request. path = "/tasks?..." or "/categories?..."
async function api(path, options = {}) {
  const method = options.method || "GET";
  $("last-request").textContent = `${method} ${path}`; // shown on the page for the demo
  const res = await fetch(BASE + path, {
    ...options,
    headers: { ...HEADERS, ...(options.headers || {}) },
  });
  if (!res.ok) {
    throw new Error(`Request failed (${res.status}): ${await res.text()}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const JSON_HEADERS = { "Content-Type": "application/json", Prefer: "return=representation" };

// ---------- Categories ----------

// GET /categories?select=*
async function loadCategories() {
  categories = await api("/categories?select=*&order=name.asc");
  renderCategories();
}

function renderCategories() {
  // Chips list
  const ul = $("category-list");
  ul.innerHTML = "";
  for (const c of categories) {
    const li = document.createElement("li");
    li.textContent = c.name;
    ul.appendChild(li);
  }

  // Category dropdown in the task form
  const current = categorySelect.value;
  categorySelect.innerHTML = '<option value="" disabled>Choose a category</option>';
  // Category filter dropdown
  const currentFilter = filterCategory.value;
  filterCategory.innerHTML = '<option value="">All categories</option>';

  for (const c of categories) {
    categorySelect.add(new Option(c.name, c.id));
    filterCategory.add(new Option(c.name, c.id));
  }
  categorySelect.value = current || "";
  if (!categorySelect.value) categorySelect.selectedIndex = 0;
  filterCategory.value = currentFilter;
}

// POST /categories
$("category-form").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const name = $("category-name").value.trim();
  if (!name) return showStatus("Category name is required.", true);
  try {
    await api("/categories", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ name }),
    });
    $("category-name").value = "";
    await loadCategories();
    showStatus(`Category "${name}" created.`);
  } catch (e) {
    showStatus("Could not create category. " + e.message, true);
  }
});

// ---------- Tasks ----------

// Builds the GET URL from the filters, for example:
//   /tasks?select=*,categories(name)&order=id.asc                       (all tasks + category name)
//   /tasks?select=*,categories(name)&order=id.asc&category_id=eq.1      (one category)
//   /tasks?select=*,categories(name)&order=id.asc&completed=eq.false    (incomplete tasks)
// Both filters can be combined, e.g. incomplete tasks in the University category.
function buildTasksQuery() {
  let query = "/tasks?select=*,categories(name)&order=id.asc";
  if (filterCategory.value) query += `&category_id=eq.${filterCategory.value}`;
  if (filterStatus.value) query += `&completed=eq.${filterStatus.value}`;
  return query;
}

async function loadTasks() {
  try {
    const tasks = await api(buildTasksQuery());
    render(tasks);
    const filtered = filterCategory.value || filterStatus.value;
    showStatus(tasks.length ? "" : filtered ? "No tasks match the selected filters." : "No tasks yet. Add your first one above.");
  } catch (e) {
    showStatus("Could not load tasks. " + e.message, true);
  }
}

function render(tasks) {
  list.innerHTML = "";
  for (const t of tasks) {
    const item = document.createElement("div");
    item.className = "task-item" + (t.completed ? " done" : "");
    item.dataset.id = t.id;
    item.style.borderLeftColor = t.color || "#1f5fbf"; // the task's colour on the left edge

    const title = document.createElement("h3");
    title.className = "task-title";
    title.textContent = t.title;

    // t.categories is the embedded related row: { name: "University" }
    const badge = document.createElement("span");
    badge.className = "task-category";
    badge.textContent = t.categories ? t.categories.name : "No category";

    const desc = document.createElement("p");
    desc.className = "task-description";
    desc.textContent = t.description || "";

    const status = document.createElement("span");
    status.className = "task-status";
    status.textContent = t.completed ? "Completed" : "Not completed";

    const toggle = document.createElement("button");
    toggle.textContent = t.completed ? "Mark incomplete" : "Mark complete";
    toggle.onclick = () => toggleTask(t);

    const edit = document.createElement("button");
    edit.textContent = "Edit";
    edit.onclick = () => startEdit(t);

    const del = document.createElement("button");
    del.className = "delete-task";
    del.textContent = "Delete";
    del.onclick = () => deleteTask(t.id);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(toggle, edit, del);

    const head = document.createElement("div");
    head.className = "task-head";
    head.append(title, badge);

    item.append(head, desc, status, actions);
    list.appendChild(item);
  }
}

function startEdit(t) {
  editingId = t.id;
  titleInput.value = t.title;
  descInput.value = t.description || "";
  categorySelect.value = t.category_id;
  colorInput.value = t.color || "#1f5fbf";
  $("task-form-heading").textContent = `Edit task #${t.id}`;
  submitBtn.textContent = "Save changes";
  cancelBtn.hidden = false;
  titleInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  colorInput.value = "#1f5fbf";
  categorySelect.selectedIndex = 0;
  $("task-form-heading").textContent = "New task";
  submitBtn.textContent = "Add task";
  cancelBtn.hidden = true;
}

// PATCH /tasks?id=eq.{id}  body: {"completed": true/false}
async function toggleTask(t) {
  try {
    await api(`/tasks?id=eq.${t.id}`, {
      method: "PATCH",
      headers: JSON_HEADERS,
      body: JSON.stringify({ completed: !t.completed }),
    });
    await loadTasks();
  } catch (e) {
    showStatus("Could not update task. " + e.message, true);
  }
}

// DELETE /tasks?id=eq.{id}
async function deleteTask(id) {
  try {
    await api(`/tasks?id=eq.${id}`, { method: "DELETE" });
    if (editingId === id) resetForm();
    await loadTasks();
    showStatus("Task deleted.");
  } catch (e) {
    showStatus("Could not delete task. " + e.message, true);
  }
}

// POST /tasks (create) or PATCH /tasks?id=eq.{id} (update, including the category and colour)
form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const body = {
    title: titleInput.value.trim(),
    description: descInput.value.trim() || null,
    category_id: Number(categorySelect.value),
    color: colorInput.value,
  };
  if (!body.title) return showStatus("Title is required.", true);
  if (!body.category_id) return showStatus("Please choose a category.", true);
  try {
    if (editingId === null) {
      await api("/tasks", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify(body) });
    } else {
      await api(`/tasks?id=eq.${editingId}`, { method: "PATCH", headers: JSON_HEADERS, body: JSON.stringify(body) });
    }
    resetForm();
    await loadTasks();
    showStatus("Saved.");
  } catch (e) {
    showStatus("Could not save task. " + e.message, true);
  }
});

cancelBtn.addEventListener("click", resetForm);
filterCategory.addEventListener("change", loadTasks);
filterStatus.addEventListener("change", loadTasks);

// ---------- Start ----------
(async function init() {
  try {
    const cfg = await (await fetch("config.json")).json();
    BASE = `${cfg.supabaseUrl}/rest/v1`;
    HEADERS = {
      apikey: cfg.supabasePublishableKey,
      Authorization: `Bearer ${cfg.supabasePublishableKey}`,
    };
    await loadCategories();
    await loadTasks();
  } catch (e) {
    showStatus("Could not load the application. " + e.message, true);
  }
})();