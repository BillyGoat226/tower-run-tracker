import { jwtVerify } from 'jose';
import { hashPassword, verifyPassword } from './hashPassword.js';
import { getPasswordStrength } from './passwordStrength.js';

export async function onRequestPost({ request, env }) {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await jwtVerify(token, new TextEncoder().encode(env.JWT_SECRET)).then(r => r.payload).catch(() => null) : null;
    if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

    const { oldPassword, newPassword } = await request.json();
    if (!oldPassword || !newPassword) return new Response(JSON.stringify({ error: 'Missing fields' }), { status: 400 });

    const { label } = getPasswordStrength(newPassword);
    if (label !== 'Strong') {
        return new Response(JSON.stringify({
            error: 'Password must be at least 8 characters and include upper, lower, number, and special character.'
        }), { status: 400 });
    }

    const dbUser = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(user.userId).first();
    if (!dbUser) return new Response(JSON.stringify({ error: 'User not found' }), { status: 404 });

    const isValid = await verifyPassword(oldPassword, dbUser.password);
    if (!isValid) return new Response(JSON.stringify({ error: 'Incorrect password' }), { status: 403 });

    const newHash = await hashPassword(newPassword);
    await env.DB.prepare("UPDATE users SET password = ? WHERE id = ?").bind(newHash, user.userId).run();

    return new Response(JSON.stringify({ message: 'Password updated' }), { status: 200 });
}