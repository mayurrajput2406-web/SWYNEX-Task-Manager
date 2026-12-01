/**
 * Application controller connecting DOM events, validation, state store, and reusable UI components.
 */
(function (global) {
  "use strict";

  const { getTodayISO, validateField, validateTaskForm } = global.TaskValidators;
  const { createStore, selectTaskStats, selectVisibleTasks } = global.TaskStore;
  const {
    createStatCard,
    createFilterPill,
    createTaskCard,
    createEmptyState,
    createToast,
  } = global.TaskComponents;

  function initApp() {
    const store = createStore();

    // Form & Field Elements
    const form = document.getElementById("task-form");
    const formHeading = document.getElementById("form-heading");
    const formModeBadge = document.getElementById("form-mode-badge");
    const submitBtn = document.getElementById("submit-task-btn");
    const cancelEditBtn = document.getElementById("cancel-edit-btn");

    const titleInput = document.getElementById("task-title");
    const categoryInput = document.getElementById("task-category");
    const priorityInput = document.getElementById("task-priority");
    const dueDateInput = document.getElementById("task-due-date");
    const descInput = document.getElementById("task-description");
    const descCounter = document.getElementById("desc-counter");

    const errorNodes = {
      title: document.getElementById("error-title"),
      category: document.getElementById("error-category"),
      priority: document.getElementById("error-priority"),
      dueDate: document.getElementById("error-dueDate"),
      description: document.getElementById("error-description"),
    };

    const fieldInputs = {
      title: titleInput,
      category: categoryInput,
      priority: priorityInput,
      dueDate: dueDateInput,
      description: descInput,
    };

    // Toolbar & Output Containers
    const statsGrid = document.getElementById("stats-grid");
    const statusFilters = document.getElementById("status-filters");
    const taskList = document.getElementById("task-list");
    const taskCountSubtitle = document.getElementById("task-count-subtitle");
    const searchInput = document.getElementById("search-input");
    const priorityFilter = document.getElementById("priority-filter");
    const sortSelect = document.getElementById("sort-select");
    const clearCompletedBtn = document.getElementById("clear-completed-btn");
    const resetDemoBtn = document.getElementById("reset-demo-btn");
    const themeToggleBtn = document.getElementById("theme-toggle");
    const toastRegion = document.getElementById("toast-region");

    // Set sensible initial due date
    dueDateInput.min = getTodayISO();
    dueDateInput.value = getTodayISO();

    function showToast(message) {
      const toast = createToast(message);
      toastRegion.appendChild(toast);
      global.setTimeout(() => {
        toast.remove();
      }, 2600);
    }

    function setFieldError(fieldName, message) {
      const input = fieldInputs[fieldName];
      const errorNode = errorNodes[fieldName];
      if (!input || !errorNode) return;

      errorNode.textContent = message;
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }

    function clearAllErrors() {
      Object.keys(fieldInputs).forEach((name) => setFieldError(name, ""));
    }

    function updateDescriptionCounter() {
      descCounter.textContent = `${descInput.value.length} / 240`;
    }

    function getFormValues() {
      return {
        title: titleInput.value,
        category: categoryInput.value,
        priority: priorityInput.value,
        dueDate: dueDateInput.value,
        description: descInput.value,
      };
    }

    function resetFormToNew() {
      form.reset();
      categoryInput.value = "Internship";
      priorityInput.value = "medium";
      dueDateInput.value = getTodayISO();
      updateDescriptionCounter();
      clearAllErrors();
    }

    function populateFormForEdit(task) {
      titleInput.value = task.title;
      categoryInput.value = task.category;
      priorityInput.value = task.priority;
      dueDateInput.value = task.dueDate;
      descInput.value = task.description || "";
      updateDescriptionCounter();
      clearAllErrors();
      titleInput.focus();
    }

    // Live per-field validation
    Object.entries(fieldInputs).forEach(([name, input]) => {
      const eventName = input.tagName === "SELECT" || input.type === "date" ? "change" : "input";
      input.addEventListener(eventName, () => {
        if (name === "description") updateDescriptionCounter();
        const isEditing = Boolean(store.getState().editingTaskId);
        const errorMsg = validateField(name, input.value, { allowPastDate: isEditing });
        setFieldError(name, errorMsg);
      });
    });

    // Form submit (Create or Update)
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const state = store.getState();
      const isEditing = Boolean(state.editingTaskId);

      const result = validateTaskForm(getFormValues(), { allowPastDate: isEditing });

      if (!result.isValid) {
        Object.entries(result.errors).forEach(([fieldName, msg]) => {
          setFieldError(fieldName, msg);
        });
        const firstInvalid = Object.keys(result.errors).find((key) => result.errors[key]);
        if (firstInvalid && fieldInputs[firstInvalid]) {
          fieldInputs[firstInvalid].focus();
        }
        return;
      }

      if (isEditing) {
        store.dispatch({
          type: "UPDATE_TASK",
          payload: {
            id: state.editingTaskId,
            updates: result.sanitized,
          },
        });
        showToast("Task updated");
      } else {
        store.dispatch({
          type: "ADD_TASK",
          payload: result.sanitized,
        });
        showToast("Task added");
      }

      resetFormToNew();
    });

    cancelEditBtn.addEventListener("click", () => {
      store.dispatch({ type: "CANCEL_EDIT" });
      resetFormToNew();
    });

    searchInput.addEventListener("input", () => {
      store.dispatch({ type: "SET_SEARCH", payload: searchInput.value });
    });

    priorityFilter.addEventListener("change", () => {
      store.dispatch({ type: "SET_FILTER_PRIORITY", payload: priorityFilter.value });
    });

    sortSelect.addEventListener("change", () => {
      store.dispatch({ type: "SET_SORT", payload: sortSelect.value });
    });

    clearCompletedBtn.addEventListener("click", () => {
      store.dispatch({ type: "CLEAR_COMPLETED" });
      showToast("Completed tasks cleared");
    });

    resetDemoBtn.addEventListener("click", () => {
      store.dispatch({ type: "RESET_DEMO" });
      resetFormToNew();
      searchInput.value = "";
      priorityFilter.value = "all";
      showToast("Demo tasks restored");
    });

    themeToggleBtn.addEventListener("click", () => {
      const current = store.getState().theme;
      const next = current === "dark" ? "light" : "dark";
      store.dispatch({ type: "SET_THEME", payload: next });
    });

    function render(state) {
      // Apply theme
      document.documentElement.setAttribute("data-theme", state.theme);
      themeToggleBtn.setAttribute("aria-pressed", String(state.theme === "dark"));

      // Sync form mode UI
      const isEditing = Boolean(state.editingTaskId);
      formHeading.textContent = isEditing ? "Edit Task" : "Create New Task";
      formModeBadge.textContent = isEditing ? "Editing" : "New";
      formModeBadge.classList.toggle("editing", isEditing);
      submitBtn.textContent = isEditing ? "Save Changes" : "Add Task";
      cancelEditBtn.hidden = !isEditing;

      // Render reusable StatCards
      const stats = selectTaskStats(state);
      statsGrid.replaceChildren(
        createStatCard({ label: "Total Tasks", value: stats.total, tone: "primary", symbol: "#" }),
        createStatCard({ label: "Active", value: stats.active, tone: "warning", symbol: "…" }),
        createStatCard({ label: "Completed", value: stats.completed, tone: "success", symbol: "✓" }),
        createStatCard({ label: "High Priority", value: stats.highPriority, tone: "danger", symbol: "!" })
      );

      // Render reusable FilterPills
      const filterDefs = [
        { label: "All", value: "all", count: stats.total },
        { label: "Active", value: "active", count: stats.active },
        { label: "Completed", value: "completed", count: stats.completed },
      ];
      statusFilters.replaceChildren(
        ...filterDefs.map((def) =>
          createFilterPill({
            label: def.label,
            value: def.value,
            count: def.count,
            active: state.filterStatus === def.value,
            onSelect: (val) => store.dispatch({ type: "SET_FILTER_STATUS", payload: val }),
          })
        )
      );

      clearCompletedBtn.disabled = stats.completed === 0;

      // Render task cards
      const visibleTasks = selectVisibleTasks(state);
      const countWord = visibleTasks.length === 1 ? "task" : "tasks";
      taskCountSubtitle.textContent = `${visibleTasks.length} ${countWord} shown`;

      if (visibleTasks.length === 0) {
        taskList.replaceChildren(
          createEmptyState({
            title: "No matching tasks",
            description: "Try adjusting your search/filters or add a new task on the left.",
          })
        );
        return;
      }

      const todayISO = getTodayISO();
      const cards = visibleTasks.map((task) =>
        createTaskCard(task, {
          todayISO,
          onToggle: (id) => store.dispatch({ type: "TOGGLE_TASK", payload: id }),
          onEdit: (id) => {
            const target = store.getState().tasks.find((item) => item.id === id);
            if (!target) return;
            store.dispatch({ type: "START_EDIT", payload: id });
            populateFormForEdit(target);
          },
          onDelete: (id) => {
            store.dispatch({ type: "DELETE_TASK", payload: id });
            showToast("Task deleted");
          },
        })
      );

      taskList.replaceChildren(...cards);
    }

    store.subscribe(render);
    render(store.getState());
  }

  document.addEventListener("DOMContentLoaded", initApp);
})(window);
