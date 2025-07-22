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

export async function onRequestPost({ request, env }) {
    try {
        const authHeader = request.headers.get('Authorization');
        const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
        const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;
        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
        }

        const { to_username } = await request.json();
        const receiver = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(to_username).first();
        if (!receiver) {
            return new Response(JSON.stringify({ error: "User not found." }), { status: 404 });
        }

        const id = crypto.randomUUID();
        await env.DB.prepare(
            "INSERT INTO friend_requests (id, sender_id, receiver_id, status, created_at) VALUES (?, ?, ?, ?, ?)"
        ).bind(id, user.userId, receiver.id, 'pending', new Date().toISOString()).run();

        await env.DB.prepare(
            "INSERT INTO notifications (id, user_id, type, message, created_at) VALUES (?, ?, ?, ?, ?)"
        ).bind(
            crypto.randomUUID(),
            receiver.id,
            'friend_request',
            `${user.username} sent you a friend request.`,
            new Date().toISOString()
        ).run();

        return new Response(JSON.stringify({ message: "Friend request sent." }), { status: 201 });
    } catch (error) {
        console.error("Error in onRequestPost:", error);
        return new Response(JSON.stringify({ error: "Internal Server Error" }), { status: 500 });
    }
}