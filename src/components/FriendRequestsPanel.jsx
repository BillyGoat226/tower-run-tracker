import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/useAuth';
import { Link } from 'react-router-dom';

const FriendRequestsPanel = () => {
    const { user, authToken } = useAuth();
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchRequests = useCallback(async () => {
        if (!user) return;
        setLoading(true);
        try {
            const response = await fetch('/api/friends/requests', {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            const data = await response.json();
            if (response.ok) {
                // Filter for requests pending this user's response
                const pendingRequests = data.filter(req =>
                    req.receiver_id === user.userId && req.status === 'pending'
                );
                setRequests(pendingRequests);
            }
        } catch (error) {
            console.error("Failed to fetch friend requests:", error);
        } finally {
            setLoading(false);
        }
    }, [user, authToken]);

    useEffect(() => {
        fetchRequests();
    }, [fetchRequests]);

    const handleResponse = async (requestId, action) => {
        await fetch('/api/friends/respond', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ request_id: requestId, action })
        });
        fetchRequests(); // Refresh the list
    };

    if (loading) {
        return <div>Loading friend requests...</div>;
    }

    return (
        <div className="p-4 border rounded-lg bg-white dark:bg-gray-800">
            <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">Friend Requests</h3>
            {requests.length === 0 ? (
                <p className="text-gray-500 dark:text-gray-400">No pending friend requests.</p>
            ) : (
                <ul className="space-y-3">
                    {requests.map(req => (
                        <li key={req.id} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-700 rounded-md">
                            <Link to={`/profile/${req.sender_username}`} className="font-medium text-primary hover:underline">
                                {req.sender_username}
                            </Link>
                            <div className="space-x-2">
                                <button
                                    onClick={() => handleResponse(req.id, 'accepted')}
                                    className="px-3 py-1 text-sm text-white bg-green-500 rounded hover:bg-green-600"
                                >
                                    Accept
                                </button>
                                <button
                                    onClick={() => handleResponse(req.id, 'declined')}
                                    className="px-3 py-1 text-sm text-white bg-red-500 rounded hover:bg-red-600"
                                >
                                    Decline
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default FriendRequestsPanel;