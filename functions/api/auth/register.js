// functions/api/auth/register.js

import { hashPassword } from './hashPassword.js';
import { getPasswordStrength } from './passwordStrength.js';

export async function onRequestPost({ request, env }) {
    const { username, email, password } = await request.json();

    if (!username || !email || !password) {
        return new Response(JSON.stringify({ error: 'Username, email, and password are required.' }), { status: 400 });
    }

    const { label } = getPasswordStrength(password);
    if (label !== 'Strong') {
        return new Response(JSON.stringify({
            error: 'Password must be at least 8 characters and include upper, lower, number, and special character.'
        }), { status: 400 });
    }

    const hashedPassword = await hashPassword(password);

    try {
        const userId = crypto.randomUUID();
        await env.DB.prepare(
            "INSERT INTO users (id, username, email, password) VALUES (?, ?, ?, ?)"
        ).bind(userId, username, email, hashedPassword).run();

        return new Response(JSON.stringify({ message: 'User registered successfully.' }), { status: 201 });
    } catch (error) {
        console.error(error);
        return new Response(JSON.stringify({ error: 'Registration failed.' }), { status: 500 });
    }
}