// functions/api/cf-usage.js

export async function onRequestGet({ env }) {
    console.log("ENV BINDINGS:", Object.keys(env));

    const apiToken = "_7ZJI6s_YwbBqWLGHv_aXPlNT-D8udhdaux8IACY";
    const accountId = "ac02b46883e81b0eab89e906559dca2f";

    if (!apiToken || !accountId) {
        return new Response(JSON.stringify({ error: "Cloudflare API credentials not set." }), { status: 500 });
    }

    // Example GraphQL query: total requests and bytes for the last 24 hours
    const query = `
      query {
        viewer {
          accounts(filter: { accountTag: "${accountId}" }) {
            httpRequests1dGroups(limit: 1, filter: { date_gt: "${getYesterday()}" }) {
              sum {
                requests
                bytes
              }
            }
          }
        }
      }
    `;

    const resp = await fetch("https://api.cloudflare.com/client/v4/graphql", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiToken}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ query })
    });

    const data = await resp.json();

    if (!resp.ok || data.errors) {
        return new Response(JSON.stringify({ error: data.errors || data }), { status: 500 });
    }

    // Extract relevant data for your widget
    const stats = data.data.viewer.accounts[0].httpRequests1dGroups[0].sum;

    // --- D1 Database Stats ---
    let d1Stats = {};
    try {
        // Total runs
        const totalRuns = await env.DB.prepare("SELECT COUNT(*) as count FROM game_runs").first();
        // Most recent run
        const lastRun = await env.DB.prepare("SELECT * FROM game_runs ORDER BY entryDate DESC, entryTime DESC LIMIT 1").first();
        // Total tables
        const totalTables = await env.DB.prepare("SELECT COUNT(*) as count FROM sqlite_master WHERE type='table'").first();
        // Page count and size for DB size estimate
        const pageCount = await env.DB.prepare("PRAGMA page_count;").first();
        const pageSize = await env.DB.prepare("PRAGMA page_size;").first();
        const dbBytes = (pageCount?.page_count ?? 0) * (pageSize?.page_size ?? 0);

        d1Stats = {
            totalRuns: totalRuns?.count ?? 0,
            lastRun,
            totalTables: totalTables?.count ?? 0,
            dbBytes,
            dbMB: (dbBytes / (1024 * 1024)).toFixed(2),
            limits: {
                maxDatabaseSizeMB: 500,
                maxDatabaseSizeBytes: 524288000,
                maxRowsPerTable: 1_000_000,
                maxTables: 250,
            }
        };
    } catch (e) {
        d1Stats = {
            error: e.message,
            note: "D1 is not accessible in local dev or your binding/database is not initialized."
        };
    }

    // --- R2 Storage Stats ---
    let r2Stats = {};
    try {
        const bucket = env.SCREENSHOT_BUCKET;
        if (!bucket || typeof bucket.list !== "function") {
            throw new Error("R2 is not supported in local dev or binding is missing.");
        }
        let totalObjects = 0;
        let totalBytes = 0;
        for await (const obj of bucket.list()) {
            totalObjects++;
            totalBytes += obj.size || 0;
        }
        r2Stats = {
            totalObjects,
            totalBytes,
            totalMB: (totalBytes / (1024 * 1024)).toFixed(2),
        };
    } catch (e) {
        r2Stats = {
            error: e.message,
            note: "R2 is not accessible in local dev. Test in preview or production."
        };
    }

    return new Response(
        JSON.stringify({ d1: d1Stats, r2: r2Stats, cfStats: stats }),
        { headers: { "Content-Type": "application/json" } }
    );
}

// Helper to get yesterday's date in YYYY-MM-DD format
function getYesterday() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
}