// functions/api/user/[username].js

export async function onRequestGet({ env, params }) {
    const { username } = params;
    if (!username) {
        return new Response(JSON.stringify({ error: 'Username is required.' }), {
            status: 400,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    // Query the users table for avatar_url
    const user = await env.DB
        .prepare('SELECT avatar_url FROM users WHERE username = ?')
        .bind(username)
        .first();

    if (!user) {
        return new Response(JSON.stringify({ error: 'User not found.' }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    return new Response(JSON.stringify(user), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}