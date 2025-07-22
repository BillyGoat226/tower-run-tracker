// GET /api/runs/:id/comments?limit=10&offset=0
export async function onRequestGet({ env, params, request }) {
    const { id } = params;
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit'), 10) || 10;
    const offset = parseInt(url.searchParams.get('offset'), 10) || 0;

    // Get total count for pagination
    const countResult = await env.DB.prepare(
        "SELECT COUNT(*) as count FROM run_comments WHERE run_id = ?"
    ).bind(id).first();
    const totalCount = countResult?.count || 0;

    // Get paginated comments (add rc.user_id)
    const comments = await env.DB.prepare(
        `SELECT rc.id, rc.user_id, rc.comment, rc.created_at, u.username
         FROM run_comments rc
         JOIN users u ON rc.user_id = u.id
         WHERE rc.run_id = ?
         ORDER BY rc.created_at ASC
         LIMIT ? OFFSET ?`
    ).bind(id, limit, offset).all();

    return new Response(JSON.stringify({
        comments: comments.results || [],
        totalCount
    }), { status: 200 });
}