// functions/api/users/[username].js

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

// GET /api/users/:username - Public profile
export async function onRequestGet({ request, env, params }) {
    const { username } = params;
    const user = await env.DB.prepare(
        "SELECT id, username, avatar_url, bio, is_public FROM users WHERE username = ?"
    ).bind(username).first();

    if (!user) {
        return new Response(JSON.stringify({ error: "Profile not found." }), { status: 404 });
    }

    // Check if the requester is the profile owner or a friend
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const requester = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;

    let isFriend = false;
    let pendingRequest = false;
    if (requester && requester.username !== username) {
        // Get requester userId
        const requesterRecord = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(requester.username).first();
        if (requesterRecord) {
            // Check for accepted friendship in either direction
            const friendship = await env.DB.prepare(
                `SELECT 1 FROM friend_requests
                 WHERE status = 'accepted'
                 AND (
                     (sender_id = ? AND receiver_id = ?)
                     OR
                     (sender_id = ? AND receiver_id = ?)
                 )`
            ).bind(requesterRecord.id, user.id, user.id, requesterRecord.id).first();
            isFriend = !!friendship;

            // Check for pending friend request sent by requester to profile user
            const pending = await env.DB.prepare(
                `SELECT 1 FROM friend_requests
                 WHERE status = 'pending'
                 AND sender_id = ? AND receiver_id = ?`
            ).bind(requesterRecord.id, user.id).first();
            pendingRequest = !!pending;
        }
    }

    if (!user.is_public && (!requester || (requester.username !== username && !isFriend))) {
        return new Response(JSON.stringify({ error: "Profile not found or private." }), { status: 404 });
    }

    // Remove id from response for privacy
    const { id: _id, ...publicProfile } = user;
    return new Response(JSON.stringify({ ...publicProfile, isFriend, pendingRequest }), { status: 200 });
}

// PUT /api/users/:username - Update own profile
export async function onRequestPut({ request, env, params }) {
    const { username } = params;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;
    if (!user || user.username !== username) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }
    const { avatar_url, bio, is_public } = await request.json();
    await env.DB.prepare(
        "UPDATE users SET avatar_url = ?, bio = ?, is_public = ? WHERE username = ?"
    ).bind(avatar_url, bio, is_public ? 1 : 0, username).run();
    return new Response(JSON.stringify({ message: "Profile updated." }), { status: 200 });
}