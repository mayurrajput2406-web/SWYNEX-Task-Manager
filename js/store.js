/**
 * Centralized reactive state management store with localStorage persistence.
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "swynex-taskflow-state-v1";
  const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };

  function offsetDateISO(daysFromToday) {
    const date = new Date();
    date.setDate(date.getDate() + daysFromToday);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function createSeedTasks() {
    const now = Date.now();
    return [
      {
        id: "task-seed-1",
        title: "Build reusable UI card components",
        category: "Internship",
        priority: "high",
        dueDate: offsetDateISO(1),
        description: "Extract StatCard, TaskCard, FilterPill, and Toast into reusable component factories.",
        completed: true,
        createdAt: now - 3000,
      },
      {
        id: "task-seed-2",
        title: "Implement client-side form validation",
        category: "Internship",
        priority: "high",
        dueDate: offsetDateISO(2),
        description: "Validate title length, required due date, and inline error feedback with ARIA.",
        completed: false,
        createdAt: now - 2000,
      },
      {
        id: "task-seed-3",
        title: "Review JavaScript state management flow",
        category: "Study",
        priority: "medium",
        dueDate: offsetDateISO(4),
        description: "Test subscribe listeners, immutable updates, and localStorage sync.",
        completed: false,
        createdAt: now - 1000,
      },
    ];
  }

  function loadPersistedState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.tasks)) return null;
      return parsed;
    } catch (_err) {
      return null;
    }
  }

  function createInitialState() {
    const saved = loadPersistedState();
    return {
      tasks: saved ? saved.tasks : createSeedTasks(),
      filterStatus: "all",
      filterPriority: "all",
      searchQuery: "",
      sortBy: "newest",
      editingTaskId: null,
      theme: (saved && saved.theme) || "light",
    };
  }

  function reducer(state, action) {
    switch (action.type) {
      case "ADD_TASK": {
        const newTask = {
          id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...action.payload,
          completed: false,
          createdAt: Date.now(),
        };
        return {
          ...state,
          tasks: [newTask, ...state.tasks],
        };
      }

      case "UPDATE_TASK": {
        return {
          ...state,
          editingTaskId: null,
          tasks: state.tasks.map((task) =>
            task.id === action.payload.id
              ? { ...task, ...action.payload.updates }
              : task
          ),
        };
      }

      case "TOGGLE_TASK": {
        return {
          ...state,
          tasks: state.tasks.map((task) =>
            task.id === action.payload
              ? { ...task, completed: !task.completed }
              : task
          ),
        };
      }

      case "DELETE_TASK": {
        return {
          ...state,
          editingTaskId: state.editingTaskId === action.payload ? null : state.editingTaskId,
          tasks: state.tasks.filter((task) => task.id !== action.payload),
        };
      }

      case "CLEAR_COMPLETED": {
        const nextTasks = state.tasks.filter((task) => !task.completed);
        const editingStillExists = nextTasks.some((t) => t.id === state.editingTaskId);
        return {
          ...state,
          tasks: nextTasks,
          editingTaskId: editingStillExists ? state.editingTaskId : null,
        };
      }

      case "START_EDIT":
        return { ...state, editingTaskId: action.payload };

      case "CANCEL_EDIT":
        return { ...state, editingTaskId: null };

      case "SET_FILTER_STATUS":
        return { ...state, filterStatus: action.payload };

      case "SET_FILTER_PRIORITY":
        return { ...state, filterPriority: action.payload };

      case "SET_SEARCH":
        return { ...state, searchQuery: action.payload };

      case "SET_SORT":
        return { ...state, sortBy: action.payload };

      case "SET_THEME":
        return { ...state, theme: action.payload };

      case "RESET_DEMO":
        return {
          ...state,
          tasks: createSeedTasks(),
          filterStatus: "all",
          filterPriority: "all",
          searchQuery: "",
          editingTaskId: null,
        };

      default:
        return state;
    }
  }

  /**
   * Create a reactive store with subscribe & dispatch.
   */
  function createStore() {
    let state = createInitialState();
    const listeners = new Set();

    function persist(nextState) {
      try {
        global.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            tasks: nextState.tasks,
            theme: nextState.theme,
          })
        );
      } catch (_err) {
        // Ignore storage quota errors in restricted environments.
      }
    }

    return {
      getState() {
        return state;
      },
      dispatch(action) {
        state = reducer(state, action);
        persist(state);
        listeners.forEach((listener) => listener(state, action));
      },
      subscribe(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
  }

  /**
   * Compute summary metrics from tasks in state.
   */
  function selectTaskStats(state) {
    const total = state.tasks.length;
    const completed = state.tasks.filter((t) => t.completed).length;
    const active = total - completed;
    const highPriority = state.tasks.filter((t) => !t.completed && t.priority === "high").length;

    return { total, active, completed, highPriority };
  }

  /**
   * Return filtered and sorted tasks according to current state.
   */
  function selectVisibleTasks(state) {
    const query = state.searchQuery.trim().toLowerCase();

    const filtered = state.tasks.filter((task) => {
      if (state.filterStatus === "active" && task.completed) return false;
      if (state.filterStatus === "completed" && !task.completed) return false;
      if (state.filterPriority !== "all" && task.priority !== state.filterPriority) return false;

      if (query) {
        const haystack = `${task.title} ${task.description} ${task.category}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    return filtered.slice().sort((a, b) => {
      if (state.sortBy === "dueDate") {
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (state.sortBy === "priority") {
        return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      }
      return b.createdAt - a.createdAt;
    });
  }

  global.TaskStore = {
    createStore,
    selectTaskStats,
    selectVisibleTasks,
  };
})(window);
