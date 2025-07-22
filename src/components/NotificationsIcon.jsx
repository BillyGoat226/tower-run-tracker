import React, { useState, useEffect, useContext, useRef } from 'react';
import AuthContext from '../context/AuthContext';
import Modal from './Modal';
import FriendRequestsPanel from './FriendRequestsPanel';

export default function NotificationsIcon() {
    const { authToken } = useContext(AuthContext);
    const [notifications, setNotifications] = useState([]);
    const [open, setOpen] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        if (authToken) {
            fetch('/api/notifications', {
                headers: { 'Authorization': `Bearer ${authToken}` }
            })
                .then(res => res.json())
                .then(data => setNotifications(data || []));
        }
    }, [authToken, open, modalOpen]);

    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setOpen(false);
            }
        }
        if (open) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [open]);

    const unreadCount = notifications.filter(n => !n.read).length;

    const handleMarkAsRead = async (id) => {
        await fetch('/api/notifications', {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ notification_id: id })
        });
        fetch('/api/notifications', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        })
            .then(res => res.json())
            .then(data => setNotifications(data || []));
    };

    const handleDelete = async (id) => {
        await fetch('/api/notifications', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ notification_id: id })
        });
        fetch('/api/notifications', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        })
            .then(res => res.json())
            .then(data => setNotifications(data || []));
    };

    const handleNotificationClick = (n) => {
        if (n.type === 'friend_request') {
            setOpen(false);
            setModalOpen(true);
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                className="relative p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700"
                onClick={() => setOpen(!open)}
                aria-label="Notifications"
            >
                <svg className="w-6 h-6 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white bg-red-600 rounded-full">
                        {unreadCount}
                    </span>
                )}
            </button>
            {open && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded shadow-lg z-50">
                    <div className="p-4 border-b dark:border-gray-700 font-semibold">Notifications</div>
                    <ul className="max-h-64 overflow-y-auto">
                        {notifications.length === 0 ? (
                            <li className="p-4 text-gray-500">No notifications</li>
                        ) : (
                            notifications.map(n => (
                                <li
                                    key={n.id}
                                    className={`p-4 border-b dark:border-gray-700 ${!n.read ? 'bg-gray-100 dark:bg-gray-900' : ''} cursor-pointer`}
                                    onClick={() => handleNotificationClick(n)}
                                >
                                    <span>{n.message}</span>
                                    <span className="block text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</span>
                                    {!n.read && (
                                        <button
                                            className="ml-2 text-blue-600 text-xs underline"
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                await handleMarkAsRead(n.id);
                                            }}
                                        >
                                            Mark as read
                                        </button>
                                    )}
                                    <button
                                        className="ml-2 text-red-600 text-xs underline"
                                        onClick={async (e) => {
                                            e.stopPropagation();
                                            await handleDelete(n.id);
                                        }}
                                    >
                                        Delete
                                    </button>
                                </li>
                            ))
                        )}
                    </ul>
                </div>
            )}
            <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Friend Requests">
                <FriendRequestsPanel />
            </Modal>
        </div>
    );
}