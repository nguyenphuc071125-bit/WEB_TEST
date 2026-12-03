(() => {
    "use strict";

    const form = document.getElementById("geminiTestForm");
    const input = document.getElementById("geminiTestInput");
    const sendButton = document.getElementById("geminiTestSend");
    const status = document.getElementById("geminiTestStatus");
    const messages = document.getElementById("geminiTestMessages");
    const apiKeyInput = document.getElementById("geminiTestApiKey");
    const saveKeyButton = document.getElementById("geminiTestSaveKey");
    const clearKeyButton = document.getElementById("geminiTestClearKey");
    if (!form || !input || !sendButton || !status || !messages ||
        !apiKeyInput || !saveKeyButton || !clearKeyButton) return;

    const history = [];
    let isSending = false;
    const setStatus = (message, isError = false) => {
        status.textContent = message;
        status.classList.toggle("is-error", isError);
    };
    const syncComposer = () => {
        const hasKey = window.GeminiApi?.hasApiKey() === true;
        input.disabled = isSending || !hasKey;
        sendButton.disabled = isSending || !hasKey;
    };
    const appendMessage = (role, content) => {
        messages.querySelector(".conversation-empty")?.remove();
        const item = document.createElement("article");
        item.className = `test-message test-message-${role}`;

        const label = document.createElement("strong");
        label.textContent = role === "user" ? "Bạn" : "Gemini";
        const text = document.createElement("p");
        text.textContent = content;
        item.append(label, text);
        messages.appendChild(item);
        messages.scrollTop = messages.scrollHeight;
    };

    const initialize = () => {
        if (!window.GeminiApi) {
            setStatus("Không tải được Gemini API client.", true);
            return;
        }
        syncComposer();
        setStatus(window.GeminiApi.hasApiKey()
            ? "Đã có key · Sẵn sàng kiểm thử"
            : "Nhập Gemini API key để bắt đầu.");
    };

    saveKeyButton.addEventListener("click", () => {
        try {
            window.GeminiApi.setApiKey(apiKeyInput.value);
            apiKeyInput.value = "";
            syncComposer();
            setStatus("Đã lưu key trong tab hiện tại.");
            input.focus();
        } catch (error) {
            setStatus(error.message || "Không thể lưu API key.", true);
        }
    });

    clearKeyButton.addEventListener("click", () => {
        try {
            window.GeminiApi.clearApiKey();
            apiKeyInput.value = "";
            history.length = 0;
            messages.innerHTML = '<p class="conversation-empty">Phản hồi Gemini sẽ xuất hiện ở đây.</p>';
            syncComposer();
            setStatus("Đã xóa key khỏi tab hiện tại.");
        } catch (error) {
            setStatus(error.message || "Không thể xóa API key.", true);
        }
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        const message = input.value.trim();
        if (!message || isSending) return;

        const previousHistory = history.slice(-8);
        input.value = "";
        isSending = true;
        syncComposer();
        setStatus("Đang gửi yêu cầu đến Gemini...");
        appendMessage("user", message);

        try {
            const result = await window.GeminiApi.generate(message, previousHistory);

            appendMessage("assistant", result.reply);
            history.push(
                { role: "user", content: message },
                { role: "assistant", content: result.reply }
            );
            setStatus(`Kết nối thành công · ${result.model}`);
        } catch (error) {
            console.error("Kiểm thử Gemini thất bại:", error);
            setStatus(`Kiểm thử thất bại: ${error.message || "Lỗi không xác định."}`, true);
        } finally {
            isSending = false;
            syncComposer();
            input.focus();
        }
    });

    initialize();
})();
