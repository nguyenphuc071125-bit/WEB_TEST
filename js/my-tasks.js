/* ==========================================
   MULTIMEDIA TASK - MY TASKS
   Không sử dụng dữ liệu giả.
========================================== */

const PAGE_SIZE = 5;

const state = {
    db: window.supabaseClient || null,
    currentUser: null,
    currentUserId: null,
    accountRole: "",
    memberId: null,
    tasks: [],
    allTasks: [],
    memberContacts: new Map(),
    filteredTasks: [],
    selectedTask: null,
    detailHistory: [],
    commentRequestId: 0,
    commentRows: [],
    selectedCommentMentions: [],
    status: "all",
    overdueOnly: false,
    isTeamLeader: false,
    workspaceId: null,
    workspaceMemberIds: new Set(),
    workspaceMentionUsers: new Map(),
    workspaceDepartments: new Map(),
    keyword: "",
    group: "",
    page: 1,
    deadlineWindowDays: 3
};

const el = {
    search: document.getElementById("taskSearch"),
    tableBody: document.getElementById("taskTableBody"),
    tableInfo: document.getElementById("taskTableInfo"),
    previousPage: document.getElementById("previousPage"),
    nextPage: document.getElementById("nextPage"),
    currentPage: document.getElementById("currentPageLabel"),
    detailModal: document.getElementById("taskDetailModal"),
    detailContent: document.getElementById("taskDetailContent"),
    progressModal: document.getElementById("updateProgressModal"),
    progressForm: document.getElementById("updateProgressForm"),
    teamUpcomingAlert: document.getElementById("teamUpcomingTaskAlert"),
    teamUpcomingAlertCount: document.getElementById("teamUpcomingTaskAlertCount"),
    teamUpcomingAlertList: document.getElementById("teamUpcomingTaskAlertList"),
    teamUpcomingDays: document.getElementById("teamUpcomingTaskDays"),
    teamUpcomingDaysLabel: document.getElementById("teamUpcomingTaskDaysLabel")
};

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeMentionDepartment(value) {
    const rawValue = String(value || "").trim();
    const normalized = rawValue
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[\s-]+/g, "_");
    const labels = {
        edit: "Edit",
        editor: "Edit",
        video_editor: "Edit",
        design: "Design",
        designer: "Design",
        content: "Content",
        content_writer: "Content",
        content_creator: "Content",
        tech: "Tech",
        technician: "Tech",
        technical: "Tech",
        photo: "Photo",
        photographer: "Photo",
        photography: "Photo"
    };
    return labels[normalized] || rawValue;
}

function refreshIcons() {
    if (window.lucide) window.lucide.createIcons();
}

function syncResponsiveTableLabels(tbody) {
    const table = tbody?.closest("table");
    if (!table) return;

    const labels = [...table.querySelectorAll("thead th")].map(cell =>
        cell.textContent.trim() || cell.getAttribute("aria-label") || ""
    );
    [...tbody.rows].forEach(row => [...row.cells].forEach((cell, index) => {
        if (cell.colSpan > 1) return;
        cell.dataset.label = labels[index] || "";
    }));
}

function formatRoleLabel(role = "") {
    return String(role)
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, character => character.toUpperCase());
}

function getOverdueDays(task, now = new Date()) {
    if (task.status === "completed" || task.overallStatus === "completed" ||
        task.isCancelled || !task.deadline) return 0;

    const deadlineValue = String(task.deadline);
    if (/^\d{4}-\d{2}-\d{2}$/.test(deadlineValue)) {
        const [year, month, day] = deadlineValue.split("-").map(Number);
        const deadlineDay = new Date(Date.UTC(year, month - 1, day));
        if (deadlineDay.getUTCFullYear() !== year ||
            deadlineDay.getUTCMonth() !== month - 1 ||
            deadlineDay.getUTCDate() !== day) return 0;
        const dueDate = Date.UTC(year, month - 1, day);
        const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        const daysLate = Math.floor((today - dueDate) / 86400000);
        return daysLate > 0 ? daysLate : 0;
    }

    const deadline = new Date(deadlineValue);
    if (Number.isNaN(deadline.getTime()) || deadline >= now) return 0;
    return Math.max(1, Math.ceil((now - deadline) / 86400000));
}

function getUpcomingDays(task, now = new Date(), windowDays = state.deadlineWindowDays) {
    if (task.status === "completed" || task.overallStatus === "completed" ||
        task.isCancelled || !task.deadline) return null;

    const deadlineValue = String(task.deadline);
    if (/^\d{4}-\d{2}-\d{2}$/.test(deadlineValue)) {
        const [year, month, day] = deadlineValue.split("-").map(Number);
        const dueDate = Date.UTC(year, month - 1, day);
        const due = new Date(dueDate);
        if (due.getUTCFullYear() !== year ||
            due.getUTCMonth() !== month - 1 ||
            due.getUTCDate() !== day) return null;
        const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        const daysUntil = Math.floor((dueDate - today) / 86400000);
        return daysUntil >= 0 && daysUntil <= windowDays ? daysUntil : null;
    }

    const deadline = new Date(deadlineValue);
    if (Number.isNaN(deadline.getTime()) || deadline <= now) return null;
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dueDay = new Date(deadline.getFullYear(), deadline.getMonth(), deadline.getDate());
    const daysUntil = Math.floor((dueDay - today) / 86400000);
    return daysUntil >= 0 && daysUntil <= windowDays ? daysUntil : null;
}

function renderTeamUpcomingTaskAlert() {
    if (!el.teamUpcomingAlert || !el.teamUpcomingAlertList) return;

    el.teamUpcomingAlert.hidden = !state.isTeamLeader && !state.memberId;
    if (!state.isTeamLeader && !state.memberId) return;

    const upcomingTasks = state.tasks
        .filter(task => !task.isCancelled &&
            task.assignments.some(assignment =>
                String(assignment.member_id) === String(state.memberId)))
        .map(task => ({
            task,
            daysUntil: getUpcomingDays({
                ...task,
                status: task.status
            })
        }))
        .filter(item => item.daysUntil !== null)
        .sort((a, b) => a.daysUntil - b.daysUntil ||
            new Date(a.task.deadline) - new Date(b.task.deadline));

    if (el.teamUpcomingDays) el.teamUpcomingDays.value = String(state.deadlineWindowDays);
    if (el.teamUpcomingDaysLabel) {
        el.teamUpcomingDaysLabel.textContent = String(state.deadlineWindowDays);
    }
    el.teamUpcomingAlertCount.textContent = String(upcomingTasks.length);
    if (!upcomingTasks.length) {
        el.teamUpcomingAlertList.innerHTML =
            '<p class="team-deadline-empty">Chưa có công việc sắp đến hạn.</p>';
        return;
    }

    el.teamUpcomingAlertList.innerHTML = upcomingTasks.map(({ task }) => {
        const assignmentsForAccount = task.assignments.filter(assignment =>
            String(assignment.member_id) === String(state.memberId));
        const groups = [...new Set(assignmentsForAccount
            .map(assignment => assignment.role)
            .filter(Boolean)
            .map(formatRoleLabel))];
        const members = [...new Set(assignmentsForAccount
            .filter(assignment => assignment.member_id)
            .map(assignment => state.memberContacts.get(String(assignment.member_id))?.name)
            .filter(Boolean))];

        return `
            <button type="button" class="team-deadline-item"
                    data-open-task="${escapeHTML(task.id)}">
                <span class="team-deadline-task-info">
                    <strong>${escapeHTML(task.title || "Chưa có tiêu đề")}</strong>
                    <small>${escapeHTML([...groups, ...members].join(" · ") || "Chưa phân công")}</small>
                </span>
                <span class="team-deadline-task-due">
                    <strong>${escapeHTML(formatDate(task.deadline))}</strong>
                    <small>${escapeHTML(statusLabel(task.status))}</small>
                </span>
            </button>
        `;
    }).join("");

    refreshIcons();
}

function normalizeTask(task, assignments, attachments, event = null) {
    const ownAssignments = assignments.filter(assignment =>
        String(assignment.member_id) === String(state.memberId)
    );
    const roles = [...new Set(
        ownAssignments.map(assignment => assignment.role).filter(Boolean)
    )];
    const statuses = ownAssignments.map(assignmentStatus);
    const overallStatuses = assignments.map(assignmentStatus);
    const status = statuses.length && statuses.every(value => value === "completed")
        ? "completed"
        : statuses.includes("in_progress")
            ? "in_progress"
            : statuses.includes("pending_review")
                ? "pending_review"
                : "not_started";
    const overallStatus = overallStatuses.length && overallStatuses.every(value => value === "completed")
        ? "completed"
        : overallStatuses.includes("in_progress")
            ? "in_progress"
            : overallStatuses.includes("pending_review")
                ? "pending_review"
                : "not_started";
    const deadline = task.package_deadline_at ||
        task.package_deadline_date || "";

    return {
        id: task.task_id,
        workspaceId: task.workspace_id,
        taskNo: task.task_no,
        eventId: task.event_id,
        eventName: event?.event_label || "",
        taskType: task.task_type || "",
        submissionLabel: task.submission_label || "",
        title: task.task_title || task.submission_label || task.task_id,
        onAirAt: task.on_air_at || "",
        onAirDate: task.on_air_date || "",
        onAirTime: task.on_air_time || "",
        postedOnMainPage: task.posted_on_main_page,
        postMethod: task.post_method || "",
        postDone: task.post_done,
        group: roles.map(formatRoleLabel).join(", "),
        groupRoles: roles,
        deadline,
        deadlineTime: task.package_deadline_time || "",
        deadlineHasTime: Boolean(task.package_deadline_at || task.package_deadline_time),
        createdAt: "",
        isCancelled: task.is_cancelled === true,
        status,
        overallStatus,
        description: task.description || "",
        dependencies: [],
        attachments,
        assignments
    };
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

function resolveTaskDependencies(tasks) {
    tasks.forEach(task => {
        const byReference = new Map();
        tasks.filter(candidate => String(candidate.eventId) === String(task.eventId))
            .forEach(candidate => {
                const ordinal = candidate.submissionLabel.match(/^(\d+)\./)?.[1];
                [candidate.id, candidate.taskNo,
                    candidate.taskNo != null ? `T${candidate.taskNo}` : "",
                    ordinal ? `T${ordinal}` : ""]
                    .filter(Boolean)
                    .forEach(reference => byReference.set(normalizedTaskReference(reference), candidate));
            });
        task.dependencies = dependencyReferences(task.description).map(reference => ({
            reference,
            task: byReference.get(normalizedTaskReference(reference)) || null
        }));
    });
}

function assignmentStatus(assignment = {}) {
    if (assignment.is_done === true) return "completed";

    const status = String(assignment.assignment_state || "")
        .toLowerCase()
        .trim()
        .replaceAll(" ", "_");

    if (["in_progress", "doing", "processing"].includes(status)) {
        return "in_progress";
    }

    if (["pending_review", "review", "waiting_review"].includes(status)) {
        return "pending_review";
    }

    if (["completed", "complete", "done"].includes(status)) {
        return "completed";
    }

    return "not_started";
}

function statusLabel(status) {
    return {
        not_started: "Chưa bắt đầu",
        in_progress: "Đang thực hiện",
        pending_review: "Chờ duyệt",
        completed: "Đã hoàn thành"
    }[status] || status || "Chưa cập nhật";
}

function formatDate(value) {
    if (!value) return "Chưa cập nhật";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return escapeHTML(value);
    }

    return new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN").format(date);
}

function formatDeadline(task) {
    if (!task.deadline) return "Chưa cập nhật";

    const value = String(task.deadline);
    const dateValue = /^\d{4}-\d{2}-\d{2}$/.test(value) && task.deadlineTime
        ? `${value}T${task.deadlineTime}`
        : value;
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        ...(task.deadlineHasTime ? { hour: "2-digit", minute: "2-digit" } : {})
    }).format(date);
}

function formatOnAir(task) {
    const value = task.onAirAt || task.onAirDate;
    if (!value) return "—";

    const dateValue = task.onAirAt ||
        (task.onAirTime ? `${task.onAirDate}T${task.onAirTime}` : task.onAirDate);
    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return String(value);

    return new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        ...(task.onAirAt || task.onAirTime ? { hour: "2-digit", minute: "2-digit" } : {})
    }).format(date);
}

function publicationStatus(task) {
    const posted = task.postDone === true ? "Đã đăng" :
        task.postDone === false ? "Chưa đăng" : "";
    const page = task.postedOnMainPage === true ? "Trang chính" : "";
    return [posted, page, task.postMethod].filter(Boolean).join(" · ") || "—";
}

/* ==========================================
   LOAD DATA
========================================== */

async function loadMyTasks() {
    if (!state.db?.from) {
        showTaskLoadError("Không tìm thấy kết nối Supabase.");
        return;
    }

    el.tableBody.innerHTML = `
        <tr>
            <td colspan="5" class="table-message">
                Đang tải danh sách công việc...
            </td>
        </tr>
    `;

    try {
        const { data: sessionData, error: sessionError } = await state.db.auth.getSession();
        if (sessionError) throw sessionError;
        const user = sessionData.session?.user || null;
        state.currentUser = user;
        state.currentUserId = user?.id || null;

        const configuredMemberId =
            window.MY_TASKS_CONFIG?.memberId ||
            window.TASK_LIST_CONFIG?.memberId;

        const membershipQuery = user
            ? state.db.from("team_members")
                .select("member_id, account_role, workspace_id")
                .eq("user_id", user.id)
                .maybeSingle()
            : configuredMemberId
                ? state.db.from("team_members")
                    .select("member_id, account_role, workspace_id")
                    .eq("member_id", configuredMemberId)
                    .maybeSingle()
                : Promise.resolve({ data: null, error: null });
        const { data: membership, error: membershipError } = await membershipQuery;
        if (membershipError) throw membershipError;

        state.accountRole = String(membership?.account_role || user?.app_metadata?.role || "")
            .trim()
            .toLocaleLowerCase("vi");
        state.isTeamLeader = ["leader", "team_leader", "trưởng nhóm"].includes(state.accountRole);
        state.workspaceId = membership?.workspace_id ||
            user?.app_metadata?.workspace_id ||
            null;
        state.memberId = configuredMemberId
            ? String(configuredMemberId)
            : membership?.member_id ||
                user?.user_metadata?.member_id ||
                user?.app_metadata?.member_id ||
                null;
        if (state.workspaceId) {
            const { data: workspaceMembers, error: workspaceMembersError } = await state.db
                .from("team_members")
                .select("member_id, user_id, account_role")
                .eq("workspace_id", state.workspaceId);
            if (workspaceMembersError) throw workspaceMembersError;
            state.workspaceMemberIds = new Set((workspaceMembers || [])
                .filter(member => member.member_id != null)
                .map(member => String(member.member_id)));
            state.workspaceMentionUsers = new Map((workspaceMembers || [])
                .filter(member => member.member_id != null && member.user_id != null)
                .map(member => [String(member.member_id), {
                    id: member.user_id,
                    role: member.account_role || "member"
                }]));
        }

        if (!state.memberId && !state.isTeamLeader) {
            state.tasks = [];
            state.allTasks = [];
            updateStatistics(null);
            applyFilters();
            updateOverallProgress(null);
            showTaskLoadError("Tài khoản chưa được liên kết với thành viên. Hãy thêm liên kết trong bảng team_members.");
            return;
        }

        const [assignmentsResult, eventsResult, membersResult] = await Promise.all([
            state.db
                .from("task_assignments")
                .select("task_id, role, assignment_state, member_id, is_done"),
            state.db
                .from("events")
                .select("event_id, event_label, is_completed"),
            state.db
                .from("members")
                .select("member_id, member_label, email, member_roles(role)")
        ]);

        if (assignmentsResult.error) throw assignmentsResult.error;
        if (eventsResult.error) throw eventsResult.error;
        if (membersResult.error) throw membersResult.error;

        state.memberContacts = new Map((membersResult.data || []).map(member => [
            String(member.member_id),
            { name: member.member_label || String(member.member_id), email: member.email || "" }
        ]));
        state.workspaceDepartments = new Map();
        (membersResult.data || []).forEach(member => {
            const memberId = String(member.member_id || "");
            if (!state.workspaceMemberIds.has(memberId)) return;
            const roles = Array.isArray(member.member_roles) ? member.member_roles : [];
            roles.forEach(memberRole => {
                const department = normalizeMentionDepartment(memberRole.role);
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

        const activeEventIds = new Set(
            (eventsResult.data || [])
                .filter(event => event.is_completed !== true)
                .map(event => String(event.event_id))
        );
        const eventsById = new Map((eventsResult.data || []).map(event => [
            String(event.event_id), event
        ]));
        const assignmentsByTask = new Map();
        (assignmentsResult.data || []).forEach(assignment => {
            const taskAssignments =
                assignmentsByTask.get(assignment.task_id) || [];
            taskAssignments.push(assignment);
            assignmentsByTask.set(assignment.task_id, taskAssignments);
        });

        const taskIds = [...assignmentsByTask.entries()]
            .filter(([, assignments]) => state.memberId && assignments.some(assignment =>
                String(assignment.member_id) === String(state.memberId)
            ))
            .map(([taskId]) => taskId);
        if (!taskIds.length && !state.isTeamLeader) {
            state.tasks = [];
            state.allTasks = [];
            state.page = 1;
            updateStatistics(null);
            applyFilters();
            updateOverallProgress(null);
            return;
        }

        const { data: tasks, error: tasksError } = await state.db
            .from("tasks")
            .select(`
                task_id, workspace_id, task_no, event_id, task_title, task_type,
                submission_label, description, on_air_date, on_air_time,
                on_air_at, package_deadline_date, package_deadline_time,
                package_deadline_at, posted_on_main_page, post_method,
                is_cancelled, post_done, data_quality_flag
            `);

        if (tasksError) throw tasksError;

        const activeEventTasks = (tasks || []).filter(task =>
            task.event_id != null && activeEventIds.has(String(task.event_id))
        );
        const activeTasksForMember = activeEventTasks.filter(task =>
            taskIds.some(taskId => String(taskId) === String(task.task_id))
        );
        if (!activeTasksForMember.length && !state.isTeamLeader) {
            state.tasks = [];
            state.allTasks = [];
            state.page = 1;
            updateStatistics(null);
            applyFilters();
            updateOverallProgress(null);
            return;
        }

        const attachmentsResult = activeEventTasks.length
            ? await state.db
                .from("task_attachments")
                .select("attachment_id, task_id, file_name, file_url, file_type, file_size, uploaded_by, created_at")
                .in("task_id", activeEventTasks.map(task => task.task_id))
                .order("created_at", { ascending: false })
            : { data: [], error: null };
        const { data: attachments, error: attachmentsError } = attachmentsResult;

        if (attachmentsError) throw attachmentsError;

        const attachmentsByTask = new Map();
        (attachments || []).forEach(attachment => {
            const taskAttachments = attachmentsByTask.get(attachment.task_id) || [];
            taskAttachments.push(attachment);
            attachmentsByTask.set(attachment.task_id, taskAttachments);
        });

        state.allTasks = activeEventTasks.map(task => normalizeTask(
                task,
                assignmentsByTask.get(task.task_id) || [],
                attachmentsByTask.get(task.task_id) || [],
                eventsById.get(String(task.event_id))
            ));
        resolveTaskDependencies(state.allTasks);
        state.tasks = state.allTasks.filter(task => !task.isCancelled && taskIds.some(taskId =>
            String(taskId) === String(task.id)
        ));

        state.page = 1;

        updateStatistics(null);
        applyFilters();
        updateOverallProgress(null);

    } catch (error) {
        console.error("Lỗi tải công việc:", error);
        showTaskLoadError("Không thể tải công việc. Kiểm tra kết nối và quyền truy cập Supabase.");
        updateStatistics(null);
        updateOverallProgress(null);
    }

    refreshIcons();
}

function showTaskLoadError(message) {
    el.tableBody.innerHTML = `
        <tr>
            <td colspan="5" class="table-message">${escapeHTML(message)}</td>
        </tr>
    `;
    el.tableInfo.textContent = message;
}

/* ==========================================
   STATISTICS
========================================== */

function updateStatistics(summary) {
    const counts = {
        total: summary?.total ?? state.tasks.length,

        not_started: summary?.not_started ??
            state.tasks.filter(t => t.status === "not_started").length,

        in_progress: summary?.in_progress ??
            state.tasks.filter(t => t.status === "in_progress").length,

        completed: summary?.completed ??
            state.tasks.filter(t => t.status === "completed").length
    };

    document.getElementById("totalTasksCount").textContent =
        counts.total;

    document.getElementById("notStartedCount").textContent =
        counts.not_started;

    document.getElementById("inProgressCount").textContent =
        counts.in_progress;

    document.getElementById("completedCount").textContent =
        counts.completed;

    const overdueCount = state.tasks.filter(task => getOverdueDays(task) > 0).length;
    document.getElementById("overdueTasksCount").textContent = overdueCount;
    document.getElementById("overdueTasksTabCount").textContent = overdueCount;
    renderTeamUpcomingTaskAlert();
}

function updateOverallProgress(summary) {
    const total = Number(
        summary?.total ?? state.tasks.length
    );

    const completed = Number(
        summary?.completed ??
        state.tasks.filter(t => t.status === "completed").length
    );

    const percentage = summary?.overall_progress != null
        ? Math.max(0, Math.min(100, Number(summary.overall_progress)))
        : (total ? Math.round(completed / total * 100) : 0);

    document.getElementById("overallProgressValue").textContent =
        total ? `${percentage}%` : "—";

    document.getElementById("overallProgressBar").style.width =
        total ? `${percentage}%` : "0%";

    document.getElementById("overallProgressDescription").textContent =
        total
            ? `Đã hoàn thành ${completed}/${total} công việc.`
            : "Chưa có dữ liệu công việc.";
}

/* ==========================================
   SEARCH AND FILTER
========================================== */

function applyFilters() {
    const keyword = state.keyword.toLocaleLowerCase("vi");

    state.filteredTasks = state.tasks.filter(task => {
        const matchesKeyword =
            !keyword ||
            task.title.toLocaleLowerCase("vi").includes(keyword) ||
            task.group.toLocaleLowerCase("vi").includes(keyword);

        const matchesStatus =
            state.status === "all" ||
            task.status === state.status;

        const matchesOverdue =
            !state.overdueOnly ||
            getOverdueDays(task) > 0;

        const matchesGroup =
            !state.group ||
            task.groupRoles.some(role =>
                role.toLowerCase() === state.group.toLowerCase()
            );

        return matchesKeyword &&
               matchesStatus &&
               matchesOverdue &&
               matchesGroup;
    });

    const totalPages = Math.max(
        1,
        Math.ceil(state.filteredTasks.length / PAGE_SIZE)
    );

    state.page = Math.min(state.page, totalPages);

    renderTaskTable();
}

/* ==========================================
   RENDER TASK TABLE
========================================== */

function renderTaskTable() {
    const totalPages = Math.max(
        1,
        Math.ceil(state.filteredTasks.length / PAGE_SIZE)
    );

    const start = (state.page - 1) * PAGE_SIZE;

    const pageTasks = state.filteredTasks.slice(
        start,
        start + PAGE_SIZE
    );

    if (!pageTasks.length) {
        el.tableBody.innerHTML = `
            <tr>
            <td colspan="5" class="table-message">
                    Không có công việc phù hợp.
                </td>
            </tr>
        `;
    } else {
        el.tableBody.innerHTML = pageTasks.map(task => {
            const overdueDays = getOverdueDays(task);
            const meta = [task.eventName, task.taskType].filter(Boolean).join(" · ");
            return `
            <tr class="${overdueDays ? "task-row-overdue" : ""}">
                <td class="task-name-cell" title="${escapeHTML(task.title)}">
                    <span class="task-name-value">
                    ${escapeHTML(task.title || "Chưa có tiêu đề")}
                    ${meta ? `<small class="task-row-meta">${escapeHTML(meta)}</small>` : ""}
                    </span>
                </td>

                <td>
                    <span class="group-chip">
                        ${escapeHTML(task.group || "—")}
                    </span>
                </td>

                <td>
                    <span class="deadline-cell">
                        <span>${escapeHTML(formatDeadline(task))}</span>
                        ${overdueDays
                            ? `<span class="overdue-badge">Trễ hạn · ${overdueDays} ngày</span>`
                            : ""}
                    </span>
                </td>

                <td>
                    <span class="status-chip status-${escapeHTML(task.status)}">
                        ${escapeHTML(statusLabel(task.status))}
                    </span>
                </td>

                <td>
                    <button type="button"
                        class="table-action-btn"
                        data-open-task="${escapeHTML(task.id)}">
                        Chi tiết
                        <i data-lucide="chevron-right"></i>
                    </button>
                </td>
            </tr>
        `;
        }).join("");
    }

    syncResponsiveTableLabels(el.tableBody);

    el.tableInfo.textContent = state.filteredTasks.length
        ? `Hiển thị ${start + 1}–${Math.min(
            start + PAGE_SIZE,
            state.filteredTasks.length
        )} trong ${state.filteredTasks.length} công việc`
        : "Không có công việc";

    el.currentPage.textContent =
        `${state.page} / ${totalPages}`;

    el.previousPage.disabled = state.page <= 1;
    el.nextPage.disabled = state.page >= totalPages;

    refreshIcons();
}

/* ==========================================
   MODAL CONTROL
========================================== */

function openModal(modal) {
    if (!modal) return;

    modal.hidden = false;
    document.body.classList.add("modal-open");

    refreshIcons();
}

function closeModal(modal) {
    if (!modal) return;

    modal.hidden = true;

    const hasOpenModal = [
        ...document.querySelectorAll(".modal-overlay")
    ].some(item => !item.hidden);

    if (!hasOpenModal) {
        document.body.classList.remove("modal-open");
    }
}

/* ==========================================
   TASK DETAIL POPUP
========================================== */

function openTaskDetail(taskId, navigation = "root") {
    const task = state.allTasks.find(item => String(item.id) === String(taskId));
    if (!task) return;

    if (navigation === "dependency" && state.selectedTask) {
        state.detailHistory.push(state.selectedTask.id);
    } else if (navigation === "root") {
        state.detailHistory = [];
    }
    state.selectedTask = task;
    renderTaskDetail(task);
    openModal(el.detailModal);
    loadMyTaskComments(task);
    refreshTaskAttachments(task).catch(error => {
        console.error("Không thể tải sản phẩm của công việc:", error);
        if (state.selectedTask !== task) return;
        const productList = document.getElementById("submissionLinkSaved");
        if (productList) {
            productList.innerHTML = '<p class="attachment-empty">Không thể tải sản phẩm. Vui lòng thử lại.</p>';
        }
    });
}

async function refreshTaskAttachments(task) {
    const { data, error } = await state.db
        .from("task_attachments")
        .select("attachment_id, task_id, file_name, file_url, file_type, file_size, uploaded_by, created_at")
        .eq("task_id", task.id)
        .order("created_at", { ascending: false });

    if (error) throw error;

    const visibleAttachments = data || [];
    const visibleUrls = new Set(visibleAttachments.map(attachment =>
        `${attachment.uploaded_by}:${attachment.file_url}`
    ));
    const pendingAttachments = (task.attachments || []).filter(attachment =>
        !attachment.attachment_id &&
        !visibleUrls.has(`${attachment.uploaded_by}:${attachment.file_url}`)
    );
    task.attachments = [...pendingAttachments, ...visibleAttachments];

    if (state.selectedTask !== task) return;
    const hasAssignment = task.assignments.some(assignment =>
        String(assignment.member_id) === String(state.memberId)
    );
    const productList = document.getElementById("submissionLinkSaved");
    if (productList) {
        productList.innerHTML = renderSavedAttachments(
            task.attachments,
            hasAssignment || state.isTeamLeader
        );
        refreshIcons();
    }
}

function goBackToPreviousTask() {
    const previousTaskId = state.detailHistory.pop();
    if (previousTaskId) openTaskDetail(previousTaskId, "back");
}

function renderSavedAttachments(attachments, canDelete = true) {
    return attachments.length
        ? attachments.map(attachment => {
            const safeUrl = getSafeSubmissionUrl(attachment.file_url);
            const content = `
                <i data-lucide="${safeUrl ? "link" : "file-warning"}"></i>
                <span><strong>${escapeHTML(attachment.file_name || "Link bài làm")}</strong><small>${escapeHTML(safeUrl ? formatDate(attachment.created_at) : "URL không hợp lệ")}</small></span>`;
            const item = safeUrl
                ? `<a class="attachment-item" href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer">${content}</a>`
                : `<div class="attachment-item">${content}</div>`;
            const deleteButton = canDelete && attachment.attachment_id &&
                (state.isTeamLeader ||
                    String(attachment.uploaded_by) === String(state.memberId))
                ? `<button type="button" class="attachment-delete" data-delete-attachment="${escapeHTML(attachment.attachment_id)}" aria-label="Xóa ${escapeHTML(attachment.file_name || "link bài làm")}">Xóa</button>`
                : "";

            return `<div class="attachment-row">${item}${deleteButton}</div>`;
        }).join("")
        : '<p class="attachment-empty">Chưa có sản phẩm hoặc link nào được lưu cho công việc.</p>';
}

function renderMyTaskComments(comments = []) {
    const list = document.getElementById("myTaskCommentList");
    const count = document.getElementById("myTaskCommentCount");
    if (!list) return;

    if (count) {
        count.textContent = String(comments.filter(comment => !comment.is_deleted).length);
    }
    if (!comments.length) {
        list.innerHTML = '<p class="comment-empty">Chưa có bình luận nào.</p>';
        return;
    }

    const commentsById = new Map(comments.map(comment =>
        [String(comment.comment_id), comment]
    ));
    const repliesByParent = new Map();
    comments.forEach(comment => {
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
                dateStyle: "medium",
                timeStyle: "short"
            }).format(createdAt);
        const replies = repliesByParent.get(String(comment.comment_id)) || [];
        const canDelete = !comment.is_deleted && (
            state.isTeamLeader ||
            (state.currentUserId && String(comment.user_id) === String(state.currentUserId))
        );

        return `
            <article class="comment-item${comment.is_deleted ? " is-deleted" : ""}">
                <span class="comment-avatar" aria-hidden="true">${escapeHTML(initials)}</span>
                <div class="comment-main">
                    <div class="comment-heading">
                        <strong>${escapeHTML(authorName)}</strong>
                        <span class="comment-actions">
                            <time datetime="${escapeHTML(comment.created_at || "")}">${escapeHTML(timestamp)}</time>
                            ${canDelete ? `
                                <button type="button" class="comment-delete-button"
                                    data-delete-my-task-comment="${escapeHTML(comment.comment_id)}"
                                    aria-label="Xóa bình luận" title="Xóa bình luận">
                                    <i data-lucide="trash-2"></i>
                                </button>` : ""}
                        </span>
                    </div>
                    <p>${comment.is_deleted ? "Bình luận đã bị xóa." : renderCommentText(comment)}</p>
                    ${replies.length
                        ? `<div class="my-task-comment-replies">${replies.map(renderComment).join("")}</div>`
                        : ""}
                </div>
            </article>`;
    }

    const roots = comments.filter(comment =>
        !comment.parent_id || !commentsById.has(String(comment.parent_id))
    );
    list.innerHTML = roots.map(renderComment).join("");
    refreshIcons();
}

function canCommentOnMyTask(task) {
    if (!state.currentUserId || !task?.workspaceId || !state.workspaceId ||
        String(task.workspaceId) !== String(state.workspaceId)) return false;
    if (state.isTeamLeader) return true;
    if (!state.memberId) return false;

    const memberId = String(state.memberId);
    return (task.assignments || []).some(assignment => {
        const department = normalizeMentionDepartment(assignment.role).toLocaleLowerCase("vi");
        return state.workspaceDepartments.get(department)?.memberIds.has(memberId) === true;
    });
}

function renderCommentText(comment) {
    const content = String(comment.content || "");
    const names = [...new Set((Array.isArray(comment.mentions) ? comment.mentions : [])
        .map(mention => String(mention?.tag || mention?.name || "")
            .replace(/^@/, "")
            .trim())
        .filter(Boolean))]
        .sort((a, b) => b.length - a.length);
    if (!names.length) return escapeHTML(content);

    const mentionPattern = new RegExp(
        `@(${names.map(escapeRegExp).join("|")})(?=$|[\\s.,!?;:])`,
        "giu"
    );
    let rendered = "";
    let lastIndex = 0;
    let match;
    while ((match = mentionPattern.exec(content))) {
        rendered += escapeHTML(content.slice(lastIndex, match.index));
        rendered += `<span class="comment-mention">@${escapeHTML(match[1])}</span>`;
        lastIndex = mentionPattern.lastIndex;
    }
    return rendered + escapeHTML(content.slice(lastIndex));
}

function getTaskMentionCandidates() {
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
        const memberIds = [...department.memberIds];
        candidates.push({
            key: `department:${key}`,
            token: department.name,
            category: "department",
            description: `Ban ${department.name} · ${memberIds.length}`,
            memberIds
        });
    });

    workspaceMemberIds.forEach(memberId => {
        if (String(memberId) === String(state.memberId)) return;
        const contact = state.memberContacts.get(memberId);
        const name = contact?.name || memberId;
        candidates.push({
            key: `member:${memberId}`,
            token: name,
            category: "member",
            description: "Thành viên",
            memberIds: [memberId]
        });
    });
    return candidates;
}

function updateCommentMentionSuggestions(input) {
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
    const candidates = getTaskMentionCandidates()
        .filter(candidate =>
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
                            data-mention-candidate="${escapeHTML(candidate.key)}"
                            data-query-start="${queryStart}"
                            data-query-end="${cursor}">
                        <strong>@${escapeHTML(candidate.token)}</strong>
                        <small>${escapeHTML(candidate.description)}</small>
                    </button>
                `).join("")}
            </div>
        `;
    }).join("");
    suggestions.hidden = candidates.length === 0;
}

function insertCommentMention(suggestion) {
    const composer = suggestion.closest(".comment-composer");
    const input = composer?.querySelector("#myTaskCommentInput");
    const suggestions = composer?.querySelector(".comment-mention-suggestions");
    const candidate = getTaskMentionCandidates()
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

async function loadMyTaskComments(task) {
    const requestId = ++state.commentRequestId;
    const list = document.getElementById("myTaskCommentList");
    const status = document.getElementById("myTaskCommentStatus");
    if (!list) return;

    state.commentRows = [];
    list.innerHTML = '<p class="comment-empty">Đang tải bình luận...</p>';
    status.hidden = true;
    status.textContent = "";

    const { data, error } = await state.db
        .from("task_comments")
        .select("comment_id, parent_id, user_id, author_name, author_role, content, mentions, is_deleted, created_at")
        .eq("task_id", task.id)
        .eq("workspace_id", task.workspaceId)
        .order("created_at", { ascending: true });

    if (requestId !== state.commentRequestId || state.selectedTask !== task) return;
    if (error) {
        console.error("Không thể tải bình luận của công việc:", error);
        list.innerHTML = "";
        status.textContent = "Không thể tải bình luận. Vui lòng thử lại.";
        status.hidden = false;
        status.classList.add("is-error");
        return;
    }

    status.textContent = "";
    status.classList.remove("is-error");
    state.commentRows = data || [];
    renderMyTaskComments(state.commentRows);
}

async function deleteMyTaskComment(commentId, button) {
    const task = state.selectedTask;
    const comment = state.commentRows.find(row =>
        String(row.comment_id) === String(commentId)
    );
    const isAuthor = comment &&
        String(comment.user_id) === String(state.currentUserId);
    if (!task || !comment || comment.is_deleted ||
        (!state.isTeamLeader && !isAuthor)) return;
    if (!await window.AppFeedback.confirm({
        title: "Xóa bình luận?",
        message: "Bình luận này sẽ bị xóa khỏi công việc.",
        confirmText: "Xóa bình luận",
        tone: "danger"
    })) return;

    const status = document.getElementById("myTaskCommentStatus");
    button.disabled = true;
    if (status) {
        status.textContent = "Đang xóa bình luận...";
        status.hidden = false;
        status.classList.remove("is-error");
    }

    try {
        let deleteQuery = state.db
            .from("task_comments")
            .delete()
            .eq("comment_id", commentId)
            .eq("task_id", task.id)
            .eq("workspace_id", task.workspaceId);
        if (!state.isTeamLeader) {
            deleteQuery = deleteQuery.eq("user_id", state.currentUserId);
        }
        const { data, error } = await deleteQuery.select("comment_id");
        if (error) throw error;
        if (!data?.length) {
            throw new Error("Không thể xóa bình luận này. Kiểm tra quyền truy cập.");
        }

        await loadMyTaskComments(task);
        if (state.selectedTask === task && status) {
            status.textContent = "Đã xóa bình luận.";
            status.hidden = false;
            status.classList.remove("is-error");
        }
    } catch (error) {
        console.error("Không thể xóa bình luận của công việc:", error);
        if (state.selectedTask === task && status) {
            status.textContent = "Không thể xóa bình luận. Vui lòng thử lại.";
            status.hidden = false;
            status.classList.add("is-error");
        }
    } finally {
        if (button.isConnected) button.disabled = false;
    }
}

async function submitMyTaskComment(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const task = state.selectedTask;
    const input = form.querySelector("#myTaskCommentInput");
    const submitButton = form.querySelector("button[type='submit']");
    const status = document.getElementById("myTaskCommentStatus");
    const content = input?.value.trim();
    if (!task || !state.currentUserId || !content) return;
    if (!canCommentOnMyTask(task)) {
        if (status) {
            status.textContent = "Bạn chỉ có thể bình luận công việc thuộc ban của mình.";
            status.hidden = false;
            status.classList.add("is-error");
        }
        return;
    }

    submitButton.disabled = true;
    if (status) {
        status.textContent = "Đang gửi bình luận...";
        status.hidden = false;
        status.classList.remove("is-error");
    }

    const mentions = [...new Map(state.selectedCommentMentions
        .filter(mention => content.includes(mention.token))
        .flatMap(mention => mention.category === "all"
            ? [[`all:${mention.token}`, { type: "all", tag: mention.label }]]
            : mention.memberIds.flatMap(memberId => {
                const recipient = state.workspaceMentionUsers.get(String(memberId));
                if (!recipient) return [];
                const contact = state.memberContacts.get(String(memberId));
                const entry = {
                    type: "user",
                    id: recipient.id,
                    name: contact?.name || mention.label,
                    email: contact?.email || "",
                    role: recipient.role,
                    tag: mention.label
                };
                return [[`${recipient.id}:${mention.token.toLocaleLowerCase("vi")}`, entry]];
            }))).values()];

    try {
        const { error } = await state.db.rpc("aecpt_create_comment", {
            p_task_id: task.id,
            p_parent_id: null,
            p_content: content,
            p_mentions: mentions
        });
        if (error) throw error;

        input.value = "";
        state.selectedCommentMentions = [];
        const suggestions = form.closest(".comment-composer")
            ?.querySelector(".comment-mention-suggestions");
        if (suggestions) suggestions.hidden = true;
        await loadMyTaskComments(task);
    } catch (error) {
        console.error("Không thể gửi bình luận của công việc:", error);
        if (state.selectedTask === task && status) {
            status.textContent = "Không thể gửi bình luận. Vui lòng thử lại.";
            status.hidden = false;
            status.classList.add("is-error");
        }
    } finally {
        if (state.selectedTask === task && submitButton.isConnected) {
            submitButton.disabled = false;
        }
    }
}

/* ==========================================
   RENDER TASK DETAIL
========================================== */

function renderTaskDetail(task) {
    state.selectedCommentMentions = [];
    const hasAssignment = task.assignments.some(assignment =>
        String(assignment.member_id) === String(state.memberId)
    );
    const detailStatus = hasAssignment ? task.status : task.overallStatus;
    const overdueDays = getOverdueDays(task);
    const roles = task.assignments
        .map(assignment => assignment.role)
        .filter(Boolean)
        .map(formatRoleLabel);
    const attachments = task.attachments || [];
    const dependencies = task.dependencies?.length
        ? task.dependencies.map(dependency => {
            const prerequisite = dependency.task;
            const title = prerequisite?.title || dependency.reference;
            const status = prerequisite?.overallStatus;
            const statusClass = prerequisite?.isCancelled ? "cancelled" : status || "not_started";
            const statusText = prerequisite?.isCancelled
                ? "Đã hủy"
                : prerequisite ? statusLabel(status) : "Không tìm thấy";
            return `<li class="dependency-item">
                <button type="button" class="dependency-task" data-open-dependency="${escapeHTML(prerequisite?.id || "")}" ${prerequisite ? "" : "disabled"}>
                    <strong>${escapeHTML(title)}</strong>
                    <small>${escapeHTML(prerequisite?.id || "Không tìm thấy công việc")}</small>
                    <span class="dependency-open-label">Xem chi tiết</span>
                </button>
                <span class="status-chip status-${escapeHTML(statusClass)}">
                    ${escapeHTML(statusText)}
                </span>
            </li>`;
        }).join("")
        : '<p class="attachment-empty">Công việc này không phụ thuộc công việc nào khác.</p>';
    const assigneeContacts = task.assignments.length
        ? task.assignments.map(assignment => {
            const contact = state.memberContacts.get(String(assignment.member_id));
            const name = contact?.name || "Chưa xác định thành viên";
            const email = contact?.email;
            return `<li class="assignee-contact">
                <span class="assignee-contact-info">
                    <strong>${escapeHTML(name)}</strong>
                    <small>${escapeHTML(assignment.role ? formatRoleLabel(assignment.role) : "Thành viên")}</small>
                </span>
                <span class="assignee-contact-status status-chip status-${escapeHTML(assignmentStatus(assignment))}">
                    ${escapeHTML(statusLabel(assignmentStatus(assignment)))}
                </span>
                ${email
                    ? `<a href="mailto:${escapeHTML(email)}">${escapeHTML(email)}</a>`
                    : '<span class="contact-unavailable">Chưa có email</span>'}
            </li>`;
        }).join("")
        : '<p class="attachment-empty">Công việc chưa có phân công.</p>';
    const savedAttachments = renderSavedAttachments(
        attachments,
        hasAssignment || state.isTeamLeader
    );

    el.detailContent.innerHTML = `
        <button type="button" class="detail-back-button" data-back-task ${state.detailHistory.length ? "" : "hidden"}>
            <i data-lucide="arrow-left"></i>
            <span>Quay lại công việc trước</span>
        </button>
        <section class="detail-section">
            <h1 class="detail-task-title">
                ${escapeHTML(task.title || "Chưa có tiêu đề")}
            </h1>

            <div class="task-status-priority">
                <span class="status-chip status-${escapeHTML(detailStatus)}">
                    ${escapeHTML(statusLabel(detailStatus))}
                </span>
                ${overdueDays
                    ? `<span class="overdue-badge detail-overdue-badge">Trễ hạn · ${overdueDays} ngày</span>`
                    : ""}
            </div>
        </section>

        <div class="task-meta-grid">
            <div class="meta-item">
                <span>Mã</span>
                <strong>${escapeHTML(task.id)}</strong>
            </div>
            <div class="meta-item">
                <span>Sự kiện</span>
                <strong>${escapeHTML(task.eventName || "—")}</strong>
            </div>
            <div class="meta-item">
                <span>Loại</span>
                <strong>${escapeHTML(task.taskType || "—")}</strong>
            </div>
            <div class="meta-item">
                <span>Deadline</span>
                <strong>${escapeHTML(formatDeadline(task))}</strong>
            </div>
            <div class="meta-item">
                <span>Lên sóng</span>
                <strong>${escapeHTML(formatOnAir(task))}</strong>
            </div>
            <div class="meta-item">
                <span>Đăng bài</span>
                <strong>${escapeHTML(publicationStatus(task))}</strong>
            </div>
            <div class="meta-item">
                <span>Nhóm</span>
                <strong>${escapeHTML(task.group || "Chưa cập nhật")}</strong>
            </div>
        </div>

        <section class="detail-section">
            <h3>Mô tả công việc</h3>
            <p class="detail-description">${escapeHTML(task.description || "Chưa có mô tả.")}</p>
        </section>

        <section class="detail-section">
            <h3>Công việc cần hoàn thành trước</h3>
            <ul class="dependency-list">${dependencies}</ul>
        </section>

        <section class="detail-section">
            <h3>Người phụ trách và liên hệ</h3>
            <ul class="assignee-contact-list">${assigneeContacts}</ul>
        </section>

        <section class="detail-section task-products-section">
            <h3 class="detail-icon-heading">
                <i data-lucide="package" aria-hidden="true"></i>
                Sản phẩm của công việc
            </h3>
            <div class="submission-link-saved attachment-list" id="submissionLinkSaved">${savedAttachments}</div>
        </section>

        <section class="detail-section">
            <h3>Vai trò được phân công</h3>
            <p class="detail-description">${escapeHTML(roles.join(", ") || "Chưa có vai trò")}</p>
        </section>

        ${hasAssignment ? `<section class="detail-section submission-section">
            <h3 class="detail-icon-heading">
                <i data-lucide="link" aria-hidden="true"></i>
                Link bài đã làm
            </h3>
            <form id="submissionLinkForm" class="submission-link-form">
                <label for="submissionNameInput">Tên link (không bắt buộc)</label>
                <div class="submission-link-controls">
                    <input type="text" id="submissionNameInput" name="attachmentName"
                           maxlength="120" placeholder="Ví dụ: Bản thiết kế hoàn chỉnh">
                </div>
                <label for="submissionLinkInput">Địa chỉ link bài làm</label>
                <div class="submission-link-controls">
                    <input type="url" id="submissionLinkInput" name="submissionLink"
                           placeholder="https://drive.google.com/..." autocomplete="url" required>
                    <button type="submit" class="primary-action">
                        <i data-lucide="upload" aria-hidden="true"></i>
                        Lưu link
                    </button>
                </div>
                <p class="submission-link-message" id="submissionLinkMessage"
                   role="status" aria-live="polite"></p>
            </form>
        </section>` : ""}
        <section class="detail-section task-comments-section">
            <div class="section-heading">
                <h3><i data-lucide="message-circle" aria-hidden="true"></i> Bình luận</h3>
                <span id="myTaskCommentCount">0</span>
            </div>
            <p class="comment-status" id="myTaskCommentStatus" role="status" hidden></p>
            <div class="comment-list" id="myTaskCommentList">
                <p class="comment-empty">Đang tải bình luận...</p>
            </div>
            ${canCommentOnMyTask(task) ? `
                <div class="comment-composer">
                    <form class="comment-form" id="myTaskCommentForm">
                        <input type="text" id="myTaskCommentInput" maxlength="5000"
                               placeholder="Viết bình luận... Dùng @ để tag" aria-label="Viết bình luận" required>
                        <button type="submit" aria-label="Gửi bình luận">
                            <i data-lucide="send"></i>
                        </button>
                    </form>
                    <div class="comment-mention-suggestions" role="listbox"
                         aria-label="Thành viên để tag" hidden></div>
                </div>
            ` : state.currentUserId ? `
                <p class="comment-permission-note">Bạn chỉ có thể bình luận công việc thuộc ban của mình.</p>
            ` : ""}
        </section>
    `;

    const statusInput = document.getElementById("taskStatusInput");
    if (statusInput) {
        statusInput.value = detailStatus;
        const completedOption = statusInput.querySelector('option[value="completed"]');
        if (completedOption) completedOption.hidden = !state.isTeamLeader;
    }
    document.getElementById("progressTaskTitle").textContent = task.title;
    document.getElementById("progressTaskGroup").textContent = task.group || "—";

    document.getElementById("startTaskBtn").hidden =
        !hasAssignment || task.status !== "not_started";

    const completeTaskButton = document.getElementById("completeTaskBtn");
    completeTaskButton.hidden =
        !state.isTeamLeader || !hasAssignment || task.overallStatus === "completed";
    document.querySelector(".detail-footer-row")
        .classList.toggle("single-action", completeTaskButton.hidden);
    document.querySelector(".task-detail-footer").hidden = !hasAssignment;

    refreshIcons();
    const commentInput = document.getElementById("myTaskCommentInput");
    commentInput?.addEventListener("input", () => {
        state.selectedCommentMentions = state.selectedCommentMentions
            .filter(mention => commentInput.value.includes(mention.token));
        updateCommentMentionSuggestions(commentInput);
    });
}

function getSafeSubmissionUrl(value) {
    if (!value) return "";

    try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch {
        return "";
    }
}

function getSubmissionFileName(value) {
    const url = new URL(value);
    const pathName = url.pathname.split("/").filter(Boolean).pop();
    return pathName?.includes(".") ? pathName : url.hostname;
}

async function saveTaskSubmissionLink(event) {
    event.preventDefault();

    const task = state.selectedTask;
    if (!task || !state.memberId) {
        throw new Error("Không xác định được thành viên hoặc công việc.");
    }

    const form = event.target;
    const input = form.elements.submissionLink;
    const nameInput = form.elements.attachmentName;
    const message = form.querySelector("#submissionLinkMessage");
    const saveButton = form.querySelector('[type="submit"]');
    const submissionLink = input.value.trim();

    if (submissionLink && !getSafeSubmissionUrl(submissionLink)) {
        input.setCustomValidity("Vui lòng nhập link bắt đầu bằng http:// hoặc https://.");
        input.reportValidity();
        input.setCustomValidity("");
        return;
    }

    if (!submissionLink) {
        input.setCustomValidity("Vui lòng nhập link bài làm.");
        input.reportValidity();
        input.setCustomValidity("");
        return;
    }

    const fileName = nameInput.value.trim() || getSubmissionFileName(submissionLink);
    const existingAttachment = (task.attachments || []).find(attachment =>
        attachment.uploaded_by === state.memberId && attachment.file_url === submissionLink
    );
    if (existingAttachment) {
        message.textContent = "Link này đã được lưu cho công việc.";
        message.classList.add("is-success");
        return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Đang lưu...";
    message.textContent = "";
    message.classList.remove("is-error", "is-success");

    try {
        const { data, error } = await state.db
            .from("task_attachments")
            .insert({
                task_id: task.id,
                file_name: fileName,
                file_url: submissionLink,
                file_type: "text/uri-list",
                uploaded_by: state.memberId
            })
            .select("attachment_id, task_id, file_name, file_url, file_type, file_size, uploaded_by, created_at")
            .single();

        if (error) throw error;

        task.attachments = [data, ...(task.attachments || [])];
        document.getElementById("submissionLinkSaved").innerHTML =
            renderSavedAttachments(task.attachments);
        refreshIcons();
        input.value = "";
        nameInput.value = "";
        message.textContent = "Đã lưu link vào tệp đính kèm của công việc.";
        message.classList.add("is-success");
    } catch (error) {
        console.error("Lỗi lưu link bài làm:", error);
        message.textContent = "Không thể lưu link bài làm. Vui lòng thử lại.";
        message.classList.add("is-error");
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = "Lưu link";
    }
}

async function deleteTaskAttachment(attachmentId, button) {
    const task = state.selectedTask;
    if (!task || (!state.isTeamLeader && !state.memberId)) return;

    const attachment = (task.attachments || []).find(item =>
        String(item.attachment_id) === String(attachmentId) &&
        (state.isTeamLeader ||
            String(item.uploaded_by) === String(state.memberId))
    );
    if (!attachment || !await window.AppFeedback.confirm({
        title: "Xóa link bài làm?",
        message: `Link "${attachment.file_name || "Link bài làm"}" sẽ bị xóa khỏi công việc.`,
        confirmText: "Xóa link",
        tone: "danger"
    })) return;

    button.disabled = true;
    button.textContent = "Đang xóa...";
    const message = document.getElementById("submissionLinkMessage");

    try {
        const { data, error } = await state.db
            .from("task_attachments")
            .delete()
            .eq("attachment_id", attachment.attachment_id)
            .eq("task_id", task.id)
            .select("attachment_id");

        if (error) throw error;
        if (!data?.length) {
            throw new Error("Không xóa được link. Hãy kiểm tra quyền truy cập của bạn.");
        }

        task.attachments = task.attachments.filter(item =>
            String(item.attachment_id) !== String(attachmentId)
        );
        const productList = document.getElementById("submissionLinkSaved");
        if (productList) {
            const hasAssignment = task.assignments.some(assignment =>
                String(assignment.member_id) === String(state.memberId)
            );
            productList.innerHTML = renderSavedAttachments(
                task.attachments,
                hasAssignment || state.isTeamLeader
            );
        }
        if (message) {
            message.textContent = "Đã xóa link bài làm.";
            message.classList.remove("is-error");
            message.classList.add("is-success");
        }
        window.AppFeedback.toast("Đã xóa link bài làm.");
        refreshIcons();
    } catch (error) {
        console.error("Lỗi xóa link bài làm:", error);
        if (message) {
            message.textContent = "Không thể xóa link bài làm. Vui lòng thử lại.";
            message.classList.remove("is-success");
            message.classList.add("is-error");
        }
        window.AppFeedback.toast("Không thể xóa link bài làm. Vui lòng thử lại.", "error");
        button.disabled = false;
        button.textContent = "Xóa";
    }
}

/* ==========================================
   UPDATE PROGRESS POPUP
========================================== */

function openProgressModal() {
    if (!state.selectedTask) return;

    const task = state.selectedTask;

    document.getElementById("progressTaskTitle").textContent =
        task.title || "";

    document.getElementById("progressTaskGroup").textContent =
        task.group || "";

    document.getElementById("taskStatusInput").value =
        task.status;

    openModal(el.progressModal);
}


/* ==========================================
   SAVE PROGRESS
========================================== */

async function submitProgress(event) {
    event.preventDefault();

    if (!state.selectedTask) return;

    const form = event.currentTarget;
    const status = document.getElementById("taskStatusInput").value;

    const submitButton = form.querySelector('[type="submit"]');

    submitButton.disabled = true;
    submitButton.textContent = "Đang lưu...";

    try {
        await updateTaskStatus(status);

    } catch (error) {
        console.error("Lỗi cập nhật tiến độ:", error);
        window.AppFeedback.toast("Không thể cập nhật trạng thái. Vui lòng thử lại.", "error");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Lưu cập nhật";
    }
}


/* ==========================================
   MARK TASK AS COMPLETED
========================================== */

async function markTaskComplete() {
    if (!state.selectedTask) return;
    if (!state.isTeamLeader) {
        window.AppFeedback.toast(
            "Chỉ trưởng nhóm mới có thể đánh dấu công việc hoàn thành.",
            "error"
        );
        return;
    }

    const button = document.getElementById("completeTaskBtn");

    button.disabled = true;

    try {
        await updateTaskStatus("completed");

    } catch (error) {
        console.error("Lỗi hoàn thành công việc:", error);
        window.AppFeedback.toast("Không thể cập nhật trạng thái. Vui lòng thử lại.", "error");

    } finally {
        button.disabled = false;
    }
}


/* ==========================================
   START TASK
========================================== */

async function startTask() {
    if (!state.selectedTask) return;

    const button = document.getElementById("startTaskBtn");

    button.disabled = true;

    try {
        await updateTaskStatus("in_progress");

    } catch (error) {
        console.error("Lỗi bắt đầu công việc:", error);

        window.AppFeedback.toast("Không thể cập nhật trạng thái. Vui lòng thử lại.", "error");

    } finally {
        button.disabled = false;
    }
}

async function updateTaskStatus(status) {
    if (!state.selectedTask || !state.memberId) {
        throw new Error("Không xác định được thành viên hoặc công việc.");
    }

    if (status === "completed" && !state.isTeamLeader) {
        throw new Error("Chỉ trưởng nhóm mới có thể đánh dấu công việc hoàn thành.");
    }

    let updateQuery = state.db
        .from("task_assignments")
        .update({
            assignment_state: status,
            is_done: status === "completed"
        })
        .eq("task_id", state.selectedTask.id);
    if (!(state.isTeamLeader && status === "completed")) {
        updateQuery = updateQuery.eq("member_id", state.memberId);
    }
    const { data, error } = await updateQuery.select("task_id");

    if (error) throw error;
    if (!data?.length) {
        throw new Error("Không có phân công nào được cập nhật. Kiểm tra quyền truy cập.");
    }

    const selectedTaskId = state.selectedTask.id;
    closeModal(el.progressModal);
    await loadMyTasks();
    openTaskDetail(selectedTaskId);
}


/* ==========================================
   EVENT: OPEN AND CLOSE POPUPS
========================================== */

document.addEventListener("mousedown", event => {
    if (event.target.closest(".comment-mention-suggestion")) {
        event.preventDefault();
    }
});

document.addEventListener("click", event => {
    const mentionSuggestion = event.target.closest("[data-mention-candidate]");
    if (mentionSuggestion) {
        insertCommentMention(mentionSuggestion);
        return;
    }
    const deleteCommentButton = event.target.closest("[data-delete-my-task-comment]");
    if (deleteCommentButton) {
        deleteMyTaskComment(
            deleteCommentButton.dataset.deleteMyTaskComment,
            deleteCommentButton
        );
        return;
    }

    document.querySelectorAll(".comment-mention-suggestions:not([hidden])")
        .forEach(suggestions => {
            if (!suggestions.closest(".comment-composer")?.contains(event.target)) {
                suggestions.hidden = true;
            }
        });

    const backButton = event.target.closest("[data-back-task]");
    if (backButton) {
        goBackToPreviousTask();
        return;
    }

    const dependencyButton = event.target.closest("[data-open-dependency]");
    if (dependencyButton) {
        openTaskDetail(dependencyButton.dataset.openDependency, "dependency");
        return;
    }

    const deleteAttachmentButton = event.target.closest("[data-delete-attachment]");
    if (deleteAttachmentButton) {
        deleteTaskAttachment(
            deleteAttachmentButton.dataset.deleteAttachment,
            deleteAttachmentButton
        );
        return;
    }

    // Mở popup chi tiết công việc
    const detailButton = event.target.closest("[data-open-task]");

    if (detailButton) {
        openTaskDetail(detailButton.dataset.openTask);
    }

    // Đóng popup bằng nút X hoặc Hủy
    const closeButton = event.target.closest("[data-close-modal]");

    if (closeButton) {
        const modal = document.getElementById(
            closeButton.dataset.closeModal
        );

        closeModal(modal);
    }

    // Click vùng nền bên ngoài popup
    if (event.target.classList.contains("modal-overlay")) {
        closeModal(event.target);
    }
});

document.addEventListener("submit", event => {
    if (event.target.id === "myTaskCommentForm") {
        submitMyTaskComment(event);
    } else if (event.target.id === "submissionLinkForm") {
        saveTaskSubmissionLink(event).catch(error => {
            console.error("Lỗi lưu link bài làm:", error);
            window.AppFeedback.toast("Không thể lưu link bài làm. Vui lòng thử lại.", "error");
        });
    }
});


/* ==========================================
   EVENT: STATUS FILTER
========================================== */

document.querySelectorAll(".status-tab").forEach(button => {

    button.addEventListener("click", () => {

        if (button.hasAttribute("data-overdue-filter")) {
            state.overdueOnly = !state.overdueOnly;
            if (state.overdueOnly) state.status = "all";
        } else {
            state.overdueOnly = false;
            state.status = button.dataset.status;
        }

        syncTaskFilterControls();
        state.page = 1;
        applyFilters();
    });

});

function syncTaskFilterControls() {
    document.querySelectorAll(".status-tab").forEach(tab => {
        const isOverdueTab = tab.hasAttribute("data-overdue-filter");
        const isActive = isOverdueTab
            ? state.overdueOnly
            : !state.overdueOnly && tab.dataset.status === state.status;
        tab.classList.toggle("active", isActive);
        if (isOverdueTab) tab.setAttribute("aria-pressed", String(state.overdueOnly));
    });

    const overdueCard = document.getElementById("overdueTasksCard");
    overdueCard.classList.toggle("is-active", state.overdueOnly);
    overdueCard.setAttribute("aria-pressed", String(state.overdueOnly));
}

document.getElementById("overdueTasksCard")?.addEventListener("click", () => {
    state.overdueOnly = !state.overdueOnly;
    if (state.overdueOnly) state.status = "all";
    syncTaskFilterControls();
    state.page = 1;
    applyFilters();
});


/* ==========================================
   EVENT: SEARCH
========================================== */

if (el.search) {

    el.search.addEventListener("input", event => {

        state.keyword = event.target.value.trim();

        state.page = 1;

        applyFilters();

    });

}


/* ==========================================
   EVENT: ADVANCED FILTERS
========================================== */

const filterToggle =
    document.getElementById("toggleTaskFilters");

if (filterToggle) {

    filterToggle.addEventListener("click", () => {

        const panel =
            document.getElementById("advancedTaskFilters");

        panel.hidden = !panel.hidden;
        filterToggle.setAttribute("aria-expanded", String(!panel.hidden));

    });

}

document.addEventListener("click", event => {
    const panel = document.getElementById("advancedTaskFilters");
    if (panel && !event.target.closest(".filter-menu-container") && !panel.hidden) {
        panel.hidden = true;
        filterToggle?.setAttribute("aria-expanded", "false");
    }
});

document.addEventListener("keydown", event => {
    const panel = document.getElementById("advancedTaskFilters");
    if (event.key === "Escape" && panel && !panel.hidden) {
        panel.hidden = true;
        filterToggle?.setAttribute("aria-expanded", "false");
        filterToggle?.focus();
    }
});


document.getElementById("groupFilter")
    ?.addEventListener("change", event => {

        state.group = event.target.value;

        state.page = 1;

        applyFilters();

    });

el.teamUpcomingDays?.addEventListener("change", event => {
    const inputValue = event.target.value.trim();
    const days = Number(inputValue);
    if (!inputValue || !Number.isSafeInteger(days) || days < 0) {
        event.target.value = String(state.deadlineWindowDays);
        return;
    }
    state.deadlineWindowDays = days;
    renderTeamUpcomingTaskAlert();
});


document.getElementById("resetTaskFilters")
?.addEventListener("click", () => {
    state.group = "";
    document.getElementById("groupFilter").value = "";
    state.overdueOnly = false;
    state.status = "all";
    syncTaskFilterControls();
    state.page = 1;
    applyFilters();
});


/* ==========================================
   EVENT: PAGINATION
========================================== */

el.previousPage?.addEventListener("click", () => {

    if (state.page > 1) {

        state.page--;

        renderTaskTable();

    }

});


el.nextPage?.addEventListener("click", () => {

    const totalPages = Math.ceil(
        state.filteredTasks.length / PAGE_SIZE
    );

    if (state.page < totalPages) {

        state.page++;

        renderTaskTable();

    }

});


/* ==========================================
   EVENT: POPUP ACTION BUTTONS
========================================== */

document.getElementById("openUpdateProgress")
    ?.addEventListener("click", openProgressModal);


document.getElementById("completeTaskBtn")
    ?.addEventListener("click", markTaskComplete);


document.getElementById("startTaskBtn")
    ?.addEventListener("click", startTask);


el.progressForm?.addEventListener(
    "submit",
    submitProgress
);


/* ==========================================
   EVENT: ESCAPE KEY
========================================== */

document.addEventListener("keydown", event => {

    if (event.key === "Escape") {

        closeModal(el.progressModal);

        closeModal(el.detailModal);

    }

});


/* ==========================================
   INITIALIZE
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    refreshIcons();

    loadMyTasks();

});
