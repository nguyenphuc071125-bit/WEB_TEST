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
        leadHours: document.getElementById("reminderLeadHours"),
        reminderTime: document.getElementById("reminderTime"),
        overdue: document.getElementById("notifyOverdue"),
        language: document.getElementById("settingsLanguage"),
        options: document.getElementById("reminderOptions"),
        preview: document.getElementById("reminderPreview"),
        save: document.getElementById("saveNotificationSettings"),
        cancel: document.getElementById("cancelNotificationSettings"),
        reset: document.getElementById("resetNotificationSettings"),
        status: document.getElementById("notificationSaveStatus")
    };
    const defaultNotificationSettings = {
        notify_new_tasks: true,
        notify_deadlines: true,
        reminder_lead_hours: 24,
        reminder_time: "08:00",
        notify_overdue: true,
        language: window.AppI18n?.language || "vi"
    };
    let savedNotificationSettings = { ...defaultNotificationSettings };

    function readNotificationSettings() {
        return {
            notify_new_tasks: notificationSettings.newTasks.checked,
            notify_deadlines: notificationSettings.deadlines.checked,
            reminder_lead_hours: Number(notificationSettings.leadHours.value),
            reminder_time: notificationSettings.reminderTime.value || "08:00",
            notify_overdue: notificationSettings.overdue.checked,
            language: notificationSettings.language.value === "en" ? "en" : "vi"
        };
    }

    function applyNotificationSettings(settings) {
        notificationSettings.newTasks.checked = settings.notify_new_tasks;
        notificationSettings.deadlines.checked = settings.notify_deadlines;
        notificationSettings.leadHours.value = String(settings.reminder_lead_hours);
        notificationSettings.reminderTime.value = String(settings.reminder_time || "08:00").slice(0, 5);
        notificationSettings.overdue.checked = settings.notify_overdue;
        notificationSettings.language.value = settings.language === "en" ? "en" : "vi";
        notificationSettings.options.hidden = !settings.notify_deadlines;
        notificationSettings.preview.textContent = settings.language === "en"
            ? `Every day at ${notificationSettings.reminderTime.value}, remind me about tasks due within the next ${settings.reminder_lead_hours} hours.`
            : `Mỗi ngày lúc ${notificationSettings.reminderTime.value}, nhắc công việc đến hạn trong ${settings.reminder_lead_hours} giờ tới.`;
    }

    async function loadNotificationSettings() {
        const { data, error } = await client
            .from("user_notification_preferences")
            .select("notify_new_tasks, notify_deadlines, reminder_lead_hours, reminder_time, notify_overdue, language")
            .eq("user_id", user.id)
            .maybeSingle();
        if (error) throw error;
        savedNotificationSettings = { ...defaultNotificationSettings, ...(data || {}) };
        savedNotificationSettings.reminder_time = String(savedNotificationSettings.reminder_time).slice(0, 5);
        applyNotificationSettings(savedNotificationSettings);
        window.AppI18n?.setLanguage(savedNotificationSettings.language);
    }

    if (notificationSettings.save) {
        notificationSettings.save.addEventListener("click", async () => {
            showMessage("notificationSaveStatus", "Đang lưu…");
            notificationSettings.save.disabled = true;
            try {
                const settings = readNotificationSettings();
                const { error } = await client
                    .from("user_notification_preferences")
                    .upsert({ user_id: user.id, ...settings }, { onConflict: "user_id" });
                if (error) throw error;
                savedNotificationSettings = settings;
                applyNotificationSettings(settings);
                window.AppI18n?.setLanguage(settings.language);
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
        window.AppI18n?.setLanguage(savedNotificationSettings.language);
        showMessage("notificationSaveStatus", "Đã khôi phục cài đặt đã lưu.");
    };
    notificationSettings.cancel?.addEventListener("click", cancelNotificationChanges);
    notificationSettings.reset?.addEventListener("click", cancelNotificationChanges);
    [notificationSettings.leadHours, notificationSettings.reminderTime].forEach(input =>
        input?.addEventListener("change", () => applyNotificationSettings(readNotificationSettings()))
    );
    notificationSettings.deadlines?.addEventListener("change", () => {
        notificationSettings.options.hidden = !notificationSettings.deadlines.checked;
    });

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

    try {
        await loadNotificationSettings();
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
