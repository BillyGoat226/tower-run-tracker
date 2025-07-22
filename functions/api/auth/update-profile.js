import { jwtVerify } from 'jose';

export async function onRequestPost({ request, env }) {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token
        ? await jwtVerify(token, new TextEncoder().encode(env.JWT_SECRET)).then(r => r.payload).catch(() => null)
        : null;
    if (!user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    const { email, avatar_url, is_public, username } = await request.json();

    // Fetch current user from DB
    const currentUser = await env.DB.prepare(
        "SELECT username FROM users WHERE id = ?"
    ).bind(user.userId).first();

    let usernameChanged = false;

    // If username is being changed, check for uniqueness
    if (username && username !== currentUser.username) {
        const existing = await env.DB.prepare(
            "SELECT id FROM users WHERE username = ?"
        ).bind(username).first();
        if (existing) {
            return new Response(JSON.stringify({ error: 'Username is already taken.' }), {
                status: 409,
                headers: { 'Content-Type': 'application/json' }
            });
        }
        usernameChanged = true;
    }

    // Update profile
    await env.DB.prepare(
        `UPDATE users SET
            email = COALESCE(?, email),
            avatar_url = COALESCE(?, avatar_url),
            is_public = COALESCE(?, is_public),
            username = COALESCE(?, username)
         WHERE id = ?`
    ).bind(
        email,
        avatar_url,
        typeof is_public === 'boolean' ? (is_public ? 1 : 0) : null,
        username,
        user.userId
    ).run();

    // Add notification if username changed
    if (usernameChanged) {
        const notificationId = crypto.randomUUID();
        const message = `Your username was successfully updated to "${username}".`;
        const createdAt = new Date().toISOString();
        await env.DB.prepare(
            "INSERT INTO notifications (id, user_id, type, message, created_at) VALUES (?, ?, ?, ?, ?)"
        ).bind(notificationId, user.userId, 'profile', message, createdAt).run();
    }

    return new Response(JSON.stringify({ message: 'Profile updated' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}