import { jwtVerify } from 'jose';

export async function onRequestGet({ request, env }) {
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

    // Fetch user profile info from DB
    const dbUser = await env.DB.prepare(
        `SELECT username, email, avatar_url, is_public, discord_id, discord_username, discord_avatar
         FROM users WHERE id = ?`
    ).bind(user.userId).first();

    if (!dbUser) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    return new Response(JSON.stringify(dbUser), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}