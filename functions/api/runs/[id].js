// functions/api/runs/[id].js

import { jwtVerify } from 'jose';

// Base64 decode for obfuscated run IDs (UUIDs)
function decodeRunId(encoded) {
    try {
        return atob(encoded);
    } catch {
        return null;
    }
}

async function verifyJwtToken(token, secret) {
    try {
        const secretKey = new TextEncoder().encode(secret);
        const { payload } = await jwtVerify(token, secretKey);
        return payload;
    } catch (error) {
        console.error("JWT verification failed:", error);
        return null;
    }
}

// GET /api/runs/:id - Fetch a single run by obfuscated ID
export async function onRequestGet({ env, params, request }) {
    const requestedWith = request.headers.get('X-Requested-With');
    if (requestedWith !== 'import.meta.env.VITE_REQUESTED_WITH') {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    try {
        const { id: obfuscatedId } = params;
        const id = decodeRunId(obfuscatedId);

        if (!id) {
            return new Response(JSON.stringify({ error: "Run ID is missing or invalid." }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Join with users to include username in response
        const run = await env.DB.prepare(
            `SELECT game_runs.*, users.username
             FROM game_runs
             JOIN users ON game_runs.user_id = users.id
             WHERE game_runs.id = ?`
        ).bind(id).first();

        if (!run) {
            return new Response(JSON.stringify({ error: "Run not found." }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        return new Response(JSON.stringify(run), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    } catch (error) {
        console.error("Error fetching single run:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}

// PUT /api/runs/:id - Update an existing run by obfuscated ID
export async function onRequestPut({ request, env, params }) {
    const { id: obfuscatedId } = params;
    const id = decodeRunId(obfuscatedId);

    // --- Require JWT authentication ---
    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;
    if (!user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    // --- Check run ownership using user_id ---
    const runToEdit = await env.DB.prepare(`
        SELECT game_runs.user_id
        FROM game_runs
        WHERE game_runs.id = ?
    `).bind(id).first();

    if (!runToEdit) {
        return new Response(JSON.stringify({ error: "Run not found." }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
        });
    }
    if (user.userId !== runToEdit.user_id && user.id !== runToEdit.user_id) {
        // Support both user.userId and user.id for JWT payload compatibility
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
            status: 403,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    try {
        if (!id) {
            return new Response(JSON.stringify({ error: "Run ID is missing or invalid." }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const runData = await request.json();

        // Basic validation
        if (!runData.realTime || !runData.tier || runData.wave === undefined ||
            !runData.killedBy || runData.coinsEarned === undefined || runData.cellsEarned === undefined ||
            runData.diceEarned === undefined || !runData.runDate) {
            return new Response(JSON.stringify({ error: "Missing required run data fields." }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // Update using user_id, not username
        const { success } = await env.DB.prepare(
            `UPDATE game_runs
             SET realTime = ?, tier = ?, wave = ?, killedBy = ?,
                 coinsEarned = ?, cellsEarned = ?, diceEarned = ?, runDate = ?,
                 notes = ?, tags = ?
             WHERE id = ?`
        ).bind(
            runData.realTime,
            runData.tier,
            parseInt(runData.wave, 10),
            runData.killedBy,
            parseFloat(runData.coinsEarned),
            parseInt(runData.cellsEarned, 10),
            parseInt(runData.diceEarned, 10),
            runData.runDate,
            runData.notes ?? null,
            runData.tags ?? null,
            id
        ).run();

        if (!success) {
            throw new Error("Failed to update run in the database.");
        }

        return new Response(JSON.stringify({ message: "Run updated successfully", run: runData }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });

    } catch (error) {
        console.error("Error updating run:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}

// DELETE /api/runs/:id - Delete a run by obfuscated ID
export async function onRequestDelete({ request, env, params }) {
    const { id: obfuscatedId } = params;
    const id = decodeRunId(obfuscatedId);

    const authHeader = request.headers.get('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const user = token ? await verifyJwtToken(token, env.JWT_SECRET) : null;
    if (!user) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' }
        });
    }

    try {
        // Ownership check using user_id
        const runToEdit = await env.DB.prepare(`
            SELECT game_runs.user_id
            FROM game_runs
            WHERE game_runs.id = ?
        `).bind(id).first();

        if (!runToEdit) {
            return new Response(JSON.stringify({ error: "Run not found." }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        if (user.userId !== runToEdit.user_id && user.id !== runToEdit.user_id) {
            return new Response(JSON.stringify({ error: 'Forbidden' }), {
                status: 403,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        try {
            if (!id) {
                return new Response(JSON.stringify({ error: "Run ID is missing or invalid." }), {
                    status: 400,
                    headers: { 'Content-Type': 'application/json' },
                });
            }

            // Delete the run from the database
            const { success } = await env.DB.prepare(
                "DELETE FROM game_runs WHERE id = ?"
            ).bind(id).run();

            if (!success) {
                throw new Error("Failed to delete run from the database.");
            }

            // Delete the screenshot from R2 (if it exists), with error handling
            let screenshotDeleteWarning = null;
            if (env.SCREENSHOT_BUCKET) {
                const screenshotKey = `${id}.png`;
                try {
                    await env.SCREENSHOT_BUCKET.delete(screenshotKey);
                } catch (screenshotError) {
                    screenshotDeleteWarning = `Screenshot deletion failed: ${screenshotError.message || screenshotError}`;
                    console.error(screenshotDeleteWarning);
                }
            }

            const responseBody = { message: "Run deleted successfully." };
            if (screenshotDeleteWarning) {
                responseBody.screenshotWarning = screenshotDeleteWarning;
            }

            return new Response(JSON.stringify(responseBody), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });

        } catch (error) {
            console.error("Error deleting run:", error);
            return new Response(JSON.stringify({ error: error.message }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' },
            });
        }
    } catch (error) {
        console.error("Invalid Token:", error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}