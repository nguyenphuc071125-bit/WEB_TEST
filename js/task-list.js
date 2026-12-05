/* =========================================================
   MULTIMEDIATASK - TASK LIST
   Supabase tables: tasks, task_assignments
   Note: priority, task creator, progress %, notes and files are
   not present in the supplied schema; they are not fabricated.
========================================================= */
(() => {
  "use strict";

  const CONFIG = window.TASK_LIST_CONFIG || {};
  const PAGE_SIZE = Number(CONFIG.pageSize) || 8;
  const $ = (s, root = document) => root.querySelector(s);

  const dom = {
    search: $("#taskSearch"), toggleFilters: $("#toggleTaskFilters"),
    advancedFilters: $("#advancedTaskFilters"), groupFilter: $("#groupFilter"),
    resetFilters: $("#resetTaskFilters"),
    sort: $("#taskSort"), groupTabs: $("#groupFilterTabs"),
    statusTabs: [...document.querySelectorAll(".status-tab")],
    total: $("#totalTasksCount"), notStarted: $("#notStartedCount"),
    inProgress: $("#inProgressCount"), completed: $("#completedCount"),
    overdue: $("#overdueTasksCount"), overdueTabCount: $("#overdueTasksTabCount"),
    overdueCard: $("#overdueTasksCard"), overdueTab: $("#overdueTasksTab"),
    teamDeadlineAlert: $("#teamDeadlineAlert"), teamDeadlineCount: $("#teamDeadlineCount"),
    teamDeadlineList: $("#teamDeadlineList"), teamDeadlineDays: $("#teamDeadlineDays"),
    teamDeadlineDaysLabel: $("#teamDeadlineDaysLabel"),
    selectAllTeamDeadlineTasks: $("#selectAllTeamDeadlineTasks"),
    remindSelectedTeamTasks: $("#remindSelectedTeamTasks"),
    teamDeadlineFeedback: $("#teamDeadlineFeedback"),
    resultInfo: $("#taskResultInfo"), tbody: $("#taskTableBody"),
    tableInfo: $("#taskTableInfo"), previous: $("#previousPage"),
    next: $("#nextPage"), pageLabel: $("#currentPageLabel"),
    pageNote: $(".page-note"),
    detailModal: $("#taskDetailModal"), detailTitle: $("#detailDrawerTitle"),
    detail: $("#taskDetailContent"),
    updateButton: $("#openUpdateProgress"), progressModal: $("#updateProgressModal"),
    progressTitle: $("#progressTaskTitle"), progressGroup: $("#progressTaskGroup"),
    form: $("#updateProgressForm"), status: $("#taskStatusInput"),
    addButton: $("#openAddTask"), editButton: $("#openEditTask"), deleteButton: $("#deleteTaskBtn"),
    formModal: $("#taskFormModal"), taskForm: $("#taskForm"), confirmModal: $("#confirmModal")
  };

  const state = {
    db: null, memberId: null, tasks: [], taskTypeOptions: [], filtered: [], memberNames: new Map(), memberEmails: new Map(),
    group: "", status: "all", overdueOnly: false, isTeamLeader: false,
    currentUser: null, currentUserId: null, membershipWorkspaceId: null,
    accountRole: "",
    workspaceMemberIds: new Set(), workspaceMentionUsers: new Map(), workspaceDepartments: new Map(),
    page: 1, selected: null, detailHistory: [], selectedDeadlineTaskIds: new Set(),
    deadlineWindowDays: 3, commentRequestId: 0, commentRows: [],
    replyParentId: null, selectedCommentMentions: [],
    events: [], assignableMembers: [], editingTask: null, formInitial: null, saving: false
  };

  const STATUS = {
    not_started: "Chưa bắt đầu",
    in_progress: "Đang thực hiện",
    pending_review: "Chờ duyệt",
    completed: "Đã hoàn thành",
    cancelled: "Đã hủy"
  };

  function client() {
    if (window.supabaseClient?.from) return window.supabaseClient;
    try { if (typeof supabase !== "undefined" && supabase?.from) return supabase; } catch (_) {}
    return null;
  }

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[c]);
  }

  function text(node, value) { if (node) node.textContent = value ?? "—"; }

  function syncResponsiveTableLabels(tbody) {
    const table = tbody?.closest("table");
    if (!table) return;

    const labels = [...table.querySelectorAll("thead th")].map(cell =>
      cell.textContent.trim() || cell.getAttribute("aria-label") || ""
    );
    [...tbody.rows].forEach(row => [...row.cells].forEach((cell, index) => {
      if (cell.colSpan > 1) return;
      cell.dataset.label = labels[index] || "";
      if (cell.classList.contains("col-actions") && !cell.querySelector("button")) {
        cell.dataset.mobileEmpty = "true";
      }
    }));
  }

  function dateTime(date, time) {
    if (!date) return "—";
    const d = new Date(`${date}T${time || "00:00:00"}`);
    return Number.isNaN(d.getTime()) ? esc(date) :
      new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
        day: "2-digit", month: "2-digit", year: "numeric",
        ...(time ? { hour: "2-digit", minute: "2-digit" } : {})
      }).format(d);
  }

  function deadline(task) {
    if (task.package_deadline_at) {
      const d = new Date(task.package_deadline_at);
      return Number.isNaN(d.getTime()) ? "—" :
        new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
          day: "2-digit", month: "2-digit", year: "numeric",
          hour: "2-digit", minute: "2-digit"
        }).format(d);
    }
    return dateTime(task.package_deadline_date, task.package_deadline_time);
  }

  function overdueDays(task, now = new Date()) {
    if (task.is_cancelled === true || taskStatus(task) === "completed") return 0;

    if (task.package_deadline_at) {
      const deadlineAt = new Date(task.package_deadline_at);
      if (Number.isNaN(deadlineAt.getTime()) || deadlineAt >= now) return 0;
      return Math.max(1, Math.ceil((now - deadlineAt) / 86400000));
    }

    const date = task.package_deadline_date;
    if (!date) return 0;
    const match = String(date).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return 0;
    const [, yearText, monthText, dayText] = match;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    const dueDate = new Date(Date.UTC(year, month - 1, day));
    if (dueDate.getUTCFullYear() !== year ||
        dueDate.getUTCMonth() !== month - 1 ||
        dueDate.getUTCDate() !== day) return 0;

    if (task.package_deadline_time) {
      const deadlineAt = new Date(`${date}T${task.package_deadline_time}`);
      if (Number.isNaN(deadlineAt.getTime()) || deadlineAt >= now) return 0;
      return Math.max(1, Math.ceil((now - deadlineAt) / 86400000));
    }

    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(0, Math.floor((today - dueDate.getTime()) / 86400000));
  }

  function onAir(task) {
    if (task.on_air_at) {
      const d = new Date(task.on_air_at);
      return Number.isNaN(d.getTime()) ? "—" :
        new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
          day: "2-digit", month: "2-digit", year: "numeric",
          hour: "2-digit", minute: "2-digit"
        }).format(d);
    }
    return dateTime(task.on_air_date, task.on_air_time);
  }

  function memberLabel(id) {
    return state.memberNames.get(String(id)) || id || "Chưa phân công";
  }

  function dependencyReferences(description = "") {
    const match = String(description).match(/Phụ thuộc:\s*([^.\n]*)/i);
    if (!match || !match[1].trim() || /^không$/i.test(match[1].trim())) return [];
    return match[1].split(/[;,|]/).map(value => value.trim()).filter(Boolean);
  }

  function normalizedTaskReference(value) {
    const reference = String(value).trim().toLocaleLowerCase("vi");
    const numbered = reference.match(/^([a-z_-]*)0*(\d+)$/i);
    return numbered ? `${numbered[1]}${Number(numbered[2])}` : reference;
  }

  function taskDependencies(task) {
    const byReference = new Map();
    state.tasks.filter(candidate => String(candidate.event_id) === String(task.event_id))
      .forEach(candidate => {
        const ordinal = String(candidate.submission_label || "").match(/^(\d+)\./)?.[1];
        [candidate.task_id, candidate.task_no,
          candidate.task_no != null ? `T${candidate.task_no}` : "",
          ordinal ? `T${ordinal}` : ""]
        .filter(Boolean)
        .forEach(reference => byReference.set(normalizedTaskReference(reference), candidate));
      });
    return dependencyReferences(task.description).map(reference => ({
      reference,
      task: byReference.get(normalizedTaskReference(reference)) || null
    }));
  }

  function normalizeFunctionGroup(value) {
    const normalized = String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
    const groups = {
      edit: "edit",
      editor: "edit",
      video_editor: "edit",
      design: "design",
      designer: "design",
      content: "content",
      content_writer: "content",
      content_creator: "content",
      tech: "tech",
      technician: "tech",
      technical: "tech",
      photo: "photo",
      photographer: "photo",
      photography: "photo"
    };
    return groups[normalized] || normalized;
  }

  function groupFilterButtons() {
    return dom.groupTabs ? [...dom.groupTabs.querySelectorAll(".group-filter")] : [];
  }

  function renderGroupFilterTabs() {
    if (!dom.groupTabs) return;

    const groups = new Map();
    const addGroup = value => {
      const label = formatFunctionGroup(value);
      const normalized = normalizeFunctionGroup(label);
      if (label && normalized && !groups.has(normalized)) {
        groups.set(normalized, label);
      }
    };

    state.workspaceDepartments.forEach(department => addGroup(department.name));
    state.tasks.forEach(task => task.assignments.forEach(assignment => addGroup(assignment.role)));

    if (state.group && !groups.has(normalizeFunctionGroup(state.group))) {
      state.group = "";
    }

    const createButton = (label, group, translationKey = "") => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "group-filter";
      button.dataset.group = group;

      const text = document.createElement("span");
      if (translationKey) text.dataset.i18n = translationKey;
      text.textContent = translationKey
        ? window.AppI18n?.t(translationKey, label) || label
        : label;
      button.appendChild(text);
      return button;
    };

    const buttons = [
      createButton("Tất cả nhóm", "", "tasks.filters.allGroups"),
      ...[...groups.values()]
        .sort((a, b) => a.localeCompare(b, window.AppI18n?.locale || "vi-VN"))
        .map(group => createButton(group, group))
    ];
    const selectedGroup = normalizeFunctionGroup(state.group);
    buttons.forEach(button => {
      button.classList.toggle(
        "active",
        normalizeFunctionGroup(button.dataset.group) === selectedGroup
      );
    });
    dom.groupTabs.replaceChildren(...buttons);
  }

  function formatFunctionGroup(value) {
    const normalized = normalizeFunctionGroup(value);
    const labels = {
      edit: "Edit",
      design: "Design",
      content: "Content",
      tech: "Tech",
      photo: "Photo"
    };
    return labels[normalized] || String(value || "").trim();
  }

  function publicationStatus(task) {
    const posted = task.post_done === true ? "Đã đăng" :
      task.post_done === false ? "Chưa đăng" : "";
    const page = task.posted_on_main_page === true ? "Trang chính" : "";
    return [posted, page, task.post_method].filter(Boolean).join(" · ") || "—";
  }

  function assignmentStatus(a) {
    if (a.is_done === true) return "completed";
    const value = String(a.assignment_state || "").toLowerCase().trim();
    if (["in_progress", "in progress", "doing", "processing"].includes(value)) return "in_progress";
    if (["pending_review", "pending review", "review", "waiting_review"].includes(value)) return "pending_review";
    if (["completed", "complete", "done"].includes(value)) return "completed";
    return "not_started";
  }

  function taskStatus(task) {
    const list = (task.assignments || []).filter(a => a.member_id);
    if (!list.length) return task.status || "not_started";
    if (list.every(a => assignmentStatus(a) === "completed")) return "completed";
    if (list.some(a => assignmentStatus(a) === "in_progress")) return "in_progress";
    if (list.some(a => assignmentStatus(a) === "pending_review")) return "pending_review";
    return "not_started";
  }

  function daysUntilDeadline(task, now = new Date(), windowDays = state.deadlineWindowDays) {
    if (task.is_cancelled === true || taskStatus(task) === "completed") return null;

    const timestamp = String(task.package_deadline_at || "");
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(timestamp)
      ? timestamp
      : String(task.package_deadline_date || "");
    if ((!timestamp || /^\d{4}-\d{2}-\d{2}$/.test(timestamp)) &&
        /^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {
      const [year, month, day] = dateOnly.split("-").map(Number);
      const dueDate = new Date(Date.UTC(year, month - 1, day));
      if (dueDate.getUTCFullYear() !== year ||
          dueDate.getUTCMonth() !== month - 1 ||
          dueDate.getUTCDate() !== day) return null;

      if (task.package_deadline_time) {
        const dueAt = new Date(`${dateOnly}T${task.package_deadline_time}`);
        if (Number.isNaN(dueAt.getTime()) || dueAt <= now) return null;
      }

      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      const daysUntil = Math.floor((dueDate.getTime() - today) / 86400000);
      return daysUntil >= 0 && daysUntil <= windowDays ? daysUntil : null;
    }

    const value = timestamp ||
      (task.package_deadline_date
        ? `${task.package_deadline_date}T${task.package_deadline_time || "00:00:00"}`
        : "");
    const dueAt = new Date(value);
    if (!value || Number.isNaN(dueAt.getTime()) || dueAt <= now) return null;

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dueDay = new Date(dueAt.getFullYear(), dueAt.getMonth(), dueAt.getDate());
    const daysUntil = Math.floor((dueDay.getTime() - today.getTime()) / 86400000);
    return daysUntil >= 0 && daysUntil <= windowDays ? daysUntil : null;
  }

  function renderTeamDeadlines() {
    if (!dom.teamDeadlineAlert) return;
    dom.teamDeadlineAlert.hidden = !state.isTeamLeader;
    if (!state.isTeamLeader) return;

    const upcoming = state.tasks
      .map(task => ({ task, daysUntil: daysUntilDeadline(task) }))
      .filter(item => item.daysUntil !== null)
      .sort((a, b) => a.daysUntil - b.daysUntil ||
        String(a.task.package_deadline_at || a.task.package_deadline_date || "")
          .localeCompare(String(b.task.package_deadline_at || b.task.package_deadline_date || "")));

    text(dom.teamDeadlineCount, upcoming.length);
    text(dom.teamDeadlineDaysLabel, state.deadlineWindowDays);
    const visibleTaskIds = new Set(upcoming.map(({ task }) => String(task.task_id)));
    state.selectedDeadlineTaskIds = new Set(
      [...state.selectedDeadlineTaskIds].filter(taskId => visibleTaskIds.has(taskId))
    );
    if (dom.selectAllTeamDeadlineTasks) {
      const selectedCount = upcoming.filter(({ task }) =>
        state.selectedDeadlineTaskIds.has(String(task.task_id))
      ).length;
      dom.selectAllTeamDeadlineTasks.checked = upcoming.length > 0 && selectedCount === upcoming.length;
      dom.selectAllTeamDeadlineTasks.indeterminate = selectedCount > 0 && selectedCount < upcoming.length;
      dom.selectAllTeamDeadlineTasks.disabled = upcoming.length === 0;
    }
    if (dom.remindSelectedTeamTasks) {
      dom.remindSelectedTeamTasks.disabled = state.selectedDeadlineTaskIds.size === 0;
    }
    if (!upcoming.length) {
      dom.teamDeadlineList.innerHTML =
        '<p class="team-deadline-empty">Chưa có công việc nhóm sắp đến hạn.</p>';
      return;
    }

    dom.teamDeadlineList.innerHTML = upcoming.map(({ task }) => {
      const groups = [...new Set(task.assignments.map(assignment => assignment.role).filter(Boolean))];
      const members = [...new Set(task.assignments
        .filter(assignment => assignment.member_id)
        .map(assignment => memberLabel(assignment.member_id)))];
      const taskId = String(task.task_id);
      return `<div class="team-deadline-item">
        <input type="checkbox" class="team-deadline-checkbox" data-select-deadline-task="${esc(taskId)}"
          aria-label="Chọn ${esc(task.task_title || task.submission_label || task.task_id)}"
          ${state.selectedDeadlineTaskIds.has(taskId) ? "checked" : ""}>
        <button type="button" class="team-deadline-task-button" data-team-deadline-task="${esc(taskId)}">
          <span class="team-deadline-task-info">
            <strong>${esc(task.task_title || task.submission_label || task.task_id)}</strong>
            <small>${esc(groups.join(", ") || "Chưa phân nhóm")} · ${esc(members.join(", ") || "Chưa phân công")}</small>
          </span>
          <span class="team-deadline-task-due">
            <strong>${esc(deadline(task))}</strong>
            <small>${esc(STATUS[taskStatus(task)])}</small>
          </span>
        </button>
      </div>`;
    }).join("");
  }

  function setDeadlineFeedback(message, isError = false) {
    if (!dom.teamDeadlineFeedback) return;
    dom.teamDeadlineFeedback.textContent = message;
    dom.teamDeadlineFeedback.hidden = !message;
    dom.teamDeadlineFeedback.classList.toggle("is-error", isError);
  }

  async function remindSelectedTasks() {
    const selectedIds = [...state.selectedDeadlineTaskIds];
    if (!state.isTeamLeader || !selectedIds.length) return;

    dom.remindSelectedTeamTasks.disabled = true;
    setDeadlineFeedback("Đang gửi nhắc nhở...");
    try {
      const selectedTasks = state.tasks.filter(task =>
        selectedIds.includes(String(task.task_id))
      );
      const authorName = state.memberNames.get(String(state.memberId)) ||
        state.currentUser?.user_metadata?.full_name ||
        state.currentUser?.email ||
        "Trưởng nhóm";
      const recipientsByTaskAndEmail = new Map();
      let missingEmailCount = 0;

      selectedTasks.forEach(task => {
        const title = task.task_title || task.submission_label || task.task_id;
        const memberIds = [...new Set(task.assignments
          .map(assignment => String(assignment.member_id || ""))
          .filter(Boolean))];
        memberIds.forEach(memberId => {
          const email = String(state.memberEmails.get(memberId) || "").trim();
          if (!email) {
            missingEmailCount++;
            return;
          }
          const key = `${task.task_id}:${email.toLowerCase()}`;
          if (recipientsByTaskAndEmail.has(key)) return;
          recipientsByTaskAndEmail.set(key, {
            email,
            name: state.memberNames.get(memberId) || email,
            author_name: authorName,
            task_title: title,
            content: `Trưởng nhóm ${authorName} nhắc bạn: công việc sắp đến hạn vào ${deadline(task)}.`,
            task_id: String(task.task_id)
          });
        });
      });

      const recipients = [...recipientsByTaskAndEmail.values()];
      if (!recipients.length) {
        if (missingEmailCount) {
          throw new Error("Các thành viên được giao chưa có email trong hồ sơ.");
        }
        throw new Error("Các task đã chọn chưa có thành viên được phân công.");
      }

      const reminderId = window.crypto?.randomUUID?.() ||
        `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const { data, error } = await state.db.functions.invoke("send-comment-notification", {
        body: { recipients, reminder_id: reminderId }
      });
      if (error) {
        let message = error.message || "Không thể gọi dịch vụ gửi nhắc.";
        if (error.context instanceof Response) {
          const response = await error.context.clone().json().catch(() => null);
          if (typeof response?.error === "string") message = response.error;
        }
        throw new Error(message);
      }

      const sentCount = Number(data?.sent_count);
      const failedCount = Number(data?.failed_count || 0);
      const notificationCount = Number(data?.notification_count);
      const notificationFailedCount = Number(data?.notification_failed_count || 0);
      if (!Number.isSafeInteger(sentCount) || sentCount < 0 ||
          !Number.isSafeInteger(failedCount) || failedCount < 0 ||
          !Number.isSafeInteger(notificationCount) || notificationCount < 0 ||
          !Number.isSafeInteger(notificationFailedCount) || notificationFailedCount < 0) {
        throw new Error("Dịch vụ gửi nhắc trả về kết quả không hợp lệ.");
      }
      if (sentCount === 0 && notificationCount === 0 &&
          failedCount === 0 && notificationFailedCount === 0) {
        throw new Error("Dịch vụ không xác nhận email hoặc thông báo nào đã được gửi.");
      }

      if (sentCount > 0 || notificationCount > 0) {
        state.selectedDeadlineTaskIds.clear();
        renderTeamDeadlines();
      }
      const emailMessage = failedCount
        ? `email: ${sentCount}/${recipients.length} đã gửi, ${failedCount} thất bại`
        : `${sentCount} email đã gửi`;
      const notificationMessage = notificationFailedCount
        ? `thông báo trong ứng dụng: ${notificationCount} đã tạo, ${notificationFailedCount} thất bại`
        : `${notificationCount} thông báo trong ứng dụng đã tạo`;
      const skippedMessage = missingEmailCount
        ? ` Bỏ qua ${missingEmailCount} thành viên chưa có email.`
        : "";
      setDeadlineFeedback(
        `Nhắc task hoàn tất — ${emailMessage}; ${notificationMessage}.${skippedMessage}`,
        failedCount > 0 || notificationFailedCount > 0
      );
    } catch (error) {
      console.error("[task-list] Không thể gửi nhắc task:", error);
      setDeadlineFeedback("Không thể gửi lời nhắc. Vui lòng thử lại.", true);
    } finally {
      if (dom.remindSelectedTeamTasks) {
        dom.remindSelectedTeamTasks.disabled = state.selectedDeadlineTaskIds.size === 0;
      }
    }
  }

  function statusHTML(status, label) {
    const isKnownStatus = Object.prototype.hasOwnProperty.call(STATUS, status);
    const safeStatus = isKnownStatus
      ? status
      : "not_started";
    const safeLabel = label ?? (isKnownStatus ? STATUS[status] : STATUS.not_started);
    return `<span class="status-chip status-${safeStatus}">${esc(safeLabel)}</span>`;
  }

  function safeProductUrl(value) {
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch {
      return "";
    }
  }

  function showMessage(message) {
    if (dom.tbody) dom.tbody.innerHTML =
      `<tr><td colspan="6" class="table-message">${esc(message)}</td></tr>`;
  }

  async function loadData() {
    showMessage("Đang tải danh sách công việc...");
    const workspaceMembersQuery = state.membershipWorkspaceId
      ? state.db.from("team_members").select("member_id, user_id, account_role")
        .eq("workspace_id", state.membershipWorkspaceId)
      : Promise.resolve({ data: [], error: null });
    const [tasksResult, assignmentsResult, membersResult, eventsResult, workspaceMembersResult] = await Promise.all([
      state.db.from("tasks").select(`
        task_id, task_no, event_id, task_title, task_type, submission_label, status,
        description, on_air_date, on_air_time, on_air_at,
        package_deadline_date, package_deadline_time, package_deadline_at,
        posted_on_main_page, post_method, is_cancelled, post_done
      `),
      state.db.from("task_assignments").select("task_id, role, assignment_state, member_id, backup_member_id, is_done"),
      state.db.from("members").select("member_id, member_label, email, member_roles(role)"),
      state.db.from("events").select("event_id, event_label, is_completed, workspace_id"),
      workspaceMembersQuery
    ]);

    if (tasksResult.error) throw tasksResult.error;
    state.taskTypeOptions = [...new Set((tasksResult.data || [])
      .map(task => String(task.task_type || "").trim())
      .filter(Boolean))];
    if (assignmentsResult.error) {
      const assignmentsFallback = await state.db
        .from("task_assignments")
        .select("task_id, role, assignment_state, member_id, is_done");
      if (assignmentsFallback.error) throw assignmentsFallback.error;
      assignmentsResult.data = assignmentsFallback.data;
    }
    if (membersResult.error) throw membersResult.error;
    if (eventsResult.error) throw eventsResult.error;
    if (workspaceMembersResult.error) throw workspaceMembersResult.error;
    const eventsById = new Map((eventsResult.data || []).map(event =>
      [String(event.event_id), event]
    ));
    const activeEventIds = new Set((eventsResult.data || [])
      .filter(event => event.is_completed !== true)
      .map(event => String(event.event_id)));
    const activeEventTasks = (tasksResult.data || []).filter(task =>
      task.event_id != null && activeEventIds.has(String(task.event_id))
    );
    const activeTaskIds = activeEventTasks.map(task => task.task_id);
    const attachmentsResult = activeTaskIds.length
      ? await state.db.from("task_attachments").select(
        "attachment_id, task_id, file_name, file_url, file_type, file_size, uploaded_by, created_at"
      ).in("task_id", activeTaskIds).order("created_at", { ascending: false })
      : { data: [], error: null };
    if (attachmentsResult.error) throw attachmentsResult.error;

    state.memberNames = new Map((membersResult.data || []).map(member =>
      [String(member.member_id), member.member_label || member.member_id]
    ));
    state.memberEmails = new Map((membersResult.data || []).map(member =>
      [String(member.member_id), member.email || ""]
    ));
    state.workspaceMemberIds = new Set((workspaceMembersResult.data || [])
      .filter(member => member.member_id != null)
      .map(member => String(member.member_id)));
    state.workspaceMentionUsers = new Map((workspaceMembersResult.data || [])
      .filter(member => member.member_id != null && member.user_id != null)
      .map(member => [String(member.member_id), {
        id: member.user_id,
        role: member.account_role || "member"
      }]));
    state.events = (eventsResult.data || []).filter(event =>
      event.is_completed !== true &&
      (!state.membershipWorkspaceId || String(event.workspace_id) === String(state.membershipWorkspaceId))
    );
    state.assignableMembers = (membersResult.data || [])
      .filter(member => state.workspaceMemberIds.has(String(member.member_id)))
      .map(member => ({
        id: String(member.member_id),
        label: member.member_label || String(member.member_id),
        role: (Array.isArray(member.member_roles) && member.member_roles[0]?.role) || "general"
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "vi"));
    state.workspaceDepartments = new Map();
    (membersResult.data || []).forEach(member => {
      const memberId = String(member.member_id || "");
      if (!state.workspaceMemberIds.has(memberId)) return;
      const roles = Array.isArray(member.member_roles) ? member.member_roles : [];
      roles.forEach(memberRole => {
        const department = formatFunctionGroup(memberRole.role);
        if (!department) return;
        const key = department.toLocaleLowerCase("vi");
        const currentDepartment = state.workspaceDepartments.get(key) || {
          name: department,
          memberIds: new Set()
        };
        currentDepartment.memberIds.add(memberId);
        state.workspaceDepartments.set(key, currentDepartment);
      });
    });

    const byTask = new Map();
    (assignmentsResult.data || []).forEach(a => {
      if (!byTask.has(a.task_id)) byTask.set(a.task_id, []);
      byTask.get(a.task_id).push(a);
    });
    const attachmentsByTask = new Map();
    (attachmentsResult.data || []).forEach(attachment => {
      if (!attachmentsByTask.has(attachment.task_id)) attachmentsByTask.set(attachment.task_id, []);
      attachmentsByTask.get(attachment.task_id).push(attachment);
    });

    state.tasks = activeEventTasks.map(task => ({
      ...task,
      workspace_id: eventsById.get(String(task.event_id))?.workspace_id,
      event_label: eventsById.get(String(task.event_id))?.event_label || "",
      assignments: byTask.get(task.task_id) || [],
      attachments: attachmentsByTask.get(task.task_id) || []
    }));
    renderGroupFilterTabs();
    applyFilters();

    const params = new URLSearchParams(window.location.search);
    const taskId = params.get("taskId");
    const shouldScrollToTask = params.get("scrollToTask") === "1";
    if (taskId) {
      const task = state.tasks.find(item => String(item.task_id) === taskId);
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.delete("taskId");
      currentUrl.searchParams.delete("scrollToTask");
      window.history.replaceState(null, "", currentUrl.href);

      if (task && shouldScrollToTask) {
        if (!scrollToTaskRow(task.task_id)) {
          toast("Không tìm thấy công việc trong danh sách đang hiển thị.", "error");
        }
      } else if (task) openDetail(task.task_id);
      else toast("Không tìm thấy công việc hoặc công việc không còn thuộc sự kiện đang hoạt động.", "error");
    }
  }

  function scrollToTaskRow(taskId) {
    let taskIndex = state.filtered.findIndex(task => String(task.task_id) === String(taskId));
    if (taskIndex === -1) {
      if (dom.search) dom.search.value = "";
      if (dom.groupFilter) dom.groupFilter.value = "";
      state.group = "";
      state.status = "all";
      state.overdueOnly = false;
      groupFilterButtons().forEach(button => button.classList.toggle("active", !button.dataset.group));
      syncFilterControls();
      applyFilters();
      taskIndex = state.filtered.findIndex(task => String(task.task_id) === String(taskId));
    }
    if (taskIndex === -1) return false;

    state.page = Math.floor(taskIndex / PAGE_SIZE) + 1;
    render();
    const row = [...dom.tbody.querySelectorAll("[data-task-id]")]
      .find(item => String(item.dataset.taskId) === String(taskId));
    if (!row) return false;

    row.classList.add("task-row-notification-target");
    const pageTop = window.scrollY + row.getBoundingClientRect().top - 24;
    window.scrollTo({ top: Math.max(0, pageTop), behavior: "smooth" });
    window.setTimeout(() => row.classList.remove("task-row-notification-target"), 4000);
    window.setTimeout(() => openDetail(taskId), 500);
    return true;
  }

  function applyFilters() {
    const query = dom.search?.value.trim().toLocaleLowerCase("vi") || "";
    const role = dom.groupFilter?.value || "";

    state.filtered = state.tasks.filter(task => {
      const roles = task.assignments.map(a => a.role);
      const status = taskStatus(task);
      const haystack = [
        task.task_id, task.task_no, task.task_title, task.submission_label,
        task.description, task.task_type, ...roles
      ].join(" ").toLocaleLowerCase("vi");

      return task.is_cancelled !== true &&
        (!query || haystack.includes(query)) &&
        (!state.group || roles.some(r =>
          normalizeFunctionGroup(r) === normalizeFunctionGroup(state.group)
        )) &&
        (!role || roles.some(r =>
          normalizeFunctionGroup(r) === normalizeFunctionGroup(role)
        )) &&
        (state.status === "all" || status === state.status) &&
        (!state.overdueOnly || overdueDays(task) > 0);
    });

    const sort = dom.sort?.value || "deadline_asc";
    state.filtered.sort((a, b) => {
      if (sort === "deadline_asc" || sort === "deadline_desc") {
        const av = a.package_deadline_at || a.package_deadline_date || "9999-12-31";
        const bv = b.package_deadline_at || b.package_deadline_date || "9999-12-31";
        return sort === "deadline_asc" ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      const av = a.on_air_at || a.on_air_date || "";
      const bv = b.on_air_at || b.on_air_date || "";
      return bv.localeCompare(av);
    });

    state.page = 1;
    render();
  }

  function render() {
    renderTeamDeadlines();
    const counts = { total: state.tasks.length, not_started: 0, in_progress: 0, completed: 0, overdue: 0 };
    state.tasks.forEach(task => {
      const s = taskStatus(task);
      if (s === "not_started") counts.not_started++;
      if (s === "in_progress" || s === "pending_review") counts.in_progress++;
      if (s === "completed") counts.completed++;
      if (overdueDays(task) > 0) counts.overdue++;
    });

    text(dom.total, counts.total);
    text(dom.notStarted, counts.not_started);
    text(dom.inProgress, counts.in_progress);
    text(dom.completed, counts.completed);
    text(dom.overdue, counts.overdue);
    text(dom.overdueTabCount, counts.overdue);
    syncFilterControls();
    text(dom.resultInfo, `${state.filtered.length} công việc`);

    const start = (state.page - 1) * PAGE_SIZE;
    const rows = state.filtered.slice(start, start + PAGE_SIZE);

    if (!state.tasks.length) {
      showMessage(state.isTeamLeader
        ? "Chưa có công việc. Bấm “Thêm công việc” để bắt đầu."
        : "Chưa có công việc nào.");
    } else if (!rows.length) {
      showMessage("Không có công việc phù hợp.");
    }
    else {
      dom.tbody.innerHTML = rows.map(task => {
        const roles = [...new Set(task.assignments.map(a => a.role).filter(Boolean))];
        const members = [...new Set(task.assignments.map(a => a.member_id).filter(Boolean))];
        const lateBy = overdueDays(task);
        const meta = [task.event_label, task.task_type].filter(Boolean).join(" · ");
        const actions = state.isTeamLeader ? `<span class="row-actions">
              <button type="button" class="row-action" data-edit-task="${esc(task.task_id)}" aria-label="Sửa công việc" title="Sửa"><i data-lucide="pencil"></i></button>
              <button type="button" class="row-action row-action-danger" data-delete-task="${esc(task.task_id)}" aria-label="Xóa công việc" title="Xóa"><i data-lucide="trash-2"></i></button></span>` : "";
        return `
          <tr class="task-row${lateBy ? " task-row-overdue" : ""}" data-task-id="${esc(task.task_id)}" tabindex="0">
            <td class="task-name-cell"><span class="task-name-value">${esc(task.task_title || task.submission_label || task.task_id)}${meta ? `<small class="task-row-meta">${esc(meta)}</small>` : ""}</span></td>
            <td><span class="task-groups">${roles.length ? roles.map(r => `<span class="group-chip">${esc(r)}</span>`).join("") : "—"}</span></td>
            <td>${members.length ? members.map(id => esc(memberLabel(id))).join(", ") : '<span class="muted">Chưa phân công</span>'}</td>
            <td><span class="deadline-cell"><span>${esc(deadline(task))}</span>${lateBy ? `<span class="overdue-badge">Trễ ${lateBy} ngày</span>` : ""}</span></td>
            <td>${task.is_cancelled === true ? '<span class="status-chip status-cancelled">Đã hủy</span>' : statusHTML(taskStatus(task))}</td>
            <td class="col-actions">${actions}</td>
          </tr>`;
      }).join("");
    }

    syncResponsiveTableLabels(dom.tbody);

    const pages = Math.max(1, Math.ceil(state.filtered.length / PAGE_SIZE));
    text(dom.tableInfo, `${state.filtered.length ? start + 1 : 0}–${Math.min(start + PAGE_SIZE, state.filtered.length)} / ${state.filtered.length}`);
    text(dom.pageLabel, `${state.page} / ${pages}`);
    if (dom.previous) dom.previous.disabled = state.page <= 1;
    if (dom.next) dom.next.disabled = state.page >= pages;
    if (window.lucide) window.lucide.createIcons();
  }

  function openModal(modal) {
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add("modal-open");
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.hidden = true;
    if (modal.id === "confirmModal" && confirmResolver) {
      const resolve = confirmResolver;
      confirmResolver = null;
      resolve(false);
    }
    if (![dom.detailModal, dom.progressModal, dom.formModal, dom.confirmModal].some(m => m && !m.hidden)) {
      document.body.classList.remove("modal-open");
    }
  }

  function canViewTaskComments(task) {
    return Boolean(
      state.currentUserId &&
      state.membershipWorkspaceId &&
      task?.workspace_id &&
      String(state.membershipWorkspaceId) === String(task.workspace_id)
    );
  }

  function canCommentOnTask(task) {
    if (!canViewTaskComments(task)) return false;
    if (state.isTeamLeader) return true;
    if (!state.memberId) return false;

    const memberId = String(state.memberId);
    return (task.assignments || []).some(assignment => {
      const department = formatFunctionGroup(assignment.role).toLocaleLowerCase("vi");
      return state.workspaceDepartments.get(department)?.memberIds.has(memberId) === true;
    });
  }

  function canDeleteTaskComment(comment, task) {
    return Boolean(comment && !comment.is_deleted && (
      String(comment.user_id) === String(state.currentUserId) ||
      (state.isTeamLeader && canViewTaskComments(task))
    ));
  }

  function getTaskCommentMentionCandidates() {
    const workspaceMemberIds = [...state.workspaceMemberIds];
    const candidates = workspaceMemberIds.length
      ? [{
        key: "all",
        token: "all",
        category: "all",
        description: `Tất cả thành viên · ${workspaceMemberIds.length}`,
        memberIds: workspaceMemberIds
      }]
      : [];

    state.workspaceDepartments.forEach((department, key) => {
      candidates.push({
        key: `department:${key}`,
        token: department.name,
        category: "department",
        description: `Ban ${department.name} · ${department.memberIds.size}`,
        memberIds: [...department.memberIds]
      });
    });

    workspaceMemberIds.forEach(memberId => {
      if (String(memberId) === String(state.memberId)) return;
      candidates.push({
        key: `member:${memberId}`,
        token: memberLabel(memberId),
        category: "member",
        description: "Thành viên",
        memberIds: [memberId]
      });
    });
    return candidates;
  }

  function renderTaskCommentText(comment) {
    const content = String(comment.content || "");
    const names = [...new Set((Array.isArray(comment.mentions) ? comment.mentions : [])
      .map(mention => String(mention?.tag || mention?.name || "")
        .replace(/^@/, "").trim())
      .filter(Boolean))]
      .sort((a, b) => b.length - a.length);
    if (!names.length) return esc(content);

    const mentionPattern = new RegExp(
      `@(${names.map(name => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?=$|[\\s.,!?;:])`,
      "giu"
    );
    let rendered = "";
    let lastIndex = 0;
    let match;
    while ((match = mentionPattern.exec(content))) {
      rendered += esc(content.slice(lastIndex, match.index));
      rendered += `<span class="comment-mention">@${esc(match[1])}</span>`;
      lastIndex = mentionPattern.lastIndex;
    }
    return rendered + esc(content.slice(lastIndex));
  }

  function updateTaskCommentMentionSuggestions(input) {
    const composer = input.closest(".comment-composer");
    const suggestions = composer?.querySelector(".comment-mention-suggestions");
    if (!suggestions) return;

    const cursor = input.selectionStart ?? input.value.length;
    const textBeforeCursor = input.value.slice(0, cursor);
    const match = /(^|\s)@([^\s@]*)$/u.exec(textBeforeCursor);
    if (!match) {
      suggestions.hidden = true;
      return;
    }

    const query = match[2].toLocaleLowerCase("vi");
    const candidates = getTaskCommentMentionCandidates().filter(candidate =>
      candidate.token.toLocaleLowerCase("vi").includes(query) ||
      candidate.description.toLocaleLowerCase("vi").includes(query));
    const queryStart = cursor - match[0].length + match[1].length;
    const groups = [
      { category: "all", label: "All" },
      { category: "department", label: "Ban" },
      { category: "member", label: "Thành viên" }
    ];
    suggestions.innerHTML = groups.map(group => {
      const groupCandidates = candidates
        .filter(candidate => candidate.category === group.category)
        .sort((a, b) => a.token.localeCompare(b.token, "vi", { sensitivity: "base" }));
      if (!groupCandidates.length) return "";
      return `
        <div class="comment-mention-group" role="group" aria-label="${group.label}">
          <div class="comment-mention-group-label">${group.label}</div>
          ${groupCandidates.map(candidate => `
            <button type="button" class="comment-mention-suggestion" role="option"
              data-mention-candidate="${esc(candidate.key)}"
              data-query-start="${queryStart}" data-query-end="${cursor}">
              <strong>@${esc(candidate.token)}</strong>
              <small>${esc(candidate.description)}</small>
            </button>
          `).join("")}
        </div>
      `;
    }).join("");
    suggestions.hidden = candidates.length === 0;
  }

  function insertTaskCommentMention(suggestion) {
    const composer = suggestion.closest(".comment-composer");
    const input = composer?.querySelector("#taskCommentInput");
    const suggestions = composer?.querySelector(".comment-mention-suggestions");
    const candidate = getTaskCommentMentionCandidates()
      .find(item => item.key === suggestion.dataset.mentionCandidate);
    if (!input || !suggestions || !candidate) return;

    const start = Number(suggestion.dataset.queryStart);
    const end = Number(suggestion.dataset.queryEnd);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
      start < 0 || end < start || end > input.value.length ||
      !/^@[^\s@]*$/u.test(input.value.slice(start, end))) return;
    const token = `@${candidate.token}`;
    const insertion = `${token} `;
    input.value = `${input.value.slice(0, start)}${insertion}${input.value.slice(end)}`;
    const nextCursor = start + insertion.length;
    input.setSelectionRange(nextCursor, nextCursor);
    input.focus();

    state.selectedCommentMentions = state.selectedCommentMentions
      .filter(mention => input.value.includes(mention.token));
    if (!state.selectedCommentMentions.some(mention =>
      mention.key === candidate.key && mention.token === token)) {
      state.selectedCommentMentions.push({
        key: candidate.key,
        label: candidate.token,
        category: candidate.category,
        memberIds: candidate.memberIds,
        token
      });
    }
    suggestions.hidden = true;
  }

  function commentStatus(message, isError = false) {
    const status = dom.detail?.querySelector("#taskCommentStatus");
    if (!status) return;
    status.textContent = message;
    status.hidden = !message;
    status.classList.toggle("is-error", isError);
  }

  function renderTaskComments(comments) {
    const list = dom.detail?.querySelector("#taskCommentList");
    const count = dom.detail?.querySelector("#taskCommentCount");
    if (!list) return;

    const visibleComments = comments || [];
    state.commentRows = visibleComments;
    if (count) text(count, `${visibleComments.filter(comment => !comment.is_deleted).length}`);
    if (!visibleComments.length) {
      list.innerHTML = '<p class="comment-empty">Chưa có bình luận nào.</p>';
      return;
    }

    const commentsById = new Map(visibleComments.map(comment =>
      [String(comment.comment_id), comment]
    ));
    const repliesByParent = new Map();
    visibleComments.forEach(comment => {
      if (!comment.parent_id || !commentsById.has(String(comment.parent_id))) return;
      const parentId = String(comment.parent_id);
      const replies = repliesByParent.get(parentId) || [];
      replies.push(comment);
      repliesByParent.set(parentId, replies);
    });

    function renderComment(comment) {
      const authorName = comment.author_name || "Thành viên";
      const initials = authorName.trim().slice(0, 1).toLocaleUpperCase("vi") || "T";
      const createdAt = new Date(comment.created_at);
      const timestamp = Number.isNaN(createdAt.getTime())
        ? ""
        : new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
          dateStyle: "medium", timeStyle: "short"
        }).format(createdAt);
      const canDelete = canDeleteTaskComment(comment, state.selected);
      const canReply = canCommentOnTask(state.selected);
      const replies = repliesByParent.get(String(comment.comment_id)) || [];
      return `
        <article class="comment-item${comment.is_deleted ? " is-deleted" : ""}">
          <span class="comment-avatar" aria-hidden="true">${esc(initials)}</span>
          <div class="comment-main">
            <div class="comment-heading">
              <strong>${esc(authorName)}</strong>
              <span class="comment-actions">
                <time datetime="${esc(comment.created_at || "")}">${esc(timestamp)}</time>
                ${!comment.is_deleted && canReply ? `
                  <button type="button" class="comment-action-button comment-reply-button"
                    data-reply-to-comment="${esc(comment.comment_id)}"
                    aria-label="Trả lời bình luận">
                    <i data-lucide="reply"></i><span>Trả lời</span>
                  </button>` : ""}
                ${canDelete ? `
                  <button type="button" class="comment-delete-button"
                    data-delete-task-comment="${esc(comment.comment_id)}"
                    aria-label="Xóa bình luận" title="Xóa bình luận">
                    <i data-lucide="trash-2"></i>
                  </button>` : ""}
              </span>
            </div>
            <p>${comment.is_deleted ? "Bình luận đã bị xóa." : renderTaskCommentText(comment)}</p>
            ${replies.length
              ? `<div class="comment-replies">${replies.map(renderComment).join("")}</div>`
              : ""}
          </div>
        </article>`;
    }

    const rootComments = visibleComments.filter(comment =>
      !comment.parent_id || !commentsById.has(String(comment.parent_id))
    );
    list.innerHTML = rootComments.map(renderComment).join("");
    if (window.lucide) window.lucide.createIcons();
  }

  async function loadTaskComments(task) {
    const requestId = ++state.commentRequestId;
    if (!canViewTaskComments(task)) return;

    const list = dom.detail?.querySelector("#taskCommentList");
    if (list) list.innerHTML = '<p class="comment-empty">Đang tải bình luận...</p>';
    commentStatus("");

    const { data, error } = await state.db.from("task_comments")
      .select("comment_id, parent_id, user_id, author_name, author_role, content, mentions, is_deleted, created_at")
      .eq("task_id", task.task_id)
      .eq("workspace_id", task.workspace_id)
      .order("created_at", { ascending: true });

    if (requestId !== state.commentRequestId || state.selected !== task) return;
    if (error) {
      console.error("[task-list] Không thể tải bình luận:", error);
      commentStatus("Không thể tải bình luận. Vui lòng thử lại.", true);
      return;
    }

    renderTaskComments(data || []);
    const count = dom.detail?.querySelector("#taskCommentCount");
    if (count) text(count, `${(data || []).filter(comment => !comment.is_deleted).length}`);
  }

  async function submitTaskComment(event) {
    event.preventDefault();
    const task = state.selected;
    if (!canCommentOnTask(task)) {
      commentStatus(canViewTaskComments(task)
        ? "Bạn chỉ có thể bình luận công việc thuộc ban của mình."
        : "Bạn không có quyền bình luận trong workspace này.", true);
      return;
    }

    const form = event.target;
    const input = form.querySelector("#taskCommentInput");
    const submitButton = form.querySelector("button[type='submit']");
    const content = input?.value.trim();
    if (!content) return;

    submitButton.disabled = true;
    commentStatus("Đang gửi bình luận...");
    const mentions = [...new Map(state.selectedCommentMentions
      .filter(mention => content.includes(mention.token))
      .flatMap(mention => mention.category === "all"
        ? [[`all:${mention.token}`, { type: "all", tag: mention.label }]]
        : mention.memberIds.flatMap(memberId => {
          const recipient = state.workspaceMentionUsers.get(String(memberId));
          if (!recipient) return [];
          const entry = {
            type: "user",
            id: recipient.id,
            name: state.memberNames.get(String(memberId)) || mention.label,
            email: state.memberEmails.get(String(memberId)) || "",
            role: recipient.role,
            tag: mention.label
          };
          return [[`${recipient.id}:${mention.token.toLocaleLowerCase("vi")}`, entry]];
        }))).values()];
    const { error } = await state.db.rpc("aecpt_create_comment", {
      p_task_id: task.task_id,
      p_parent_id: state.replyParentId,
      p_content: content,
      p_mentions: mentions
    });

    if (error) {
      console.error("[task-list] Không thể gửi bình luận:", error);
      commentStatus("Không thể gửi bình luận. Vui lòng thử lại.", true);
      submitButton.disabled = false;
      return;
    }

    input.value = "";
    state.selectedCommentMentions = [];
    const suggestions = form.closest(".comment-composer")
      ?.querySelector(".comment-mention-suggestions");
    if (suggestions) suggestions.hidden = true;
    cancelTaskCommentReply();
    await loadTaskComments(task);
    if (state.selected === task) submitButton.disabled = false;
  }

  function startTaskCommentReply(commentId) {
    if (!canCommentOnTask(state.selected)) return;
    const comment = state.commentRows.find(row =>
      String(row.comment_id) === String(commentId)
    );
    if (!comment || comment.is_deleted) return;

    state.replyParentId = comment.comment_id;
    const target = dom.detail?.querySelector("#taskCommentReplyTarget");
    const input = dom.detail?.querySelector("#taskCommentInput");
    if (!target || !input) return;
    target.querySelector("span").textContent = `Đang trả lời ${comment.author_name || "Thành viên"}`;
    target.hidden = false;
    input.placeholder = `Trả lời ${comment.author_name || "thành viên"}...`;
    input.focus();
  }

  function cancelTaskCommentReply() {
    state.replyParentId = null;
    const target = dom.detail?.querySelector("#taskCommentReplyTarget");
    const input = dom.detail?.querySelector("#taskCommentInput");
    if (target) {
      target.hidden = true;
      target.querySelector("span").textContent = "";
    }
    if (input) input.placeholder = "Viết bình luận...";
  }

  async function deleteTaskComment(commentId) {
    const task = state.selected;
    const comment = state.commentRows.find(row =>
      String(row.comment_id) === String(commentId)
    );
    if (!task || !canDeleteTaskComment(comment, task)) return;
    if (!await window.AppFeedback.confirm({
      title: "Xóa bình luận?",
      message: "Bình luận này sẽ bị xóa khỏi công việc.",
      confirmText: "Xóa bình luận",
      tone: "danger"
    })) return;

    let deleteQuery = state.db.from("task_comments")
      .delete()
      .eq("comment_id", commentId)
      .eq("task_id", task.task_id)
      .eq("workspace_id", task.workspace_id);
    if (!state.isTeamLeader) {
      deleteQuery = deleteQuery.eq("user_id", state.currentUserId);
    }

    const { data, error } = await deleteQuery.select("comment_id");

    if (error) {
      console.error("[task-list] Không thể xóa bình luận:", error);
      commentStatus("Không thể xóa bình luận. Vui lòng thử lại.", true);
      return;
    }
    if (!data?.length) {
      commentStatus("Không thể xóa bình luận này. Kiểm tra quyền truy cập.", true);
      return;
    }

    await loadTaskComments(task);
    if (state.selected === task) commentStatus("Đã xóa bình luận.");
  }

  function renderDetail(task) {
    state.replyParentId = null;
    state.selectedCommentMentions = [];
    const assignments = task.assignments || [];
    const dependencies = taskDependencies(task);
    const dependenciesHTML = dependencies.length
      ? `<ul class="dependency-list">${dependencies.map(dependency => {
        const prerequisite = dependency.task;
        const prerequisiteStatus = prerequisite ? taskStatus(prerequisite) : "";
        const status = prerequisite?.is_cancelled ? "cancelled" : prerequisiteStatus;
        const statusLabelText = prerequisite?.is_cancelled
          ? "Đã hủy"
          : STATUS[prerequisiteStatus];
        return `<li class="dependency-item">
          <button type="button" class="dependency-task" data-open-dependency="${esc(prerequisite?.task_id || "")}" ${prerequisite ? "" : "disabled"}>
            <strong>${esc(prerequisite?.task_title || prerequisite?.submission_label || dependency.reference)}</strong>
            <small>${esc(prerequisite?.task_id || "Không tìm thấy công việc")}</small>
            <span class="dependency-open-label">Xem chi tiết</span>
          </button>
          ${prerequisite
            ? statusHTML(status, statusLabelText)
            : '<span class="status-chip status-cancelled">Không tìm thấy</span>'}
        </li>`;
      }).join("")}</ul>`
      : '<p class="attachment-empty">Không có.</p>';
    const assignmentsHTML = assignments.length
      ? `<ul class="assignee-contact-list">${assignments.map(assignment => {
        const email = state.memberEmails.get(String(assignment.member_id));
        const status = assignmentStatus(assignment);
        const contact = email
          ? `<a href="mailto:${esc(email)}">${esc(email)}</a>`
          : '<span class="contact-unavailable">Chưa có email</span>';
        return `<li class="assignee-contact">
          <span class="assignee-contact-info">
            <strong>${esc(memberLabel(assignment.member_id))}</strong>
            <small>${esc(assignment.role || "Thành viên")}</small>
          </span>
          ${statusHTML(status)}
          ${contact}
        </li>`;
      }).join("")}</ul>`
      : '<p class="attachment-empty">Chưa phân công.</p>';
    const backupMembers = [...new Map(assignments
      .filter(assignment => assignment.backup_member_id)
      .map(assignment => {
        const memberId = String(assignment.backup_member_id);
        return [memberId, {
          label: memberLabel(memberId),
          email: String(state.memberEmails.get(memberId) || "").trim()
        }];
      })).values()];
    const backupMembersHTML = backupMembers.length
      ? `<div class="backup-member-list">${backupMembers.map(member =>
          `<div class="backup-member-chip">
            <strong>${esc(member.label)}</strong>
            ${member.email
              ? `<a href="mailto:${esc(member.email)}">${esc(member.email)}</a>`
              : '<small>Chưa có email</small>'}
          </div>`
        ).join("")}</div>`
      : '<p class="attachment-empty">Chưa chọn thành viên dự phòng.</p>';
    const products = renderTaskProducts(task.attachments);
    text(dom.detailTitle, "Chi tiết công việc");

    dom.detail.innerHTML = `
      <button type="button" class="detail-back-button" data-back-task ${state.detailHistory.length ? "" : "hidden"}>
        <i data-lucide="arrow-left"></i><span>Quay lại công việc trước</span>
      </button>
      <section class="detail-section">
        <h2 class="detail-task-title">${esc(task.task_title || task.submission_label || task.task_id)}</h2>
        <div class="task-status-priority">${statusHTML(taskStatus(task))}${overdueDays(task) ? `<span class="overdue-badge detail-overdue-badge">Trễ hạn · ${overdueDays(task)} ngày</span>` : ""}</div>
      </section>
      <div class="task-meta-grid">
        <div class="meta-item"><span>Mã</span><strong>${esc(task.task_id)}</strong></div>
        <div class="meta-item"><span>Sự kiện</span><strong>${esc(task.event_label || "—")}</strong></div>
        <div class="meta-item"><span>Loại</span><strong>${esc(task.task_type || "—")}</strong></div>
        <div class="meta-item"><span>Deadline</span><strong>${esc(deadline(task))}</strong></div>
        <div class="meta-item"><span>Lên sóng</span><strong>${esc(onAir(task))}</strong></div>
        <div class="meta-item"><span>Đăng bài</span><strong>${esc(publicationStatus(task))}</strong></div>
      </div>
      <section class="detail-section">
        <h3>Mô tả</h3>
        <p class="detail-description">${esc(task.description || "Chưa có mô tả.")}</p>
      </section>
      ${dependencies.length ? `<section class="detail-section">
        <h3>Cần hoàn thành trước</h3>
        ${dependenciesHTML}
      </section>` : ""}
      <section class="detail-section">
        <h3>Người thực hiện</h3>
        ${assignmentsHTML}
      </section>
      <section class="detail-section">
        <h3>Người dự phòng</h3>
        ${backupMembersHTML}
      </section>
      <section class="detail-section">
        <h3>Sản phẩm</h3>
        <div id="taskProductList">${products}</div>
      </section>
      ${canViewTaskComments(task) ? `
        <section class="task-comments-section" id="taskCommentsSection" aria-labelledby="taskCommentsHeading">
          <div class="section-heading">
            <h4 id="taskCommentsHeading"><i data-lucide="message-circle" aria-hidden="true"></i> Bình luận</h4>
            <span id="taskCommentCount">0</span>
          </div>
          <p class="comment-status" id="taskCommentStatus" role="status" hidden></p>
          <div class="comment-list" id="taskCommentList"></div>
          ${canCommentOnTask(task) ? `
            <div class="comment-reply-target" id="taskCommentReplyTarget" hidden>
              <span></span>
              <button type="button" data-cancel-comment-reply>Hủy trả lời</button>
            </div>
            <div class="comment-composer">
              <form class="comment-form" id="taskCommentForm">
                <textarea id="taskCommentInput" rows="2" maxlength="5000"
                  placeholder="Viết bình luận... Dùng @ để tag" aria-label="Viết bình luận" required></textarea>
                <button type="submit" aria-label="Gửi bình luận">
                  <i data-lucide="send"></i>
                </button>
              </form>
              <div class="comment-mention-suggestions" role="listbox"
                aria-label="Thành viên để tag" hidden></div>
            </div>
          ` : `<p class="comment-permission-note">Bạn chỉ có thể bình luận công việc thuộc ban của mình.</p>`}
        </section>` : ""}`;
    if (dom.updateButton) {
      dom.updateButton.hidden = !state.isTeamLeader;
      dom.updateButton.disabled = !state.isTeamLeader;
    }
    if (dom.editButton) dom.editButton.hidden = !state.isTeamLeader;
    if (dom.deleteButton) dom.deleteButton.hidden = !state.isTeamLeader;
    if (window.lucide) window.lucide.createIcons();
    if (canViewTaskComments(task)) loadTaskComments(task);
  }

  function renderTaskProducts(attachments = []) {
    return attachments.length
      ? `<div class="task-attachment-list">${attachments.map(attachment => {
        const url = safeProductUrl(attachment.file_url);
        const label = attachment.file_name || "Sản phẩm công việc";
        const createdAt = attachment.created_at ? new Date(attachment.created_at) : null;
        const timestamp = attachment.created_at
          && createdAt && !Number.isNaN(createdAt.getTime())
          ? new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
            dateStyle: "medium", timeStyle: "short"
          }).format(createdAt)
          : "Chưa rõ ngày cập nhật";
        const deleteButton = state.isTeamLeader && attachment.attachment_id
          ? `<button type="button" class="task-attachment-delete"
              data-delete-task-product="${esc(attachment.attachment_id)}"
              aria-label="Xóa ${esc(label)}">Xóa</button>`
          : "";
        return `<div class="task-attachment-row">
          ${url
            ? `<a class="attachment-item task-submission-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><i data-lucide="external-link"></i><span><strong>${esc(label)}</strong><small>${esc(timestamp)}</small></span></a>`
            : `<div class="attachment-item task-submission-link is-invalid"><i data-lucide="file-warning"></i><span><strong>${esc(label)}</strong><small>Liên kết không hợp lệ</small></span></div>`}
          ${deleteButton}
        </div>`;
      }).join("")}</div>`
      : '<p class="attachment-empty">Chưa có sản phẩm hoặc link nào được lưu cho công việc.</p>';
  }

  async function refreshTaskProducts(task) {
    const { data, error } = await state.db.from("task_attachments").select(
      "attachment_id, task_id, file_name, file_url, file_type, file_size, uploaded_by, created_at"
    ).eq("task_id", task.task_id).order("created_at", { ascending: false });
    if (error) throw error;

    task.attachments = data || [];
    if (state.selected !== task) return;
    const productList = dom.detail.querySelector("#taskProductList");
    if (productList) productList.innerHTML = renderTaskProducts(task.attachments);
    if (window.lucide) window.lucide.createIcons();
  }

  async function deleteTaskProduct(attachmentId, button) {
    const task = state.selected;
    if (!state.isTeamLeader || !task) return;

    const attachment = (task.attachments || []).find(item =>
      String(item.attachment_id) === String(attachmentId)
    );
    if (!attachment || !await window.AppFeedback.confirm({
      title: "Xóa sản phẩm công việc?",
      message: `Sản phẩm "${attachment.file_name || "Sản phẩm công việc"}" sẽ bị xóa khỏi công việc.`,
      confirmText: "Xóa sản phẩm",
      tone: "danger"
    })) return;

    button.disabled = true;
    button.textContent = "Đang xóa...";

    try {
      const { data, error } = await state.db.from("task_attachments")
        .delete()
        .eq("attachment_id", attachment.attachment_id)
        .eq("task_id", task.task_id)
        .select("attachment_id");
      if (error) throw error;
      if (!data?.length) {
        throw new Error("Không xóa được sản phẩm. Hãy kiểm tra quyền truy cập.");
      }

      task.attachments = task.attachments.filter(item =>
        String(item.attachment_id) !== String(attachmentId)
      );
      if (state.selected === task) {
        const productList = dom.detail.querySelector("#taskProductList");
        if (productList) productList.innerHTML = renderTaskProducts(task.attachments);
        if (window.lucide) window.lucide.createIcons();
      }
    } catch (error) {
      console.error("Không thể xóa sản phẩm của công việc:", error);
      toast("Không thể xóa sản phẩm. Vui lòng thử lại.", "error");
      button.disabled = false;
      button.textContent = "Xóa";
    }
  }

  function openDetail(taskId, navigation = "root") {
    const task = state.tasks.find(t => String(t.task_id) === String(taskId));
    if (!task) return;
    if (navigation === "dependency" && state.selected) {
      state.detailHistory.push(state.selected.task_id);
    } else if (navigation === "root") {
      state.detailHistory = [];
    }
    state.replyParentId = null;
    state.selected = task;
    renderDetail(task);
    openModal(dom.detailModal);
    refreshTaskProducts(task).catch(error => {
      console.error("Không thể tải sản phẩm của công việc:", error);
      if (state.selected !== task) return;
      const productList = dom.detail.querySelector("#taskProductList");
      if (productList) {
        productList.innerHTML = '<p class="attachment-empty">Không thể tải sản phẩm. Vui lòng thử lại.</p>';
      }
    });
  }

  function goBackToPreviousTask() {
    const previousTaskId = state.detailHistory.pop();
    if (previousTaskId) openDetail(previousTaskId, "back");
  }

  async function saveProgress(event) {
    event.preventDefault();
    const task = state.selected;
    if (!state.isTeamLeader) {
      toast("Chỉ trưởng nhóm mới cập nhật được trạng thái.", "error");
      return;
    }
    if (!task) return;

    const status = dom.status.value;
    const isDone = status === "completed";
    try {
      await createManualChangeContext();
    } catch (error) {
      console.error("[task-list] Không thể ghi nhận nguồn thay đổi thủ công:", error);
      toast("Không thể lưu thay đổi vào lịch sử. Vui lòng thử lại.", "error");
      return;
    }

    const { data: taskData, error: taskError } = await state.db.from("tasks")
      .update({ status })
      .eq("task_id", task.task_id)
      .select("task_id");
    if (taskError) {
      console.error("[task-list] Không thể cập nhật trạng thái công việc:", taskError);
      toast("Không thể cập nhật trạng thái công việc. Vui lòng thử lại.", "error");
      return;
    }
    if (!taskData?.length) {
      toast("Không có công việc nào được cập nhật. Vui lòng kiểm tra quyền truy cập.", "error");
      return;
    }

    if (task.assignments?.length) {
      const { data: assignmentData, error: assignmentError } = await state.db.from("task_assignments")
        .update({
          assignment_state: status,
          is_done: isDone
        })
        .eq("task_id", task.task_id)
        .select("task_id");
      if (assignmentError || !assignmentData?.length) {
        console.error("[task-list] Không thể đồng bộ trạng thái phân công:", assignmentError);
        closeModal(dom.progressModal);
        closeModal(dom.detailModal);
        await loadData();
        toast(
          "Đã cập nhật trạng thái công việc nhưng chưa thể đồng bộ trạng thái phân công. Vui lòng tải lại trang.",
          "error"
        );
        return;
      }
    }

    closeModal(dom.progressModal);
    closeModal(dom.detailModal);
    await loadData();
  }

  function openProgress() {
    const task = state.selected;
    if (!state.isTeamLeader || !task) return;

    text(dom.progressTitle, task.task_title || task.task_id);
    text(dom.progressGroup, task.assignments?.length
      ? `Tất cả ${task.assignments.length} phân công`
      : "Công việc chưa có phân công");
    dom.status.value = taskStatus(task);
    openModal(dom.progressModal);
  }

  /* =========================================================
     TOAST + CONFIRM
  ========================================================= */
  function toast(message, type = "success") {
    window.AppFeedback.toast(message, type);
  }

  let confirmResolver = null;

  function askConfirm({ title, message, okText = "Xóa" }) {
    return new Promise(resolve => {
      text($("#confirmTitle"), title);
      text($("#confirmMessage"), message);
      text($("#confirmOk"), okText);
      confirmResolver = resolve;
      openModal(dom.confirmModal);
      $("#confirmCancel")?.focus();
    });
  }

  function settleConfirm(value) {
    const resolve = confirmResolver;
    confirmResolver = null;
    closeModal(dom.confirmModal);
    if (resolve) resolve(value);
  }

  /* =========================================================
     TASK CRUD  (Supabase RPC: aecpt_create_task / update / delete)
     Migration: supabase/migrations/20261130130000_task_crud_rpc.sql
  ========================================================= */
  function taskById(taskId) {
    return state.tasks.find(task => String(task.task_id) === String(taskId)) || null;
  }

  async function createManualChangeContext() {
    const { data, error: authError } = await state.db.auth.getUser();
    if (authError) {
      throw new Error(`Không thể xác thực tài khoản: ${authError.message}`);
    }
    if (!data.user?.id) {
      throw new Error("Không xác định được tài khoản để ghi nhận thay đổi.");
    }

    const { error } = await state.db.from("change_contexts").insert({
      auth_user_id: data.user.id,
      source: "manual"
    });
    if (error) {
      throw new Error(`Không ghi được nguồn thay đổi thủ công: ${error.message}`);
    }
  }

  function rpcErrorMessage(error) {
    const message = String(error?.message || "");
    if (error?.code === "PGRST202" || error?.code === "42883" ||
        /could not find the function/i.test(message)) {
      return "Hệ thống chưa sẵn sàng xử lý thao tác này. Vui lòng liên hệ quản trị viên.";
    }
    if (error?.code === "42501" || /only a team leader/i.test(message)) {
      return "Chỉ trưởng nhóm mới có quyền thực hiện thao tác này.";
    }
    if (error?.code === "P0002") return "Không tìm thấy công việc (có thể đã bị xóa).";
    if (/duplicate key value violates unique constraint "task_assignments_pkey"/i.test(message) ||
        /only one assignee per role/i.test(message)) {
      return "Mỗi vai trò chỉ được phân công cho một người trong cùng một công việc.";
    }
    if (/title is required/i.test(message)) return "Vui lòng nhập tên công việc.";
    if (/event is required/i.test(message)) return "Vui lòng chọn sự kiện.";
    if (/event was not found/i.test(message)) return "Sự kiện không thuộc nhóm của bạn.";
    if (/does not belong to this workspace/i.test(message)) return "Có thành viên không thuộc nhóm của bạn.";
    return "Không thể lưu công việc. Vui lòng thử lại.";
  }

  function toLocalInput(at, date, time) {
    let d = null;
    if (at) d = new Date(at);
    else if (date) d = new Date(`${date}T${time || "00:00:00"}`);
    if (!d || Number.isNaN(d.getTime())) return "";
    const p = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }

  // Same convention as timeline-engine.js: *_at = ISO, *_date / *_time = its UTC parts.
  function isoParts(localValue) {
    if (!localValue) return { at: null, date: null, time: null };
    const d = new Date(localValue);
    if (Number.isNaN(d.getTime())) return { at: null, date: null, time: null };
    const iso = d.toISOString();
    return { at: iso, date: iso.slice(0, 10), time: iso.slice(11, 19) };
  }

  function formEl(id) { return document.getElementById(id); }

  function normalizeTaskType(value) {
    return value.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("vi")
      .trim();
  }

  function renderTaskTypeOptions(query = "") {
    const uniqueTypes = new Map();
    [
      "Product",
      "Media",
      "OnPage",
      ...state.taskTypeOptions
    ].forEach(type => {
      const value = String(type || "").trim();
      const key = normalizeTaskType(value);
      if (value && !uniqueTypes.has(key)) uniqueTypes.set(key, value);
    });
    const options = [...uniqueTypes.values()]
      .sort((a, b) => a.localeCompare(b, "vi"))
      .filter(type => normalizeTaskType(type).includes(normalizeTaskType(query)));
    const selectedType = formEl("tfType").value;
    formEl("tfTypeOptions").innerHTML = options.length
      ? `<div class="task-type-options-heading">Loại có sẵn</div>${options.map(type => `
          <button class="task-type-option" type="button" role="option"
            aria-selected="${type === selectedType}" data-task-type="${esc(type)}">${esc(type)}</button>
        `).join("")}`
      : '<p class="task-type-empty">Loại mới sẽ được lưu cùng công việc và dùng lại được lần sau.</p>';
  }

  function setTaskTypeOptionsOpen(isOpen) {
    formEl("tfTypeOptions").hidden = !isOpen;
    formEl("tfType").closest(".task-type-control").classList.toggle("is-open", isOpen);
    formEl("tfType").setAttribute("aria-expanded", String(isOpen));
    formEl("tfTypeToggle").setAttribute("aria-expanded", String(isOpen));
  }

  function readTaskForm() {
    return {
      task_title: formEl("tfTitle").value.trim(),
      event_id: formEl("tfEvent").value,
      task_type: formEl("tfType").value.trim(),
      description: formEl("tfDescription").value.trim(),
      deadline: formEl("tfDeadline").value,
      on_air: formEl("tfOnAir").value,
      backup_member_id: formEl("tfBackupMember").value,
      post_method: formEl("tfPostMethod").value.trim(),
      posted_on_main_page: formEl("tfMainPage").checked,
      post_done: formEl("tfPostDone").checked,
      assignees: [...new Set([...formEl("tfAssignees").querySelectorAll("input:checked")]
        .map(input => input.value))].sort()
    };
  }

  function updateAssigneeCount() {
    const n = new Set([...formEl("tfAssignees").querySelectorAll("input:checked")]
      .map(input => input.value)).size;
    text(formEl("tfAssigneeCount"), n ? `· đã chọn ${n}` : "");
    text(formEl("tfAssignees").querySelector(".assignee-dropdown-count"), `${n} đã chọn`);
  }

  function filterAssigneeOptions(query) {
    const normalizedQuery = query.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("vi")
      .trim();
    const picker = formEl("tfAssignees");
    let visibleCount = 0;

    picker.querySelectorAll("[data-assignee-option]").forEach(option => {
      const matches = !normalizedQuery || option.dataset.search.includes(normalizedQuery);
      option.hidden = !matches;
      if (matches) visibleCount++;
    });
    picker.querySelectorAll("[data-assignee-group]").forEach(group => {
      group.hidden = !group.querySelector("[data-assignee-option]:not([hidden])");
    });
    const emptyMessage = picker.querySelector(".assignee-empty");
    if (emptyMessage) emptyMessage.hidden = visibleCount > 0;
  }

  function showFormError(message, focusId) {
    const box = formEl("tfError");
    box.textContent = message;
    box.hidden = !message;
    if (message && focusId) formEl(focusId)?.focus();
  }

  function openTaskForm(task = null) {
    if (!state.isTeamLeader) {
      toast("Chỉ trưởng nhóm mới thêm hoặc sửa được công việc.", "error");
      return;
    }
    if (!task && !state.events.length) {
      toast("Chưa có sự kiện đang hoạt động. Hãy tạo sự kiện ở Trang chủ trước.", "error");
      return;
    }

    state.editingTask = task;
    dom.taskForm.reset();
    showFormError("");

    text(formEl("tfSubmit"), task ? "Lưu thay đổi" : "Thêm công việc");
    text(formEl("taskFormTitle"), task ? "Sửa công việc" : "Thêm công việc");

    const events = [...state.events];
    if (task && !events.some(e => String(e.event_id) === String(task.event_id))) {
      events.push({ event_id: task.event_id, event_label: task.event_label || task.event_id });
    }
    const eventSelect = formEl("tfEvent");
    eventSelect.innerHTML = events.map(e =>
      `<option value="${esc(e.event_id)}">${esc(e.event_label || e.event_id)}</option>`).join("");
    eventSelect.value = task ? String(task.event_id) : String(events[0]?.event_id || "");
    eventSelect.disabled = Boolean(task);

    const selected = new Set((task?.assignments || []).map(a => String(a.member_id)).filter(Boolean));
    const selectedBackup = String(
      (task?.assignments || []).find(a => a.backup_member_id)?.backup_member_id || ""
    );
    const backupSelect = formEl("tfBackupMember");
    backupSelect.innerHTML = [
      '<option value="">Không chọn thành viên dự phòng</option>',
      ...state.assignableMembers.map(member =>
        `<option value="${esc(member.id)}">${esc(member.label)}</option>`
      )
    ].join("");
    backupSelect.value = state.assignableMembers.some(member => member.id === selectedBackup)
      ? selectedBackup
      : "";
    const picker = formEl("tfAssignees");
    const membersByDepartment = new Map();
    state.assignableMembers.forEach(member => {
      const departments = [...state.workspaceDepartments.values()]
        .filter(department => department.memberIds.has(member.id))
        .map(department => department.name);
      if (!departments.length) departments.push("Chưa phân ban");
      departments.forEach(department => {
        if (!membersByDepartment.has(department)) membersByDepartment.set(department, []);
        membersByDepartment.get(department).push(member);
      });
    });
    const departmentGroups = [...membersByDepartment.entries()]
      .sort(([a], [b]) => a.localeCompare(b, "vi"));
    picker.innerHTML = `
      <details class="assignee-dropdown">
        <summary class="assignee-dropdown-trigger">
          <span>Chọn thành viên</span>
          <span class="assignee-dropdown-count">${selected.size} đã chọn</span>
          <i data-lucide="chevron-down" aria-hidden="true"></i>
        </summary>
        <div class="assignee-dropdown-panel">
          <input id="tfAssigneeSearch" class="assignee-search" type="search"
            placeholder="Tìm thành viên hoặc ban..." autocomplete="off"
            aria-label="Tìm thành viên theo tên hoặc ban">
          <div class="assignee-options">
            ${departmentGroups.map(([department, members]) => `
              <section class="assignee-group" data-assignee-group>
                <h4>${esc(department)}</h4>
                ${members.sort((a, b) => a.label.localeCompare(b.label, "vi")).map(member => `
                  <label class="assignee-option" data-assignee-option
                    data-search="${esc(`${member.label} ${department}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("vi"))}">
                    <input type="checkbox" value="${esc(member.id)}"
                      ${selected.has(member.id) ? "checked" : ""}>
                    <span>${esc(member.label)}</span>
                  </label>
                `).join("")}
              </section>
            `).join("")}
            <p class="assignee-empty" ${state.assignableMembers.length ? "hidden" : ""}>
              ${state.assignableMembers.length ? "Không tìm thấy thành viên." : "Chưa có thành viên trong workspace."}
            </p>
          </div>
        </div>
      </details>`;

    if (task) {
      formEl("tfTitle").value = task.task_title || "";
      formEl("tfType").value = task.task_type || "";
      formEl("tfDescription").value = task.description || "";
      formEl("tfDeadline").value = toLocalInput(task.package_deadline_at, task.package_deadline_date, task.package_deadline_time);
      formEl("tfOnAir").value = toLocalInput(task.on_air_at, task.on_air_date, task.on_air_time);
      formEl("tfPostMethod").value = task.post_method || "";
      formEl("tfMainPage").checked = task.posted_on_main_page === true;
      formEl("tfPostDone").checked = task.post_done === true;
    }
    renderTaskTypeOptions(formEl("tfType").value);
    setTaskTypeOptionsOpen(false);
    document.querySelector("#taskForm .form-more").open = Boolean(
      task && (task.post_method || task.post_done === true || task.posted_on_main_page === true));

    updateAssigneeCount();
    state.formInitial = readTaskForm();
    openModal(dom.formModal);
    setTimeout(() => formEl("tfTitle").focus(), 30);
    if (window.lucide) window.lucide.createIcons();
  }

  function buildTaskPayload(values, initial, editing) {
    const payload = {};
    const changed = key => !editing ||
      JSON.stringify(values[key]) !== JSON.stringify(initial[key]);
    const wanted = (key, value) => changed(key) && (editing || value !== "" && value !== false);

    if (changed("task_title")) {
      payload.task_title = values.task_title;
      if (editing && (!editing.submission_label || editing.submission_label === editing.task_title)) {
        payload.submission_label = values.task_title;
      }
    }
    if (!editing) payload.event_id = values.event_id;
    if (wanted("task_type", values.task_type)) payload.task_type = values.task_type || null;
    if (wanted("description", values.description)) payload.description = values.description || null;
    if (wanted("post_method", values.post_method)) payload.post_method = values.post_method || null;

    if (wanted("deadline", values.deadline)) {
      const p = isoParts(values.deadline);
      payload.package_deadline_at = p.at;
      payload.package_deadline_date = p.date;
      payload.package_deadline_time = p.time;
    }
    if (wanted("on_air", values.on_air)) {
      const p = isoParts(values.on_air);
      payload.on_air_at = p.at;
      payload.on_air_date = p.date;
      payload.on_air_time = p.time;
    }
    if (editing ? changed("posted_on_main_page") : values.posted_on_main_page) {
      payload.posted_on_main_page = values.posted_on_main_page;
    }
    if (editing ? changed("post_done") : true) payload.post_done = values.post_done;

    if (changed("assignees") || changed("backup_member_id")) {
      const existingRoles = new Map((editing?.assignments || [])
        .map(a => [String(a.member_id), a.role]));
      payload.assignments = values.assignees.map(id => {
        const member = state.assignableMembers.find(m => m.id === id);
        return {
          member_id: id,
          role: existingRoles.get(id) || member?.role || "general",
          backup_member_id: values.backup_member_id || null
        };
      });
    }
    return payload;
  }

  function getDuplicateAssignmentRoles(assignments) {
    const seen = new Set();
    const duplicates = new Set();
    assignments.forEach(assignment => {
      const role = String(assignment.role || "general").trim();
      const key = role.toLocaleLowerCase("vi");
      if (seen.has(key)) duplicates.add(role);
      else seen.add(key);
    });
    return [...duplicates];
  }

  async function submitTaskForm(event) {
    event.preventDefault();
    if (state.saving) return;
    if (!state.isTeamLeader) {
      showFormError("Chỉ trưởng nhóm mới có quyền thực hiện thao tác này.");
      return;
    }

    const editing = state.editingTask;
    const values = readTaskForm();
    if (!values.task_title) return showFormError("Vui lòng nhập tên công việc.", "tfTitle");
    if (!editing && !values.event_id) return showFormError("Vui lòng chọn sự kiện.", "tfEvent");

    const payload = buildTaskPayload(values, state.formInitial || {}, editing);
    const duplicateRoles = Array.isArray(payload.assignments)
      ? getDuplicateAssignmentRoles(payload.assignments)
      : [];
    if (duplicateRoles.length) {
      return showFormError(
        `Mỗi vai trò chỉ được phân công cho một người. Vai trò bị trùng: ${duplicateRoles.join(", ")}.`
      );
    }
    if (editing && !Object.keys(payload).length) {
      closeModal(dom.formModal);
      toast("Không có thay đổi nào.");
      return;
    }

    state.saving = true;
    const submitButton = formEl("tfSubmit");
    submitButton.disabled = true;
    submitButton.classList.add("is-loading");
    showFormError("");

    try {
      await createManualChangeContext();
      const { data, error } = editing
        ? await state.db.rpc("aecpt_update_task", { p_task_id: editing.task_id, p_payload: payload })
        : await state.db.rpc("aecpt_create_task", { p_payload: payload });
      if (error) throw error;

      const taskId = editing ? editing.task_id : data?.task_id;
      if (taskId && Array.isArray(payload.assignments)) {
        for (const assignment of payload.assignments) {
          const { error: backupError } = await state.db
            .from("task_assignments")
            .update({ backup_member_id: assignment.backup_member_id || null })
            .eq("task_id", taskId)
            .eq("member_id", assignment.member_id);
          if (backupError) throw backupError;
        }
      }
      const detailWasOpen = Boolean(dom.detailModal && !dom.detailModal.hidden);
      closeModal(dom.formModal);
      await loadData();
      toast(editing ? "Đã lưu thay đổi" : "Đã thêm công việc");
      if (editing && detailWasOpen && taskId) openDetail(taskId, "back");
    } catch (error) {
      console.error("[task-list] Không thể lưu công việc:", error);
      showFormError(rpcErrorMessage(error));
    } finally {
      state.saving = false;
      submitButton.disabled = false;
      submitButton.classList.remove("is-loading");
    }
  }

  async function deleteTask(task) {
    if (!state.isTeamLeader || !task) return;
    const label = task.task_title || task.task_id;
    const confirmed = await askConfirm({
      title: "Xóa công việc?",
      message: `“${label}” sẽ bị xóa cùng phân công, bình luận và tệp đính kèm. Không thể hoàn tác.`,
      okText: "Xóa"
    });
    if (!confirmed) return;

    try {
      await createManualChangeContext();
    } catch (error) {
      console.error("[task-list] Không thể ghi nhận nguồn xóa thủ công:", error);
      toast("Không thể lưu thao tác xóa vào lịch sử. Vui lòng thử lại.", "error");
      return;
    }

    const { error } = await state.db.rpc("aecpt_delete_task", { p_task_id: task.task_id });
    if (error) {
      console.error("[task-list] Không thể xóa công việc:", error);
      toast(rpcErrorMessage(error), "error");
      return;
    }
    closeModal(dom.detailModal);
    state.selected = null;
    await loadData();
    toast("Đã xóa công việc");
  }

  function bind() {
    let searchTimer;
    dom.search?.addEventListener("input", () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(applyFilters, 200);
    });
    dom.sort?.addEventListener("change", applyFilters);
    dom.groupFilter?.addEventListener("change", applyFilters);

    dom.toggleFilters?.addEventListener("click", () => {
      dom.advancedFilters.hidden = !dom.advancedFilters.hidden;
      dom.toggleFilters.setAttribute("aria-expanded", String(!dom.advancedFilters.hidden));
    });
    dom.resetFilters?.addEventListener("click", () => {
      dom.search.value = "";
      if (dom.groupFilter) dom.groupFilter.value = "";
      state.group = "";
      state.status = "all";
      state.overdueOnly = false;
      groupFilterButtons().forEach(b => b.classList.toggle("active", !b.dataset.group));
      syncFilterControls();
      applyFilters();
    });

    document.addEventListener("click", event => {
      if (!event.target.closest(".filter-menu-container") && !dom.advancedFilters.hidden) {
        dom.advancedFilters.hidden = true;
        dom.toggleFilters.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !dom.advancedFilters.hidden) {
        dom.advancedFilters.hidden = true;
        dom.toggleFilters.setAttribute("aria-expanded", "false");
        dom.toggleFilters.focus();
      }
    });

    dom.groupTabs?.addEventListener("click", event => {
      const button = event.target.closest(".group-filter");
      if (!button) return;

      state.group = button.dataset.group || "";
      groupFilterButtons().forEach(b => b.classList.toggle("active", b === button));
      applyFilters();
    });
    dom.statusTabs.forEach(button => button.addEventListener("click", () => {
      if (button.hasAttribute("data-overdue-filter")) {
        state.overdueOnly = !state.overdueOnly;
      } else {
        state.status = button.dataset.status || "all";
      }
      syncFilterControls();
      applyFilters();
    }));
    dom.overdueCard?.addEventListener("click", () => {
      state.overdueOnly = !state.overdueOnly;
      syncFilterControls();
      applyFilters();
    });

    dom.tbody?.addEventListener("click", event => {
      const editBtn = event.target.closest("[data-edit-task]");
      if (editBtn) { openTaskForm(taskById(editBtn.dataset.editTask)); return; }
      const deleteBtn = event.target.closest("[data-delete-task]");
      if (deleteBtn) { deleteTask(taskById(deleteBtn.dataset.deleteTask)); return; }
      const row = event.target.closest("[data-task-id]");
      if (row) openDetail(row.dataset.taskId);
    });
    dom.tbody?.addEventListener("keydown", event => {
      if (event.target.closest("[data-edit-task], [data-delete-task]")) return;
      if (event.key === "Enter" || event.key === " ") {
        const row = event.target.closest("[data-task-id]");
        if (row) { event.preventDefault(); openDetail(row.dataset.taskId); }
      }
    });
    dom.teamDeadlineList?.addEventListener("click", event => {
      const button = event.target.closest("[data-team-deadline-task]");
      if (button) openDetail(button.dataset.teamDeadlineTask);
    });
    dom.teamDeadlineList?.addEventListener("change", event => {
      const checkbox = event.target.closest("[data-select-deadline-task]");
      if (!checkbox) return;
      const taskId = checkbox.dataset.selectDeadlineTask;
      if (checkbox.checked) state.selectedDeadlineTaskIds.add(taskId);
      else state.selectedDeadlineTaskIds.delete(taskId);
      setDeadlineFeedback("");
      renderTeamDeadlines();
    });
    dom.teamDeadlineDays?.addEventListener("change", () => {
      const inputValue = dom.teamDeadlineDays.value.trim();
      const days = Number(inputValue);
      if (!inputValue || !Number.isSafeInteger(days) || days < 0) {
        dom.teamDeadlineDays.value = String(state.deadlineWindowDays);
        return;
      }
      state.deadlineWindowDays = days;
      state.selectedDeadlineTaskIds.clear();
      setDeadlineFeedback("");
      renderTeamDeadlines();
    });
    dom.selectAllTeamDeadlineTasks?.addEventListener("change", () => {
      const upcomingIds = state.tasks
        .filter(task => daysUntilDeadline(task) !== null)
        .map(task => String(task.task_id));
      state.selectedDeadlineTaskIds = dom.selectAllTeamDeadlineTasks.checked
        ? new Set(upcomingIds)
        : new Set();
      setDeadlineFeedback("");
      renderTeamDeadlines();
    });
    dom.remindSelectedTeamTasks?.addEventListener("click", remindSelectedTasks);
    dom.detail?.addEventListener("mousedown", event => {
      if (event.target.closest(".comment-mention-suggestion")) {
        event.preventDefault();
      }
    });
    dom.detail?.addEventListener("click", event => {
      const deleteProductButton = event.target.closest("[data-delete-task-product]");
      if (deleteProductButton) {
        deleteTaskProduct(deleteProductButton.dataset.deleteTaskProduct, deleteProductButton);
        return;
      }
      const mentionSuggestion = event.target.closest(".comment-mention-suggestion");
      if (mentionSuggestion) {
        insertTaskCommentMention(mentionSuggestion);
        return;
      }
      dom.detail.querySelectorAll(".comment-mention-suggestions:not([hidden])")
        .forEach(suggestions => {
          if (!suggestions.closest(".comment-composer")?.contains(event.target)) {
            suggestions.hidden = true;
          }
        });
      const replyButton = event.target.closest("[data-reply-to-comment]");
      if (replyButton) {
        startTaskCommentReply(replyButton.dataset.replyToComment);
        return;
      }
      if (event.target.closest("[data-cancel-comment-reply]")) {
        cancelTaskCommentReply();
        return;
      }
      const deleteCommentButton = event.target.closest("[data-delete-task-comment]");
      if (deleteCommentButton) {
        deleteTaskComment(deleteCommentButton.dataset.deleteTaskComment);
        return;
      }
      if (event.target.closest("[data-back-task]")) {
        goBackToPreviousTask();
        return;
      }
      const dependencyButton = event.target.closest("[data-open-dependency]");
      if (dependencyButton?.dataset.openDependency) {
        openDetail(dependencyButton.dataset.openDependency, "dependency");
      }
    });
    dom.detail?.addEventListener("input", event => {
      if (!event.target.matches("#taskCommentInput")) return;
      state.selectedCommentMentions = state.selectedCommentMentions
        .filter(mention => event.target.value.includes(mention.token));
      updateTaskCommentMentionSuggestions(event.target);
    });
    dom.detail?.addEventListener("submit", event => {
      if (event.target.matches("#taskCommentForm")) submitTaskComment(event);
    });

    dom.previous?.addEventListener("click", () => {
      if (state.page > 1) { state.page--; render(); }
    });
    dom.next?.addEventListener("click", () => {
      if (state.page < Math.ceil(state.filtered.length / PAGE_SIZE)) { state.page++; render(); }
    });

    document.querySelectorAll("[data-close-modal]").forEach(button => {
      button.addEventListener("click", () => closeModal(document.getElementById(button.dataset.closeModal)));
    });
    [dom.detailModal, dom.progressModal, dom.formModal, dom.confirmModal].forEach(modal => modal?.addEventListener("click", e => {
      if (e.target === modal) closeModal(modal);
    }));
    dom.addButton?.addEventListener("click", () => openTaskForm(null));
    dom.editButton?.addEventListener("click", () => openTaskForm(state.selected));
    dom.deleteButton?.addEventListener("click", () => deleteTask(state.selected));
    dom.taskForm?.addEventListener("submit", submitTaskForm);
    const taskTypeInput = formEl("tfType");
    const taskTypeOptions = formEl("tfTypeOptions");
    taskTypeInput?.addEventListener("focus", () => {
      renderTaskTypeOptions(taskTypeInput.value);
      setTaskTypeOptionsOpen(true);
    });
    taskTypeInput?.addEventListener("input", () => {
      renderTaskTypeOptions(taskTypeInput.value);
      setTaskTypeOptionsOpen(true);
    });
    taskTypeInput?.addEventListener("keydown", event => {
      if (event.key === "ArrowDown") {
        if (taskTypeOptions.hidden) {
          renderTaskTypeOptions(taskTypeInput.value);
          setTaskTypeOptionsOpen(true);
        }
        taskTypeOptions.querySelector(".task-type-option")?.focus();
        event.preventDefault();
      } else if (event.key === "Escape" && !taskTypeOptions.hidden) {
        setTaskTypeOptionsOpen(false);
        event.stopPropagation();
      }
    });
    $("#tfTypeToggle")?.addEventListener("click", () => {
      const shouldOpen = taskTypeOptions.hidden;
      if (shouldOpen) renderTaskTypeOptions(taskTypeInput.value);
      setTaskTypeOptionsOpen(shouldOpen);
    });
    taskTypeOptions?.addEventListener("click", event => {
      const option = event.target.closest("[data-task-type]");
      if (!option) return;
      taskTypeInput.value = option.dataset.taskType;
      taskTypeInput.focus();
      setTaskTypeOptionsOpen(false);
    });
    document.addEventListener("click", event => {
      if (!event.target.closest(".task-type-control")) setTaskTypeOptionsOpen(false);
    });
    $("#tfAssignees")?.addEventListener("change", event => {
      const checkbox = event.target.closest('input[type="checkbox"][value]');
      if (checkbox) {
        const memberId = checkbox.value;
        $("#tfAssignees").querySelectorAll('input[type="checkbox"][value]').forEach(input => {
          if (input.value === memberId) input.checked = checkbox.checked;
        });
      }
      updateAssigneeCount();
    });
    $("#tfAssignees")?.addEventListener("input", event => {
      if (event.target.matches("#tfAssigneeSearch")) {
        filterAssigneeOptions(event.target.value);
      }
    });
    $("#confirmOk")?.addEventListener("click", () => settleConfirm(true));
    $("#confirmCancel")?.addEventListener("click", () => settleConfirm(false));
    dom.updateButton?.addEventListener("click", openProgress);
    dom.form?.addEventListener("submit", saveProgress);
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      if (taskTypeOptions && !taskTypeOptions.hidden) {
        taskTypeInput.focus();
        setTaskTypeOptionsOpen(false);
        return;
      }
      const top = [dom.confirmModal, dom.formModal].find(m => m && !m.hidden);
      if (top) { closeModal(top); return; }
      closeModal(dom.progressModal);
      closeModal(dom.detailModal);
    });
  }

  function syncFilterControls() {
    dom.statusTabs.forEach(button => {
      const isOverdueTab = button.hasAttribute("data-overdue-filter");
      const active = isOverdueTab
        ? state.overdueOnly
        : button.dataset.status === state.status;
      button.classList.toggle("active", active);
      if (isOverdueTab) button.setAttribute("aria-pressed", String(state.overdueOnly));
    });
    dom.overdueCard?.classList.toggle("is-active", state.overdueOnly);
    dom.overdueCard?.setAttribute("aria-pressed", String(state.overdueOnly));
  }

  async function init() {
    bind();
    state.db = client();
    if (!state.db) {
      showMessage("Không tìm thấy Supabase client. Hãy nạp Supabase SDK và supabase.js trước task-list.js.");
      return;
    }

    try {
      const { data, error } = await state.db.auth.getSession();
      if (error) throw error;
      const user = data.session?.user;
      state.currentUser = user || null;
      state.currentUserId = user?.id || null;
      if (CONFIG.memberId) state.memberId = String(CONFIG.memberId);

      if (user) {
        const { data: membership, error: membershipError } = await state.db
          .from("team_members")
          .select("member_id, account_role, workspace_id")
          .eq("user_id", user.id)
          .maybeSingle();
        if (membershipError) console.error("[task-list] Không thể tải vai trò tài khoản:", membershipError);
        const accountRole = String(membership?.account_role || user.app_metadata?.role || "")
          .trim().toLocaleLowerCase("vi");
        state.accountRole = accountRole;
        state.membershipWorkspaceId = membership?.workspace_id || null;
        state.isTeamLeader = ["leader", "team_leader", "trưởng nhóm"].includes(accountRole);
        state.memberId = state.memberId || membership?.member_id ||
          user?.user_metadata?.member_id || user?.app_metadata?.member_id || null;
      }
      if (dom.addButton) dom.addButton.hidden = !state.isTeamLeader;
      await loadData();
    } catch (error) {
      console.error("[task-list]", error);
      showMessage("Không thể tải danh sách công việc. Vui lòng kiểm tra kết nối và thử lại.");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else init();
})();
