(() => {
    "use strict";

    const API_KEY_STORAGE = "aecpt_gemini_api_key";
    const MODEL = "gemini-3.8-flash";
    const MAX_RETRIES = 2;

    function waitBeforeRetry(delay, signal) {
        return new Promise((resolve, reject) => {
            if (signal?.aborted) {
                reject(new DOMException("The operation was aborted.", "AbortError"));
                return;
            }

            const timeout = setTimeout(() => {
                signal?.removeEventListener("abort", onAbort);
                resolve();
            }, delay);
            const onAbort = () => {
                clearTimeout(timeout);
                signal.removeEventListener("abort", onAbort);
                reject(new DOMException("The operation was aborted.", "AbortError"));
            };
            signal?.addEventListener("abort", onAbort, { once: true });
        });
    }

    window.GeminiApi = {
        getApiKey() {
            return sessionStorage.getItem(API_KEY_STORAGE) || "";
        },

        hasApiKey() {
            return Boolean(this.getApiKey());
        },

        setApiKey(value) {
            const apiKey = String(value || "").trim();
            if (!apiKey) throw new Error("Nhập Gemini API key trước khi lưu.");
            sessionStorage.setItem(API_KEY_STORAGE, apiKey);
        },

        clearApiKey() {
            sessionStorage.removeItem(API_KEY_STORAGE);
        },

        async generate(message, history = [], options = {}) {
            const apiKey = this.getApiKey();
            if (!apiKey) {
                throw new Error("Chưa có Gemini API key. Hãy mở trang kiểm thử Gemini để nhập key.");
            }

            const contents = history.slice(-8).map(item => ({
                role: item.role === "assistant" || item.role === "model" ? "model" : "user",
                parts: [{ text: String(item.content || "") }]
            }));
            contents.push({ role: "user", parts: [{ text: message }] });

            const requestOptions = {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey
                },
                signal: options.signal,
                body: JSON.stringify({
                    systemInstruction: {
                        parts: [{
                            text: "Bạn là ACE, trợ lý ảo của ứng dụng AECPT quản lý sự kiện và công việc. Trả lời bằng tiếng Việt, thân thiện, rõ ràng. Bạn không được truy cập cơ sở dữ liệu hoặc thông tin hiện tại của sự kiện; nếu người dùng hỏi dữ liệu cụ thể chưa có trong hội thoại, hãy nói rõ bạn chưa có dữ liệu đó và không tự bịa. Chỉ hướng dẫn sử dụng ứng dụng hoặc hỗ trợ các câu hỏi chung."
                        }]
                    },
                    contents,
                    generationConfig: {
                        temperature: 0.4,
                        maxOutputTokens: 1024
                    }
                })
            };
            let response;
            for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
                response = await fetch(
                    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
                    requestOptions
                );
                if (response.status !== 503 || attempt === MAX_RETRIES) break;
                await waitBeforeRetry(1000 * (attempt + 1), options.signal);
            }

            const responseText = await response.text();
            let result;
            try {
                result = JSON.parse(responseText);
            } catch {
                throw new Error("Gemini trả về phản hồi không hợp lệ.");
            }
            if (!result || typeof result !== "object") {
                throw new Error("Gemini trả về dữ liệu không hợp lệ.");
            }

            if (!response.ok) {
                const message = result.error?.message || `HTTP ${response.status}`;
                throw new Error(`Gemini API lỗi (${response.status}): ${message}`);
            }

            const reply = result.candidates?.[0]?.content?.parts
                ?.map(part => part.text || "")
                .join("")
                .trim();
            if (!reply) throw new Error("Gemini không trả về nội dung phản hồi.");

            return { reply, model: MODEL };
        }
    };
})();
