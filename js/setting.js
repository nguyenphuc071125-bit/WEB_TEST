document.addEventListener("DOMContentLoaded", async () => {
    document.querySelectorAll(".password-toggle").forEach((button) => {
        button.addEventListener("click", () => {
            const input = document.getElementById(button.dataset.target);
            const isHidden = input.type === "password";
            input.type = isHidden ? "text" : "password";
            const label = isHidden ? "Ẩn" : "Hiện";
            button.textContent = label;
            button.setAttribute("aria-label", isHidden ? "Ẩn mật khẩu" : "Hiện mật khẩu");
        });
    });

    const client = window.supabaseClient;
    if (!client) {
        showMessage("profileMessage", "Không kết nối được Supabase. Hãy tải lại trang.", "error");
        return;
    }

    const profileForm = document.getElementById("profileForm");
    const passwordForm = document.getElementById("passwordForm");
    const displayNameInput = document.getElementById("displayName");
    const emailInput = document.getElementById("accountEmail");
    const saveProfileButton = document.getElementById("saveProfileButton");
    const changePasswordButton = document.getElementById("changePasswordButton");
    const signOutButton = document.getElementById("signOutButton");

    const notificationSettings = {
        newTasks: document.getElementById("notifyNewTasks"),
        deadlines: document.getElementById("notifyDeadlines"),
        overdue: document.getElementById("notifyOverdue"),
        taskComments: document.getElementById("notifyTaskComments"),
        taskMentions: document.getElementById("notifyTaskMentions"),
        emailDeadlineReminder: document.getElementById("emailDeadlineReminder"),
        emailDailySummary: document.getElementById("emailDailySummary"),
        leadHours: document.getElementById("reminderLeadHours"),
        options: document.getElementById("reminderOptions"),
        preview: document.getElementById("reminderPreview"),
        save: document.getElementById("saveNotificationSettings"),
        cancel: document.getElementById("cancelNotificationSettings"),
        reset: document.getElementById("resetNotificationSettings"),
        status: document.getElementById("notificationSaveStatus")
    };
    const defaultNotificationSettings = {
        inapp_task_assigned: true,
        inapp_deadline_reminder: true,
        inapp_deadline_overdue: true,
        inapp_task_comment: true,
        inapp_task_mention: true,
        email_deadline_reminder: true,
        email_daily_summary: true,
        reminder_lead_hours: 24,
    };
    let savedNotificationSettings = { ...defaultNotificationSettings };
    let notificationMemberId = null;
    let notificationWorkspaceId = null;

    function readNotificationSettings() {
        return {
            inapp_task_assigned: notificationSettings.newTasks.checked,
            inapp_deadline_reminder: notificationSettings.deadlines.checked,
            inapp_deadline_overdue: notificationSettings.overdue.checked,
            inapp_task_comment: notificationSettings.taskComments.checked,
            inapp_task_mention: notificationSettings.taskMentions.checked,
            email_deadline_reminder: notificationSettings.emailDeadlineReminder.checked,
            email_daily_summary: notificationSettings.emailDailySummary.checked,
            reminder_lead_hours: Number(notificationSettings.leadHours.value),
        };
    }

    function updateReminderPreview(hours = notificationSettings.leadHours.value) {
        const language = window.AppI18n?.language || "vi";
        const displayHours = Number.isInteger(Number(hours)) && Number(hours) > 0
            ? Number(hours)
            : "—";
        notificationSettings.preview.textContent = language === "en"
            ? `Remind me about tasks due within the next ${displayHours} hours.`
            : `Nhắc các công việc đến hạn trong ${displayHours} giờ tới.`;
    }

    function applyNotificationSettings(settings) {
        notificationSettings.newTasks.checked = settings.inapp_task_assigned;
        notificationSettings.deadlines.checked = settings.inapp_deadline_reminder;
        notificationSettings.overdue.checked = settings.inapp_deadline_overdue;
        notificationSettings.taskComments.checked = settings.inapp_task_comment;
        notificationSettings.taskMentions.checked = settings.inapp_task_mention;
        notificationSettings.emailDeadlineReminder.checked = settings.email_deadline_reminder;
        notificationSettings.emailDailySummary.checked = settings.email_daily_summary;
        notificationSettings.leadHours.value = String(settings.reminder_lead_hours);
        notificationSettings.options.hidden =
            !settings.inapp_deadline_reminder && !settings.email_deadline_reminder;
        updateReminderPreview(settings.reminder_lead_hours);
    }

    async function loadNotificationSettings(memberId) {
        if (!memberId) {
            throw new Error("Tài khoản chưa được liên kết với thành viên trong workspace.");
        }
        const { data, error } = await client
            .from("notification_settings")
            .select("inapp_task_assigned, inapp_deadline_reminder, inapp_deadline_overdue, inapp_task_comment, inapp_task_mention, email_deadline_reminder, email_daily_summary, reminder_lead_hours")
            .eq("member_id", memberId)
            .maybeSingle();
        if (error) throw error;
        savedNotificationSettings = { ...defaultNotificationSettings, ...(data || {}) };
        applyNotificationSettings(savedNotificationSettings);
    }

    if (notificationSettings.save) {
        notificationSettings.save.addEventListener("click", async () => {
            showMessage("notificationSaveStatus", "Đang lưu…");
            notificationSettings.save.disabled = true;
            try {
                const settings = readNotificationSettings();
                if (!Number.isInteger(settings.reminder_lead_hours) ||
                    settings.reminder_lead_hours < 1 ||
                    settings.reminder_lead_hours > 168) {
                    showMessage(
                        "notificationSaveStatus",
                        "Nhập thời gian nhắc hợp lệ từ 1 đến 168 giờ.",
                        "error"
                    );
                    notificationSettings.leadHours.focus();
                    return;
                }
                if (!notificationMemberId) {
                    throw new Error("Tài khoản chưa được liên kết với thành viên trong workspace.");
                }
                const { error } = await client
                    .from("notification_settings")
                    .upsert({
                        member_id: notificationMemberId,
                        workspace_id: notificationWorkspaceId,
                        ...settings,
                        updated_at: new Date().toISOString()
                    }, { onConflict: "member_id" });
                if (error) throw error;
                savedNotificationSettings = settings;
                applyNotificationSettings(settings);
                showMessage("notificationSaveStatus", "Đã lưu cài đặt thông báo.", "success");
            } catch (error) {
                showMessage("notificationSaveStatus", `Không lưu được cài đặt: ${error.message}`, "error");
            } finally {
                notificationSettings.save.disabled = false;
            }
        });
    }

    const cancelNotificationChanges = () => {
        applyNotificationSettings(savedNotificationSettings);
        showMessage("notificationSaveStatus", "Đã khôi phục cài đặt đã lưu.");
    };
    notificationSettings.cancel?.addEventListener("click", cancelNotificationChanges);
    notificationSettings.reset?.addEventListener("click", cancelNotificationChanges);
    notificationSettings.leadHours?.addEventListener("input", () =>
        updateReminderPreview(notificationSettings.leadHours.value)
    );
    window.addEventListener("app-language-changed", () => {
        updateReminderPreview();
    });
    const syncReminderOptions = () => {
        notificationSettings.options.hidden =
            !notificationSettings.deadlines.checked &&
            !notificationSettings.emailDeadlineReminder.checked;
    };
    notificationSettings.deadlines?.addEventListener("change", syncReminderOptions);
    notificationSettings.emailDeadlineReminder?.addEventListener("change", syncReminderOptions);

    function showMessage(id, message, type = "") {
        const element = document.getElementById(id);
        if (!element) return;
        element.textContent = message;
        element.classList.toggle("is-error", type === "error");
        element.classList.toggle("is-success", type === "success");
    }

    function setBusy(button, busy, busyLabel, defaultLabel) {
        button.disabled = busy;
        button.textContent = busy ? busyLabel : defaultLabel;
    }

    const { data: { user }, error: userError } = await client.auth.getUser();
    if (userError || !user) {
        window.location.replace("login.html");
        return;
    }

    const appUser = window.loadAppUser
        ? await window.loadAppUser()
        : null;

    notificationMemberId = appUser?.memberId || null;
    notificationWorkspaceId = appUser?.workspaceId || null;
    try {
        await loadNotificationSettings(notificationMemberId);
    } catch (error) {
        console.error("Unable to load notification settings:", error);
        showMessage("notificationSaveStatus", `Không tải được cài đặt thông báo: ${error.message}`, "error");
    }
    const metadata = user.user_metadata || {};
    displayNameInput.value = appUser?.name || metadata.full_name || metadata.name || "";
    emailInput.value = user.email || "";

    profileForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        showMessage("profileMessage", "");
        const fullName = displayNameInput.value.trim();
        if (!fullName) {
            showMessage("profileMessage", "Vui lòng nhập tên hiển thị.", "error");
            displayNameInput.focus();
            return;
        }

        setBusy(saveProfileButton, true, "Đang lưu…", "Lưu thay đổi");
        let authNameUpdated = false;
        try {
            const { data, error } = await client.auth.updateUser({ data: { full_name: fullName } });
            if (error) throw error;

            authNameUpdated = true;
            const savedName = data.user?.user_metadata?.full_name || fullName;

            if (appUser?.memberId) {
                const { data: updatedMember, error: memberError } = await client
                    .from("members")
                    .update({ member_label: savedName })
                    .eq("member_id", appUser.memberId)
                    .select("member_id");
                if (memberError) throw memberError;
                if (!updatedMember?.length) {
                    throw new Error("Không có hồ sơ thành viên nào được cập nhật. Kiểm tra quyền RLS.");
                }
            }

            displayNameInput.value = savedName;
            showMessage("profileMessage", "Đã cập nhật tên hiển thị.", "success");
            if (window.appUser) {
                window.appUser = { ...window.appUser, name: savedName };
                window.renderAppUser?.(window.appUser);
            }
        } catch (error) {
            const message = authNameUpdated
                ? `Tên tài khoản đã đổi nhưng không đồng bộ được hồ sơ thành viên: ${error.message}`
                : `Không lưu được: ${error.message}`;
            showMessage("profileMessage", message, "error");
        } finally {
            setBusy(saveProfileButton, false, "Đang lưu…", "Lưu thay đổi");
        }
    });

    passwordForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        showMessage("passwordMessage", "");
        const currentPassword = document.getElementById("currentPassword").value;
        const password = document.getElementById("newPassword").value;
        const confirmation = document.getElementById("confirmPassword").value;
        if (!currentPassword) {
            showMessage("passwordMessage", "Vui lòng nhập mật khẩu hiện tại.", "error");
            document.getElementById("currentPassword").focus();
            return;
        }
        if (password.length < 8) {
            showMessage("passwordMessage", "Mật khẩu cần có ít nhất 8 ký tự.", "error");
            return;
        }
        if (password !== confirmation) {
            showMessage("passwordMessage", "Hai mật khẩu chưa khớp.", "error");
            document.getElementById("confirmPassword").focus();
            return;
        }

        setBusy(changePasswordButton, true, "Đang cập nhật…", "Cập nhật mật khẩu");
        try {
            const { error: verifyError } = await client.auth.signInWithPassword({
                email: user.email,
                password: currentPassword
            });
            if (verifyError) {
                showMessage("passwordMessage", "Mật khẩu hiện tại không đúng.", "error");
                document.getElementById("currentPassword").focus();
                return;
            }

            const { error } = await client.auth.updateUser({ password });
            if (error) {
                showMessage("passwordMessage", `Không đổi được mật khẩu: ${error.message}`, "error");
                return;
            }

            passwordForm.reset();
            showMessage("passwordMessage", "Đã cập nhật mật khẩu.", "success");
        } catch (error) {
            console.error("Không thể cập nhật mật khẩu:", error);
            showMessage("passwordMessage", `Không đổi được mật khẩu: ${error.message}`, "error");
        } finally {
            setBusy(changePasswordButton, false, "Đang cập nhật…", "Cập nhật mật khẩu");
        }
    });

    signOutButton.addEventListener("click", async () => {
        signOutButton.disabled = true;
        showMessage("sessionMessage", "Đang đăng xuất…");
        const { error } = await client.auth.signOut();
        if (error) {
            signOutButton.disabled = false;
            showMessage("sessionMessage", `Đăng xuất chưa thành công: ${error.message}`, "error");
            return;
        }
        try {
            localStorage.removeItem("mediatask_sidebar_role");
        } catch (storageError) {
            console.warn("Không thể xóa vai trò menu đã lưu:", storageError);
        }
        window.location.replace("login.html");
    });

    if (window.lucide) window.lucide.createIcons();
});
