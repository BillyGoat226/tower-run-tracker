// functions/api/auth/login.js

import { SignJWT } from 'jose';
import { verifyPassword } from './hashPassword.js';

export async function onRequestPost({ request, env }) {
    const { username, password } = await request.json();

    const user = await env.DB.prepare("SELECT * FROM users WHERE username = ?").bind(username).first();

    if (!user) {
        return new Response(JSON.stringify({ error: 'Invalid credentials.' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    const isValid = await verifyPassword(password, user.password);
    if (!isValid) {
        return new Response(JSON.stringify({ error: 'Invalid credentials.' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    // Create JWT token
    const secret = new TextEncoder().encode(env.JWT_SECRET);
    const token = await new SignJWT({ userId: user.id, username: user.username })
        .setProtectedHeader({ alg: 'HS256' })
        .setExpirationTime('1h')
        .sign(secret);

    // Use "authToken" as the key for frontend compatibility
    return new Response(JSON.stringify({ authToken: token }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}