// functions/api/screenshot/[id].js

// This Pages Function fetches and streams the image directly from R2.
// It assumes SCREENSHOT_BUCKET is bound to your R2 bucket in Cloudflare Pages settings.

export async function onRequestGet({ env, params }) {
    try {
        const { id } = params; // The run ID from the URL parameter
        const objectKey = `${id}.png`; // Assuming the image filename is ID.png

        const bucket = env.SCREENSHOT_BUCKET;

        if (!bucket) {
            console.error("R2 binding 'SCREENSHOT_BUCKET' not found in environment variables.");
            return new Response(JSON.stringify({ error: "R2 bucket not configured." }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // --- NEW: Directly fetch the object from R2 ---
        const object = await bucket.get(objectKey);

        if (!object) {
            return new Response(JSON.stringify({ error: `Screenshot for ID ${id} not found in R2.` }), {
                status: 404,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        // --- Stream the image content directly through the Worker ---
        // Set appropriate content headers from the R2 object's metadata
        const headers = new Headers();
        object.writeHttpMetadata(headers); // Copy standard HTTP metadata (Content-Type, Content-Length etc.)

        // Ensure Content-Type is definitely set, fallback to image/png
        headers.set('Content-Type', object.httpMetadata?.contentType || 'image/png');

        return new Response(object.body, { // Stream the object's body
            headers: headers,
            status: 200,
        });

    } catch (error) {
        console.error("Error fetching or streaming screenshot from R2:", error);
        return new Response(JSON.stringify({ error: error.message || "Internal server error during image retrieval." }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}