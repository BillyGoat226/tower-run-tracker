// functions/api/auth/reset-password.js

import { hashPassword } from './hashPassword.js';
import { getPasswordStrength } from './passwordStrength.js';

export async function onRequestPost({ request, env }) {
    const { token, newPassword } = await request.json();

    if (!token || !newPassword) {
        return new Response(JSON.stringify({ error: 'Token and new password are required.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    const { label } = getPasswordStrength(newPassword);
    if (label !== 'Strong') {
        return new Response(JSON.stringify({
            error: 'Password must be at least 8 characters and include upper, lower, number, and special character.'
        }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    // Find user by token and check expiry
    const now = Math.floor(Date.now() / 1000);
    const user = await env.DB.prepare(
        "SELECT id, password_reset_expires FROM users WHERE password_reset_token = ?"
    ).bind(token).first();

    if (!user || !user.password_reset_expires || user.password_reset_expires < now) {
        return new Response(JSON.stringify({ error: 'Invalid or expired token.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    // Hash the new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password and clear reset token/expiry
    await env.DB.prepare(
        "UPDATE users SET password = ?, password_reset_token = NULL, password_reset_expires = NULL WHERE id = ?"
    ).bind(hashedPassword, user.id).run();

    return new Response(JSON.stringify({ message: 'Password has been reset successfully.' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}