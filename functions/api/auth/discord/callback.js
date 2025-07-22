import { SignJWT, jwtVerify } from 'jose';

export async function onRequestGet({ request, env }) {
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    console.log('Discord callback state:', state);

    if (!code) {
        return new Response('Missing code', { status: 400 });
    }

    // Exchange code for access token
    const params = new URLSearchParams();
    params.append('client_id', env.DISCORD_CLIENT_ID);
    params.append('client_secret', env.DISCORD_CLIENT_SECRET);
    params.append('grant_type', 'authorization_code');
    params.append('code', code);
    params.append('redirect_uri', `${url.origin}${url.pathname}`);
    params.append('scope', 'identify');

    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params
    });
    if (!tokenRes.ok) {
        const errorText = await tokenRes.text();
        return new Response('Failed to get Discord token: ' + errorText, { status: 500 });
    }
    const tokenData = await tokenRes.json();

    // Fetch Discord user info
    const userRes = await fetch('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    if (!userRes.ok) {
        const errorText = await userRes.text();
        return new Response('Failed to get Discord user: ' + errorText, { status: 500 });
    }
    const discordUser = await userRes.json();

    if (state === 'login') {
        // Discord login flow
        let user = await env.DB.prepare(
            "SELECT * FROM users WHERE discord_id = ?"
        ).bind(discordUser.id).first();

        if (!user) {
            // Redirect to login page with error
            const frontendUrl = `${url.protocol}//${url.host}/login?error=discord_not_found`;
            return Response.redirect(frontendUrl, 302);
        }

        // Issue JWT
        const secret = new TextEncoder().encode(env.JWT_SECRET);
        const jwt = await new SignJWT({ userId: user.id, username: user.username })
            .setProtectedHeader({ alg: 'HS256' })
            .setExpirationTime('1h')
            .sign(secret);

        // Redirect to frontend with JWT
        const frontendUrl = `${url.protocol}//${url.host}/?authToken=${encodeURIComponent(jwt)}`;
        return Response.redirect(frontendUrl, 302);
    } else if (state && state.startsWith('link-jwt-')) {
        // Discord account linking flow
        // Extract JWT from state
        const jwt = state.substring('link-jwt-'.length);
        
        // Verify and decode JWT
        const user = await jwtVerify(jwt, new TextEncoder().encode(env.JWT_SECRET)).then(r => r.payload).catch(() => null);
        if (!user || !user.userId) {
            return new Response('Invalid JWT', { status: 401 });
        }

        // Store Discord info in DB
        await env.DB.prepare(
            `UPDATE users SET discord_id = ?, discord_username = ?, discord_avatar = ? WHERE id = ?`
        ).bind(
            discordUser.id,
            discordUser.username,
            discordUser.avatar,
            user.userId
        ).run();

        // Redirect to account settings page
        const frontendUrl = `${url.protocol}//${url.host}/account-settings`;
        return Response.redirect(frontendUrl, 302);
    } else {
        return new Response('Unknown state', { status: 400 });
    }
}