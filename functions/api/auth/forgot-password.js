// functions/api/auth/forgot-password.js

export async function onRequestPost({ request, env }) {
    const { email } = await request.json();

    if (!email) {
        return new Response(JSON.stringify({ error: 'Email is required.' }), { status: 400 });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return new Response(JSON.stringify({ error: 'Invalid email format.' }), { status: 400 });
    }

    // Find user by email
    const user = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();

    // Always return the same response for security
    if (!user) {
        return new Response(JSON.stringify({ message: 'If this email exists, a reset link will be sent.' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    // Generate token and expiry (1 hour from now)
    const token = crypto.randomUUID() + crypto.getRandomValues(new Uint32Array(4)).join('');
    const expires = Math.floor(Date.now() / 1000) + 3600;

    // Store token and expiry in DB
    await env.DB.prepare(
        "UPDATE users SET password_reset_token = ?, password_reset_expires = ? WHERE id = ?"
    ).bind(token, expires, user.id).run();

    // Build reset link using the request's origin
    const url = new URL(request.url);
    const baseUrl = `${url.protocol}//${url.host}`;
    const resetLink = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;

    // Send email using Resend (or your provider)
    await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            from: 'Tower Run Tracker <no-reply@mail.tower-run-tracker.app>',
            to: email,
            subject: 'Password Reset Request',
            html: `<p>Click <a href="${resetLink}">here</a> to reset your password. This link will expire in 1 hour.</p>`
        })
    });

    return new Response(JSON.stringify({ message: 'If this email exists, a reset link will be sent.' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}