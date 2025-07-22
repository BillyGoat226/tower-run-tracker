import { jwtVerify } from 'jose';

async function verifyJwtToken(token, secret) {
    try {
        const secretKey = new TextEncoder().encode(secret);
        const { payload } = await jwtVerify(token, secretKey);
        return payload;
    } catch {
        return null;
    }
}

// DELETE /api/runs/:id/comments/:commentId
export async function onRequestDelete({ request, env, params }) {
    const { id, commentId } = params;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;
    if (!user) {
        return new Response(
            JSON.stringify({ error: "Unauthorized" }),
            { status: 401, headers: { 'Content-Type': 'application/json' } }
        );
    }

    // Get comment owner
    const commentRecord = await env.DB.prepare(
        "SELECT user_id FROM run_comments WHERE id = ? AND run_id = ?"
    ).bind(commentId, id).first();
    if (!commentRecord) {
        return new Response(
            JSON.stringify({ error: "Comment not found." }),
            { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
    }

    // Get run owner
    const runRecord = await env.DB.prepare(
        "SELECT user_id FROM game_runs WHERE id = ?"
    ).bind(id).first();
    if (!runRecord) {
        return new Response(
            JSON.stringify({ error: "Run not found." }),
            { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
    }

    // Get current user's id
    let userId = user.id;
    // If your JWT does not include user.id, you can look it up:
    if (!userId) {
        const userRecord = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(user.username).first();
        if (!userRecord) {
            return new Response(
                JSON.stringify({ error: "User not found." }),
                { status: 404, headers: { 'Content-Type': 'application/json' } }
            );
        }
        userId = userRecord.id;
    }

    // Only allow comment owner or run owner
    if (userId !== commentRecord.user_id && userId !== runRecord.user_id) {
        return new Response(
            JSON.stringify({ error: "Forbidden" }),
            { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
    }

    const { success } = await env.DB.prepare(
        "DELETE FROM run_comments WHERE id = ? AND run_id = ?"
    ).bind(commentId, id).run();

    if (!success) {
        return new Response(
            JSON.stringify({ error: "Failed to delete comment." }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }

    return new Response(
        JSON.stringify({ message: "Comment deleted." }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
}