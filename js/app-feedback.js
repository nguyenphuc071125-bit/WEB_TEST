(function () {
    let confirmQueue = Promise.resolve();

    function ensureToastStack() {
        let stack = document.getElementById("appFeedbackToastStack");
        if (stack) return stack;

        stack = document.createElement("div");
        stack.id = "appFeedbackToastStack";
        stack.className = "app-feedback-toast-stack";
        stack.setAttribute("aria-live", "polite");
        stack.setAttribute("aria-relevant", "additions");
        document.body.appendChild(stack);
        return stack;
    }

    function toast(message, type = "success") {
        const supportedTypes = ["success", "error", "info"];
        const normalizedType = supportedTypes.includes(type) ? type : "info";
        const item = document.createElement("div");
        item.className = `app-feedback-toast app-feedback-toast-${normalizedType}`;
        item.setAttribute("role", normalizedType === "error" ? "alert" : "status");
        item.textContent = String(message ?? "");
        ensureToastStack().appendChild(item);

        requestAnimationFrame(() => item.classList.add("is-visible"));
        window.setTimeout(() => {
            item.classList.remove("is-visible");
            window.setTimeout(() => item.remove(), 220);
        }, normalizedType === "error" ? 6000 : 3600);
    }

    function createConfirmDialog() {
        const dialog = document.createElement("dialog");
        dialog.className = "app-feedback-dialog";
        dialog.setAttribute("aria-labelledby", "appFeedbackTitle");
        dialog.setAttribute("aria-describedby", "appFeedbackMessage");

        const content = document.createElement("div");
        content.className = "app-feedback-dialog-content";

        const icon = document.createElement("div");
        icon.className = "app-feedback-dialog-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = "!";

        const title = document.createElement("h2");
        title.id = "appFeedbackTitle";

        const message = document.createElement("p");
        message.id = "appFeedbackMessage";

        const actions = document.createElement("div");
        actions.className = "app-feedback-dialog-actions";

        const cancel = document.createElement("button");
        cancel.type = "button";
        cancel.className = "app-feedback-cancel";

        const confirm = document.createElement("button");
        confirm.type = "button";
        confirm.className = "app-feedback-confirm";

        actions.append(cancel, confirm);
        content.append(icon, title, message, actions);
        dialog.appendChild(content);
        document.body.appendChild(dialog);

        return { dialog, icon, title, message, cancel, confirm };
    }

    let confirmElements;

    function showConfirm(options) {
        if (!confirmElements) confirmElements = createConfirmDialog();

        const { dialog, icon, title, message, cancel, confirm } = confirmElements;
        const returnFocus = document.activeElement;
        let settled = false;

        title.textContent = options.title || "Xác nhận thao tác";
        message.textContent = options.message || "Bạn có chắc muốn tiếp tục không?";
        cancel.textContent = options.cancelText || "Hủy";
        confirm.textContent = options.confirmText || "Xác nhận";
        icon.hidden = options.tone !== "danger";
        confirm.classList.toggle("is-danger", options.tone === "danger");

        return new Promise(resolve => {
            const finish = accepted => {
                if (settled) return;
                settled = true;
                dialog.removeEventListener("cancel", onCancel);
                dialog.close();
                if (returnFocus instanceof HTMLElement && returnFocus.isConnected) {
                    returnFocus.focus();
                }
                resolve(accepted);
            };
            const onCancel = event => {
                event.preventDefault();
                finish(false);
            };
            const onBackdropClick = event => {
                if (event.target === dialog) finish(false);
            };
            const onCancelClick = () => finish(false);
            const onConfirmClick = () => finish(true);
            const cleanup = () => {
                dialog.removeEventListener("click", onBackdropClick);
                cancel.removeEventListener("click", onCancelClick);
                confirm.removeEventListener("click", onConfirmClick);
            };

            dialog.addEventListener("cancel", onCancel);
            dialog.addEventListener("click", onBackdropClick);
            cancel.addEventListener("click", onCancelClick);
            confirm.addEventListener("click", onConfirmClick);
            dialog.addEventListener("close", cleanup, { once: true });
            dialog.showModal();
            window.requestAnimationFrame(() => cancel.focus());
        });
    }

    function confirm(options = {}) {
        const result = confirmQueue.then(() => showConfirm(options));
        confirmQueue = result.then(() => undefined, () => undefined);
        return result;
    }

    window.AppFeedback = { toast, confirm };
})();
