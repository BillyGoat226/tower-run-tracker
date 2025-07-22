import React, { useEffect, useState } from 'react';
import { TrashIcon } from '@heroicons/react/24/outline';

const COMMENTS_PER_PAGE = 10;

function RunCommentsSection({ runId, runOwner }) {
    const [comments, setComments] = useState([]);
    const [comment, setComment] = useState('');
    const [commentError, setCommentError] = useState(null);
    const [totalCount, setTotalCount] = useState(0);
    const [page, setPage] = useState(1);

    useEffect(() => {
        if (!runId) return;
        const fetchComments = async () => {
            try {
                const offset = (page - 1) * COMMENTS_PER_PAGE;
                const response = await fetch(
                    `/api/runs/${runId}/comments/get?limit=${COMMENTS_PER_PAGE}&offset=${offset}`
                );
                if (!response.ok) throw new Error("Failed to fetch comments.");
                const data = await response.json();
                setComments(data.comments);
                setTotalCount(data.totalCount);
            } catch (error) {
                setCommentError(error.message);
            }
        };
        fetchComments();
    }, [runId, page]);

    const handleCommentSubmit = async () => {
        try {
            const token = localStorage.getItem('authToken');
            if (!token) {
                setCommentError('You must be logged in to submit a comment.');
                return;
            }
            const response = await fetch(`/api/runs/${runId}/comments/post`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ comment }),
            });
            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || `HTTP error! status: ${response.status}`);
            }
            setComment('');
            setCommentError(null);
            setPage(1); // Go to first page to see new comment
            // Refresh comments
            const offset = 0;
            const data = await fetch(
                `/api/runs/${runId}/comments/get?limit=${COMMENTS_PER_PAGE}&offset=${offset}`
            ).then(r => r.json());
            setComments(data.comments);
            setTotalCount(data.totalCount);
        } catch (error) {
            setCommentError(`Failed to submit comment: ${error.message}`);
        }
    };

    const handleDeleteComment = async (commentId, commentOwner) => {
        const token = localStorage.getItem('authToken');
        const currentUser = localStorage.getItem('username');
        if (!token) {
            setCommentError('You must be logged in to delete a comment.');
            return;
        }
        if (currentUser !== commentOwner && currentUser !== runOwner) {
            setCommentError('You do not have permission to delete this comment.');
            return;
        }
        if (!window.confirm('Are you sure you want to delete this comment?')) return;
        try {
            await fetch(`/api/runs/${runId}/comments/${commentId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            // Refresh comments
            const offset = (page - 1) * COMMENTS_PER_PAGE;
            const data = await fetch(
                `/api/runs/${runId}/comments/get?limit=${COMMENTS_PER_PAGE}&offset=${offset}`
            ).then(r => r.json());
            setComments(data.comments);
            setTotalCount(data.totalCount);
        } catch (error) {
            setCommentError(`Failed to delete comment: ${error.message}`);
        }
    };

    const totalPages = Math.ceil(totalCount / COMMENTS_PER_PAGE);

    return (
        <div className="mt-8">
            <h2 className="text-2xl font-bold mb-4">Comments</h2>
            <ul className="space-y-4">
                {(comments || []).map((c) => {

                    const canDelete =
                        localStorage.getItem('username') === c.username ||
                        localStorage.getItem('userId') === String(c.user_id) ||
                        localStorage.getItem('username') === runOwner;

                    return (
                        <li key={c.id} className="flex justify-between items-center bg-gray-100 dark:bg-gray-700 p-4 rounded-lg">
                            <div>
                                <p className="text-sm text-gray-600 dark:text-gray-300">
                                    <strong>{c.username}</strong> - {new Date(c.created_at).toLocaleString()}
                                </p>
                                <p className="text-gray-800 dark:text-gray-100">{c.comment}</p>
                            </div>
                            {canDelete && (
                                <button
                                    onClick={() => handleDeleteComment(c.id, c.username)}
                                    className="text-red-500 hover:text-red-700"
                                    title="Delete Comment"
                                >
                                    <TrashIcon className="h-5 w-5" />
                                </button>
                            )}
                        </li>
                    );
                })}
            </ul>

            {/* Pagination Controls */}
            <div className="flex items-center justify-center mt-4 space-x-2">
                <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 disabled:opacity-50"
                >
                    Previous
                </button>
                <span>
                    Page {page} of {totalPages}
                </span>
                <button
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages || totalPages === 0}
                    className="px-3 py-1 rounded bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-200 disabled:opacity-50"
                >
                    Next
                </button>
            </div>

            {/* Add Comment Form */}
            <div className="mt-6">
                <label htmlFor="comment" className="block text-sm font-bold mb-2">
                    Add a Comment:
                </label>
                <textarea
                    id="comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="shadow appearance-none border rounded w-full py-2 px-3 leading-tight focus:outline-none dark:bg-gray-700 dark:border-gray-600"
                    placeholder="Write your comment here..."
                ></textarea>
                {commentError && <p className="text-red-500 mt-2">{commentError}</p>}
                <button
                    onClick={handleCommentSubmit}
                    className="mt-2 bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-full"
                >
                    Submit Comment
                </button>
            </div>
        </div>
    );
}

export default RunCommentsSection;