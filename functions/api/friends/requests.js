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

export async function onRequestGet({ request, env }) {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;

    if (!user || !user.userId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    try {
        const { results } = await env.DB.prepare(
            `SELECT
                fr.id,
                fr.status,
                sender.id as sender_id,
                sender.username as sender_username,
                receiver.id as receiver_id,
                receiver.username as receiver_username
             FROM friend_requests fr
             JOIN users sender ON fr.sender_id = sender.id
             JOIN users receiver ON fr.receiver_id = receiver.id
             WHERE (fr.sender_id = ? OR fr.receiver_id = ?)`
        ).bind(user.userId, user.userId).all();

        return new Response(JSON.stringify(results), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error) {
        console.error("Error fetching friend requests:", error);
        return new Response(JSON.stringify({ error: "Internal Server Error" }), { status: 500 });
    }
}