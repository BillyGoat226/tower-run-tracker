import { jwtVerify } from 'jose';

async function getAuthenticatedUser(request, env) {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) return null;

    try {
        const secret = new TextEncoder().encode(env.JWT_SECRET);
        const { payload } = await jwtVerify(token, secret);
        return payload;
    } catch {
        return null;
    }
}

export async function onRequestGet({ request, env }) {
    const user = await getAuthenticatedUser(request, env);
    if (!user || !user.userId) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    try {
        const { results } = await env.DB.prepare(
            "SELECT id, type, message, read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC"
        ).bind(user.userId).all();

        return new Response(JSON.stringify(results || []), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    } catch (error) {
        console.error("Error fetching notifications:", error);
        return new Response(JSON.stringify({ error: 'Failed to fetch notifications' }), { status: 500 });
    }
}

export async function onRequestPatch({ request, env }) {
    const user = await getAuthenticatedUser(request, env);
    if (!user || !user.userId) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    const { notification_id } = await request.json();
    if (!notification_id) {
        return new Response(JSON.stringify({ error: 'Missing notification_id' }), { status: 400 });
    }

    await env.DB.prepare(
        "UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?"
    ).bind(notification_id, user.userId).run();

    return new Response(JSON.stringify({ message: 'Notification marked as read' }), { status: 200 });
}

export async function onRequestDelete({ request, env }) {
    const user = await getAuthenticatedUser(request, env);
    if (!user || !user.userId) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    let notification_id;
    try {
        const body = await request.json();
        notification_id = body.notification_id;
    } catch {
        const url = new URL(request.url);
        notification_id = url.searchParams.get('notification_id');
    }

    if (!notification_id) {
        return new Response(JSON.stringify({ error: 'Missing notification_id' }), { status: 400 });
    }

    await env.DB.prepare(
        "DELETE FROM notifications WHERE id = ? AND user_id = ?"
    ).bind(notification_id, user.userId).run();

    return new Response(JSON.stringify({ message: 'Notification deleted' }), { status: 200 });
}