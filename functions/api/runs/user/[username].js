// functions/api/runs/user/[username].js

// Helper to get date string for X days ago
function getDateXDaysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().split('T')[0]; // ISO 8601 YYYY-MM-DD format
}

// GET /api/runs/user/:username - Fetch runs for a specific username (with optional date filtering and new sorting)
export async function onRequestGet({ env, params, request }) {
    // Block direct browser access, only allow requests with custom header
    const requestedWith = request.headers.get('X-Requested-With');
    if (requestedWith !== 'import.meta.env.VITE_REQUESTED_WITH') {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    try {
        const { username } = params;
        const url = new URL(request.url);
        const period = url.searchParams.get('period'); // Get period parameter

        if (!username) {
            return new Response(JSON.stringify({ error: 'Username is missing.' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Get user_id from username
        const userRecord = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(username).first();
        if (!userRecord) {
            return new Response(JSON.stringify({ error: 'User not found.' }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }
        const user_id = userRecord.id;

        let query = `
            SELECT game_runs.*, users.username
            FROM game_runs
            JOIN users ON game_runs.user_id = users.id
            WHERE game_runs.user_id = ?
        `;
        let queryParams = [user_id];

        // Add date filtering based on period
        if (period && period !== 'all') {
            let daysAgo = 0;
            if (period === '7d') daysAgo = 7;
            else if (period === '30d') daysAgo = 30;
            else if (period === '90d') daysAgo = 90;

            if (daysAgo > 0) {
                const dateLimit = getDateXDaysAgo(daysAgo);
                query += ' AND game_runs.runDate >= ?';
                queryParams.push(dateLimit);
            }
        }

        query += ' ORDER BY game_runs.entryDate DESC, game_runs.entryTime DESC';

        const { results } = await env.DB.prepare(query).bind(...queryParams).all();

        return new Response(JSON.stringify(results), {
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        console.error('Error fetching runs by username:', error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}