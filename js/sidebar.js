function getUserInitials(name = "") {
    return name.trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(-2)
        .map(part => part[0])
        .join("")
        .toUpperCase();
}

function isAssignmentComplete(assignment) {
    if (assignment.is_done === true) return true;
    return ["complete", "completed", "done"].includes(
        String(assignment.assignment_state || "").trim().toLowerCase().replace(/[\s-]+/g, "_")
    );
}

function getTaskDeadlineState(task, now = new Date()) {
    const timestamp = String(task.package_deadline_at || "");
    const timestampDate = /^\d{4}-\d{2}-\d{2}/.test(timestamp)
        ? timestamp.slice(0, 10)
        : "";
    const date = timestampDate || String(task.package_deadline_date || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

    const [year, month, day] = date.split("-").map(Number);
    const dueDate = new Date(Date.UTC(year, month - 1, day));
    if (dueDate.getUTCFullYear() !== year ||
        dueDate.getUTCMonth() !== month - 1 ||
        dueDate.getUTCDate() !== day) return null;

    const timestampHasTime = Boolean(timestamp && !/^\d{4}-\d{2}-\d{2}$/.test(timestamp));
    const hasExactTime = Boolean(timestampHasTime || task.package_deadline_time);
    const dueAt = timestampHasTime
        ? new Date(timestamp)
        : hasExactTime
            ? new Date(`${date}T${task.package_deadline_time}`)
            : null;
    if (hasExactTime && (!dueAt || Number.isNaN(dueAt.getTime()))) return null;

    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const daysUntil = Math.floor((dueDate.getTime() - today) / 86400000);
    if ((hasExactTime && dueAt <= now) || (!hasExactTime && daysUntil < 0)) {
        return { type: "overdue", daysUntil };
    }
    if (daysUntil >= 0 && daysUntil <= 3) {
        return { type: "deadline", daysUntil };
    }
    return null;
}

function formatNotificationDeadline(task) {
    const timestamp = String(task.package_deadline_at || "");
    const timestampHasTime = Boolean(timestamp && !/^\d{4}-\d{2}-\d{2}$/.test(timestamp));
    const hasExactTime = Boolean(timestampHasTime || task.package_deadline_time);
    const dateOnly = !hasExactTime;
    const dateValue = /^\d{4}-\d{2}-\d{2}/.test(timestamp)
        ? timestamp.slice(0, 10)
        : String(task.package_deadline_date || "");
    const value = timestamp && !/^\d{4}-\d{2}-\d{2}$/.test(timestamp)
        ? timestamp
        : dateValue
            ? `${dateValue}T${task.package_deadline_time || "00:00:00"}`
            : "";
    let date;
    if (dateOnly && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        const [year, month, day] = dateValue.split("-").map(Number);
        date = new Date(year, month - 1, day);
    } else {
        date = new Date(value);
    }
    if (!value || Number.isNaN(date.getTime())) return "Chưa có deadline";
    return new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        ...(!dateOnly && (task.package_deadline_time || timestamp.includes("T"))
            ? { hour: "2-digit", minute: "2-digit" }
            : {})
    }).format(date);
}

function renderAppNotificationCenter(notifications, container, loadError = "") {
    const bell = container.querySelector("#notificationBellButton");
    const badge = container.querySelector("#notificationUnreadCount");
    const panel = container.querySelector("#notificationPanel");
    const list = container.querySelector("#notificationList");
    const markAllButton = container.querySelector("#markAllNotificationsRead");
    if (!bell || !badge || !panel || !list) return [];

    const unreadCount = notifications.filter(notification => !notification.is_read).length;
    if (markAllButton) markAllButton.disabled = unreadCount === 0;
    badge.textContent = unreadCount > 99 ? "99+" : String(unreadCount);
    badge.hidden = unreadCount === 0;
    bell.setAttribute("aria-label", unreadCount
        ? `Thông báo, ${unreadCount} chưa đọc`
        : "Thông báo");

    list.replaceChildren();
    if (!notifications.length) {
        const empty = document.createElement("p");
        empty.className = "notification-list-empty";
        empty.textContent = loadError || "Chưa có thông báo.";
        list.appendChild(empty);
        return notifications;
    }

    notifications.forEach(notification => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `notification-item${notification.is_read ? "" : " is-unread"}`;
        button.dataset.notificationId = notification.notification_id;
        if (notification.task_id) button.dataset.taskId = notification.task_id;

        const icon = document.createElement("span");
        icon.className = "notification-item-icon";
        const iconElement = document.createElement("i");
        iconElement.setAttribute("data-lucide", notification.type === "deadline_overdue"
            ? "triangle-alert"
            : notification.type === "task_comment_mention"
                ? "message-circle"
            : notification.type === "task_assigned"
                ? "clipboard-check"
                : "calendar-clock");
        icon.appendChild(iconElement);

        const content = document.createElement("span");
        content.className = "notification-item-content";
        const title = document.createElement("strong");
        title.textContent = notification.title;
        const message = document.createElement("span");
        message.textContent = notification.message;
        const date = document.createElement("small");
        date.textContent = new Intl.DateTimeFormat(window.AppI18n?.locale || "vi-VN", {
            day: "2-digit",
            month: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        }).format(new Date(notification.created_at));
        content.append(title, message, date);
        button.appendChild(icon);
        button.appendChild(content);

        if (!notification.is_read) {
            const dot = document.createElement("span");
            dot.className = "notification-item-unread-dot";
            dot.setAttribute("aria-label", "Chưa đọc");
            button.appendChild(dot);
        }
        list.appendChild(button);
    });

    if (loadError) {
        const error = document.createElement("p");
        error.className = "notification-list-empty";
        error.textContent = loadError;
        list.appendChild(error);
    }
    if (window.lucide) window.lucide.createIcons();
    return notifications;
}

function showAppNotificationToast(notification, unreadCount, openPanel) {
    const toast = document.createElement("div");
    toast.className = "notification-toast";
    toast.setAttribute("role", "status");

    const icon = document.createElement("span");
    icon.className = "notification-toast-icon";
    const iconElement = document.createElement("i");
    iconElement.setAttribute("data-lucide", "bell-ring");
    icon.appendChild(iconElement);

    const content = document.createElement("span");
    content.className = "notification-toast-content";
    const title = document.createElement("strong");
    title.textContent = unreadCount > 1
        ? `Bạn có ${unreadCount} thông báo chưa đọc`
        : notification.title;
    const message = document.createElement("span");
    message.textContent = notification.message;
    content.append(title, message);

    const close = document.createElement("button");
    close.type = "button";
    close.className = "notification-toast-close";
    close.setAttribute("aria-label", "Đóng thông báo");
    const closeIcon = document.createElement("i");
    closeIcon.setAttribute("data-lucide", "x");
    close.appendChild(closeIcon);
    close.addEventListener("click", event => {
        event.stopPropagation();
        toast.remove();
    });

    toast.append(icon, content, close);
    toast.addEventListener("click", openPanel);
    document.body.appendChild(toast);
    if (window.lucide) window.lucide.createIcons();
    window.setTimeout(() => toast.remove(), 7000);
}

async function initializeAppNotificationCenter(user, container) {
    const bell = container.querySelector("#notificationBellButton");
    const panel = container.querySelector("#notificationPanel");
    const list = container.querySelector("#notificationList");
    const markAllButton = container.querySelector("#markAllNotificationsRead");
    const detailModal = container.querySelector("#notificationDetailModal");
    const detailTitle = container.querySelector("#notificationDetailTitle");
    const detailMessage = container.querySelector("#notificationDetailMessage");
    const detailPriority = container.querySelector("#notificationDetailPriority");
    const detailDate = container.querySelector("#notificationDetailDate");
    const openTaskButton = container.querySelector("#openNotificationTask");
    if (!bell || !panel || !list || !markAllButton) return;

    const client = window.supabaseClient;
    const userId = user.id;
    let notifications = [];
    let loadError = "";
    const loadNotifications = async () => {
        const { data, error } = await client
            .from("notifications")
            .select("notification_id, task_id, title, message, type, priority, is_read, created_at, dedupe_key")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(100);
        if (error) throw error;
        notifications = data || [];
        return notifications;
    };
    const openPanel = async () => {
        panel.hidden = false;
        bell.setAttribute("aria-expanded", "true");
        try {
            await loadNotifications();
            loadError = "";
        } catch (error) {
            console.error("Không thể làm mới thông báo:", error);
            loadError = "Không thể tải thông báo mới. Hãy thử lại.";
        }
        renderAppNotificationCenter(notifications, container, loadError);
    };
    const closePanel = () => {
        panel.hidden = true;
        bell.setAttribute("aria-expanded", "false");
    };
    const closeDetail = () => {
        if (detailModal) detailModal.hidden = true;
    };
    const openDetail = notification => {
        if (!detailModal || !detailTitle || !detailMessage || !detailPriority || !detailDate) return;
        detailTitle.textContent = notification.title || "Thông báo";
        detailMessage.textContent = notification.message || "";
        detailPriority.textContent = `Mức độ: ${
            { low: "Thấp", normal: "Bình thường", high: "Cao", urgent: "Khẩn cấp" }[
                notification.priority
            ] || "Bình thường"
        }`;
        detailDate.textContent = new Intl.DateTimeFormat(
            window.AppI18n?.locale || "vi-VN",
            { dateStyle: "medium", timeStyle: "short" }
        ).format(new Date(notification.created_at));
        if (openTaskButton) {
            openTaskButton.hidden = !notification.task_id;
            openTaskButton.dataset.taskId = notification.task_id || "";
        }
        detailModal.hidden = false;
        container.querySelector("#closeNotificationDetail")?.focus();
    };

    bell.addEventListener("click", () => {
        if (panel.hidden) openPanel();
        else closePanel();
    });
    markAllButton.addEventListener("click", async () => {
        markAllButton.disabled = true;
        try {
            const hadUnread = notifications.some(notification => !notification.is_read);
            const { error } = await client
                .from("notifications")
                .update({ is_read: true, read_at: new Date().toISOString() })
                .eq("user_id", userId)
                .eq("is_read", false);
            if (error) throw error;
            await loadNotifications();
            if (hadUnread && notifications.some(notification => !notification.is_read)) {
                throw new Error("Một số thông báo vẫn chưa được đánh dấu. Kiểm tra quyền RLS.");
            }
            loadError = "";
            renderAppNotificationCenter(notifications, container);
        } catch (error) {
            console.error("Không thể cập nhật trạng thái thông báo:", error);
            loadError = "Không thể lưu trạng thái đã đọc. Kiểm tra quyền UPDATE của RLS.";
            renderAppNotificationCenter(notifications, container, loadError);
        } finally {
            markAllButton.disabled = !notifications.some(notification => !notification.is_read);
        }
    });
    list.addEventListener("click", async event => {
        if (!(event.target instanceof Element)) return;
        const item = event.target.closest("[data-notification-id]");
        if (!item) return;
        let notification = notifications.find(value =>
            value.notification_id === item.dataset.notificationId
        );
        if (!notification) return;
        try {
            if (!notification.is_read) {
                const { error } = await client
                    .from("notifications")
                    .update({ is_read: true, read_at: new Date().toISOString() })
                    .eq("notification_id", notification.notification_id)
                    .eq("user_id", userId);
                if (error) throw error;
                await loadNotifications();
                const refreshedNotification = notifications.find(value =>
                    value.notification_id === item.dataset.notificationId
                );
                if (!refreshedNotification?.is_read) {
                    throw new Error("Thông báo chưa được đánh dấu đã đọc. Kiểm tra quyền RLS.");
                }
                notification = refreshedNotification;
            }
            loadError = "";
            renderAppNotificationCenter(notifications, container, loadError);
        } catch (error) {
            console.error("Không thể mở thông báo:", error);
            loadError = "Không thể lưu trạng thái đã đọc. Kiểm tra quyền UPDATE của RLS.";
            renderAppNotificationCenter(notifications, container, loadError);
        }
        openDetail(notification);
    });
    container.querySelector("#closeNotificationDetail")?.addEventListener("click", closeDetail);
    container.querySelector("#dismissNotificationDetail")?.addEventListener("click", closeDetail);
    detailModal?.addEventListener("click", event => {
        if (event.target === detailModal) closeDetail();
    });
    openTaskButton?.addEventListener("click", () => {
        const taskId = openTaskButton.dataset.taskId;
        if (!taskId) return;
        const target = new URL("task-list.html", window.location.href);
        target.searchParams.set("taskId", taskId);
        target.searchParams.set("scrollToTask", "1");
        window.location.href = target.href;
    });
    document.addEventListener("click", event => {
        if (!container.contains(event.target) && !panel.contains(event.target)) closePanel();
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            if (detailModal && !detailModal.hidden) closeDetail();
            else closePanel();
        }
    });

    if (!client?.from) {
        loadError = "Không tìm thấy kết nối Supabase.";
        renderAppNotificationCenter(notifications, container, loadError);
        return;
    }

    try {
        await loadNotifications();
        const preferences = {
            inapp_task_assigned: true,
            inapp_deadline_reminder: true,
            inapp_deadline_overdue: true,
            reminder_lead_hours: 24,
        };
        if (user.memberId) {
            const { data: preferencesRow, error: preferencesError } = await client
                .from("notification_settings")
                .select("inapp_task_assigned, inapp_deadline_reminder, inapp_deadline_overdue, reminder_lead_hours")
                .eq("member_id", user.memberId)
                .maybeSingle();
            if (preferencesError) throw preferencesError;
            Object.assign(preferences, preferencesRow || {});
        }
        const now = new Date();
        const generated = [];
        let activeTaskIds = [];
        if (user.memberId) {
            const { data: assignments, error: assignmentError } = await client
                .from("task_assignments")
                .select("task_id, member_id, assignment_state, is_done")
                .eq("member_id", user.memberId);
            if (assignmentError) throw assignmentError;

            const taskIds = [...new Set((assignments || []).map(item => String(item.task_id)))];
            let tasks = [];
            if (taskIds.length) {
                const tasksResult = await client.from("tasks").select(`
                        task_id, event_id, task_title, package_deadline_date,
                        package_deadline_time, package_deadline_at, is_cancelled, submission_label
                    `).in("task_id", taskIds);
                if (tasksResult.error) throw tasksResult.error;
                const eventIds = [...new Set((tasksResult.data || [])
                    .map(task => task.event_id)
                    .filter(eventId => eventId != null)
                    .map(String))];
                const eventsResult = eventIds.length
                    ? await client.from("events")
                        .select("event_id, is_completed")
                        .in("event_id", eventIds)
                    : { data: [], error: null };
                if (eventsResult.error) throw eventsResult.error;
                const activeEventIds = new Set((eventsResult.data || [])
                    .filter(event => event.is_completed !== true)
                    .map(event => String(event.event_id)));
                tasks = (tasksResult.data || []).filter(task =>
                    task.event_id != null &&
                    activeEventIds.has(String(task.event_id)) &&
                    task.is_cancelled !== true
                );
            }

            const assignmentsByTask = new Map();
            (assignments || []).forEach(assignment => {
                const taskKey = String(assignment.task_id);
                const taskAssignments = assignmentsByTask.get(taskKey) || [];
                taskAssignments.push(assignment);
                assignmentsByTask.set(taskKey, taskAssignments);
            });

            const snapshotKey = `mediatask_assignment_snapshot_v1:${userId}`;
            const previousSnapshot = localStorage.getItem(snapshotKey);
            const previousTaskIds = previousSnapshot === null
                ? null
                : new Set(JSON.parse(previousSnapshot).map(String));
            activeTaskIds = tasks.map(task => String(task.task_id));

            tasks.forEach(task => {
                const taskId = String(task.task_id);
                const ownAssignments = assignmentsByTask.get(taskId) || [];
                const isIncomplete = ownAssignments.some(assignment => !isAssignmentComplete(assignment));
                const title = task.task_title || task.submission_label || task.task_id;
                const deadlineKey = task.package_deadline_at ||
                    `${task.package_deadline_date || ""}T${task.package_deadline_time || ""}`;

                if (preferences.inapp_task_assigned && previousTaskIds && !previousTaskIds.has(taskId) && isIncomplete) {
                    generated.push({
                        task_id: taskId,
                        type: "task_assigned",
                        title: "Bạn vừa được giao công việc",
                        message: title,
                        dedupe_key: `task_assigned:${taskId}`
                    });
                }

                if (!isIncomplete) return;
                const deadlineState = getTaskDeadlineState(task);
                if (!deadlineState) return;
                const type = deadlineState.type === "overdue" ? "deadline_overdue" : "deadline_reminder";
                if (type === "deadline_overdue" && !preferences.inapp_deadline_overdue) return;
                if (type === "deadline_reminder") {
                    if (!preferences.inapp_deadline_reminder) return;
                    const rawTimestamp = String(task.package_deadline_at || "");
                    const hasTimestamp = /^\d{4}-\d{2}-\d{2}T/.test(rawTimestamp);
                    const deadlineAt = hasTimestamp
                        ? new Date(rawTimestamp)
                        : new Date(`${task.package_deadline_date || rawTimestamp.slice(0, 10)}T${String(task.package_deadline_time || "23:59").slice(0, 5)}:00+07:00`);
                    if (Number.isNaN(deadlineAt.getTime())) return;
                    const hoursRemaining = (deadlineAt.getTime() - now.getTime()) / 3600000;
                    if (hoursRemaining < 0 || hoursRemaining > Number(preferences.reminder_lead_hours)) return;
                }
                const message = deadlineState.type === "overdue"
                    ? `${title} đã quá hạn (${formatNotificationDeadline(task)}).`
                    : `${title} sắp đến hạn (${formatNotificationDeadline(task)}).`;
                generated.push({
                    task_id: taskId,
                    type,
                    title: deadlineState.type === "overdue" ? "Công việc quá hạn" : "Deadline sắp đến",
                    message,
                    dedupe_key: `${type}:${taskId}:${deadlineKey}`
                });
            });
        } else {
            loadError = "Tài khoản chưa được liên kết với thành viên.";
        }

        const generatedKeys = [...new Set(generated.map(item => item.dedupe_key))];
        let existingKeys = new Set();
        if (generatedKeys.length) {
            const { data, error } = await client
                .from("notifications")
                .select("dedupe_key")
                .eq("user_id", userId)
                .in("dedupe_key", generatedKeys);
            if (error) throw error;
            existingKeys = new Set((data || []).map(item => item.dedupe_key));
            const newNotifications = generated
                .filter(item => !existingKeys.has(item.dedupe_key))
                .map(item => ({
                    ...item,
                    user_id: userId,
                    member_id: user.memberId,
                    priority: "normal"
                }));
            if (newNotifications.length) {
                const { error: insertError } = await client
                    .from("notifications")
                    .insert(newNotifications);
                if (insertError) throw insertError;
            }
        }

        if (user.memberId) {
            localStorage.setItem(
                `mediatask_assignment_snapshot_v1:${userId}`,
                JSON.stringify(activeTaskIds)
            );
        }
        await loadNotifications();
        renderAppNotificationCenter(notifications, container, loadError);
        const newlyCreated = generated.filter(notification =>
            !existingKeys.has(notification.dedupe_key)
        );
        const popupSessionKey = `mediatask_notification_popup_v1:${userId}`;
        let popupShown = false;
        try {
            popupShown = sessionStorage.getItem(popupSessionKey) === "shown";
        } catch (error) {
            console.error("Không thể đọc trạng thái popup thông báo:", error);
        }
        const unreadNotifications = notifications.filter(notification => !notification.is_read);
        if (unreadNotifications.length && (newlyCreated.length || !popupShown)) {
            try {
                sessionStorage.setItem(popupSessionKey, "shown");
            } catch (error) {
                console.error("Không thể lưu trạng thái popup thông báo:", error);
            }
            const firstUnread = newlyCreated.length
                ? notifications.find(item => item.dedupe_key === newlyCreated[0].dedupe_key)
                : unreadNotifications[0];
            showAppNotificationToast(firstUnread, unreadNotifications.length, openPanel);
        }
    } catch (error) {
        console.error("Không thể tải thông báo:", error);
        loadError = "Không thể tải thông báo. Hãy thử tải lại trang.";
        renderAppNotificationCenter(notifications, container, loadError);
    }
}

window.renderAppUser = function (user) {
    if (!user) return;

    const name = user.name || user.email?.split("@")[0] || "Thành viên";
    const role = user.role || "Thành viên";
    const nameElement = document.querySelector("#userName");
    const roleElement = document.querySelector("#userRole");
    const avatarElement = document.querySelector("#userAvatar");
    const settingsName = document.querySelector("#notificationAccountName");
    const settingsRole = document.querySelector("#notificationAccountRole");
    const settingsAvatar = document.querySelector("#notificationAccountAvatar");

    if (nameElement) nameElement.textContent = name;
    if (roleElement) roleElement.textContent = role;
    if (avatarElement) avatarElement.textContent = getUserInitials(name) || "?";
    if (settingsName) settingsName.textContent = name;
    if (settingsRole) settingsRole.textContent = role;
    if (settingsAvatar) settingsAvatar.textContent = getUserInitials(name) || "?";
};

window.renderChatHistory = function (conversations) {
    const section = document.getElementById("chatHistorySection");
    const list = document.getElementById("chatHistoryList");
    const clearButton = document.getElementById("chatHistoryClear");
    if (!section || !list) return;

    const savedConversations = Array.isArray(conversations) ? conversations : [];
    list.innerHTML = "";
    section.hidden = !savedConversations.length;
    if (clearButton) clearButton.hidden = !savedConversations.length;
    if (!savedConversations.length) return;

    const currentPage = location.pathname.split("/").pop().replace(".html", "");
    const closeContextMenu = () => {
        list.querySelectorAll(".chat-history-context-menu").forEach(menu => menu.hidden = true);
    };
    if (!list.dataset.contextMenuEvents) {
        document.addEventListener("click", event => {
            if (!event.target.closest(".chat-history-context-menu")) closeContextMenu();
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") closeContextMenu();
        });
        document.addEventListener("contextmenu", event => {
            if (!event.target.closest(".chat-history-item")) closeContextMenu();
        });
        list.dataset.contextMenuEvents = "true";
    }
    savedConversations.forEach(conversation => {
        if (!conversation?.id || !conversation.title) return;

        const row = document.createElement("div");
        row.className = "chat-history-row";

        const item = document.createElement("a");
        item.className = "chat-history-item";
        item.href = `dashboard.html?conversation=${encodeURIComponent(conversation.id)}`;
        item.title = conversation.title;
        item.setAttribute("aria-label", conversation.title);

        const icon = document.createElement("i");
        icon.setAttribute("data-lucide", "message-square");

        const title = document.createElement("span");
        title.textContent = conversation.title;

        item.append(icon, title);
        item.addEventListener("click", event => {
            if (currentPage !== "dashboard") return;
            if (typeof window.openChatConversation !== "function") return;

            event.preventDefault();
            window.openChatConversation(conversation.id);
        });

        item.addEventListener("contextmenu", event => {
            event.preventDefault();
            closeContextMenu();
            contextMenu.hidden = false;
            const menuWidth = 190;
            const menuHeight = 42;
            contextMenu.style.left = `${Math.max(8, Math.min(event.clientX, window.innerWidth - menuWidth - 8))}px`;
            contextMenu.style.top = `${Math.max(8, Math.min(event.clientY, window.innerHeight - menuHeight - 8))}px`;
        });

        const contextMenu = document.createElement("div");
        contextMenu.className = "chat-history-context-menu";
        contextMenu.hidden = true;
        contextMenu.setAttribute("role", "menu");
        const deleteButton = document.createElement("button");
        deleteButton.className = "chat-history-context-delete";
        deleteButton.type = "button";
        deleteButton.setAttribute("role", "menuitem");
        deleteButton.title = "Xóa cuộc trò chuyện";
        deleteButton.setAttribute("aria-label", `Xóa cuộc trò chuyện: ${conversation.title}`);
        const deleteIcon = document.createElement("i");
        deleteIcon.setAttribute("data-lucide", "trash-2");
        const deleteLabel = document.createElement("span");
        deleteLabel.textContent = "Xóa cuộc trò chuyện";
        deleteButton.append(deleteIcon, deleteLabel);
        deleteButton.addEventListener("click", async event => {
            event.preventDefault();
            event.stopPropagation();
            closeContextMenu();
            if (!await window.AppFeedback.confirm({
                title: "Xóa cuộc trò chuyện?",
                message: `Cuộc trò chuyện "${conversation.title}" sẽ bị xóa khỏi lịch sử.`,
                confirmText: "Xóa cuộc trò chuyện",
                tone: "danger"
            })) return;

            try {
                const userId = window.appUser?.id;
                if (!userId) throw new Error("Không xác định được tài khoản đang đăng nhập.");
                await window.AIConversationStore.remove(userId, conversation.id);
                const remaining = savedConversations.filter(item => item.id !== conversation.id);
                window.GeminiService?.setSavedConversations(remaining);
                window.renderChatHistory(remaining);
                window.dispatchEvent(new CustomEvent("ai-conversations-deleted", {
                    detail: { ids: [conversation.id] }
                }));
            } catch (error) {
                console.error("Không thể xóa cuộc trò chuyện:", error);
                window.AppFeedback.toast(
                    "Không thể xóa cuộc trò chuyện. Vui lòng thử lại.",
                    "error"
                );
            }
        });

        contextMenu.appendChild(deleteButton);
        row.append(item, contextMenu);
        list.appendChild(row);
    });

    if (window.lucide) window.lucide.createIcons();
};

function initializeChatHistoryToggle(container) {
    const toggle = container.querySelector("#chatHistoryToggle");
    const list = container.querySelector("#chatHistoryList");
    const clearButton = container.querySelector("#chatHistoryClear");
    if (!toggle || !list) return;

    const updateToggle = () => {
        const isCollapsed = list.hidden;
        toggle.setAttribute("aria-expanded", String(!isCollapsed));
        toggle.setAttribute("aria-label", isCollapsed
            ? "Hiện lịch sử trò chuyện"
            : "Ẩn lịch sử trò chuyện");
        toggle.title = isCollapsed ? "Hiện lịch sử trò chuyện" : "Ẩn lịch sử trò chuyện";
        window.lucide?.createIcons();
    };

    try {
        list.hidden = localStorage.getItem("mediatask_chat_history_collapsed") === "true";
    } catch (error) {
        console.warn("Không thể đọc trạng thái lịch sử trò chuyện:", error);
    }

    toggle.addEventListener("click", () => {
        list.hidden = !list.hidden;
        try {
            localStorage.setItem("mediatask_chat_history_collapsed", String(list.hidden));
        } catch (error) {
            console.warn("Không thể lưu trạng thái lịch sử trò chuyện:", error);
        }
        updateToggle();
    });

    clearButton?.addEventListener("click", async () => {
        if (!await window.AppFeedback.confirm({
            title: "Xóa lịch sử chat?",
            message: "Toàn bộ lịch sử chat trên Trang chủ sẽ bị xóa. Thao tác này không ảnh hưởng đến lịch sử trò chuyện với ACE.",
            confirmText: "Xóa lịch sử",
            tone: "danger"
        })) return;

        try {
            const userId = window.appUser?.id;
            if (!userId) throw new Error("Không xác định được tài khoản đang đăng nhập.");
            const deletedIds = await window.AIConversationStore.removeAll(userId, "dashboard");
            const remaining = (window.GeminiService?.getSavedConversations() || [])
                .filter(conversation => conversation.id.startsWith("ace_"));
            window.GeminiService?.setSavedConversations(remaining);
            window.renderChatHistory([]);
            window.dispatchEvent(new CustomEvent("ai-conversations-deleted", {
                detail: { ids: deletedIds }
            }));
        } catch (error) {
            console.error("Không thể xóa lịch sử chat trang chủ:", error);
            window.AppFeedback.toast(
                "Không thể xóa lịch sử chat. Vui lòng thử lại.",
                "error"
            );
        }
    });
    updateToggle();
}

window.AIConversationStore = {
    async list(userId) {
        const client = window.supabaseClient;
        if (!client?.from || !userId) {
            throw new Error("Không thể xác định tài khoản để tải lịch sử trò chuyện.");
        }

        const { data, error } = await client
            .from("ai_conversations")
            .select("id, title, messages, active_event_id, created_at, updated_at")
            .eq("user_id", userId)
            .order("updated_at", { ascending: false })
            .limit(100);
        if (error) throw error;

        return (data || []).map(conversation => ({
            id: conversation.id,
            title: conversation.title,
            messages: Array.isArray(conversation.messages) ? conversation.messages : [],
            activeEventId: conversation.active_event_id || null,
            createdAt: conversation.created_at,
            updatedAt: conversation.updated_at
        }));
    },

    async save(userId, conversation) {
        const client = window.supabaseClient;
        if (!client?.from || !userId) {
            throw new Error("Không thể xác định tài khoản để lưu lịch sử trò chuyện.");
        }

        const { error } = await client
            .from("ai_conversations")
            .upsert({
                id: conversation.id,
                user_id: userId,
                title: conversation.title || "Cuộc trò chuyện",
                messages: Array.isArray(conversation.messages) ? conversation.messages : [],
                active_event_id: conversation.activeEventId || null,
                updated_at: conversation.updatedAt || new Date().toISOString()
            }, { onConflict: "user_id,id" });
        if (error) throw error;
    },

    async remove(userId, conversationId) {
        const client = window.supabaseClient;
        if (!client?.from || !userId || !conversationId) {
            throw new Error("Không thể xác định cuộc trò chuyện cần xóa.");
        }

        const { error } = await client
            .from("ai_conversations")
            .delete()
            .eq("user_id", userId)
            .eq("id", conversationId);
        if (error) throw error;
    },

    async removeAll(userId, scope) {
        const client = window.supabaseClient;
        if (!client?.from || !userId) {
            throw new Error("Không thể xác định tài khoản để xóa lịch sử.");
        }

        const allIds = [];
        for (let offset = 0; ; offset += 500) {
            const { data, error } = await client
                .from("ai_conversations")
                .select("id")
                .eq("user_id", userId)
                .order("id", { ascending: true })
                .range(offset, offset + 499);
            if (error) throw error;
            allIds.push(...(data || []).map(row => row.id));
            if (!data || data.length < 500) break;
        }

        const ids = allIds.filter(id => {
            if (scope === "ace") return id.startsWith("ace_");
            if (scope === "dashboard") return !id.startsWith("ace_");
            return true;
        });
        for (let offset = 0; offset < ids.length; offset += 100) {
            const { error } = await client
                .from("ai_conversations")
                .delete()
                .eq("user_id", userId)
                .in("id", ids.slice(offset, offset + 100));
            if (error) throw error;
        }
        return ids;
    }
};

window.ACEWidgetStateStore = {
    async load(userId) {
        const client = window.supabaseClient;
        if (!client?.from || !userId) {
            throw new Error("Không thể xác định tài khoản để tải lịch sử trò chuyện ACE.");
        }

        const { data, error } = await client
            .from("user_widget_state")
            .select("conversations")
            .eq("user_id", userId)
            .maybeSingle();
        if (error) throw error;

        return Array.isArray(data?.conversations) ? data.conversations : [];
    },

    async saveAll(userId, conversations) {
        const client = window.supabaseClient;
        if (!client?.from || !userId) {
            throw new Error("Không thể xác định tài khoản để lưu lịch sử trò chuyện ACE.");
        }

        const { error } = await client
            .from("user_widget_state")
            .upsert({
                user_id: userId,
                is_first_chat: false,
                last_visit: new Date().toISOString(),
                conversations: Array.isArray(conversations) ? conversations : []
            }, { onConflict: "user_id" });
        if (error) throw error;
    },

    async save(userId, conversation) {
        const savedConversations = await this.load(userId);
        const conversations = [
            conversation,
            ...savedConversations.filter(item => item?.id !== conversation.id)
        ].slice(0, 20);
        await this.saveAll(userId, conversations);
    },

    async remove(userId, conversationId) {
        const savedConversations = await this.load(userId);
        const conversations = savedConversations.filter(item => item?.id !== conversationId);
        await this.saveAll(userId, conversations);
    },

    async removeAll(userId) {
        await this.saveAll(userId, []);
    }
};

window.loadChatHistory = async function (user) {
    if (!user?.id) {
        window.renderChatHistory([]);
        return [];
    }

    try {
        const conversations = (await window.AIConversationStore.list(user.id))
            .filter(conversation => !conversation.id.startsWith("ace_"));
        window.GeminiService?.setSavedConversations(conversations);
        window.renderChatHistory(conversations);
        const syncStatus = document.getElementById("chatSyncStatus");
        if (syncStatus?.dataset.state === "error") {
            syncStatus.hidden = true;
            syncStatus.textContent = "";
        }
        return conversations;
    } catch (error) {
        console.error("Không thể tải lịch sử trò chuyện từ Supabase:", error);
        window.renderChatHistory([]);
        const syncStatus = document.getElementById("chatSyncStatus");
        if (syncStatus) {
            syncStatus.textContent = "Không thể tải lịch sử trò chuyện. Vui lòng thử lại sau.";
            syncStatus.dataset.state = "error";
            syncStatus.hidden = false;
        }
        return [];
    }
};

function loadSidebarScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Không tải được ${src}.`));
        document.head.appendChild(script);
    });
}

async function loadACEChatService() {
    if (!window.ACEChatService) await loadSidebarScript("../js/ace-chat-service.js");
    await window.ACEChatService.initialize();
}

async function initializeAceChatbot(container, user) {
    const widget = container.querySelector("#aceChatbotWidget");
    const launcher = container.querySelector("#aceChatbotLauncher");
    const panel = container.querySelector("#aceChatbotPanel");
    const dragHandle = panel?.querySelector(".ace-chatbot-header");
    const historyToggle = container.querySelector("#aceChatbotHistoryToggle");
    const historyView = container.querySelector("#aceChatbotHistory");
    const historyEmpty = container.querySelector("#aceChatbotHistoryEmpty");
    const historyList = container.querySelector("#aceChatbotHistoryList");
    const clearHistoryButton = container.querySelector("#aceChatbotClearHistory");
    const minimizeButton = container.querySelector("#aceChatbotMinimize");
    const resetButton = container.querySelector("#aceChatbotReset");
    const messages = container.querySelector("#aceChatbotMessages");
    const form = container.querySelector("#aceChatbotForm");
    const input = container.querySelector("#aceChatbotInput");
    const sendButton = container.querySelector("#aceChatbotSendButton");
    const status = container.querySelector("#aceChatbotStatus");
    const statusText = container.querySelector("#aceChatbotStatusText");
    if (!widget || !launcher || !panel || !historyToggle || !historyView ||
        !historyEmpty || !historyList || !statusText ||
        !minimizeButton || !resetButton ||
        !messages || !form || !input || !sendButton || !status || !user?.id) return;

    const initialMessages = messages.innerHTML;
    const storageKey = `aecpt_ace_conversations:${user.id}`;
    const positionStorageKey = "aecpt_ace_widget_position";
    const openStorageKey = `aecpt_ace_open:${user.id}`;
    const activeConversationStorageKey = `aecpt_ace_active_conversation:${user.id}`;
    const conversationHistory = [];
    const currentMessages = [];
    let conversations = [];

    const clampAceWidgetPosition = () => {
        if (!widget.classList.contains("is-positioned")) return;
        const launcherRect = launcher.getBoundingClientRect();
        const left = Math.min(Math.max(8, launcherRect.left), Math.max(8, window.innerWidth - launcherRect.width - 8));
        const top = Math.min(Math.max(8, launcherRect.top), Math.max(8, window.innerHeight - launcherRect.height - 8));
        widget.style.left = `${left}px`;
        widget.style.top = `${top}px`;
        widget.style.right = "auto";
        widget.style.bottom = "auto";
    };

    const saveAceWidgetPosition = () => {
        const rect = launcher.getBoundingClientRect();
        try {
            localStorage.setItem(positionStorageKey, JSON.stringify({
                left: rect.left,
                top: rect.top
            }));
        } catch (error) {
            console.warn("Không thể lưu vị trí ACE:", error);
        }
    };

    const positionAceWidget = (left, top) => {
        const rect = launcher.getBoundingClientRect();
        const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
        const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
        const clampedTop = Math.min(Math.max(8, top), maxTop);
        widget.classList.add("is-positioned");
        widget.style.left = `${Math.min(Math.max(8, left), maxLeft)}px`;
        widget.style.top = `${clampedTop}px`;
        widget.style.right = "auto";
        widget.style.bottom = "auto";
        widget.style.setProperty("--ace-panel-right", `-${rect.width}px`);
        widget.style.setProperty("--ace-panel-bottom", `${rect.height + 12}px`);
    };

    try {
        const savedPosition = JSON.parse(localStorage.getItem(positionStorageKey) || "null");
        if (savedPosition && Number.isFinite(savedPosition.left) && Number.isFinite(savedPosition.top)) {
            requestAnimationFrame(() => positionAceWidget(savedPosition.left, savedPosition.top));
        }
    } catch (error) {
        console.warn("Không thể đọc vị trí ACE:", error);
    }

    let suppressAceLauncherClick = false;

    const enableAceDragging = dragTarget => {
        let dragOffsetX = 0;
        let dragOffsetY = 0;
        let dragging = false;
        let moved = false;
        let startX = 0;
        let startY = 0;

        dragTarget.addEventListener("pointerdown", event => {
            if (event.pointerType === "mouse" && event.button !== 0) return;
            if (event.target.closest("button") && dragTarget === dragHandle) return;

            const rect = launcher.getBoundingClientRect();
            dragOffsetX = event.clientX - rect.left;
            dragOffsetY = event.clientY - rect.top;
            startX = event.clientX;
            startY = event.clientY;
            moved = false;
            dragging = true;
            widget.classList.add("is-dragging");
            event.preventDefault();
        });

        document.addEventListener("pointermove", event => {
            if (!dragging) return;

            if (Math.abs(event.clientX - startX) > 3 || Math.abs(event.clientY - startY) > 3) {
                moved = true;
                suppressAceLauncherClick = dragTarget === launcher;
            }

            if (!moved) return;
            positionAceWidget(
                event.clientX - dragOffsetX,
                event.clientY - dragOffsetY
            );
        });

        const stopDragging = event => {
            if (!dragging) return;
            dragging = false;
            widget.classList.remove("is-dragging");
            if (moved) {
                saveAceWidgetPosition();
                if (dragTarget === launcher) {
                    suppressAceLauncherClick = true;
                }
            }
        };

        document.addEventListener("pointerup", stopDragging);
        document.addEventListener("pointercancel", stopDragging);
    };

    if (dragHandle) {
        enableAceDragging(dragHandle);
        dragHandle.classList.add("is-ace-drag-handle");
    }
    enableAceDragging(launcher);

    window.addEventListener("resize", () => {
        clampAceWidgetPosition();
        saveAceWidgetPosition();
    });
    let currentConversationId = null;
    let isSending = false;
    let requestController = null;
    let historyStorageError = "";

    const setStatus = message => {
        statusText.textContent = message;
        status.hidden = !message;
    };
    const getProviderStatus = () => {
        if (!window.ACEChatService) return "Không tải được dịch vụ trò chuyện của ACE.";
        return window.ACEChatService.getUnavailableMessage();
    };
    const setIdleStatus = () => setStatus(historyStorageError || getProviderStatus());
    const renderHistory = () => {
        historyList.replaceChildren();
        historyEmpty.hidden = conversations.length > 0;
        if (clearHistoryButton) clearHistoryButton.hidden = !conversations.length;
        conversations.forEach(conversation => {
            const row = document.createElement("div");
            row.className = "ace-chatbot-history-row";

            const openButton = document.createElement("button");
            openButton.type = "button";
            openButton.className = "ace-chatbot-history-item";

            const title = document.createElement("strong");
            title.textContent = conversation.title;
            const date = document.createElement("small");
            const updatedAt = new Date(conversation.updatedAt);
            date.textContent = Number.isNaN(updatedAt.getTime())
                ? ""
                : updatedAt.toLocaleString();
            openButton.append(title, date);
            openButton.addEventListener("click", () => {
                if (isSending) return;
                currentConversationId = conversation.id;
                try {
                    localStorage.setItem(activeConversationStorageKey, conversation.id);
                } catch (error) {
                    console.warn("Không thể lưu cuộc trò chuyện ACE đang mở:", error);
                }
                const validMessages = conversation.messages.filter(message =>
                    (message.role === "user" || message.role === "assistant") &&
                    typeof message.content === "string"
                );
                currentMessages.splice(0, currentMessages.length, ...validMessages);
                conversationHistory.splice(0, conversationHistory.length, ...validMessages.slice(-8));
                messages.replaceChildren();
                currentMessages.forEach(message => appendMessage(message.role, message.content));
                messages.querySelector(".ace-chatbot-suggestions")?.setAttribute("hidden", "");
                setHistoryView(false);
                setIdleStatus();
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "ace-chatbot-history-delete";
            deleteButton.title = "Xóa cuộc trò chuyện";
            deleteButton.setAttribute("aria-label", `Xóa cuộc trò chuyện: ${conversation.title}`);
            const deleteIcon = document.createElement("i");
            deleteIcon.setAttribute("data-lucide", "trash-2");
            deleteButton.appendChild(deleteIcon);
            deleteButton.addEventListener("click", async () => {
                if (isSending) return;
                if (!await window.AppFeedback.confirm({
                    title: "Xóa cuộc trò chuyện?",
                    message: `Cuộc trò chuyện "${conversation.title}" sẽ bị xóa khỏi lịch sử.`,
                    confirmText: "Xóa cuộc trò chuyện",
                    tone: "danger"
                })) return;

                try {
                    await window.AIConversationStore.remove(user.id, conversation.id);
                    await window.ACEWidgetStateStore.remove(user.id, conversation.id);
                    conversations = conversations.filter(item => item.id !== conversation.id);
                    localStorage.setItem(storageKey, JSON.stringify(conversations));
                    if (currentConversationId === conversation.id) {
                        currentConversationId = null;
                        currentMessages.length = 0;
                        conversationHistory.length = 0;
                        messages.innerHTML = initialMessages;
                        try {
                            localStorage.removeItem(activeConversationStorageKey);
                        } catch (error) {
                            console.warn("Không thể xóa cuộc trò chuyện ACE đang mở:", error);
                        }
                    }
                    renderHistory();
                    setIdleStatus();
                } catch (error) {
                    console.error("Không thể xóa cuộc trò chuyện ACE:", error);
                    setStatus("Không thể xóa cuộc trò chuyện. Vui lòng thử lại.");
                }
            });

            row.append(openButton, deleteButton);
            historyList.appendChild(row);
        });
        window.lucide?.createIcons();
    };
    const persistCurrentConversation = async () => {
        if (!currentMessages.length) return false;
        const firstPrompt = currentMessages.find(message => message.role === "user")?.content || "Cuộc trò chuyện";
        const conversation = {
            id: currentConversationId || `ace_${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            title: firstPrompt.replace(/\s+/g, " ").slice(0, 60),
            updatedAt: new Date().toISOString(),
            messages: currentMessages.slice(-40)
        };
        currentConversationId = conversation.id;
        try {
            localStorage.setItem(activeConversationStorageKey, conversation.id);
        } catch (error) {
            console.warn("Không thể lưu cuộc trò chuyện ACE đang mở:", error);
        }
        conversations = [
            conversation,
            ...conversations.filter(item => item.id !== conversation.id)
        ].slice(0, 20);
        try {
            localStorage.setItem(storageKey, JSON.stringify(conversations));
        } catch (error) {
            console.error("Không thể lưu lịch sử trò chuyện ACE:", error);
        }
        renderHistory();

        try {
            await window.ACEWidgetStateStore.save(user.id, conversation);
            historyStorageError = "";
            return true;
        } catch (error) {
            console.error("Không thể đồng bộ lịch sử trò chuyện ACE:", error);
            historyStorageError = "Không thể đồng bộ lịch sử với tài khoản. Vui lòng thử lại.";
            setStatus(historyStorageError);
            return false;
        }
    };
    const syncComposer = () => {
        const canSend = window.ACEChatService?.isAvailable() === true;
        input.disabled = isSending || !canSend;
        sendButton.disabled = isSending || !canSend;
        widget.querySelectorAll("[data-prompt]").forEach(button => {
            button.disabled = isSending || !canSend;
        });
        historyToggle.disabled = isSending;
        resetButton.disabled = false;
        resetButton.setAttribute("aria-label", isSending ? "Dừng phản hồi" : "Bắt đầu lại");
        resetButton.title = isSending ? "Dừng phản hồi" : "Bắt đầu lại";
        const icon = document.createElement("i");
        icon.setAttribute("data-lucide", isSending ? "square" : "rotate-ccw");
        resetButton.replaceChildren(icon);
        window.lucide?.createIcons();
    };
    const setHistoryView = isOpen => {
        historyView.hidden = !isOpen;
        messages.hidden = isOpen;
        form.hidden = isOpen;
        historyToggle.setAttribute("aria-expanded", String(isOpen));
        historyToggle.setAttribute("aria-label", isOpen ? "Quay lại khung chat" : "Lịch sử trò chuyện");
        historyToggle.title = isOpen ? "Quay lại khung chat" : "Lịch sử trò chuyện";
        const icon = document.createElement("i");
        icon.setAttribute("data-lucide", isOpen ? "arrow-left" : "history");
        historyToggle.replaceChildren(icon);
        window.lucide?.createIcons();
    };
    const setOpen = isOpen => {
        panel.hidden = !isOpen;
        panel.setAttribute("aria-hidden", String(!isOpen));
        launcher.setAttribute("aria-expanded", String(isOpen));
        try {
            localStorage.setItem(openStorageKey, isOpen ? "1" : "0");
        } catch (error) {
            console.warn("Không thể lưu trạng thái khung chat ACE:", error);
        }
    };
    const appendMessage = (role, content) => {
        const message = document.createElement("div");
        message.className = `ace-chatbot-message ace-chatbot-message-${role}`;
        message.textContent = content;
        messages.appendChild(message);
        messages.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });
    };

    launcher.addEventListener("click", event => {
        if (suppressAceLauncherClick) {
            suppressAceLauncherClick = false;
            event.preventDefault();
            return;
        }
        setOpen(panel.hidden);
    });
    minimizeButton.addEventListener("click", () => setOpen(false));
    historyToggle.addEventListener("click", () => {
        if (isSending) return;
        renderHistory();
        setHistoryView(historyView.hidden);
    });
    clearHistoryButton?.addEventListener("click", async () => {
        if (isSending) return;
        if (!await window.AppFeedback.confirm({
            title: "Xóa lịch sử trò chuyện với ACE?",
            message: "Toàn bộ lịch sử trò chuyện với ACE sẽ bị xóa khỏi tài khoản và thiết bị này.",
            confirmText: "Xóa lịch sử",
            tone: "danger"
        })) return;

        try {
            await window.AIConversationStore.removeAll(user.id, "ace");
            await window.ACEWidgetStateStore.removeAll(user.id);
            conversations = [];
            currentConversationId = null;
            currentMessages.length = 0;
            conversationHistory.length = 0;
            localStorage.setItem(storageKey, JSON.stringify(conversations));
            try {
                localStorage.removeItem(activeConversationStorageKey);
            } catch (error) {
                console.warn("Không thể xóa cuộc trò chuyện ACE đang mở:", error);
            }
            messages.innerHTML = initialMessages;
            messages.querySelector(".ace-chatbot-suggestions")?.removeAttribute("hidden");
            renderHistory();
            setIdleStatus();
        } catch (error) {
            console.error("Không thể xóa lịch sử trò chuyện ACE:", error);
            setStatus("Không thể xóa lịch sử trò chuyện. Vui lòng thử lại.");
        }
    });
    resetButton.addEventListener("click", () => {
        if (isSending) {
            requestController?.abort();
            setStatus("Đang dừng phản hồi...");
            return;
        }
        conversationHistory.length = 0;
        currentMessages.length = 0;
        currentConversationId = null;
        try {
            localStorage.removeItem(activeConversationStorageKey);
        } catch (error) {
            console.warn("Không thể xóa cuộc trò chuyện ACE đang mở:", error);
        }
        messages.innerHTML = initialMessages;
        messages.querySelector(".ace-chatbot-suggestions")?.removeAttribute("hidden");
        input.value = "";
        input.style.height = "";
        setHistoryView(false);
        setIdleStatus();
        syncComposer();
    });
    widget.addEventListener("click", event => {
        if (!(event.target instanceof Element)) return;
        const promptButton = event.target.closest("[data-prompt]");
        if (isSending || !promptButton || !widget.contains(promptButton) ||
            window.ACEChatService?.isAvailable() !== true) return;
        input.value = promptButton.dataset.prompt || "";
        setIdleStatus();
        input.focus();
    });
    input.addEventListener("input", () => {
        setIdleStatus();
        input.style.height = "37px";
        input.style.height = `${Math.min(input.scrollHeight, 96)}px`;
    });
    input.addEventListener("keydown", event => {
        if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
        event.preventDefault();
        if (!sendButton.disabled) form.requestSubmit();
    });
    form.addEventListener("submit", async event => {
        event.preventDefault();
        const promptText = input.value.trim();
        if (!promptText || isSending) return;
        if (!window.ACEChatService?.isAvailable()) {
            setIdleStatus();
            return;
        }

        const history = conversationHistory.slice(-8);
        const controller = new AbortController();
        requestController = controller;
        input.value = "";
        input.style.height = "";
        setStatus("ACE đang gửi yêu cầu...");
        isSending = true;
        syncComposer();
        appendMessage("user", promptText);
        currentMessages.push({ role: "user", content: promptText });
        await persistCurrentConversation();
        messages.querySelector(".ace-chatbot-suggestions")?.setAttribute("hidden", "");
        try {
            const result = await window.ACEChatService.sendMessage(promptText, history, {
                signal: controller.signal
            });

            conversationHistory.push(
                { role: "user", content: promptText },
                { role: "assistant", content: result.reply }
            );
            appendMessage("assistant", result.reply);
            currentMessages.push({ role: "assistant", content: result.reply });
            if (await persistCurrentConversation()) setStatus(getProviderStatus());
        } catch (error) {
            if (controller.signal.aborted) {
                setStatus("Đã dừng phản hồi.");
            } else {
                console.error("Không thể gửi tin nhắn đến ACE:", error);
                setStatus("Không thể gửi tin nhắn. Vui lòng thử lại.");
            }
        } finally {
            requestController = null;
            isSending = false;
            syncComposer();
            input.focus();
        }
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !panel.hidden) setOpen(false);
    });
    window.addEventListener("ace-chat-provider-changed", () => {
        syncComposer();
        if (!isSending) setIdleStatus();
    });
    historyEmpty.hidden = false;
    let localConversations = [];
    try {
        const savedConversations = JSON.parse(localStorage.getItem(storageKey) || "[]");
        if (!Array.isArray(savedConversations)) {
            throw new Error("Dữ liệu lịch sử ACE không đúng định dạng.");
        }
        localConversations = savedConversations.filter(conversation =>
            conversation?.id &&
            typeof conversation.title === "string" &&
            Array.isArray(conversation.messages)
        ).map(conversation => ({
            ...conversation,
            id: String(conversation.id).startsWith("ace_")
                ? String(conversation.id)
                : `ace_${conversation.id}`,
            messages: conversation.messages.filter(message =>
                (message?.role === "user" || message?.role === "assistant") &&
                typeof message.content === "string"
            )
        })).filter(conversation => conversation.messages.length);
    } catch (error) {
        console.error("Không thể tải lịch sử trò chuyện ACE:", error);
        historyStorageError = "Không thể tải lịch sử trò chuyện trên thiết bị này.";
    }
    let widgetConversations = [];
    try {
        widgetConversations = await window.ACEWidgetStateStore.load(user.id);
    } catch (error) {
        console.error("Không thể tải trạng thái widget ACE:", error);
        historyStorageError = "Không thể tải lịch sử từ tài khoản. Vui lòng thử lại.";
    }

    let legacyConversations = [];
    try {
        legacyConversations = (await window.AIConversationStore.list(user.id))
            .filter(conversation => conversation.id.startsWith("ace_"));
    } catch (error) {
        console.error("Không thể tải lịch sử ACE cũ:", error);
        historyStorageError ||= "Không thể nhập lịch sử trò chuyện cũ. Vui lòng thử lại.";
    }

    const merged = new Map();
    for (const conversation of [
        ...widgetConversations,
        ...legacyConversations,
        ...localConversations
    ]) {
        if (!conversation?.id || !Array.isArray(conversation.messages)) continue;
        const existing = merged.get(conversation.id);
        const conversationUpdatedAt = Date.parse(conversation.updatedAt || "") || 0;
        const existingUpdatedAt = Date.parse(existing?.updatedAt || "") || 0;
        if (!existing ||
            conversationUpdatedAt > existingUpdatedAt) {
            merged.set(conversation.id, conversation);
        }
    }
    conversations = [...merged.values()]
        .sort((a, b) =>
            (Date.parse(b.updatedAt || "") || 0) - (Date.parse(a.updatedAt || "") || 0)
        )
        .slice(0, 20);

    try {
        localStorage.setItem(storageKey, JSON.stringify(conversations));
    } catch (error) {
        console.error("Không thể cập nhật lịch sử ACE trên thiết bị:", error);
        historyStorageError ||= "Không thể lưu lịch sử trò chuyện trên thiết bị này.";
    }
    if (conversations.length &&
        JSON.stringify(conversations) !== JSON.stringify(widgetConversations)) {
        try {
            await window.ACEWidgetStateStore.saveAll(user.id, conversations);
        } catch (error) {
            console.error("Không thể nhập lịch sử ACE vào trạng thái widget:", error);
            historyStorageError = "Không thể đồng bộ lịch sử với tài khoản. Vui lòng thử lại.";
        }
    }
    renderHistory();
    syncComposer();
    setIdleStatus();
    try {
        const activeConversationId = localStorage.getItem(activeConversationStorageKey);
        if (activeConversationId) {
            const activeConversation = conversations.find(item => item.id === activeConversationId);
            if (activeConversation) {
                currentConversationId = activeConversation.id;
                const validMessages = activeConversation.messages.filter(message =>
                    (message?.role === "user" || message?.role === "assistant") &&
                    typeof message.content === "string"
                );
                currentMessages.splice(0, currentMessages.length, ...validMessages);
                conversationHistory.splice(0, conversationHistory.length, ...validMessages.slice(-8));
                messages.replaceChildren();
                validMessages.forEach(message => appendMessage(message.role, message.content));
                if (validMessages.length) {
                    messages.querySelector(".ace-chatbot-suggestions")?.setAttribute("hidden", "");
                }
            }
        }
        setOpen(localStorage.getItem(openStorageKey) === "1");
    } catch (error) {
        console.warn("Không thể khôi phục khung chat ACE:", error);
    }
}

window.loadAppUser = async function () {
    const client = window.supabaseClient;
    if (!client) {
        throw new Error("Không tìm thấy kết nối Supabase.");
    }

    const { data: sessionData, error: sessionError } = await client.auth.getSession();
    if (sessionError) throw sessionError;
    if (!sessionData.session) {
        window.location.replace("login.html");
        return null;
    }

    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError) throw authError;
    if (!user) {
        window.location.replace("login.html");
        return null;
    }

    let membership = null;
    const { data, error: membershipError } = await client
        .from("team_members")
        .select("member_id, workspace_id, account_role, members(member_label)")
        .eq("user_id", user.id)
        .maybeSingle();

    if (membershipError) {
        console.error("Không thể tải thông tin thành viên:", membershipError);
    } else {
        membership = data;
    }

    const name = membership?.members?.member_label ||
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        user.email?.split("@")[0] ||
        "Thành viên";
    const accountRole = membership?.account_role || user.app_metadata?.role || "";
    const normalizedRole = String(accountRole).trim().toLowerCase();
    const roleLabels = {
        leader: "Trưởng nhóm",
        member: "Thành viên"
    };
    const userInfo = {
        id: user.id,
        memberId: membership?.member_id || null,
        workspaceId: membership?.workspace_id || null,
        email: user.email || "",
        name,
        role: roleLabels[normalizedRole] ||
            (accountRole ? String(accountRole) : membershipError ? "Không tải được vai trò" : "Chưa gán vai trò")
    };

    window.appUser = userInfo;
    try {
        if (normalizedRole === "leader" || normalizedRole === "member") {
            localStorage.setItem("mediatask_sidebar_role", normalizedRole);
        } else {
            localStorage.removeItem("mediatask_sidebar_role");
        }
    } catch (error) {
        console.warn("Không thể lưu vai trò menu:", error);
    }
    window.renderAppUser(userInfo);
    return userInfo;
};

const personalWorkspaceRequests = new Map();
window.ensurePersonalWorkspace = function (user) {
    if (!user?.id || !window.supabaseClient?.from) {
        return Promise.reject(new Error("Không thể xác định tài khoản để tải workspace."));
    }

    const cachedRequest = personalWorkspaceRequests.get(user.id);
    if (cachedRequest) return cachedRequest;

    const request = (async () => {
        const client = window.supabaseClient;
        let memberId = user.memberId || null;
        let workspaceId = user.workspaceId || null;
        if (!memberId || !workspaceId) {
            const { data: membership, error: membershipError } = await client
                .from("team_members")
                .select("member_id, workspace_id")
                .eq("user_id", user.id)
                .maybeSingle();
            if (membershipError) throw membershipError;
            memberId = membership?.member_id || null;
            workspaceId = membership?.workspace_id || null;
        }
        if (workspaceId) {
            const { data: workspace, error: workspaceError } = await client
                .from("workspaces")
                .select("workspace_id, workspace_name, created_by, created_at")
                .eq("workspace_id", workspaceId)
                .maybeSingle();
            if (workspaceError) throw workspaceError;
            if (!workspace) {
                throw new Error("Không tìm thấy workspace được liên kết với tài khoản.");
            }
            window.personalWorkspace = workspace;
            return workspace;
        }
        const findAcceptedInvitations = async query => {
            const { data, error } = await query
                .eq("status", "accepted")
                .order("responded_at", { ascending: false })
                .limit(1);
            if (error) throw error;
            return data || [];
        };

        let acceptedInvitations = [];
        if (memberId) {
            acceptedInvitations = await findAcceptedInvitations(client
                .from("workspace_invitations")
                .select("workspace_id")
                .eq("member_id", memberId));
        }
        if (!acceptedInvitations.length && user.email) {
            acceptedInvitations = await findAcceptedInvitations(client
                .from("workspace_invitations")
                .select("workspace_id")
                .eq("email", String(user.email).trim().toLowerCase()));
        }

        if (acceptedInvitations.length) {
            const { data: invitedWorkspace, error: invitedWorkspaceError } = await client
                .from("workspaces")
                .select("workspace_id, workspace_name, created_by, created_at")
                .eq("workspace_id", acceptedInvitations[0].workspace_id)
                .maybeSingle();
            if (invitedWorkspaceError) throw invitedWorkspaceError;
            if (!invitedWorkspace) {
                throw new Error("Không tìm thấy workspace của lời mời đã chấp nhận.");
            }
            window.personalWorkspace = invitedWorkspace;
            return invitedWorkspace;
        }

        const { data: existingWorkspaces, error: workspaceError } = await client
            .from("workspaces")
            .select("workspace_id, workspace_name, created_by, created_at")
            .eq("created_by", user.id)
            .order("created_at", { ascending: true })
            .limit(1);
        if (workspaceError) throw workspaceError;

        if (existingWorkspaces?.length) {
            window.personalWorkspace = existingWorkspaces[0];
            return existingWorkspaces[0];
        }

        const ownerName = user.name || user.email?.split("@")[0] || "của tôi";
        const { data: createdWorkspace, error: createError } = await client
            .from("workspaces")
            .insert({
                workspace_name: `Workspace của ${ownerName}`.slice(0, 100),
                created_by: user.id
            })
            .select("workspace_id, workspace_name, created_by, created_at")
            .single();
        if (createError) throw createError;
        if (!createdWorkspace?.workspace_id) {
            throw new Error("Database chưa trả về workspace cá nhân vừa tạo.");
        }

        window.personalWorkspace = createdWorkspace;
        return createdWorkspace;
    })();

    personalWorkspaceRequests.set(user.id, request);
    return request.catch(error => {
        personalWorkspaceRequests.delete(user.id);
        throw error;
    });
};

function initializeTutorialHelp(container, role) {
    const helpButton = document.getElementById("tutorialHelpButton");
    const modal = container.querySelector("#tutorialModal");
    const dialog = container.querySelector(".tutorial-dialog");
    const closeButton = container.querySelector("#tutorialCloseButton");
    const categoryList = container.querySelector("#tutorialCategoryList");
    const searchInput = container.querySelector("#tutorialSearchInput");
    const refreshButton = container.querySelector("#tutorialRefreshButton");
    const categoryToggleButton = container.querySelector("#tutorialCategoryToggleButton");
    const categoryReopenButton = container.querySelector("#tutorialCategoryReopenButton");
    const dialogBody = container.querySelector(".tutorial-dialog-body");
    const articleTitle = container.querySelector("#tutorialArticleTitle");
    const articleHeader = container.querySelector("#tutorialArticleHeader");
    const articleLink = container.querySelector("#tutorialArticleLink");
    const articlePlaceholder = container.querySelector("#tutorialArticlePlaceholder");
    const documentFrame = container.querySelector("#tutorialDocumentFrame");
    const status = container.querySelector("#tutorialStatus");
    if (
        !helpButton || !modal || !dialog || !closeButton || !categoryList || !searchInput ||
        !refreshButton || !categoryToggleButton || !categoryReopenButton || !dialogBody ||
        !articleTitle || !articleHeader || !articleLink ||
        !articlePlaceholder || !documentFrame || !status
    ) return;

    const setStatus = message => {
        status.textContent = message;
        status.hidden = !message;
    };

    const normalizedRole = String(role || "").trim().toLowerCase();
    const audienceRole = ["leader", "team_leader", "trưởng nhóm"].includes(normalizedRole)
        ? "leader"
        : ["member", "team_member", "thành viên"].includes(normalizedRole)
            ? "member"
            : null;
    let categories = [];
    let articles = [];

    const showArticlePlaceholder = message => {
        articlePlaceholder.hidden = false;
        const paragraph = articlePlaceholder.querySelector("p");
        if (paragraph) paragraph.textContent = message;
        articleHeader.hidden = true;
        articleLink.hidden = true;
        documentFrame.hidden = true;
        documentFrame.removeAttribute("src");
    };

    const getPreviewUrl = driveUrl => {
        let url;
        try {
            url = new URL(driveUrl);
        } catch {
            return null;
        }

        if (url.protocol !== "https:") return null;
        if (url.hostname === "docs.google.com") {
            const id = url.pathname.match(/\/document\/d\/([^/]+)/)?.[1];
            return id
                ? `https://docs.google.com/document/d/${encodeURIComponent(id)}/preview`
                : null;
        }
        if (url.hostname === "drive.google.com") {
            const id = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] ||
                url.searchParams.get("id");
            return id
                ? `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`
                : null;
        }
        return null;
    };

    const selectArticle = article => {
        articleTitle.textContent = article.title;
        articleLink.href = article.drive_url;
        articleLink.hidden = false;
        articleHeader.hidden = false;
        articlePlaceholder.hidden = true;

        const previewUrl = getPreviewUrl(article.drive_url);
        if (previewUrl) {
            documentFrame.src = previewUrl;
            documentFrame.hidden = false;
        } else {
            documentFrame.hidden = true;
            documentFrame.removeAttribute("src");
            setStatus("Không thể xem trước tài liệu này. Hãy mở tài liệu trong Google Drive.");
        }

        categoryList.querySelectorAll(".tutorial-article-button").forEach(button => {
            const selected = button.dataset.articleId === String(article.id);
            button.classList.toggle("is-active", selected);
            button.setAttribute("aria-current", selected ? "true" : "false");
        });
        if (previewUrl) setStatus("");
    };

    const renderCategories = () => {
        const query = searchInput.value.trim().toLocaleLowerCase("vi");
        categoryList.replaceChildren();
        const categoriesWithArticles = new Set(articles.map(article => article.category_id));
        const categoriesToRender = categories.filter(category => {
            if (categoriesWithArticles.has(category.id)) return true;
            const normalizedName = category.name.trim().toLocaleLowerCase("vi");
            return !categories.some(other =>
                other.id !== category.id &&
                other.name.trim().toLocaleLowerCase("vi") === normalizedName &&
                categoriesWithArticles.has(other.id)
            );
        });
        const visibleCategories = categoriesToRender.map(category => ({
            category,
            articles: articles.filter(article =>
                article.category_id === category.id &&
                (!query ||
                    category.name.toLocaleLowerCase("vi").includes(query) ||
                    article.title.toLocaleLowerCase("vi").includes(query))
            )
        })).filter(({ category, articles: matchingArticles }) =>
            !query ||
            category.name.toLocaleLowerCase("vi").includes(query) ||
            matchingArticles.length > 0
        );

        if (!visibleCategories.length) {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "tutorial-empty";
            emptyMessage.textContent = query
                ? "Không tìm thấy hướng dẫn phù hợp."
                : "Chưa có hướng dẫn. Hãy đồng bộ tài liệu từ Google Drive trước.";
            categoryList.appendChild(emptyMessage);
            return;
        }

        visibleCategories.forEach(({ category, articles: matchingArticles }, index) => {
            const details = document.createElement("details");
            details.className = "tutorial-category";
            details.open = Boolean(query) || index === 0;

            const summary = document.createElement("summary");
            const name = document.createElement("span");
            name.textContent = category.name;
            const count = document.createElement("span");
            count.className = "tutorial-category-count";
            count.textContent = String(matchingArticles.length);
            summary.append(name, count);
            details.appendChild(summary);

            const list = document.createElement("div");
            list.className = "tutorial-article-list";
            matchingArticles.forEach(article => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "tutorial-article-button";
                button.dataset.articleId = String(article.id);
                button.textContent = article.title;
                button.setAttribute("aria-current", "false");
                list.appendChild(button);
            });
            details.appendChild(list);
            categoryList.appendChild(details);
        });
    };

    const loadTutorial = async () => {
        categoryList.replaceChildren();
        const loadingMessage = document.createElement("p");
        loadingMessage.className = "tutorial-empty";
        loadingMessage.textContent = "Đang tải hướng dẫn…";
        categoryList.appendChild(loadingMessage);
        showArticlePlaceholder("Nội dung tài liệu sẽ hiển thị tại đây.");
        setStatus("");

        try {
            if (!audienceRole) {
                throw new Error("Không xác định được vai trò để mở đúng bộ hướng dẫn.");
            }
            const client = window.supabaseClient;
            if (!client?.from) {
                throw new Error("Chưa kết nối được với Supabase.");
            }
            const [categoriesResult, articlesResult] = await Promise.all([
                client.from("help_categories")
                    .select("id, name, sort_order, audience_role")
                    .eq("audience_role", audienceRole)
                    .order("sort_order", { ascending: true })
                    .order("name", { ascending: true }),
                client.from("help_articles")
                    .select("id, category_id, title, drive_url, sort_order, audience_role")
                    .eq("audience_role", audienceRole)
                    .order("sort_order", { ascending: true })
                    .order("title", { ascending: true })
            ]);
            if (categoriesResult.error) throw categoriesResult.error;
            if (articlesResult.error) throw articlesResult.error;

            categories = categoriesResult.data || [];
            articles = articlesResult.data || [];
            renderCategories();
        } catch (error) {
            console.error("Không thể tải tutorial:", error);
            categoryList.replaceChildren();
            const message = document.createElement("p");
            message.className = "tutorial-error";
            message.textContent = "Không thể tải hướng dẫn. Vui lòng thử lại sau.";
            categoryList.appendChild(message);
            showArticlePlaceholder("Không tải được dữ liệu hướng dẫn.");
            setStatus("Kiểm tra kết nối Supabase và quyền đọc các bảng hướng dẫn.");
        }
    };

    const closeModal = () => {
        modal.hidden = true;
        helpButton.setAttribute("aria-expanded", "false");
        helpButton.focus();
    };

    helpButton.addEventListener("click", async () => {
        modal.hidden = false;
        helpButton.setAttribute("aria-expanded", "true");
        closeButton.focus();
        await loadTutorial();
    });
    refreshButton.addEventListener("click", loadTutorial);
    const setCategoryHidden = hidden => {
        if (hidden) {
            dialog.style.height = `${dialog.getBoundingClientRect().height}px`;
        } else {
            dialog.style.removeProperty("height");
        }
        dialogBody.classList.toggle("is-category-hidden", hidden);
        categoryToggleButton.setAttribute("aria-expanded", String(!hidden));
        categoryReopenButton.setAttribute("aria-expanded", String(!hidden));
        (hidden ? categoryReopenButton : categoryToggleButton).focus();
    };
    categoryToggleButton.addEventListener("click", () => setCategoryHidden(true));
    categoryReopenButton.addEventListener("click", () => setCategoryHidden(false));
    searchInput.addEventListener("input", renderCategories);
    categoryList.addEventListener("click", event => {
        const button = event.target.closest(".tutorial-article-button");
        if (!button) return;
        const article = articles.find(item =>
            String(item.id) === button.dataset.articleId
        );
        if (article) selectArticle(article);
    });
    closeButton.addEventListener("click", closeModal);
    modal.addEventListener("click", event => {
        if (event.target === modal) closeModal();
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !modal.hidden) closeModal();
    });
}

function initializeSidebarCollapse(container) {
    const brandToggle = container.querySelector("#sidebarBrandToggle");
    let launcher = container.querySelector("#sidebarCollapseLauncher");
    const mobileBackdrop = container.querySelector("#sidebarMobileBackdrop");
    const isMobile = () => window.matchMedia("(max-width: 600px)").matches;

    if (launcher) {
        document.body.appendChild(launcher);
    } else {
        launcher = document.querySelector("#sidebarCollapseLauncher");
    }
    if (mobileBackdrop) document.body.appendChild(mobileBackdrop);
    let wasMobile = isMobile();

    const setCollapsed = collapsed => {
        document.body.classList.toggle("sidebar-collapsed", collapsed);
        document.documentElement.classList.toggle("sidebar-collapsed", collapsed);
        brandToggle?.setAttribute("aria-expanded", "true");
        launcher?.setAttribute("aria-expanded", String(!collapsed));
        updateToggleLabels();

        try {
            localStorage.setItem("mediatask_sidebar_collapsed", collapsed ? "1" : "0");
        } catch (error) {
            console.warn("Không thể lưu trạng thái sidebar:", error);
        }
    };

    const updateToggleLabels = () => {
        const mobileOpen = document.body.classList.contains("mobile-sidebar-open");
        const label = isMobile()
            ? mobileOpen ? "Đóng menu" : "Mở toàn bộ menu"
            : document.body.classList.contains("sidebar-collapsed")
                ? "Mở sidebar"
                : "Thu gọn sidebar";
        brandToggle?.setAttribute("aria-label", label);
        brandToggle?.setAttribute("title", label);
        launcher?.setAttribute("aria-label", isMobile() ? "Mở toàn bộ menu" : "Mở sidebar");
        launcher?.setAttribute("title", isMobile() ? "Mở toàn bộ menu" : "Mở sidebar");
        if (isMobile()) {
            brandToggle?.setAttribute("aria-expanded", String(mobileOpen));
            launcher?.setAttribute("aria-expanded", String(mobileOpen));
        }
    };

    const setMobileHidden = (hidden, shouldFocus = true) => {
        document.body.classList.toggle("mobile-sidebar-hidden", hidden);
        document.documentElement.classList.toggle("mobile-sidebar-hidden", hidden);
        document.body.classList.remove("mobile-sidebar-open");
        document.documentElement.classList.remove("mobile-sidebar-open");
        if (mobileBackdrop) mobileBackdrop.hidden = true;
        brandToggle?.setAttribute("aria-expanded", String(!hidden));
        launcher?.setAttribute("aria-expanded", String(!hidden));
        updateToggleLabels();
        if (shouldFocus) (hidden ? launcher : brandToggle)?.focus();
    };

    const setMobileOpen = (open, shouldFocus = true) => {
        document.body.classList.toggle("mobile-sidebar-open", open);
        document.documentElement.classList.toggle("mobile-sidebar-open", open);
        document.body.classList.toggle("mobile-sidebar-hidden", !open);
        document.documentElement.classList.toggle("mobile-sidebar-hidden", !open);
        if (mobileBackdrop) mobileBackdrop.hidden = !open;
        updateToggleLabels();
        if (shouldFocus) (open ? brandToggle : launcher)?.focus();
    };

    brandToggle?.addEventListener("click", () => {
        if (isMobile()) {
            setMobileOpen(!document.body.classList.contains("mobile-sidebar-open"));
            return;
        }
        setCollapsed(!document.body.classList.contains("sidebar-collapsed"));
    });

    launcher?.addEventListener("click", () => {
        if (isMobile()) {
            setMobileOpen(true);
            return;
        }
        setCollapsed(false);
    });
    mobileBackdrop?.addEventListener("click", () => setMobileOpen(false));
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && document.body.classList.contains("mobile-sidebar-open")) {
            setMobileOpen(false);
        }
    });
    window.addEventListener("resize", () => {
        const mobileNow = isMobile();
        if (!mobileNow) {
            document.body.classList.remove("mobile-sidebar-open");
            document.documentElement.classList.remove("mobile-sidebar-open");
            if (mobileBackdrop) mobileBackdrop.hidden = true;
            if (document.body.classList.contains("mobile-sidebar-hidden")) {
                setMobileHidden(false, false);
            }
        } else if (!wasMobile) {
            setMobileOpen(false, false);
        }
        wasMobile = mobileNow;
        updateToggleLabels();
    });

    let isCollapsed = false;
    try {
        isCollapsed = localStorage.getItem("mediatask_sidebar_collapsed") === "1";
    } catch (error) {
        console.warn("Không thể đọc trạng thái sidebar:", error);
    }
    setCollapsed(isCollapsed);
    if (isMobile()) setMobileOpen(false, false);
}

document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("sidebar-container");
    if (!container) return;

    try {
        const response = await fetch("../components/sidebar.html", { cache: "default" });
        if (!response.ok) {
            throw new Error(`Không thể tải sidebar: HTTP ${response.status}`);
        }

        container.innerHTML = await response.text();
        initializeSidebarCollapse(container);
        initializeChatHistoryToggle(container);
        const dashboardItem = container.querySelector('[data-page="dashboard"]');
        let cachedRole = null;
        try {
            cachedRole = localStorage.getItem("mediatask_sidebar_role");
        } catch (error) {
            console.warn("Không thể đọc vai trò menu đã lưu:", error);
        }
        if (cachedRole === "member") {
            dashboardItem?.remove();
        } else if (cachedRole === "leader") {
            dashboardItem?.removeAttribute("hidden");
        }

        window.AppTheme?.refreshToggleButton();

        const currentPage = location.pathname
            .split("/")
            .pop()
            .replace(".html", "");
        container.querySelectorAll(".menu-item").forEach(item => {
            item.classList.toggle("active", item.dataset.page === currentPage);
        });

        if (window.lucide) window.lucide.createIcons();
        const user = await window.loadAppUser();
        if (user) {
            initializeTutorialHelp(container, user.role);
            if (user.role === "Thành viên") {
                dashboardItem?.remove();
            } else {
                dashboardItem?.removeAttribute("hidden");
            }
            await window.loadChatHistory(user);
            try {
                await loadACEChatService();
            } catch (error) {
                console.error("Không thể tải dịch vụ trò chuyện ACE:", error);
            }
            await initializeAceChatbot(container, user);
            window.renderAppUser(user);
            try {
                await window.ensurePersonalWorkspace(user);
            } catch (workspaceError) {
                console.error("Không thể tải workspace cá nhân:", workspaceError);
            }
            await initializeAppNotificationCenter(user, container);
        }

        container.querySelector(".setting-button")?.addEventListener("click", () => {
            location.href = "setting.html";
        });
    } catch (error) {
        console.error("Không thể khởi tạo sidebar:", error);
        container.innerHTML = "<p>Không thể tải thanh điều hướng.</p>";
    }
});
