const STORAGE_KEY = "team-todo-board-v1";

const DEFAULT_MEMBERS = [
  { id: "you", name: "You", color: "#0f766e" },
  { id: "alex", name: "Alex", color: "#c4512c" },
  { id: "jordan", name: "Jordan", color: "#3f4c9a" },
  { id: "sam", name: "Sam", color: "#6b7c3a" },
];

const SAMPLE_TASKS = [
  { title: "Draft the weekly plan", assigneeId: "you", done: false },
  { title: "Review the landing copy", assigneeId: "alex", done: false },
  { title: "Book the team sync", assigneeId: "jordan", done: true },
  { title: "Share the design notes", assigneeId: "sam", done: false },
];

const MEMBER_COLORS = [
  "#0f766e",
  "#c4512c",
  "#3f4c9a",
  "#6b7c3a",
  "#9a3f6b",
  "#1d6a8a",
  "#8a5a1d",
  "#355e4b",
];

const teamNameInput = document.querySelector("#team-name");
const summary = document.querySelector("#summary");
const memberList = document.querySelector("#member-list");
const addMemberButton = document.querySelector("#add-member");
const taskList = document.querySelector("#task-list");
const emptyNote = document.querySelector("#empty");
const addForm = document.querySelector("#add-form");
const titleInput = document.querySelector("#task-title");
const assigneeSelect = document.querySelector("#task-assignee");
const filterButtons = document.querySelectorAll(".filter");

let state = loadState();
let statusFilter = "all";
let memberFilter = null;
let focusMemberId = null;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.members) && Array.isArray(saved.tasks)) {
      return saved;
    }
  } catch {
    /* start fresh if storage is unreadable */
  }

  return {
    teamName: "Our team",
    members: DEFAULT_MEMBERS.map((member) => ({ ...member })),
    tasks: SAMPLE_TASKS.map((task) => ({ ...task, id: uid() })),
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid() {
  return crypto.randomUUID();
}

function memberById(id) {
  return state.members.find((member) => member.id === id);
}

function openCount(memberId) {
  return state.tasks.filter((task) => task.assigneeId === memberId && !task.done).length;
}

function nextColor() {
  const used = new Set(state.members.map((member) => member.color));
  return (
    MEMBER_COLORS.find((color) => !used.has(color)) ||
    MEMBER_COLORS[state.members.length % MEMBER_COLORS.length]
  );
}

function addMember() {
  const member = {
    id: uid(),
    name: "New teammate",
    color: nextColor(),
  };
  state.members.push(member);
  focusMemberId = member.id;
  saveState();
  render();
}

function removeMember(id) {
  if (state.members.length <= 1) return;
  const fallback = state.members.find((member) => member.id !== id);
  state.tasks.forEach((task) => {
    if (task.assigneeId === id) task.assigneeId = fallback.id;
  });
  state.members = state.members.filter((member) => member.id !== id);
  if (memberFilter === id) memberFilter = null;
  saveState();
  render();
}

function visibleTasks() {
  return state.tasks.filter((task) => {
    if (memberFilter && task.assigneeId !== memberFilter) return false;
    if (statusFilter === "open") return !task.done;
    if (statusFilter === "done") return task.done;
    return true;
  });
}

function render() {
  document.title = `${state.teamName} · To-do`;
  teamNameInput.value = state.teamName;

  const openTotal = state.tasks.filter((task) => !task.done).length;
  const noun = openTotal === 1 ? "task" : "tasks";
  summary.textContent =
    openTotal === 0
      ? "The board is clear. Add the next thing the team needs to do."
      : `${openTotal} open ${noun} across the team.`;

  const cards = state.members.map((member) => {
      const item = document.createElement("li");
      const card = document.createElement("div");
      card.className = "member";
      if (memberFilter === member.id) card.classList.add("is-active");
      card.style.setProperty("--member", member.color);

      const top = document.createElement("div");
      top.className = "member-top";

      const dot = document.createElement("span");
      dot.className = "dot";
      dot.setAttribute("aria-hidden", "true");

      const name = document.createElement("input");
      name.className = "member-name";
      name.type = "text";
      name.maxLength = 24;
      name.value = member.name;
      name.setAttribute("aria-label", `Rename ${member.name}`);
      name.addEventListener("input", () => {
        member.name = name.value;
        saveState();
        renderAssigneeOptions();
        renderTasks();
      });
      name.addEventListener("blur", () => {
        const trimmed = name.value.trim();
        member.name = trimmed || "Teammate";
        saveState();
        render();
      });
      if (member.id === focusMemberId) name.dataset.focus = "true";

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "member-remove";
      remove.textContent = "×";
      remove.disabled = state.members.length <= 1;
      remove.setAttribute("aria-label", `Remove ${member.name || "Teammate"}`);
      remove.addEventListener("click", () => removeMember(member.id));

      top.append(dot, name, remove);

      const filter = document.createElement("button");
      filter.type = "button";
      filter.className = "member-meta";
      filter.setAttribute("aria-pressed", String(memberFilter === member.id));
      const count = openCount(member.id);
      const countLabel = count === 1 ? "1 open" : `${count} open`;
      filter.textContent = countLabel;
      filter.setAttribute("aria-label", `Show tasks for ${member.name || "Teammate"}, ${countLabel}`);
      filter.addEventListener("click", () => {
        memberFilter = memberFilter === member.id ? null : member.id;
        render();
      });

      card.append(top, filter);
      item.append(card);
      return item;
    });
  memberList.replaceChildren(...cards);
  const pendingName = memberList.querySelector("[data-focus]");
  if (pendingName) {
    pendingName.focus();
    pendingName.select();
    focusMemberId = null;
  }

  renderAssigneeOptions();
  renderFilters();
  renderTasks();
}

function renderAssigneeOptions() {
  const current = assigneeSelect.value;
  assigneeSelect.replaceChildren(
    ...state.members.map((member) => {
      const option = document.createElement("option");
      option.value = member.id;
      option.textContent = member.name || "Teammate";
      return option;
    })
  );
  if (state.members.some((member) => member.id === current)) {
    assigneeSelect.value = current;
  }
}

function renderFilters() {
  filterButtons.forEach((button) => {
    const active = button.dataset.filter === statusFilter;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderTasks() {
  const tasks = visibleTasks();
  taskList.replaceChildren(
    ...tasks.map((task) => {
      const member = memberById(task.assigneeId) || {
        name: "Unassigned",
        color: "#6d645a",
      };
      const item = document.createElement("li");
      item.className = "task";
      if (task.done) item.classList.add("is-done");
      item.style.setProperty("--member", member.color);

      const check = document.createElement("input");
      check.className = "check";
      check.type = "checkbox";
      check.checked = task.done;
      check.setAttribute("aria-label", `Mark “${task.title}” ${task.done ? "open" : "done"}`);
      check.addEventListener("change", () => {
        task.done = check.checked;
        saveState();
        render();
      });

      const copy = document.createElement("div");
      copy.className = "task-copy";
      const title = document.createElement("span");
      title.className = "task-title";
      title.textContent = task.title;

      const assignee = document.createElement("span");
      assignee.className = "assignee";
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.setAttribute("aria-hidden", "true");
      assignee.append(dot, document.createTextNode(member.name || "Teammate"));
      copy.append(title, assignee);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "icon-btn";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Delete “${task.title}”`);
      remove.addEventListener("click", () => {
        state.tasks = state.tasks.filter((entry) => entry.id !== task.id);
        saveState();
        render();
      });

      item.append(check, copy, remove);
      return item;
    })
  );

  emptyNote.hidden = tasks.length > 0;
}

teamNameInput.addEventListener("input", () => {
  state.teamName = teamNameInput.value;
  document.title = `${state.teamName || "Team"} · To-do`;
  saveState();
});

teamNameInput.addEventListener("blur", () => {
  state.teamName = teamNameInput.value.trim() || "Our team";
  saveState();
  render();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    statusFilter = button.dataset.filter;
    render();
  });
});

addMemberButton.addEventListener("click", addMember);

addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) return;
  state.tasks.unshift({
    id: uid(),
    title,
    assigneeId: assigneeSelect.value,
    done: false,
  });
  titleInput.value = "";
  saveState();
  render();
  titleInput.focus();
});

render();
