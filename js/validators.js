/**
 * Pure validation module for TaskFlow task creation and editing forms.
 * Attaches to window.TaskValidators so it works on both file:// and http:// servers.
 */
(function (global) {
  "use strict";

  const VALID_CATEGORIES = ["Internship", "Work", "Study", "Personal"];
  const VALID_PRIORITIES = ["high", "medium", "low"];

  /**
   * Return today's local date formatted as YYYY-MM-DD.
   */
  function getTodayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * Validate an individual field by name.
   * @param {string} name
   * @param {string} value
   * @param {{ allowPastDate?: boolean }} [options]
   * @returns {string} Error message, or empty string if valid.
   */
  function validateField(name, value, options) {
    const opts = options || {};
    const trimmed = typeof value === "string" ? value.trim() : "";

    switch (name) {
      case "title": {
        if (!trimmed) return "Task title is required.";
        if (trimmed.length < 3) return "Title must be at least 3 characters.";
        if (trimmed.length > 80) return "Title cannot exceed 80 characters.";
        return "";
      }

      case "category": {
        if (!VALID_CATEGORIES.includes(trimmed)) {
          return "Please choose a valid category.";
        }
        return "";
      }

      case "priority": {
        if (!VALID_PRIORITIES.includes(trimmed)) {
          return "Please choose a valid priority.";
        }
        return "";
      }

      case "dueDate": {
        if (!trimmed) return "Due date is required.";
        if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
          return "Please enter a valid date.";
        }
        if (!opts.allowPastDate && trimmed < getTodayISO()) {
          return "Due date cannot be in the past.";
        }
        return "";
      }

      case "description": {
        if (trimmed.length > 240) {
          return "Notes cannot exceed 240 characters.";
        }
        return "";
      }

      default:
        return "";
    }
  }

  /**
   * Validate all fields of the task form.
   * @param {{ title: string, category: string, priority: string, dueDate: string, description: string }} data
   * @param {{ allowPastDate?: boolean }} [options]
   * @returns {{ isValid: boolean, errors: Record<string, string>, sanitized: object }}
   */
  function validateTaskForm(data, options) {
    const errors = {
      title: validateField("title", data.title, options),
      category: validateField("category", data.category, options),
      priority: validateField("priority", data.priority, options),
      dueDate: validateField("dueDate", data.dueDate, options),
      description: validateField("description", data.description, options),
    };

    const isValid = Object.values(errors).every((msg) => msg === "");

    return {
      isValid,
      errors,
      sanitized: {
        title: (data.title || "").trim(),
        category: data.category,
        priority: data.priority,
        dueDate: data.dueDate,
        description: (data.description || "").trim(),
      },
    };
  }

  global.TaskValidators = {
    getTodayISO,
    validateField,
    validateTaskForm,
  };
})(window);
