import React, { useState } from 'react';

function SendFriendRequestButton({ toUsername, disabled, onRequestSent }) {
    const [status, setStatus] = useState('');
    const authToken = localStorage.getItem('authToken');

    const sendRequest = async () => {
        setStatus('pending');
        const res = await fetch('/api/friends/request', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ to_username: toUsername })
        });
        const data = await res.json();
        if (res.ok) {
            setStatus('sent');
            if (onRequestSent) onRequestSent();
        } else {
            setStatus(data.error || 'error');
        }
    };

    if (status === 'sent') {
        return (
            <span className="inline-flex items-center text-green-600 font-semibold">
                <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Request Sent!
            </span>
        );
    }
    if (status === 'pending') return <span className="text-gray-500">Sending...</span>;
    if (status && status !== 'sent' && status !== 'pending') return <span className="text-red-600">{status}</span>;

    return (
        <button
            className="btn btn-primary"
            onClick={sendRequest}
            disabled={disabled}
        >
            Send Friend Request
        </button>
    );
}

export default SendFriendRequestButton;