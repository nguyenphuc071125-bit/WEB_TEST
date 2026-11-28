import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
};

function jsonResponse(body: Record<string, unknown>, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
}

class HttpError extends Error {
    status: number;

    constructor(status: number, message: string) {
        super(message);
        this.status = status;
    }
}

function mentionedMemberId(value: unknown) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return "";
    const memberId = (value as Record<string, unknown>).member_id;
    return typeof memberId === "string" || typeof memberId === "number"
        ? String(memberId).trim()
        : "";
}

Deno.serve(async request => {
    if (request.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }
    if (request.method !== "POST") {
        return jsonResponse({ error: "Method not allowed." }, 405);
    }

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const authorization = request.headers.get("Authorization");
    if (!serviceKey || !supabaseUrl || !anonKey || !authorization?.startsWith("Bearer ")) {
        return jsonResponse({ error: "Supabase function is not configured correctly." }, 500);
    }

    const clientOptions = { auth: { autoRefreshToken: false, persistSession: false } };
    const adminClient = createClient(supabaseUrl, serviceKey, clientOptions);
    const authClient = createClient(supabaseUrl, anonKey, clientOptions);

    try {
        const { data: authData, error: authError } =
            await authClient.auth.getUser(authorization.slice(7));
        if (authError || !authData.user) {
            throw new HttpError(401, "Vui lòng đăng nhập lại.");
        }
        const caller = authData.user;

        const body = await request.json().catch(() => null);
        const commentId = String(body?.commentId || "").trim();
        if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(commentId)) {
            throw new HttpError(400, "Mã bình luận không hợp lệ.");
        }

        const { data: comment, error: commentError } = await adminClient
            .from("task_comments")
            .select("comment_id, task_id, workspace_id, user_id, author_name, mentions, is_deleted")
            .eq("comment_id", commentId)
            .maybeSingle();
        if (commentError) throw commentError;
        if (!comment) throw new HttpError(404, "Không tìm thấy bình luận.");
        if (String(comment.user_id) !== String(caller.id)) {
            throw new HttpError(403, "Bạn không có quyền gửi thông báo cho bình luận này.");
        }
        if (comment.is_deleted) {
            throw new HttpError(409, "Bình luận đã bị xóa.");
        }

        const { data: callerMembership, error: membershipError } = await adminClient
            .from("team_members")
            .select("member_id")
            .eq("user_id", caller.id)
            .eq("workspace_id", comment.workspace_id)
            .maybeSingle();
        if (membershipError) throw membershipError;
        if (!callerMembership) {
            throw new HttpError(403, "Bạn không còn thuộc workspace của bình luận này.");
        }

        const { data: task, error: taskError } = await adminClient
            .from("tasks")
            .select("task_id, event_id, task_title, submission_label")
            .eq("task_id", comment.task_id)
            .maybeSingle();
        if (taskError) throw taskError;
        if (!task?.event_id) throw new HttpError(404, "Không tìm thấy công việc của bình luận.");

        const { data: event, error: eventError } = await adminClient
            .from("events")
            .select("workspace_id")
            .eq("event_id", task.event_id)
            .maybeSingle();
        if (eventError) throw eventError;
        if (!event || String(event.workspace_id) !== String(comment.workspace_id)) {
            throw new HttpError(403, "Công việc không thuộc workspace của bình luận.");
        }

        const memberIds = [...new Set(
            (Array.isArray(comment.mentions) ? comment.mentions : [])
                .map(mentionedMemberId)
                .filter(Boolean)
        )];
        if (!memberIds.length) return jsonResponse({ sent: 0 });

        const { data: memberships, error: recipientsError } = await adminClient
            .from("team_members")
            .select("user_id, member_id")
            .eq("workspace_id", comment.workspace_id)
            .in("member_id", memberIds)
            .not("user_id", "is", null);
        if (recipientsError) throw recipientsError;

        const recipients = new Map<string, string>();
        (memberships || []).forEach(membership => {
            if (!membership.user_id || !membership.member_id ||
                String(membership.user_id) === String(caller.id)) return;
            recipients.set(String(membership.user_id), String(membership.member_id));
        });
        if (!recipients.size) return jsonResponse({ sent: 0 });

        const dedupeKeys = [...recipients.keys()].map(userId =>
            `task_comment_mention:${comment.comment_id}:${userId}`
        );
        const { data: existingNotifications, error: existingError } = await adminClient
            .from("notifications")
            .select("dedupe_key")
            .in("dedupe_key", dedupeKeys);
        if (existingError) throw existingError;
        const existingKeys = new Set((existingNotifications || [])
            .map(notification => notification.dedupe_key));

        const taskTitle = task.task_title || task.submission_label || task.task_id;
        const notifications = [...recipients].flatMap(([userId, memberId]) => {
            const dedupeKey = `task_comment_mention:${comment.comment_id}:${userId}`;
            if (existingKeys.has(dedupeKey)) return [];
            return [{
                user_id: userId,
                member_id: memberId,
                task_id: String(task.task_id),
                title: "Bạn được nhắc đến trong bình luận",
                message: `${comment.author_name || "Thành viên"} đã nhắc bạn trong công việc "${taskTitle}".`,
                type: "task_comment_mention",
                priority: "normal",
                dedupe_key: dedupeKey
            }];
        });

        if (notifications.length) {
            const { error: insertError } = await adminClient
                .from("notifications")
                .insert(notifications);
            if (insertError) throw insertError;
        }
        return jsonResponse({ sent: notifications.length });
    } catch (error) {
        console.error("Task comment mention notification failed:", error);
        if (error instanceof HttpError) {
            return jsonResponse({ error: error.message }, error.status);
        }
        return jsonResponse({ error: "Không thể gửi thông báo tag." }, 500);
    }
});
