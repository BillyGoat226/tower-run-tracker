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

// POST /api/friends/remove
export async function onRequestPost({ request, env }) {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;
    if (!user || !user.userId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    let body;
    try {
        body = await request.json();
    } catch {
        return new Response(JSON.stringify({ error: "Invalid request body." }), { status: 400 });
    }

    const { friendUsername } = body;
    if (!friendUsername) {
        return new Response(JSON.stringify({ error: "Missing friendUsername." }), { status: 400 });
    }

    // Get friend's userId
    const friendRecord = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(friendUsername).first();
    if (!friendRecord) {
        return new Response(JSON.stringify({ error: "Friend user not found." }), { status: 404 });
    }

    // Remove any accepted friend_requests between the two users (in either direction)
    const { success } = await env.DB.prepare(
        `DELETE FROM friend_requests
         WHERE status = 'accepted'
         AND (
             (sender_id = ? AND receiver_id = ?)
             OR
             (sender_id = ? AND receiver_id = ?)
         )`
    ).bind(user.userId, friendRecord.id, friendRecord.id, user.userId).run();

    if (!success) {
        return new Response(JSON.stringify({ error: "Failed to remove friend." }), { status: 500 });
    }

    // Optionally, you could also delete pending requests or notifications here

    return new Response(JSON.stringify({ message: "Friend removed successfully." }), { status: 200 });
}