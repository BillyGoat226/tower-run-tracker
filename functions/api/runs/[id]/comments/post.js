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

// POST /api/runs/:id/comments
export async function onRequestPost({ request, env, params }) {
    const { id } = params;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;
    if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const { comment } = await request.json();
    if (!comment.trim()) {
        return new Response(JSON.stringify({ error: "Comment cannot be empty." }), { status: 400 });
    }

    const userRecord = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(user.username).first();
    if (!userRecord) {
        return new Response(JSON.stringify({ error: "User not found." }), { status: 404 });
    }

    const userId = userRecord.id;
    const commentId = crypto.randomUUID();
    const createdAt = new Date().toISOString();

    await env.DB.prepare(
        "INSERT INTO run_comments (id, run_id, user_id, comment, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(commentId, id, userId, comment, createdAt).run();

    return new Response(JSON.stringify({ message: "Comment added.", commentId }), { status: 201 });
}