// functions/api/runs.js

import { jwtVerify } from 'jose';

// Helper to get date string for X days ago
function getDateXDaysAgo(days) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().split('T')[0]; // ISO 8601 YYYY-MM-DD format
}

async function verifyJwtToken(token, secret) {
    try {
        const secretKey = new TextEncoder().encode(secret);
        const { payload } = await jwtVerify(token, secretKey);
        return payload;
    } catch {
        return null;
    }
}

// GET /api/runs - Fetch ALL runs (with optional date filtering)
export async function onRequestGet({ env, request }) {
    // --- Require JWT authentication ---
    const requestedWith = request.headers.get('X-Requested-With');
    if (requestedWith !== 'import.meta.env.VITE_REQUESTED_WITH') {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    try {
        const url = new URL(request.url);
        const period = url.searchParams.get('period'); // Get period parameter (e.g., '7d', '30d', '90d', 'all')

        // Join with users to include username in results
        let query = `
            SELECT game_runs.*, users.username
            FROM game_runs
            JOIN users ON game_runs.user_id = users.id
        `;
        let params = [];

        // Add date filtering based on period
        if (period && period !== 'all') {
            let daysAgo = 0;
            if (period === '7d') daysAgo = 7;
            else if (period === '30d') daysAgo = 30;
            else if (period === '90d') daysAgo = 90;

            if (daysAgo > 0) {
                const dateLimit = getDateXDaysAgo(daysAgo);
                query += ' WHERE game_runs.runDate >= ?';
                params.push(dateLimit);
            }
        }

        query += ' ORDER BY game_runs.entryDate DESC, game_runs.entryTime DESC';

        const { results } = await env.DB.prepare(query).bind(...params).all();

        return new Response(JSON.stringify(results), {
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        console.error('Error fetching runs:', error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}

// POST /api/runs - Create a new run (with screenshot upload functionality)
export async function onRequestPost({ request, env }) {
    try {
        const runData = await request.json();

        // Upload screenshot to R2 if provided
        let screenshotUrl = null;
        if (runData.screenshotBase64 && runData.screenshotMimeType) {
            // Decode base64 to ArrayBuffer
            const buffer = Uint8Array.from(atob(runData.screenshotBase64), c => c.charCodeAt(0));
            const r2Key = `${runData.id}.png`;
            // Use env.SCREENSHOT_BUCKET for the upload
            await env.SCREENSHOT_BUCKET.put(r2Key, buffer, {
                httpMetadata: { contentType: runData.screenshotMimeType }
            });
            // Use env.R2_BASE_URL for the public URL
            const r2BaseUrl = env.R2_BASE_URL;
            if (!r2BaseUrl) {
                throw new Error("R2_BASE_URL environment variable is not defined.");
            }
            screenshotUrl = `${r2BaseUrl}/${r2Key}`;
        }

        // Auto-generate entryDate and entryTime
        const now = new Date();
        const entryDate = now.toISOString().split('T')[0];
        const hours = String(now.getHours()).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        const seconds = String(now.getSeconds()).padStart(2, '0');
        const entryTime = `${hours}:${minutes}:${seconds}`;

        // Validate required fields
        if (!runData.id || !runData.username || !runData.realTime || !runData.tier || runData.wave === undefined ||
            runData.killedBy === undefined || runData.coinsEarned === undefined ||
            runData.cellsEarned === undefined || runData.diceEarned === undefined) {
            return new Response(JSON.stringify({ error: "Missing required run data fields (id, username, realTime, tier, wave, killedBy, coinsEarned, cellsEarned, diceEarned, runDate, displayTime)" }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Resolve user_id from username
        const userRecord = await env.DB.prepare("SELECT id FROM users WHERE username = ?").bind(runData.username).first();
        if (!userRecord) {
            return new Response(JSON.stringify({ error: "User not found." }), { status: 400 });
        }
        const user_id = userRecord.id;

        // Insert run using user_id
        const { success } = await env.DB.prepare(
            `INSERT INTO game_runs (
                id, user_id, realTime, tier, wave, killedBy, coinsEarned, cellsEarned, diceEarned,
                runDate, displayTime, entryTime, entryDate, notes, tags
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
            runData.id,
            user_id,
            runData.realTime,
            runData.tier,
            runData.wave,
            runData.killedBy,
            runData.coinsEarned,
            runData.cellsEarned,
            runData.diceEarned,
            runData.runDate,
            runData.displayTime,
            entryTime,
            entryDate,
            runData.notes ?? null,
            runData.tags ?? null
        ).run();

        if (!success) {
            throw new Error("Failed to insert run into database.");
        }

        // Add screenshotUrl to response if uploaded
        const responseRun = { ...runData };
        if (screenshotUrl) {
            responseRun.screenshotUrl = screenshotUrl;
        }

        return new Response(JSON.stringify({ message: "Run added successfully", run: responseRun }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
        });

    } catch (error) {
        console.error("Error adding run:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}