(() => {
    "use strict";

    const STATUS_LABELS = {
        not_started: "Chưa bắt đầu",
        in_progress: "Đang thực hiện",
        pending_review: "Chờ duyệt",
        completed: "Đã hoàn thành"
    };

    const state = {
        db: window.supabaseClient,
        events: [],
        tasksByEvent: new Map(),
        memberNames: new Map(),
        memberEmails: new Map(),
        filtersByEvent: new Map(),
        year: "all",
        query: "",
        selectedTask: null
    };

    const dom = {
        search: document.getElementById("eventSearch"),
        year: document.getElementById("yearFilter"),
        count: document.getElementById("eventCount"),
        list: document.getElementById("eventList")
    };

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
    }

    function createIcons() {
        if (window.lucide) window.lucide.createIcons();
    }

    function formatDate(value) {
        if (!value) return "Chưa có dữ liệu";
        const date = new Date(`${value}T00:00:00`);
        return Number.isNaN(date.getTime())
            ? "Chưa có dữ liệu"
            : new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric"
            }).format(date);
    }

    function yearOf(date) {
        const year = String(date || "").slice(0, 4);
        return /^\d{4}$/.test(year) ? year : "";
    }

    function assignmentStatus(assignment) {
        if (assignment.is_done === true) return "completed";
        const value = String(assignment.assignment_state || "")
            .toLowerCase()
            .trim()
            .replaceAll(" ", "_");

        if (["in_progress", "doing", "processing"].includes(value)) return "in_progress";
        if (["pending_review", "review", "waiting_review"].includes(value)) return "pending_review";
        if (["completed", "complete", "done"].includes(value)) return "completed";
        return "not_started";
    }

    function taskStatus(task) {
        if (task.is_cancelled === true) return "cancelled";
        const assignments = (task.assignments || []).filter(assignment => assignment.member_id);
        if (!assignments.length) return "not_started";
        const statuses = assignments.map(assignmentStatus);
        if (statuses.every(status => status === "completed")) return "completed";
        if (statuses.includes("in_progress")) return "in_progress";
        if (statuses.includes("pending_review")) return "pending_review";
        return "not_started";
    }

    function taskStatusLabel(task) {
        return task.is_cancelled === true
            ? "Đã hủy"
            : STATUS_LABELS[taskStatus(task)];
    }

    function taskDeadline(task) {
        if (!task.package_deadline_date) return "Chưa có dữ liệu";
        const time = task.package_deadline_time
            ? ` · ${escapeHTML(task.package_deadline_time.slice(0, 5))}`
            : "";
        return `${escapeHTML(formatDate(task.package_deadline_date))}${time}`;
    }

    function renderYearOptions() {
        const years = [...new Set(state.events.flatMap(event => [
            yearOf(event.first_on_air_date),
            yearOf(event.last_on_air_date)
        ]).filter(Boolean))].sort((a, b) => b.localeCompare(a));
        dom.year.innerHTML = [
            ...years.map(year => `<option value="${year}">Năm ${year}</option>`),
            '<option value="all">Tất cả năm</option>'
        ].join("");
        if (state.year !== "all" && !years.includes(state.year)) {
            state.year = "all";
        }
        dom.year.value = state.year;
    }

    function filteredEvents() {
        return state.events
            .filter(event => {
                const startYear = Number(yearOf(event.first_on_air_date) || yearOf(event.last_on_air_date));
                const endYear = Number(yearOf(event.last_on_air_date) || yearOf(event.first_on_air_date));
                const includesYear = state.year === "all" ||
                    (startYear && endYear && startYear <= Number(state.year) && Number(state.year) <= endYear);
                const name = String(event.event_label || event.event_id || "").toLocaleLowerCase("vi");
                return includesYear && (!state.query || name.includes(state.query));
            })
            .sort((a, b) => String(b.last_on_air_date || "").localeCompare(String(a.last_on_air_date || "")));
    }

    function eventSummary(event) {
        const tasks = state.tasksByEvent.get(String(event.event_id)) || [];
        const completed = tasks.filter(task => taskStatus(task) === "completed").length;
        const active = tasks.filter(task => ["in_progress", "pending_review"].includes(taskStatus(task))).length;
        const notStarted = tasks.filter(task => taskStatus(task) === "not_started").length;
        const cancelled = tasks.filter(task => taskStatus(task) === "cancelled").length;
        return { tasks, completed, active, notStarted, cancelled };
    }

    function safeResultLink(value, label) {
        const raw = String(value || "").trim();
        if (!raw) return "Chưa có dữ liệu";
        try {
            const url = new URL(raw, window.location.href);
            if (!["http:", "https:"].includes(url.protocol)) return escapeHTML(raw);
            return `<a class="task-result-link" href="${escapeHTML(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label || "Mở liên kết")}</a>`;
        } catch {
            return escapeHTML(raw);
        }
    }

    function safeProductUrl(value) {
        try {
            const url = new URL(String(value || ""), window.location.href);
            return ["http:", "https:"].includes(url.protocol) ? url.href : "";
        } catch {
            return "";
        }
    }

    function ensureTaskDetailModal() {
        if (document.getElementById("historyTaskDetailModal")) return;
        const modal = document.createElement("div");
        modal.id = "historyTaskDetailModal";
        modal.className = "history-task-modal";
        modal.hidden = true;
        modal.innerHTML = `
            <section class="history-task-dialog" role="dialog" aria-modal="true" aria-labelledby="historyTaskDetailTitle">
                <header class="history-task-dialog-header">
                    <div>
                        <h2 id="historyTaskDetailTitle">Chi tiết công việc</h2>
                        <p id="historyTaskEventName"></p>
                    </div>
                    <button type="button" class="history-task-close" data-close-history-task aria-label="Đóng">
                        <i data-lucide="x"></i>
                    </button>
                </header>
                <div class="history-task-dialog-content" id="historyTaskDetailContent"></div>
            </section>`;
        document.body.appendChild(modal);
    }

    function showTaskDetail(eventId, taskId) {
        const task = (state.tasksByEvent.get(String(eventId)) || [])
            .find(item => String(item.task_id) === String(taskId));
        if (!task) return;

        const event = state.events.find(item => String(item.event_id) === String(eventId));
        const modal = document.getElementById("historyTaskDetailModal");
        const detailTitle = document.getElementById("historyTaskDetailTitle");
        const eventName = document.getElementById("historyTaskEventName");
        const detailContent = document.getElementById("historyTaskDetailContent");
        const assignments = (task.assignments || []).filter(assignment => assignment.member_id);
        const attachments = task.attachments || [];
        const products = attachments.length
            ? `<div class="history-product-list">${attachments.map(attachment => {
                const url = safeProductUrl(attachment.file_url);
                const name = attachment.file_name || "Sản phẩm công việc";
                const created = attachment.created_at ? new Date(attachment.created_at) : null;
                const addedAt = created && !Number.isNaN(created.getTime())
                    ? new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
                        dateStyle: "medium",
                        timeStyle: "short"
                    }).format(created)
                    : "Chưa rõ ngày cập nhật";
                const content = `<i data-lucide="${url ? "external-link" : "file-warning"}"></i>
                    <span><strong>${escapeHTML(name)}</strong><small>${escapeHTML(addedAt)}</small></span>`;
                return url
                    ? `<a class="history-product-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${content}</a>`
                    : `<div class="history-product-link is-invalid">${content}</div>`;
            }).join("")}</div>`
            : '<p class="history-detail-empty">Chưa có sản phẩm hoặc link nào được lưu cho công việc.</p>';
        const assignees = assignments.length
            ? `<ul class="history-assignee-list">${assignments.map(assignment => {
                const memberId = String(assignment.member_id);
                const name = state.memberNames.get(memberId) || memberId;
                const email = state.memberEmails.get(memberId);
                const status = assignmentStatus(assignment);
                return `<li>
                    <span><strong>${escapeHTML(name)}</strong><small>${escapeHTML(assignment.role || "Thành viên")}</small></span>
                    <span class="task-status ${status}">${escapeHTML(STATUS_LABELS[status] || "Chưa bắt đầu")}</span>
                    ${email
                        ? `<a href="mailto:${escapeHTML(email)}">${escapeHTML(email)}</a>`
                        : '<small class="history-detail-empty">Chưa có email</small>'}
                </li>`;
            }).join("")}</ul>`
            : '<p class="history-detail-empty">Công việc chưa được phân công.</p>';
        const status = taskStatus(task);

        detailTitle.textContent = task.task_title || task.submission_label || task.task_id;
        eventName.textContent = event?.event_label || `Sự kiện ${eventId}`;
        detailContent.innerHTML = `
            <div class="history-task-status-row">
                <span class="task-status ${status}">${escapeHTML(taskStatusLabel(task))}</span>
                <span>Mã công việc: ${escapeHTML(task.task_id)}</span>
            </div>
            <section class="history-task-detail-section">
                <h3>Mô tả công việc</h3>
                <p>${escapeHTML(task.description || "Chưa có mô tả.")}</p>
            </section>
            <section class="history-task-detail-section">
                <h3>Người phụ trách</h3>
                ${assignees}
            </section>
            <section class="history-task-detail-section">
                <h3>Hạn chót</h3>
                <p>${taskDeadline(task)}</p>
            </section>
            <section class="history-task-detail-section">
                <h3>Sản phẩm của công việc</h3>
                ${products}
            </section>`;
        modal.hidden = false;
        state.selectedTask = task;
        document.body.classList.add("history-task-modal-open");
        createIcons();
        modal.querySelector("[data-close-history-task]")?.focus();
    }

    function closeTaskDetail() {
        const modal = document.getElementById("historyTaskDetailModal");
        if (!modal) return;
        modal.hidden = true;
        state.selectedTask = null;
        document.body.classList.remove("history-task-modal-open");
    }

    function getEventFilter(eventId) {
        const id = String(eventId);
        if (!state.filtersByEvent.has(id)) {
            state.filtersByEvent.set(id, { query: "", status: "all", member: "all" });
        }
        return state.filtersByEvent.get(id);
    }

    function filteredTasks(eventId) {
        const tasks = state.tasksByEvent.get(String(eventId)) || [];
        const filter = getEventFilter(eventId);
        const query = filter.query.toLocaleLowerCase("vi");

        return tasks.filter(task => {
            const title = String(task.task_title || task.submission_label || task.task_id).toLocaleLowerCase("vi");
            const members = (task.assignments || []).map(assignment => String(assignment.member_id));
            const status = taskStatus(task);
            return (!query || title.includes(query)) &&
                (filter.status === "all" || status === filter.status) &&
                (filter.member === "all" || members.includes(filter.member));
        });
    }

    function taskTable(eventId) {
        const tasks = filteredTasks(eventId);
        if (!tasks.length) {
            return '<div class="task-empty">Không tìm thấy công việc phù hợp hoặc sự kiện chưa có công việc.</div>';
        }

        return `
            <div class="task-table-wrap">
                <table class="event-task-table">
                    <thead>
                        <tr>
                            <th>Tên công việc</th>
                            <th>Trạng thái</th>
                            <th>Người phụ trách</th>
                            <th>Hạn chót</th>
                            <th>Kết quả</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tasks.map(task => {
                            const assignments = task.assignments || [];
                            const memberLabels = assignments
                                .map(assignment => state.memberNames.get(String(assignment.member_id)))
                                .filter(Boolean);
                            const uniqueMembers = [...new Set(memberLabels)];
                            const status = taskStatus(task);
                            const attachments = task.attachments || [];
                            const links = attachments.filter(attachment => attachment.file_url);
                            return `
                                <tr>
                                    <td><button class="history-task-open" type="button" data-task-detail="${escapeHTML(task.task_id)}" data-event-id="${escapeHTML(eventId)}">${escapeHTML(task.task_title || task.submission_label || task.task_id || "Chưa có dữ liệu")}<small>Xem chi tiết</small></button></td>
                                    <td><span class="task-status ${status}">${escapeHTML(taskStatusLabel(task))}</span></td>
                                    <td>${uniqueMembers.length ? uniqueMembers.map(escapeHTML).join(", ") : "Chưa phân công"}</td>
                                    <td>${taskDeadline(task)}</td>
                                    <td>${links.length ? links.map(attachment =>
                                        safeResultLink(attachment.file_url, attachment.file_name)
                                    ).join("<br>") : "Chưa có dữ liệu"}</td>
                                </tr>`;
                        }).join("")}
                    </tbody>
                </table>
            </div>`;
    }

    function renderEvent(event) {
        const id = String(event.event_id);
        const { tasks, completed, active, notStarted, cancelled } = eventSummary(event);
        const filter = getEventFilter(id);
        const members = [...new Set(tasks.flatMap(task =>
            (task.assignments || []).map(assignment => String(assignment.member_id))
        ))].filter(Boolean).map(memberId => ({
            id: memberId,
            name: state.memberNames.get(memberId) || memberId
        })).sort((a, b) => a.name.localeCompare(b.name, "vi"));
        const description = event.category_note || event.event_category;

        return `
            <details class="event-entry">
                <summary class="event-summary">
                    <span class="event-name">${escapeHTML(event.event_label || event.event_id || "Chưa có dữ liệu")}</span>
                    <span class="event-dates"><small>Ngày bắt đầu</small>${escapeHTML(formatDate(event.first_on_air_date))}</span>
                    <span class="event-dates"><small>Ngày kết thúc</small>${escapeHTML(formatDate(event.last_on_air_date))}</span>
                    <span class="event-status"><i data-lucide="${event.is_completed ? "circle-check" : "circle-help"}"></i> ${event.is_completed ? "Đã hoàn tất" : "Chưa hoàn tất"}</span>
                    <span class="event-toggle">Xem chi tiết <i data-lucide="chevron-down"></i></span>
                </summary>
                <div class="event-details">
                    <p class="event-description">${escapeHTML(description || "Chưa có mô tả sự kiện.")}</p>
                    <div class="event-task-heading">
                        <div>
                            <h2>Công việc thuộc sự kiện <span class="event-task-count">${tasks.length}</span></h2>
                            <p>${completed} đã hoàn thành · ${active} đang xử lý · ${notStarted} chưa bắt đầu · ${cancelled} đã hủy</p>
                        </div>
                    </div>
                    <div class="task-filter-controls">
                        <div class="task-search">
                            <label for="task-search-${escapeHTML(id)}">Tìm kiếm công việc</label>
                            <div class="task-search-box">
                                <i data-lucide="search"></i>
                                <input id="task-search-${escapeHTML(id)}" data-task-search="${escapeHTML(id)}" type="search" value="${escapeHTML(filter.query)}" placeholder="Tìm kiếm công việc..." autocomplete="off">
                            </div>
                        </div>
                        <div class="assignee-filter">
                            <label for="assignee-${escapeHTML(id)}">Người phụ trách</label>
                            <select id="assignee-${escapeHTML(id)}" data-assignee-filter="${escapeHTML(id)}">
                                <option value="all">Tất cả thành viên</option>
                                ${members.map(member => `<option value="${escapeHTML(member.id)}" ${filter.member === member.id ? "selected" : ""}>${escapeHTML(member.name)}</option>`).join("")}
                            </select>
                        </div>
                        <button class="clear-filters" type="button" data-clear-filters="${escapeHTML(id)}">Xóa bộ lọc</button>
                    </div>
                    <div class="task-status-filter">
                        <span>Trạng thái</span>
                        <div class="status-filter-buttons">
                            ${[
                                ["all", "Tất cả trạng thái"],
                                ["completed", "Đã hoàn thành"],
                                ["in_progress", "Đang thực hiện"],
                                ["not_started", "Chưa bắt đầu"],
                                ["cancelled", "Đã hủy"]
                            ].map(([value, label]) => `
                                <button class="status-filter ${filter.status === value ? "active" : ""}" type="button" data-status-filter="${escapeHTML(id)}" data-status="${value}">${label}</button>
                            `).join("")}
                        </div>
                    </div>
                    <div class="active-filters-row">
                        <div class="active-filter-tags">
                            <span class="filter-tag">Hiển thị ${filteredTasks(id).length}/${tasks.length} công việc</span>
                            ${filter.status !== "all" ? `<span class="filter-tag">Trạng thái: ${escapeHTML(STATUS_LABELS[filter.status] || "Đã hủy")}</span>` : ""}
                            ${filter.member !== "all" ? `<span class="filter-tag">Người phụ trách: ${escapeHTML(state.memberNames.get(filter.member) || filter.member)}</span>` : ""}
                        </div>
                    </div>
                    <div data-task-table="${escapeHTML(id)}">${taskTable(id)}</div>
                </div>
            </details>`;
    }

    function render() {
        const events = filteredEvents();
        dom.count.textContent = `${events.length} sự kiện`;
        if (!events.length) {
            dom.list.innerHTML = `<div class="history-message">${state.events.length
                ? "Không tìm thấy sự kiện phù hợp với bộ lọc."
                : "Supabase hiện chưa có dữ liệu sự kiện."}</div>`;
            return;
        }
        dom.list.innerHTML = events.map(renderEvent).join("");
        createIcons();
    }

    async function loadData() {
        if (!state.db?.from) throw new Error("Không tìm thấy kết nối Supabase.");

        dom.list.innerHTML = '<div class="history-message">Đang tải dữ liệu từ Supabase...</div>';
        const eventsResult = await state.db.from("events").select(
            "event_id, event_label, event_category, category_note, n_tasks, first_on_air_date, last_on_air_date, is_completed"
        )
            .eq("is_completed", true);
        if (eventsResult.error) throw eventsResult.error;

        const events = eventsResult.data || [];
        const eventIds = events.map(event => event.event_id).filter(Boolean);
        const tasksResult = eventIds.length
            ? await state.db.from("tasks").select(
                "task_id, event_id, task_no, task_title, submission_label, description, package_deadline_date, package_deadline_time, is_cancelled"
            ).in("event_id", eventIds)
            : { data: [], error: null };
        if (tasksResult.error) throw tasksResult.error;

        const tasks = tasksResult.data || [];
        const taskIds = tasks.map(task => task.task_id).filter(Boolean);
        let assignments = [];
        let attachments = [];
        if (taskIds.length) {
            const [assignmentsResult, attachmentsResult] = await Promise.all([
                state.db.from("task_assignments")
                    .select("task_id, role, assignment_state, member_id, is_done")
                    .in("task_id", taskIds),
                state.db.from("task_attachments")
                    .select("attachment_id, task_id, file_name, file_url, file_type, file_size, uploaded_by, created_at")
                    .in("task_id", taskIds)
                    .order("created_at", { ascending: false })
            ]);
            if (assignmentsResult.error) throw assignmentsResult.error;
            if (attachmentsResult.error) throw attachmentsResult.error;
            assignments = assignmentsResult.data || [];
            attachments = attachmentsResult.data || [];
        }

        const memberIds = [...new Set(assignments
            .map(assignment => assignment.member_id)
            .filter(Boolean))];
        const membersResult = memberIds.length
            ? await state.db.from("members")
                .select("member_id, member_label, email")
                .in("member_id", memberIds)
            : { data: [], error: null };
        if (membersResult.error) throw membersResult.error;

        state.events = events;
        state.memberNames = new Map((membersResult.data || []).map(member =>
            [String(member.member_id), member.member_label || String(member.member_id)]
        ));
        state.memberEmails = new Map((membersResult.data || []).map(member =>
            [String(member.member_id), member.email || ""]
        ));

        const assignmentsByTask = new Map();
        assignments.forEach(assignment => {
            const taskId = String(assignment.task_id);
            if (!assignmentsByTask.has(taskId)) assignmentsByTask.set(taskId, []);
            assignmentsByTask.get(taskId).push(assignment);
        });

        const attachmentsByTask = new Map();
        attachments.forEach(attachment => {
            const taskId = String(attachment.task_id);
            if (!attachmentsByTask.has(taskId)) attachmentsByTask.set(taskId, []);
            attachmentsByTask.get(taskId).push(attachment);
        });

        state.tasksByEvent = new Map();
        tasks.forEach(task => {
            const eventId = String(task.event_id);
            if (!state.tasksByEvent.has(eventId)) state.tasksByEvent.set(eventId, []);
            state.tasksByEvent.get(eventId).push({
                ...task,
                assignments: assignmentsByTask.get(String(task.task_id)) || [],
                attachments: attachmentsByTask.get(String(task.task_id)) || []
            });
        });

        renderYearOptions();
        render();

        const requestedTaskId = new URLSearchParams(window.location.search).get("taskId");
        if (requestedTaskId) {
            const matchingEntry = [...state.tasksByEvent.entries()].find(([, eventTasks]) =>
                eventTasks.some(task => String(task.task_id) === requestedTaskId)
            );
            const currentUrl = new URL(window.location.href);
            currentUrl.searchParams.delete("taskId");
            window.history.replaceState(null, "", currentUrl.href);

            if (matchingEntry) {
                showTaskDetail(matchingEntry[0], requestedTaskId);
            } else {
                window.AppFeedback.toast(
                    "Không tìm thấy công việc trong lịch sử sự kiện.",
                    "error"
                );
            }
        }
    }

    function updateTaskDetails(eventId) {
        const id = String(eventId);
        const entry = [...dom.list.querySelectorAll(".event-entry")]
            .find(item => item.querySelector(`[data-task-table="${CSS.escape(id)}"]`));
        if (!entry) return;

        const tableContainer = entry.querySelector(`[data-task-table="${CSS.escape(id)}"]`);
        tableContainer.innerHTML = taskTable(id);

        const tags = entry.querySelector(".active-filter-tags");
        const taskCount = (state.tasksByEvent.get(id) || []).length;
        tags.innerHTML = `<span class="filter-tag">Hiển thị ${filteredTasks(id).length}/${taskCount} công việc</span>`;

        const filter = getEventFilter(id);
        if (filter.status !== "all") {
            const tag = document.createElement("span");
            tag.className = "filter-tag";
            tag.textContent = `Trạng thái: ${STATUS_LABELS[filter.status] || "Đã hủy"}`;
            tags.appendChild(tag);
        }
        if (filter.member !== "all") {
            const tag = document.createElement("span");
            tag.className = "filter-tag";
            tag.textContent = `Người phụ trách: ${state.memberNames.get(filter.member) || filter.member}`;
            tags.appendChild(tag);
        }
    }

    dom.search.addEventListener("input", () => {
        state.query = dom.search.value.trim().toLocaleLowerCase("vi");
        render();
    });

    dom.year.addEventListener("change", () => {
        state.year = dom.year.value;
        render();
    });

    dom.list.addEventListener("input", event => {
        const input = event.target.closest("[data-task-search]");
        if (!input) return;
        getEventFilter(input.dataset.taskSearch).query = input.value.trim();
        updateTaskDetails(input.dataset.taskSearch);
    });

    dom.list.addEventListener("change", event => {
        const select = event.target.closest("[data-assignee-filter]");
        if (!select) return;
        getEventFilter(select.dataset.assigneeFilter).member = select.value;
        updateTaskDetails(select.dataset.assigneeFilter);
    });

    dom.list.addEventListener("click", event => {
        const taskButton = event.target.closest("[data-task-detail]");
        if (taskButton) {
            showTaskDetail(taskButton.dataset.eventId, taskButton.dataset.taskDetail);
            return;
        }

        const statusButton = event.target.closest("[data-status-filter]");
        if (statusButton) {
            const filter = getEventFilter(statusButton.dataset.statusFilter);
            filter.status = statusButton.dataset.status;
            const entry = statusButton.closest(".event-entry");
            entry.querySelectorAll("[data-status-filter]").forEach(button => {
                button.classList.toggle("active", button.dataset.status === filter.status);
            });
            updateTaskDetails(statusButton.dataset.statusFilter);
            return;
        }

        const clearButton = event.target.closest("[data-clear-filters]");
        if (clearButton) {
            const id = String(clearButton.dataset.clearFilters);
            state.filtersByEvent.set(id, { query: "", status: "all", member: "all" });
            render();
            const entry = [...dom.list.querySelectorAll(".event-entry")]
                .find(item => item.querySelector(`[data-task-table="${CSS.escape(id)}"]`));
            if (entry) entry.open = true;
        }
    });

    ensureTaskDetailModal();
    document.getElementById("historyTaskDetailModal").addEventListener("click", event => {
        if (event.target.closest("[data-close-history-task]") || event.target.id === "historyTaskDetailModal") {
            closeTaskDetail();
        }
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && state.selectedTask) closeTaskDetail();
    });

    loadData().catch(error => {
        console.error("Không thể tải lịch sử sự kiện từ Supabase:", error);
        dom.count.textContent = "Không thể tải dữ liệu";
        console.error("Không thể tải dữ liệu lịch sử:", error);
        dom.list.innerHTML = '<div class="history-message error">Không thể tải lịch sử. Vui lòng thử lại sau.</div>';
    });
})();