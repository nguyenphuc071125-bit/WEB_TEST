/* =========================================
   AECPT - DASHBOARD
   AI ASSISTANT (Gemini 3.8 Flash)
========================================= */


/* =========================================
   1. DOM ELEMENTS
========================================= */

const DOM = {
    sidebarContainer: document.getElementById("sidebar-container"),
    greetingName: document.getElementById("greetingName"),
    chatMessages: document.getElementById("chatMessages"),
    chatForm: document.getElementById("chatForm"),
    messageInput: document.getElementById("messageInput"),
    chatSyncStatus: document.getElementById("chatSyncStatus"),
    sendButton: document.getElementById("sendButton"),
    newChatButton: document.getElementById("newDashboardChatButton"),
    quickActions: document.getElementById("quickActions"),
    noEventCard: document.querySelector(".no-event-card"),
    createEventAction: document.querySelector(".event-card-action"),
    createEventModal: document.getElementById("createEventModal"),
    createEventForm: document.getElementById("createEventForm"),
    newEventName: document.getElementById("newEventName"),
    newEventStartDate: document.getElementById("newEventStartDate"),
    newEventStartDatePicker: document.getElementById("newEventStartDatePicker"),
    newEventEndDate: document.getElementById("newEventEndDate"),
    newEventEndDatePicker: document.getElementById("newEventEndDatePicker"),
    newEventOnAirDate: document.getElementById("newEventOnAirDate"),
    newEventOnAirDatePicker: document.getElementById("newEventOnAirDatePicker"),
    newEventDescription: document.getElementById("newEventDescription"),
    newEventAttachment: document.getElementById("newEventAttachment"),
    newEventAttachmentName: document.getElementById("newEventAttachmentName"),
    createEventFeedback: document.getElementById("createEventFeedback"),
    submitCreateEvent: document.getElementById("submitCreateEvent"),
    closeCreateEventModal: document.getElementById("closeCreateEventModal"),
    cancelCreateEvent: document.getElementById("cancelCreateEvent"),
    attachButton: document.getElementById("attachButton"),
    fileInput: document.getElementById("fileInput"),
    activeEventSelect: document.getElementById("activeEventSelect"),
    activeEventCard: document.getElementById("activeEventCard"),
    activeEventName: document.getElementById("activeEventName"),
    activeEventDates: document.getElementById("activeEventDates"),
    activeEventDesc: document.getElementById("activeEventDesc"),
    activeEventAttachments: document.getElementById("activeEventAttachments"),
    activeEventTasksCount: document.getElementById("activeEventTasksCount"),
    activeEventStatus: document.getElementById("activeEventStatus"),
    toggleActiveEventDetails: document.getElementById("toggleActiveEventDetails"),
    completeEventButton: document.getElementById("completeEventButton")
};
const INITIAL_DASHBOARD_CHAT_HTML = DOM.chatMessages?.innerHTML || "";

const EVENT_ATTACHMENT_BUCKET = "event-attachments";
const MAX_EVENT_ATTACHMENT_SIZE = 20 * 1024 * 1024;
const EVENT_ATTACHMENT_EXTENSIONS = new Set(["pdf", "doc", "docx", "txt", "md"]);

function parseEventDate(value) {
    const input = String(value || "").trim();
    if (!input) return "";

    let year;
    let month;
    let day;
    let match = /^(\d{4})[./\s-](\d{1,2})[./\s-](\d{1,2})$/.exec(input);
    if (match) {
        [, year, month, day] = match;
    } else {
        match = /^(\d{1,2})[./\s-](\d{1,2})[./\s-](\d{2}|\d{4})$/.exec(input);
        if (!match) return null;
        [, day, month, year] = match;
        if (year.length === 2) {
            const shortYear = Number(year);
            year = String(shortYear < 50 ? 2000 + shortYear : 1900 + shortYear);
        }
    }

    year = Number(year);
    month = Number(month);
    day = Number(day);
    const date = new Date(year, month - 1, day);
    if (year < 1000 ||
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day) {
        return null;
    }

    return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function formatEventDateInput(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

function autoFormatEventDateInput(input, event) {
    const rawValue = input.value;
    const wasAutoFormatted = input.dataset.autoDateMask === "true";
    const previousValue = input.dataset.autoDateMaskValue || "";

    if (/\s/.test(rawValue)) {
        const values = rawValue.trim().split(/[\s./-]+/).filter(Boolean).slice(0, 3);
        const parts = values.map((value, index) =>
            index < 2 ? value.slice(-2).padStart(2, "0") : value.slice(0, 4)
        );
        let formatted = parts.join("/");
        if (/\s$/.test(rawValue) && parts.length > 0 && parts.length < 3) {
            formatted += "/";
        }
        input.value = formatted;
        input.setSelectionRange(formatted.length, formatted.length);
        input.dataset.autoDateMask = formatted.includes("/") ? "true" : "false";
        input.dataset.autoDateMaskValue = formatted;
        return;
    }

    if (event.inputType === "deleteContentBackward" &&
        wasAutoFormatted &&
        previousValue.endsWith("/") &&
        rawValue === previousValue.slice(0, -1)) {
        input.dataset.autoDateMask = "false";
        input.dataset.autoDateMaskValue = rawValue;
        return;
    }

    if (!wasAutoFormatted && /[./-]/.test(rawValue)) {
        input.dataset.autoDateMask = "false";
        input.dataset.autoDateMaskValue = rawValue;
        return;
    }

    const cursor = input.selectionStart ?? rawValue.length;
    const digitsBeforeCursor = (rawValue.slice(0, cursor).match(/\d/g) || []).length;
    const digits = rawValue.replace(/\D/g, "").slice(0, 8);
    let formatted = digits.slice(0, 2);
    if (digits.length >= 2) {
        formatted += `/${digits.slice(2, 4)}`;
    }
    if (digits.length >= 4) {
        formatted += `/${digits.slice(4)}`;
    }

    if (formatted !== rawValue) {
        input.value = formatted;
        let nextCursor = digitsBeforeCursor;
        if (digitsBeforeCursor >= 2 && formatted.length > digitsBeforeCursor) {
            nextCursor += 1;
        }
        if (digitsBeforeCursor >= 4 && formatted.length > nextCursor) {
            nextCursor += 1;
        }
        input.setSelectionRange(nextCursor, nextCursor);
    }

    input.dataset.autoDateMask = formatted.includes("/") ? "true" : "false";
    input.dataset.autoDateMaskValue = formatted;
}


/* =========================================
   2. APPLICATION STATE
========================================= */

const state = {
    currentUser: null,
    workspaceId: null,
    conversationId: null,
    messages: [],
    isSending: false,
    activeEvent: null,
    pendingTimelinePlan: null
};

window.addEventListener("ai-conversations-deleted", event => {
    const deletedIds = event.detail?.ids;
    if (!Array.isArray(deletedIds) || !deletedIds.includes(state.conversationId)) return;

    state.conversationId = null;
    state.messages = [];
    state.pendingTimelinePlan = null;
    DOM.chatMessages.innerHTML = INITIAL_DASHBOARD_CHAT_HTML;
});


/* =========================================
   3. LUCIDE ICONS
========================================= */

function initializeIcons() {
    if (typeof lucide === "undefined") {
        console.error("Lucide chưa được tải!");
        return;
    }
    lucide.createIcons();
}


/* =========================================
   4. LOAD USER INFORMATION
========================================= */

async function loadUserInfo() {
    try {
        const user = await window.loadAppUser();
        if (!user) return;
        state.currentUser = user;
        updateEventCreationAccess();
        const workspace = await window.ensurePersonalWorkspace(user);
        state.workspaceId = workspace.workspace_id;
        if (DOM.greetingName) DOM.greetingName.textContent = user.name;
    } catch (error) {
        console.error("Không thể tải thông tin người dùng:", error);
    }
}


/* =========================================
   5. LOAD CHAT HISTORY
========================================= */

async function loadDashboardChatHistory() {
    try {
        const conversations = await window.loadChatHistory(state.currentUser);
        window.GeminiService?.setSavedConversations(conversations);
    } catch (error) {
        console.error("Không thể tải lịch sử trò chuyện:", error);
    }
}

/* =========================================
   6. OPEN CONVERSATION
========================================= */

async function openConversation(id) {
    try {
        const conversations = window.GeminiService?.getSavedConversations() || [];
        const conversation = conversations.find(c => c.id === id);
        if (!conversation) return;

        state.conversationId = conversation.id;
        state.messages = conversation.messages || [];
        if (state.currentUser?.id) {
            try {
                localStorage.setItem(
                    `mediatask_dashboard_active_conversation:${state.currentUser.id}`,
                    conversation.id
                );
            } catch (error) {
                console.warn("Không thể lưu cuộc trò chuyện trang chủ:", error);
            }
        }
        const linkedEventId = conversation.activeEventId;

        if (linkedEventId && window.supabaseClient) {
            const { data: linkedEvent, error } = await window.supabaseClient
                .from("events")
                .select("event_id, event_label, event_category, category_note, n_tasks, first_on_air_date, last_on_air_date, on_air_date, is_completed, status")
                .eq("event_id", linkedEventId)
                .maybeSingle();
            if (error) throw error;
            // Ignore a slow response if another conversation was opened in the meantime.
            if (state.conversationId !== conversation.id) return;

            if (linkedEvent) {
                state.activeEvent = linkedEvent;
                window.GeminiService?.setActiveEventId(linkedEvent.event_id);
                if (DOM.noEventCard) DOM.noEventCard.style.display = "none";
                if (DOM.activeEventSelect) {
                    let option = [...DOM.activeEventSelect.options]
                        .find(item => item.value === linkedEvent.event_id);
                    if (!option) {
                        option = document.createElement("option");
                        option.value = linkedEvent.event_id;
                        DOM.activeEventSelect.appendChild(option);
                    }
                    option.textContent = `${linkedEvent.event_label} - ${linkedEvent.category_note || linkedEvent.event_category || linkedEvent.event_id}`;
                    DOM.activeEventSelect.value = linkedEvent.event_id;
                }
                updateEventCardUI(linkedEvent);
            }
        }
        renderAllMessages();
        updateDashboardChatSuggestions();
    } catch (error) {
        console.error("Không thể mở cuộc trò chuyện:", error);
        renderAllMessages();
        updateDashboardChatSuggestions();
    }
}

window.openChatConversation = openConversation;


/* =========================================
   7. RENDER CHAT MESSAGES
========================================= */

function escapeHTML(text) {
    return String(text).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatMessage(content) {
    if (!content) return "";
    let safe = escapeHTML(content);

    // Hỗ trợ định dạng Markdown cơ bản của Gemini
    safe = safe.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/\*(.*?)\*/g, "<em>$1</em>");
    safe = safe.replace(/`([^`]+)`/g, "<code style='background:rgba(0,0,0,0.06); padding:2px 5px; border-radius:4px; font-family:monospace;'>$1</code>");

    return safe
        .split("\n")
        .map(line => {
            const trimmed = line.trim();
            if (!trimmed) return "";
            if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                return `<li style="margin-left: 18px; margin-bottom: 4px;">${trimmed.substring(2)}</li>`;
            }
            return `<p style="margin-bottom: 6px;">${line}</p>`;
        })
        .join("");
}

function renderTimelinePlanCard(plan) {
    const { event, tasks, cpm } = plan;
    const card = document.createElement("div");
    card.className = "timeline-preview-card";

    let rowsHtml = tasks.map((t, idx) => {
        const isCrit = cpm.criticalPath.includes(t.id);
        const locale = window.AppI18n?.locale || "vi-VN";
        const onAirStr = t.on_air ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(t.on_air)) : "—";
        const draftStr = t.deadline ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(t.deadline)) : "—";
        const fbStr = t.feedback_due ? new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(t.feedback_due)) : "—";
        const badge = isCrit ? `<span class="critical-badge">Đường găng</span>` : `<span class="normal-badge">Dư ${cpm.schedule[t.id]?.slack || 0}h</span>`;
        const primary = t.assignee_name || "Chưa phân công";
        const backup = t.backup_name ? `<br><small style="color:var(--text-secondary);">(Dự phòng: ${t.backup_name})</small>` : "";

        return `<tr>
            <td><strong>${t.id}</strong></td>
            <td><strong>${escapeHTML(t.name)}</strong></td>
            <td>${t.duration}h</td>
            <td>${primary}${backup}</td>
            <td>${onAirStr}</td>
            <td>${draftStr}</td>
            <td>${fbStr}</td>
            <td>${badge}</td>
        </tr>`;
    }).join("");

    card.innerHTML = `
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; flex-wrap: wrap; gap: 8px;">
            <strong style="color: var(--primary-dark); font-size: 14px;">📊 KẾ HOẠCH & TIMELINE: ${escapeHTML(event.event_label || "Sự kiện mới")}</strong>
            <span style="font-size: var(--fs-xs); color: var(--text-muted); background: var(--primary-light); padding: 2px 8px; border-radius: 4px; font-weight: 600;">
                Tổng thời lượng tối thiểu: ${cpm.totalHours} giờ
            </span>
        </div>
        <p style="font-size: var(--fs-sm); color: var(--text-muted); margin: 0 0 8px;">
            📌 Đường găng (Critical Path): <strong style="color: var(--danger);">${cpm.criticalPath.join(" → ") || "Không có"}</strong>
        </p>
        <div style="overflow-x: auto;">
            <table class="timeline-table">
                <thead>
                    <tr>
                        <th>Mã</th>
                        <th>Công việc</th>
                        <th>Thời lượng</th>
                        <th>Phân công</th>
                        <th>Ngày On-air</th>
                        <th>Hạn nộp nháp</th>
                        <th>Hạn Feedback</th>
                        <th>Trạng thái CPM</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                </tbody>
            </table>
        </div>
        <div style="margin-top: 12px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
            <button type="button" class="btn-confirm-save">
                <i data-lucide="database" style="width: 14px; height: 14px;"></i>
                Xác nhận & Lưu vào Supabase
            </button>
            <span class="save-status-msg" style="font-size: var(--fs-xs); color: var(--text-secondary);"></span>
        </div>
    `;

    const saveBtn = card.querySelector(".btn-confirm-save");
    const statusMsg = card.querySelector(".save-status-msg");

    saveBtn.addEventListener("click", async () => {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<i data-lucide="loader" style="width: 14px; height: 14px;"></i> Đang lưu vào Supabase...`;
        initializeIcons();

        try {
            const result = await window.TimelineEngine.savePlanToSupabase(plan);
            saveBtn.style.background = "var(--success)";
            saveBtn.innerHTML = `<i data-lucide="check" style="width: 14px; height: 14px;"></i> Đã lưu thành công!`;
            statusMsg.textContent = `Đã lưu vào sự kiện ${result.event_id} với ${result.task_count} công việc.`;
            initializeIcons();

            state.pendingTimelinePlan = null;

            // Làm mới bộ chọn sự kiện trên Dashboard
            if (typeof initializeEventSelector === "function") {
                window.GeminiService.eventsCache = null;
                await initializeEventSelector();
            }

            // Gửi thông báo xác nhận vào khung chat
            const confirmMsg = {
                role: "assistant",
                content: `🎉 **Đã lưu thành công sự kiện:** **${result.event_label}** (Mã: \`${result.event_id}\`) vào cơ sở dữ liệu Supabase!\n\n` +
                         `✅ **Số công việc đã lưu:** ${result.task_count} công việc\n` +
                         `📌 **Truy xuất dữ liệu:** Các công việc này hiện đã hiển thị đồng bộ trên [Danh sách công việc](task-list.html) và [Lịch & Deadline](task-calendar.html).\n` +
                         `🎯 Dashboard hiện đã tự động chuyển theo dõi sang sự kiện này.`
            };
            state.messages.push(confirmMsg);
            renderMessage(confirmMsg);

        } catch (err) {
            console.error("Lỗi lưu Supabase:", err);
            saveBtn.disabled = false;
            saveBtn.innerHTML = `<i data-lucide="refresh-cw" style="width: 14px; height: 14px;"></i> Thử lưu lại`;
            statusMsg.style.color = "var(--danger)";
            statusMsg.textContent = `Lỗi: ${err.message}`;
            initializeIcons();
        }
    });

    return card;
}

function renderMessage(message) {
    const row = document.createElement("div");
    row.className = `message-row ${message.role}`;

    if (message.role === "assistant") {
        const avatar = document.createElement("div");
        avatar.className = "message-avatar";

        const icon = document.createElement("i");
        icon.setAttribute("data-lucide", "sparkles");

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";

        // Tách bỏ khối timeline_data khỏi văn bản hiển thị nếu có
        let cleanContent = (message.content || "").replace(/```timeline_data\s*[\s\S]*?\s*```/g, "").trim();
        bubble.innerHTML = formatMessage(cleanContent);

        // Nếu tin nhắn có chứa dữ liệu kế hoạch timeline, đính kèm thẻ Timeline Preview
        if (message.planData) {
            bubble.appendChild(renderTimelinePlanCard(message.planData));
        }

        avatar.appendChild(icon);
        row.append(avatar, bubble);
    } else {
        const bubble = document.createElement("div");
        bubble.className = "message-bubble";
        bubble.innerHTML = formatMessage(message.content);

        const avatar = document.createElement("div");
        avatar.className = "message-avatar user-avatar-small";

        const userName = state.currentUser?.name || "";
        const words = userName.trim().split(/\s+/);
        avatar.textContent = userName
            ? words.map(word => word[0]).slice(-2).join("").toUpperCase()
            : "ME";

        row.append(bubble, avatar);
    }

    DOM.chatMessages.appendChild(row);
    initializeIcons();

    DOM.chatMessages.scrollTop = DOM.chatMessages.scrollHeight;
}

function renderAllMessages() {
    DOM.chatMessages.innerHTML = "";
    state.messages.forEach(message => {
        renderMessage(message);
    });
    updateDashboardChatSuggestions();
}

function updateDashboardChatSuggestions() {
    const suggestions = DOM.quickActions?.querySelector(".quick-actions");
    if (!suggestions) return;
    suggestions.hidden = state.messages.length > 0;
}


/* =========================================
   8. SEND MESSAGE (Gemini 3.8 Flash & Timeline Planning)
========================================= */

async function sendMessage(message) {
    const content = message.trim();
    if (!content || state.isSending) return;

    // Kiểm tra nếu người dùng chat "Đồng ý lưu" / "Lưu vào Supabase" khi đang có kế hoạch chờ lưu
    const lower = content.toLowerCase();
    if (state.pendingTimelinePlan && (lower.includes("đồng ý lưu") || lower.includes("lưu vào supabase") || lower.includes("xác nhận lưu"))) {
        const saveBtn = document.querySelector(".btn-confirm-save:not([disabled])");
        if (saveBtn) {
            saveBtn.click();
            return;
        }
    }

    state.isSending = true;
    DOM.sendButton.disabled = true;

    // Hiển thị tin nhắn người dùng
    const userMessage = {
        role: "user",
        content: content
    };

    state.messages.push(userMessage);
    renderMessage(userMessage);
    updateDashboardChatSuggestions();

    // Hiệu ứng AI đang suy nghĩ
    showTyping();

    try {
        if (!state.conversationId) {
            state.conversationId = "conv_" + Date.now();
        }

        if (!window.GeminiService) {
            throw new Error("Dịch vụ Gemini AI chưa sẵn sàng. Vui lòng kiểm tra file js/gemini.js");
        }

        // Gọi Gemini Flash với sự kiện đang được chọn
        const targetEventId = state.activeEvent?.event_id || null;
        const result = await window.GeminiService.sendMessage(content, state.messages, targetEventId);

        // Xóa hiệu ứng đang nhập
        document.getElementById("typingIndicator")?.remove();

        if (result.event) {
            state.activeEvent = result.event;
            updateEventCardUI(result.event);
        }

        // Kiểm tra xem phản hồi có chứa khối dữ liệu timeline_data không
        let detectedPlan = null;
        const timelineMatch = result.reply.match(/```timeline_data\s*([\s\S]*?)\s*```/);
        if (timelineMatch && window.TimelineEngine) {
            try {
                const parsed = JSON.parse(timelineMatch[1]);
                if (state.activeEvent?.event_id) {
                    parsed.event_id = state.activeEvent.event_id;
                }
                if (parsed.tasks && parsed.tasks.length >= 1) {
                    const planResult = await window.TimelineEngine.planTimeline(parsed, parsed.tasks);
                    if (planResult.ok) {
                        detectedPlan = planResult;
                        state.pendingTimelinePlan = planResult;
                    } else {
                        console.warn("[TimelineEngine] Thuật toán báo lỗi:", planResult.error);
                    }
                }
            } catch (err) {
                console.warn("[TimelineEngine] Lỗi phân tích timeline_data:", err);
            }
        }

        // Nhận phản hồi AI
        const aiMessage = {
            role: "assistant",
            content: result.reply,
            planData: detectedPlan
        };

        state.messages.push(aiMessage);
        renderMessage(aiMessage);

        // Lưu cuộc trò chuyện vào bộ nhớ và đồng bộ theo tài khoản.
        const firstUserMsg = state.messages.find(m => m.role === "user")?.content || "Cuộc trò chuyện";
        const title = firstUserMsg.length > 28 ? firstUserMsg.slice(0, 28) + "…" : firstUserMsg;
        const conversation = {
            id: state.conversationId,
            title: title,
            updatedAt: new Date().toISOString(),
            activeEventId: state.activeEvent?.event_id || null,
            messages: state.messages.map(m => ({
                role: m.role,
                content: m.content
            }))
        };
        window.GeminiService.saveConversation(conversation);
        if (state.currentUser?.id) {
            try {
                localStorage.setItem(
                    `mediatask_dashboard_active_conversation:${state.currentUser.id}`,
                    conversation.id
                );
            } catch (error) {
                console.warn("Không thể lưu cuộc trò chuyện trang chủ:", error);
            }
        }

        try {
            if (!state.currentUser?.id) {
                throw new Error("Không xác định được tài khoản đang đăng nhập.");
            }
            await window.AIConversationStore.save(state.currentUser.id, conversation);
            await loadDashboardChatHistory();
            if (DOM.chatSyncStatus.dataset.state === "error") {
                throw new Error(DOM.chatSyncStatus.textContent);
            }
            DOM.chatSyncStatus.textContent = "Lịch sử đã được đồng bộ với tài khoản.";
            DOM.chatSyncStatus.dataset.state = "success";
            DOM.chatSyncStatus.hidden = false;
        } catch (saveError) {
            console.error("Không thể đồng bộ lịch sử trò chuyện:", saveError);
            DOM.chatSyncStatus.textContent = "Không thể đồng bộ lịch sử trò chuyện. Vui lòng thử lại.";
            DOM.chatSyncStatus.dataset.state = "error";
            DOM.chatSyncStatus.hidden = false;
            window.renderChatHistory?.(window.GeminiService.getSavedConversations());
        }

    } catch (error) {
        document.getElementById("typingIndicator")?.remove();
        console.error("Gemini Flash error:", error);

        const errorMessage = {
            role: "assistant",
            content: "⚠️ Không thể kết nối với trợ lý. Vui lòng thử lại sau."
        };

        state.messages.push(errorMessage);
        renderMessage(errorMessage);
    } finally {
        state.isSending = false;
        DOM.sendButton.disabled = false;
        DOM.messageInput.focus();
    }
}


/* =========================================
   9. TYPING INDICATOR
========================================= */

function showTyping() {
    const row = document.createElement("div");
    row.className = "message-row assistant";
    row.id = "typingIndicator";

    row.innerHTML = `
        <div class="message-avatar">
            <i data-lucide="sparkles"></i>
        </div>
        <div class="message-bubble">
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    `;

    DOM.chatMessages.appendChild(row);
    initializeIcons();
}


/* =========================================
   10. CHAT EVENTS
========================================= */

function initializeChatEvents() {
    DOM.chatForm.addEventListener("submit", event => {
        event.preventDefault();
        sendMessage(DOM.messageInput.value);
        DOM.messageInput.value = "";
        DOM.messageInput.style.height = "";
    });

    DOM.newChatButton?.addEventListener("click", () => {
        state.conversationId = null;
        state.messages = [];
        state.pendingTimelinePlan = null;
        DOM.chatMessages.innerHTML = INITIAL_DASHBOARD_CHAT_HTML;
        DOM.messageInput.value = "";
        DOM.chatSyncStatus.hidden = true;
        updateDashboardChatSuggestions();
        if (state.currentUser?.id) {
            try {
                localStorage.removeItem(
                    `mediatask_dashboard_active_conversation:${state.currentUser.id}`
                );
            } catch (error) {
                console.warn("Không thể xóa cuộc trò chuyện trang chủ:", error);
            }
        }
        DOM.messageInput.focus();
    });

    DOM.messageInput.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            DOM.chatForm.requestSubmit();
        }
    });
    DOM.messageInput.addEventListener("input", () => {
        DOM.messageInput.style.height = "auto";
        DOM.messageInput.style.height = `${Math.min(DOM.messageInput.scrollHeight, 120)}px`;
    });
}


/* =========================================
   11. QUICK ACTIONS
========================================= */

function initializeQuickActions() {
    DOM.quickActions?.addEventListener("click", event => {
        const card = event.target.closest(".quick-card");
        if (!card) return;

        if (card.classList.contains("no-event-card")) {
            if (!canCreateEvent()) return;
            openCreateEventModal();
            return;
        }

        const prompt = card.dataset.prompt;
        if (prompt) {
            sendMessage(prompt);
        }
    });
}

function canCreateEvent() {
    const userRole = String(state.currentUser?.role || "").toLowerCase();
    return userRole === "leader" || userRole.includes("trưởng nhóm");
}

function updateEventCreationAccess() {
    const allowed = canCreateEvent();
    if (DOM.noEventCard) {
        DOM.noEventCard.disabled = !allowed;
        DOM.noEventCard.setAttribute("aria-disabled", String(!allowed));
    }
    if (DOM.createEventAction) {
        DOM.createEventAction.hidden = !allowed;
    }
}

function openCreateEventModal() {
    if (!canCreateEvent() || !DOM.createEventModal) return;
    DOM.createEventFeedback.textContent = "";
    DOM.createEventFeedback.classList.remove("is-error");
    DOM.createEventModal.hidden = false;
    DOM.newEventName?.focus();
}

function resetCreateEventForm() {
    DOM.createEventForm?.reset();
    [DOM.newEventStartDate, DOM.newEventEndDate, DOM.newEventOnAirDate,
        DOM.newEventStartDatePicker, DOM.newEventEndDatePicker, DOM.newEventOnAirDatePicker
    ].forEach(input => {
        if (!input) return;
        delete input.dataset.autoDateMask;
        delete input.dataset.autoDateMaskValue;
    });
    if (DOM.newEventAttachmentName) {
        DOM.newEventAttachmentName.textContent = "Chưa chọn tệp";
    }
}

function closeCreateEventModal() {
    if (!DOM.createEventModal || DOM.submitCreateEvent?.disabled) return;
    DOM.createEventModal.hidden = true;
    resetCreateEventForm();
    DOM.createEventFeedback.textContent = "";
    DOM.createEventFeedback.classList.remove("is-error");
    DOM.noEventCard?.focus();
}

function initializeCreateEventModal() {
    [
        [DOM.newEventStartDate, DOM.newEventStartDatePicker],
        [DOM.newEventEndDate, DOM.newEventEndDatePicker],
        [DOM.newEventOnAirDate, DOM.newEventOnAirDatePicker]
    ].forEach(([textInput, datePicker]) => {
        if (!textInput || !datePicker) return;

        const pickerButton = DOM.createEventForm.querySelector(
            `[data-date-picker-for="${textInput.id}"]`
        );
        textInput.addEventListener("beforeinput", event => {
            const replacingValue =
                textInput.selectionStart === 0 &&
                textInput.selectionEnd === textInput.value.length;
            if (replacingValue || event.inputType === "insertFromPaste") {
                textInput.dataset.autoDateMask = "false";
            }
        });
        textInput.addEventListener("input", event => {
            autoFormatEventDateInput(textInput, event);
        });
        pickerButton?.addEventListener("click", () => {
            datePicker.value = parseEventDate(textInput.value) || "";
            if (typeof datePicker.showPicker === "function") {
                try {
                    datePicker.showPicker();
                    return;
                } catch (error) {
                    console.warn("Không thể mở bộ chọn ngày:", error);
                }
            }
            datePicker.click();
        });
        datePicker.addEventListener("change", () => {
            textInput.value = formatEventDateInput(datePicker.value);
        });
        textInput.addEventListener("blur", () => {
            const parsedDate = parseEventDate(textInput.value);
            if (parsedDate) {
                textInput.value = formatEventDateInput(parsedDate);
            }
        });
    });

    DOM.newEventAttachment?.addEventListener("change", () => {
        const file = DOM.newEventAttachment.files?.[0];
        if (DOM.newEventAttachmentName) {
            DOM.newEventAttachmentName.textContent =
                file?.name || "Chưa chọn tệp";
        }
    });

    DOM.createEventForm?.addEventListener("submit", async event => {
        event.preventDefault();
        if (!canCreateEvent()) {
            DOM.createEventFeedback.textContent = "Chỉ trưởng nhóm mới có thể tạo sự kiện.";
            DOM.createEventFeedback.classList.add("is-error");
            return;
        }
        const eventName = DOM.newEventName.value.trim();
        const description = DOM.newEventDescription.value.trim();
        const startDateInput = DOM.newEventStartDate.value.trim();
        const endDateInput = DOM.newEventEndDate.value.trim();
        const onAirDateInput = DOM.newEventOnAirDate.value.trim();
        const parsedStartDate = parseEventDate(startDateInput);
        const parsedEndDate = parseEventDate(endDateInput);
        const parsedOnAirDate = parseEventDate(onAirDateInput);
        const startDate = parsedStartDate || null;
        const endDate = parsedEndDate || null;
        const onAirDate = parsedOnAirDate || null;
        const attachmentFile = DOM.newEventAttachment.files?.[0] || null;
        if (!eventName) {
            DOM.newEventName.focus();
            return;
        }
        if (!onAirDateInput || !parsedOnAirDate) {
            DOM.createEventFeedback.textContent =
                "Ngày On-air không hợp lệ. Hãy nhập ngày/tháng/năm, ví dụ 1/2/2026.";
            DOM.createEventFeedback.classList.add("is-error");
            DOM.newEventOnAirDate.focus();
            return;
        }
        if (startDateInput && !parsedStartDate) {
            DOM.createEventFeedback.textContent =
                "Ngày bắt đầu không hợp lệ. Hãy nhập ngày/tháng/năm, ví dụ 1/2/2026.";
            DOM.createEventFeedback.classList.add("is-error");
            DOM.newEventStartDate.focus();
            return;
        }
        if (endDateInput && !parsedEndDate) {
            DOM.createEventFeedback.textContent =
                "Ngày kết thúc không hợp lệ. Hãy nhập ngày/tháng/năm, ví dụ 1/2/2026.";
            DOM.createEventFeedback.classList.add("is-error");
            DOM.newEventEndDate.focus();
            return;
        }
        if (Boolean(startDate) !== Boolean(endDate)) {
            DOM.createEventFeedback.textContent = "Hãy chọn cả ngày bắt đầu và ngày kết thúc.";
            DOM.createEventFeedback.classList.add("is-error");
            return;
        }
        if (startDate && endDate && startDate > endDate) {
            DOM.createEventFeedback.textContent = "Ngày bắt đầu không thể sau ngày kết thúc.";
            DOM.createEventFeedback.classList.add("is-error");
            return;
        }
        if (attachmentFile) {
            const extension = attachmentFile.name.split(".").pop().toLowerCase();
            if (!EVENT_ATTACHMENT_EXTENSIONS.has(extension)) {
                DOM.createEventFeedback.textContent = "Chỉ hỗ trợ tệp PDF, Word, TXT hoặc MD.";
                DOM.createEventFeedback.classList.add("is-error");
                return;
            }
            if (attachmentFile.size === 0 || attachmentFile.size > MAX_EVENT_ATTACHMENT_SIZE) {
                DOM.createEventFeedback.textContent = "Tệp phải lớn hơn 0 byte và không được vượt quá 20 MB.";
                DOM.createEventFeedback.classList.add("is-error");
                return;
            }
        }

        const client = window.supabaseClient;
        if (!client) {
            DOM.createEventFeedback.textContent = "Chưa kết nối được Supabase. Vui lòng tải lại trang và thử lại.";
            DOM.createEventFeedback.classList.add("is-error");
            return;
        }
        if (!window.GeminiService) {
            DOM.createEventFeedback.textContent = "Trợ lý sự kiện chưa sẵn sàng. Vui lòng tải lại trang và thử lại.";
            DOM.createEventFeedback.classList.add("is-error");
            return;
        }

        DOM.submitCreateEvent.disabled = true;
        DOM.submitCreateEvent.textContent = "Đang tạo...";
        DOM.createEventFeedback.textContent = "";
        DOM.createEventFeedback.classList.remove("is-error");

        let uploadedFilePath = "";
        try {
            if (!state.workspaceId) {
                throw new Error("Không xác định được workspace hiện tại.");
            }

            const { data: existingEvents, error: listError } = await client
                .from("events")
                .select("event_id");
            if (listError) throw listError;

            const highestEventNumber = (existingEvents || []).reduce((highest, item) => {
                const match = String(item.event_id || "").match(/(\d+)$/);
                return match ? Math.max(highest, Number(match[1])) : highest;
            }, 0);
            const eventId = `EVT_${String(highestEventNumber + 1).padStart(2, "0")}`;
            const eventPayload = {
                event_id: eventId,
                event_label: eventName,
                event_category: null,
                category_note: description || null,
                n_tasks: 0,
                first_on_air_date: startDate,
                last_on_air_date: endDate,
                on_air_date: onAirDate,
                is_completed: false,
                workspace_id: state.workspaceId,
                status: "draft"
            };
            let createdEvent;
            if (attachmentFile) {
                const safeFileName = attachmentFile.name
                    .replace(/[\\/\u0000-\u001f]/g, "_")
                    .slice(-160);
                const storagePath =
                    `${state.workspaceId}/${eventId}/${crypto.randomUUID()}-${safeFileName}`;
                const { error: uploadError } = await client
                    .storage
                    .from(EVENT_ATTACHMENT_BUCKET)
                    .upload(storagePath, attachmentFile, {
                        cacheControl: "3600",
                        contentType: attachmentFile.type || "application/octet-stream",
                        upsert: false
                    });
                if (uploadError) throw uploadError;
                uploadedFilePath = storagePath;

                const { data, error: createError } = await client.rpc(
                    "create_event_with_attachment",
                    {
                        p_event_id: eventId,
                        p_event_label: eventName,
                        p_category_note: description || null,
                        p_first_on_air_date: startDate,
                        p_last_on_air_date: endDate,
                        p_on_air_date: onAirDate,
                        p_file_name: attachmentFile.name,
                        p_storage_path: storagePath,
                        p_file_type: attachmentFile.type || "application/octet-stream",
                        p_file_size: attachmentFile.size
                    }
                );
                if (createError) throw createError;
                createdEvent = data;
                uploadedFilePath = "";
            } else {
                const { data, error: insertError } = await client
                    .from("events")
                    .insert(eventPayload)
                    .select("event_id, event_label, event_category, category_note, n_tasks, first_on_air_date, last_on_air_date, on_air_date, is_completed, status")
                    .single();
                if (insertError) throw insertError;
                createdEvent = data;
            }

            window.GeminiService.eventsCache = null;
            window.GeminiService.setActiveEventId(createdEvent.event_id);
            state.activeEvent = createdEvent;
            state.conversationId = null;
            state.messages = [];
            DOM.chatMessages.innerHTML = `
                <div class="assistant-intro">
                    <span>Trợ lý AI</span>
                    <p>Đã tạo sự kiện <strong>${escapeHTML(createdEvent.event_label)}</strong>. Hãy cho AI biết thời gian và các công việc cần thực hiện để lập timeline.</p>
                </div>
            `;

            DOM.createEventModal.hidden = true;
            resetCreateEventForm();
            await initializeEventSelector();
            DOM.messageInput?.focus();
        } catch (error) {
            console.error("Không thể tạo sự kiện:", error);
            let message = "Không thể tạo sự kiện. Vui lòng kiểm tra thông tin và thử lại.";
            if (uploadedFilePath) {
                try {
                    const { error: cleanupError } = await client
                        .storage
                        .from(EVENT_ATTACHMENT_BUCKET)
                        .remove([uploadedFilePath]);
                    if (cleanupError) {
                        console.error("Không thể dọn tệp đính kèm tạm thời:", cleanupError);
                        message += " Tệp đính kèm tạm thời chưa được dọn.";
                    }
                } catch (cleanupError) {
                    console.error("Không thể dọn tệp đính kèm tạm thời:", cleanupError);
                    message += " Tệp đính kèm tạm thời chưa được dọn.";
                }
            }
            DOM.createEventFeedback.textContent = message;
            DOM.createEventFeedback.classList.add("is-error");
        } finally {
            DOM.submitCreateEvent.disabled = false;
            DOM.submitCreateEvent.textContent = "Tạo sự kiện";
        }
    });

    DOM.closeCreateEventModal?.addEventListener("click", closeCreateEventModal);
    DOM.cancelCreateEvent?.addEventListener("click", closeCreateEventModal);
    DOM.createEventModal?.addEventListener("click", event => {
        if (event.target === DOM.createEventModal) closeCreateEventModal();
    });
    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && DOM.createEventModal && !DOM.createEventModal.hidden) {
            closeCreateEventModal();
        }
    });
}


/* =========================================
   12. FILE UPLOAD
========================================= */

function initializeFileUpload() {
    DOM.attachButton.addEventListener("click", () => {
        DOM.fileInput.click();
    });

    DOM.fileInput.addEventListener("change", async () => {
        const file = DOM.fileInput.files[0];
        if (!file) return;

        window.AppFeedback.toast(
            `Đã chọn tệp ${file.name}. Tính năng gửi tệp sẽ sớm được hỗ trợ.`,
            "info"
        );
        DOM.fileInput.value = "";
    });
}


/* =========================================
   13. GEMINI KEY CONFIGURATION BUTTON
========================================= */

function initializeKeyConfigButton() {
    const btn = DOM.keyConfigBtn;
    if (!btn) return;
    const statusText = DOM.keyStatusText;

    function updateLabel() {
        if (!statusText) return;
        const hasKey = window.GeminiService?.hasApiKey();
        statusText.textContent = hasKey ? "Đổi Gemini Key" : "Nhập Gemini Key";
    }

    updateLabel();

    btn?.addEventListener("click", async () => {
        const key = await window.GeminiService?.requestApiKey();
        if (key) {
            window.AppFeedback.toast("Đã cập nhật Gemini API Key thành công.");
        }
        updateLabel();
    });
}


/* =========================================
   14. ACTIVE EVENT SELECTOR (ANTI-HALLUCINATION)
========================================= */

function updateEventCardUI(event) {
    if (!event || !DOM.activeEventCard) return;
    const eventStatus = String(event.status || "").toLowerCase();
    const isCompleted = event.is_completed === true ||
        eventStatus === "completed";
    const startDate = String(event.first_on_air_date || "").slice(0, 10);
    const endDate = String(event.last_on_air_date || "").slice(0, 10);
    const hasDateRange = /^\d{4}-\d{2}-\d{2}$/.test(startDate) &&
        /^\d{4}-\d{2}-\d{2}$/.test(endDate);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const isCurrentEvent = !isCompleted && (hasDateRange
        ? startDate <= today && today <= endDate
        : eventStatus === "active");
    const isPastEvent = hasDateRange && endDate < today;
    const isUpcomingEvent = hasDateRange && startDate > today;
    DOM.activeEventCard.classList.toggle("is-not-current", !isCurrentEvent);
    const isLeader = canCreateEvent();

    const badgeLabel = DOM.activeEventCard.querySelector(".active-event-badge-label");
    if (badgeLabel) {
        badgeLabel.textContent = isCurrentEvent ? "Sự kiện hiện tại" : "Sự kiện đang chọn";
    }

    if (DOM.activeEventName) {
        DOM.activeEventName.textContent = `${event.event_label} (${event.event_id})`;
    }

    if (DOM.activeEventDates) {
        const onAirDate = event.on_air_date
            ? event.on_air_date.split("-").reverse().join("/")
            : "";
        const from = event.first_on_air_date ? event.first_on_air_date.split("-").reverse().join("/") : "Chưa rõ";
        const to = event.last_on_air_date ? event.last_on_air_date.split("-").reverse().join("/") : "Chưa rõ";
        DOM.activeEventDates.textContent = onAirDate
            ? `On-air: ${onAirDate} · Khoảng: ${from} - ${to}`
            : `${from} - ${to}`;
    }

    if (DOM.activeEventDesc) {
        DOM.activeEventDesc.textContent = event.category_note || event.event_category || "Không có ghi chú mô tả sự kiện.";
    }

    if (DOM.activeEventTasksCount) {
        const count = event.n_tasks || 0;
        DOM.activeEventTasksCount.innerHTML = `<i data-lucide="check-square" style="width: 13px; height: 13px;"></i> ${count} công việc`;
    }

    if (DOM.activeEventStatus) {
        DOM.activeEventStatus.textContent = isCompleted
            ? "Đã hoàn tất"
            : isCurrentEvent
                ? "Đang diễn ra"
                : isPastEvent
                    ? "Đã diễn ra"
                    : isUpcomingEvent
                        ? "Sắp diễn ra"
                        : "Đang chọn";
        DOM.activeEventStatus.classList.toggle("is-completed", isCompleted);
    }

    if (DOM.completeEventButton) {
        DOM.completeEventButton.hidden = isCompleted || !isLeader;
        DOM.completeEventButton.disabled = false;
        DOM.completeEventButton.textContent = "Hoàn tất sự kiện";
    }

    DOM.activeEventCard.style.display = "flex";
    renderActiveEventAttachments(event);
    initializeIcons();
}

async function renderActiveEventAttachments(event) {
    const container = DOM.activeEventAttachments;
    if (!container) return;

    container.replaceChildren();
    container.hidden = true;
    if (!event?.event_id || !window.supabaseClient) return;

    try {
        const { data: attachments, error } = await window.supabaseClient
            .from("event_attachments")
            .select("file_name, storage_path")
            .eq("event_id", event.event_id)
            .order("created_at", { ascending: false });
        if (error) throw error;
        if (state.activeEvent?.event_id !== event.event_id) return;

        const links = await Promise.all((attachments || []).map(async attachment => {
            const { data, error: signedUrlError } = await window.supabaseClient
                .storage
                .from(EVENT_ATTACHMENT_BUCKET)
                .createSignedUrl(attachment.storage_path, 3600);
            if (signedUrlError) throw signedUrlError;
            if (!data?.signedUrl) {
                throw new Error(`Không tạo được liên kết cho tệp ${attachment.file_name}.`);
            }

            const link = document.createElement("a");
            link.className = "active-event-attachment";
            link.href = data.signedUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = attachment.file_name;
            return link;
        }));

        if (state.activeEvent?.event_id !== event.event_id) return;
        container.replaceChildren(...links);
        container.hidden = links.length === 0;
    } catch (error) {
        console.error("Không thể tải tệp đính kèm sự kiện:", error);
    }
}

async function completeActiveEvent() {
    const event = state.activeEvent;
    const button = DOM.completeEventButton;
    if (!event || !button || event.is_completed || button.disabled) return;

    if (!await window.AppFeedback.confirm({
        title: "Hoàn tất sự kiện?",
        message: `Sự kiện "${event.event_label}" sẽ được đánh dấu hoàn tất.`,
        confirmText: "Hoàn tất",
        tone: "primary"
    })) return;

    button.disabled = true;
    button.textContent = "Đang cập nhật...";

    try {
        const { data, error } = await window.supabaseClient
            .from("events")
            .update({ is_completed: true })
            .eq("event_id", event.event_id)
            .select("event_id, is_completed")
            .maybeSingle();

        if (error) throw error;
        if (!data) {
            throw new Error("Không cập nhật được sự kiện. Hãy kiểm tra quyền RLS hoặc trạng thái hiện tại.");
        }

        event.is_completed = true;
        const cachedEvents = await window.GeminiService.getEventsList();
        const cachedEvent = cachedEvents.find(item => item.event_id === event.event_id);
        if (cachedEvent) cachedEvent.is_completed = true;

        window.GeminiService.setActiveEventId(null);
        await initializeEventSelector();
    } catch (error) {
        console.error("Không thể hoàn tất sự kiện:", error);
        button.disabled = false;
        button.textContent = "Hoàn tất sự kiện";
        window.AppFeedback.toast(
            "Không thể hoàn tất sự kiện. Vui lòng thử lại.",
            "error"
        );
    }
}

async function initializeEventSelector() {
    if (!window.GeminiService) return;

    try {
        const activeEvent = await window.GeminiService.getOrDetectOngoingEvent();
        state.activeEvent = activeEvent;

        if (activeEvent) {
            updateEventCardUI(activeEvent);
        } else {
            if (DOM.activeEventCard) DOM.activeEventCard.style.display = "none";
            if (DOM.noEventCard) DOM.noEventCard.style.display = "";
        }

        if (DOM.activeEventSelect) {
            const events = (await window.GeminiService.getEventsList())
                .filter(event => event.is_completed !== true);
            if (!events.length) {
                DOM.activeEventSelect.innerHTML = '<option value="">Không có sự kiện nào</option>';
                return;
            }

            DOM.activeEventSelect.innerHTML = "";
            events.forEach(ev => {
                const opt = document.createElement("option");
                opt.value = ev.event_id;
                opt.textContent = `${ev.event_label} - ${ev.category_note ? ev.category_note.slice(0, 35) + "…" : (ev.event_category || ev.event_id)}`;
                if (activeEvent && ev.event_id === activeEvent.event_id) {
                    opt.selected = true;
                }
                DOM.activeEventSelect.appendChild(opt);
            });

            DOM.activeEventSelect.onchange = async (e) => {
                const chosenId = e.target.value;
                const chosenEvent = events.find(ev => ev.event_id === chosenId);
                if (!chosenEvent) return;

                state.activeEvent = chosenEvent;
                window.GeminiService.setActiveEventId(chosenId);
                updateEventCardUI(chosenEvent);

                // Thông báo trong khung chat về sự thay đổi sự kiện
                const notifyMessage = {
                    role: "assistant",
                    content: `🔄 **Đã chuyển sang sự kiện:** **${chosenEvent.event_label}** (*${chosenEvent.category_note || chosenEvent.event_category}*).\n\n` +
                             `📌 **Phạm vi bảo mật:** Gemini AI hiện **chỉ có quyền truy cập vào các công việc thuộc sự kiện này**.\n` +
                             `🛡️ **Chống bịa đặt (Anti-Hallucination):** Mọi câu hỏi ngoài phạm vi sự kiện này sẽ bị từ chối trả lời chính xác theo nguyên tắc.`
                };
                state.messages.push(notifyMessage);
                renderMessage(notifyMessage);
            };
        }
    } catch (err) {
        console.error("Lỗi khởi tạo sự kiện:", err);
    }
}


/* =========================================
   15. INITIALIZE
========================================= */

async function initializeDashboard() {
    // Nạp thông tin người dùng
    await loadUserInfo();

    // Khởi tạo sự kiện đang diễn ra cho AI (Khóa dữ liệu 1 sự kiện)
    await initializeEventSelector();

    // Nạp lịch sử trò chuyện đã lưu
    await loadDashboardChatHistory();
    const conversationId = new URLSearchParams(location.search).get("conversation");
    if (conversationId) {
        openConversation(conversationId);
    } else if (state.currentUser?.id) {
        try {
            const savedConversationId = localStorage.getItem(
                `mediatask_dashboard_active_conversation:${state.currentUser.id}`
            );
            if (savedConversationId) openConversation(savedConversationId);
        } catch (error) {
            console.warn("Không thể khôi phục cuộc trò chuyện trang chủ:", error);
        }
    }

    // Khởi tạo các sự kiện giao diện
    initializeChatEvents();
    initializeQuickActions();
    initializeCreateEventModal();
    initializeFileUpload();
    initializeKeyConfigButton();
    DOM.toggleActiveEventDetails?.addEventListener("click", () => {
        const isExpanded = DOM.toggleActiveEventDetails.getAttribute("aria-expanded") === "true";
        DOM.toggleActiveEventDetails.setAttribute("aria-expanded", String(!isExpanded));
        DOM.toggleActiveEventDetails.textContent = isExpanded ? "Mở rộng" : "Rút gọn";
        const details = document.getElementById("activeEventDetails");
        if (details) details.hidden = isExpanded;
    });
    DOM.completeEventButton?.addEventListener("click", completeActiveEvent);
    initializeIcons();
}

document.addEventListener(
    "DOMContentLoaded",
    initializeDashboard
);
