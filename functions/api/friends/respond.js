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

export async function onRequestPut({ request, env }) {
    const user = await verifyJwtToken(request.headers.get('Authorization')?.slice(7), env.JWT_SECRET);
    if (!user || !user.userId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const { request_id, action } = await request.json();
    if (!request_id || !['accepted', 'declined'].includes(action)) {
        return new Response(JSON.stringify({ error: "Missing or invalid parameters." }), { status: 400 });
    }

    try {
        // Find the original request to get the sender's ID and verify ownership
        const friendRequest = await env.DB.prepare(
            "SELECT sender_id FROM friend_requests WHERE id = ? AND receiver_id = ?"
        ).bind(request_id, user.userId).first();

        if (!friendRequest) {
            return new Response(JSON.stringify({ error: "Friend request not found or you are not the receiver." }), { status: 404 });
        }

        const senderId = friendRequest.sender_id;

        // Create a notification for the original sender
        const notificationMessage = `${user.username} has ${action} your friend request.`;
        const notificationId = crypto.randomUUID();
        const createdAt = new Date().toISOString();

        // Use a batch operation to update the request and create the notification atomically
        await env.DB.batch([
            env.DB.prepare(
                "UPDATE friend_requests SET status = ? WHERE id = ?"
            ).bind(action, request_id),
            env.DB.prepare(
                "INSERT INTO notifications (id, user_id, type, message, created_at) VALUES (?, ?, ?, ?, ?)"
            ).bind(notificationId, senderId, 'friend_response', notificationMessage, createdAt)
        ]);

        return new Response(JSON.stringify({ message: "Friend request updated and sender notified." }), { status: 200 });

    } catch (error) {
        console.error("Error responding to friend request:", error);
        return new Response(JSON.stringify({ error: "Internal Server Error" }), { status: 500 });
    }
}