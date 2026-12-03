(() => {
    "use strict";

    let provider = null;

    const notifyProviderChange = () => {
        window.dispatchEvent(new Event("ace-chat-provider-changed"));
    };

    window.ACEChatService = {
        isAvailable() {
            return typeof provider?.sendMessage === "function" &&
                (typeof provider.isAvailable !== "function" || provider.isAvailable());
        },

        getUnavailableMessage() {
            if (!provider) return "ACE chưa được kết nối dịch vụ trò chuyện.";
            if (this.isAvailable()) return "";
            return typeof provider.getUnavailableMessage === "function"
                ? provider.getUnavailableMessage()
                : "ACE chưa được kết nối dịch vụ trò chuyện.";
        },

        // TODO(ACE API): Register the selected AI provider here.
        registerProvider(nextProvider) {
            if (typeof nextProvider?.sendMessage !== "function") {
                throw new Error("ACE provider cần có hàm sendMessage.");
            }
            provider = nextProvider;
            notifyProviderChange();
        },

        async initialize() {
            try {
                await provider?.initialize?.();
            } finally {
                notifyProviderChange();
            }
        },

        clearProvider() {
            provider = null;
            notifyProviderChange();
        },

        async sendMessage(message, history, options = {}) {
            if (!this.isAvailable()) {
                throw new Error("ACE chưa được kết nối dịch vụ trò chuyện.");
            }
            const result = await provider.sendMessage(message, history, options);
            if (typeof result?.reply !== "string" || !result.reply.trim()) {
                throw new Error("Dịch vụ trò chuyện không trả về nội dung hợp lệ.");
            }
            return { reply: result.reply.trim() };
        }
    };
})();
