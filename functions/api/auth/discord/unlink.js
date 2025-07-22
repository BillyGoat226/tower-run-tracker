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

// POST /api/auth/unlink-discord
export async function onRequestPost({ request, env }) {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;
    if (!user || !user.userId) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    // Clear Discord fields
    await env.DB.prepare(
        "UPDATE users SET discord_id = NULL, discord_username = NULL, discord_avatar = NULL WHERE id = ?"
    ).bind(user.userId).run();

    return new Response(JSON.stringify({ message: "Discord account unlinked successfully." }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}