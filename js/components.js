/**
 * Reusable DOM UI component factories for TaskFlow.
 * Every component uses safe textContent assignments and consistent styling.
 */
(function (global) {
  "use strict";

  function el(tag, className, textContent) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (textContent !== undefined && textContent !== null) {
      node.textContent = String(textContent);
    }
    return node;
  }

  /**
   * Reusable summary stat card component.
   * @param {{ label: string, value: number|string, tone: string, symbol: string }} props
   */
  function createStatCard({ label, value, tone, symbol }) {
    const card = el("article", "stat-card");

    const info = el("div");
    info.appendChild(el("span", "stat-label", label));
    info.appendChild(el("strong", "stat-value", value));

    const pill = el("span", `stat-pill tone-${tone}`, symbol);
    pill.setAttribute("aria-hidden", "true");

    card.append(info, pill);
    return card;
  }

  /**
   * Reusable badge pill component.
   * @param {{ text: string, variantClass: string }} props
   */
  function createBadge({ text, variantClass }) {
    return el("span", `badge ${variantClass}`, text);
  }

  /**
   * Reusable status filter pill button component.
   * @param {{ label: string, value: string, count: number, active: boolean, onSelect: Function }} props
   */
  function createFilterPill({ label, value, count, active, onSelect }) {
    const btn = el("button", `filter-pill${active ? " active" : ""}`);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(active));
    btn.dataset.filter = value;

    btn.appendChild(el("span", null, label));
    btn.appendChild(el("span", "pill-count", count));

    btn.addEventListener("click", () => onSelect(value));
    return btn;
  }

  /**
   * Reusable task card component with completion toggle, edit, and delete actions.
   * @param {object} task
   * @param {{ todayISO: string, onToggle: Function, onEdit: Function, onDelete: Function }} handlers
   */
  function createTaskCard(task, handlers) {
    const card = el("article", `task-card${task.completed ? " completed" : ""}`);
    card.dataset.taskId = task.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.title}" as completed`);
    checkbox.addEventListener("change", () => handlers.onToggle(task.id));

    const body = el("div", "task-body");

    const titleRow = el("div", "task-title-row");
    titleRow.appendChild(el("h3", "task-title", task.title));
    body.appendChild(titleRow);

    if (task.description) {
      body.appendChild(el("p", "task-desc", task.description));
    }

    const meta = el("div", "task-meta");
    meta.appendChild(createBadge({ text: task.category, variantClass: "badge-category" }));

    const priorityLabel = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
    meta.appendChild(
      createBadge({ text: `${priorityLabel} Priority`, variantClass: `badge-${task.priority}` })
    );

    const isOverdue = !task.completed && task.dueDate < handlers.todayISO;
    const dueLabel = isOverdue ? `Overdue (${task.dueDate})` : `Due: ${task.dueDate}`;
    meta.appendChild(el("span", `due-text${isOverdue ? " overdue" : ""}`, dueLabel));

    body.appendChild(meta);

    const actions = el("div", "task-actions");
    const editBtn = el("button", "btn btn-secondary btn-sm", "Edit");
    editBtn.type = "button";
    editBtn.setAttribute("aria-label", `Edit ${task.title}`);
    editBtn.addEventListener("click", () => handlers.onEdit(task.id));

    const deleteBtn = el("button", "btn btn-ghost btn-sm", "Delete");
    deleteBtn.type = "button";
    deleteBtn.setAttribute("aria-label", `Delete ${task.title}`);
    deleteBtn.addEventListener("click", () => handlers.onDelete(task.id));

    actions.append(editBtn, deleteBtn);
    card.append(checkbox, body, actions);

    return card;
  }

  /**
   * Reusable empty state message component.
   * @param {{ title: string, description: string }} props
   */
  function createEmptyState({ title, description }) {
    const box = el("div", "empty-state");
    box.appendChild(el("h3", null, title));
    box.appendChild(el("p", null, description));
    return box;
  }

  /**
   * Reusable toast notification element.
   * @param {string} message
   */
  function createToast(message) {
    return el("div", "toast", message);
  }

  global.TaskComponents = {
    createStatCard,
    createBadge,
    createFilterPill,
    createTaskCard,
    createEmptyState,
    createToast,
  };
})(window);
