import React, { useState, useEffect } from 'react';
import { getPasswordStrength, validateEmail } from '../utils/validation';
import { Helmet } from '@dr.pogodin/react-helmet';

export default function AccountSettingsPage() {
    const [email, setEmail] = useState('');
    const [avatarUrl, setAvatarUrl] = useState('');
    const [currentEmail, setCurrentEmail] = useState('');
    const [currentAvatar, setCurrentAvatar] = useState('');
    const [isPublic, setIsPublic] = useState(true);
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [avatarPreview, setAvatarPreview] = useState('');
    const [alert, setAlert] = useState({ type: '', message: '', visible: false });
    const [loadingProfile, setLoadingProfile] = useState(false);
    const [loadingPassword, setLoadingPassword] = useState(false);
    const [validation, setValidation] = useState({ email: true, password: true });
    const [discordLinked, setDiscordLinked] = useState(false);
    const [discordUsername, setDiscordUsername] = useState('');
    const [discordAvatar, setDiscordAvatar] = useState('');
    const [username, setUsername] = useState('');
    const [currentUsername, setCurrentUsername] = useState('');

    // Fetch current profile info on mount
    useEffect(() => {
        async function fetchProfile() {
            setLoadingProfile(true);
            setAlert({ type: '', message: '', visible: false });
            try {
                const token = localStorage.getItem('authToken');
                const res = await fetch('/api/auth/me', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) {
                    setCurrentEmail(data.email || '');
                    setCurrentAvatar(data.avatar_url || '');
                    setEmail(data.email || '');
                    setAvatarUrl(data.avatar_url || '');
                    setAvatarPreview(data.avatar_url || '');
                    setIsPublic(data.is_public !== undefined ? !!data.is_public : true);
                    setDiscordLinked(!!data.discord_id);
                    setDiscordUsername(data.discord_username || '');
                    setDiscordAvatar(data.discord_avatar || '');
                    setUsername(data.username || '');
                    setCurrentUsername(data.username || '');
                } else {
                    setAlert({ type: 'error', message: data.error || 'Failed to load profile', visible: true });
                }
            } catch {
                setAlert({ type: 'error', message: 'Failed to load profile', visible: true });
            } finally {
                setLoadingProfile(false);
            }
        }
        fetchProfile();
    }, []);

    // Update avatar preview as user types
    useEffect(() => {
        setAvatarPreview(avatarUrl);
    }, [avatarUrl]);

    // Password strength
    const passwordStrength = getPasswordStrength(newPassword);

    // Dismiss alert
    const dismissAlert = () => setAlert({ ...alert, visible: false });

    // Profile update handler with validation
    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        // Validate email
        if (!email || !validateEmail(email)) {
            setValidation(v => ({ ...v, email: false }));
            setAlert({ type: 'error', message: 'Please enter a valid email address.', visible: true });
            return;
        }
        setValidation(v => ({ ...v, email: true }));
        setLoadingProfile(true);
        setAlert({ type: '', message: '', visible: false });
        try {
            const res = await fetch('/api/auth/update-profile', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify({ email, avatar_url: avatarUrl, is_public: isPublic, username }),
            });
            const data = await res.json();
            if (res.ok) {
                setAlert({ type: 'success', message: data.message, visible: true });
                setCurrentEmail(email);
                setCurrentAvatar(avatarUrl);
                setCurrentUsername(username);
            } else {
                setAlert({ type: 'error', message: data.error || 'Failed to update profile', visible: true });
            }
        } catch {
            setAlert({ type: 'error', message: 'Network error. Failed to update profile.', visible: true });
        }
        setLoadingProfile(false);
    };

    // Password change handler with validation
    const handlePasswordChange = async (e) => {
        e.preventDefault();
        // Validate fields
        if (!oldPassword || !newPassword) {
            setAlert({ type: 'error', message: 'Please fill in all password fields.', visible: true });
            return;
        }
        // Password complexity: min 8 chars, upper, lower, number, special
        const strong = getPasswordStrength(newPassword);
        if (strong.label !== 'Strong') {
            setValidation(v => ({ ...v, password: false }));
            setAlert({ type: 'error', message: 'Password must be at least 8 characters and include upper, lower, number, and special character.', visible: true });
            return;
        }
        setValidation(v => ({ ...v, password: true }));
        setLoadingPassword(true);
        setAlert({ type: '', message: '', visible: false });
        try {
            const res = await fetch('/api/auth/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`
                },
                body: JSON.stringify({ oldPassword, newPassword }),
            });
            const data = await res.json();
            if (res.ok) {
                setAlert({ type: 'success', message: data.message, visible: true });
                setOldPassword('');
                setNewPassword('');
            } else {
                setAlert({ type: 'error', message: data.error || 'Failed to change password', visible: true });
            }
        } catch {
            setAlert({ type: 'error', message: 'Network error. Failed to change password.', visible: true });
        } finally {
            setLoadingPassword(false);
        }
    };

    const discordClientId = '1390151707278835777';
    const callbackPath = '/api/auth/discord/callback';
    const redirectUri = `${window.location.protocol}//${window.location.host}${callbackPath}`;
    const encodedRedirectUri = encodeURIComponent(redirectUri);
    const jwt = localStorage.getItem('authToken') || '';
    const discordLinkUrl = `https://discord.com/oauth2/authorize?client_id=${discordClientId}&redirect_uri=${encodedRedirectUri}&response_type=code&scope=identify&state=link-jwt-${encodeURIComponent(jwt)}`;

    // Unlink Discord handler
    const handleUnlinkDiscord = async () => {
        setAlert({ type: '', message: '', visible: false });
        try {
            const res = await fetch('/api/auth/discord/unlink', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('authToken')}`,
                    'Content-Type': 'application/json'
                }
            });
            const data = await res.json();
            if (res.ok) {
                setAlert({ type: 'success', message: data.message, visible: true });
                setDiscordLinked(false);
                setDiscordUsername('');
                setDiscordAvatar('');
            } else {
                setAlert({ type: 'error', message: data.error || 'Failed to unlink Discord', visible: true });
            }
        } catch {
            setAlert({ type: 'error', message: 'Network error. Failed to unlink Discord.', visible: true });
        }
    };

    return (
        <div className="max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded shadow mt-10">
            <Helmet>
                <title>Account Settings | Tower Run Tracker</title>
                <meta name="description" content="Account Settings page for users to update their username, avatar, email, or change password on Tower Run Tracker" />
                <meta property="og:title" content="Account Settings Page | Tower Run Tracker" />
            </Helmet>
            <h2 className="text-2xl font-bold mb-6 text-center dark:text-white">Account Settings</h2>
            {alert.visible && (
                <div
                    className={`flex items-center justify-between px-4 py-3 mb-4 rounded ${
                        alert.type === 'success'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                    }`}
                    role="alert"
                >
                    <span>{alert.message}</span>
                    <button
                        onClick={dismissAlert}
                        className="ml-4 text-xl font-bold focus:outline-none"
                        aria-label="Dismiss"
                        type="button"
                    >
                        ×
                    </button>
                </div>
            )}
            <div className="flex flex-col items-center mb-8">
                {currentAvatar ? (
                    <img
                        src={currentAvatar}
                        alt="Current Avatar"
                        className="w-20 h-20 rounded-full border mb-2 object-cover"
                        onError={e => { e.target.style.display = 'none'; }}
                    />
                ) : (
                    <div className="w-20 h-20 rounded-full bg-gray-300 dark:bg-gray-700 flex items-center justify-center mb-2">
                        <span className="text-gray-500 dark:text-gray-400 text-3xl">?</span>
                    </div>
                )}
                <div className="text-gray-700 dark:text-gray-300 text-sm">
                    {currentEmail ? <>Current email: <span className="font-mono">{currentEmail}</span></> : 'No email on file'}
                </div>
                {/* Discord status and button */}
                <div className="mt-3 flex flex-col items-center">
                    {discordLinked ? (
                        <>
                            <div className="flex items-center mb-2">
                                <span className="text-indigo-600 font-semibold">Linked as {discordUsername}</span>
                            </div>
                            <button
                                type="button"
                                className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition flex items-center"
                                onClick={handleUnlinkDiscord}
                            >
                                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                Unlink Discord Account
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 transition flex items-center"
                            onClick={() => window.open(discordLinkUrl, "_blank")}
                        >
                            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M20.317 4.369a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.211.375-.447.864-.614 1.249-1.844-.276-3.68-.276-5.515 0-.167-.385-.403-.874-.614-1.249a.077.077 0 00-.079-.037A19.736 19.736 0 003.683 4.369a.07.07 0 00-.032.027C.533 9.045-.32 13.58.099 18.057a.082.082 0 00.031.056c2.073 1.522 4.084 2.444 6.029 3.053a.077.077 0 00.084-.027c.465-.638.88-1.31 1.242-2.011a.076.076 0 00-.041-.104c-.652-.247-1.27-.545-1.872-.877a.077.077 0 01-.008-.127c.126-.094.252-.19.373-.287a.074.074 0 01.077-.01c3.927 1.793 8.18 1.793 12.061 0a.073.073 0 01.078.009c.121.097.247.193.373.287a.077.077 0 01-.007.127c-.603.332-1.221.63-1.874.877a.076.076 0 00-.04.104c.364.701.778 1.373 1.242 2.011a.076.076 0 00.084.027c1.945-.609 3.956-1.531 6.029-3.053a.077.077 0 00.031-.056c.5-5.177-.838-9.653-3.451-13.661a.061.061 0 00-.031-.027zM8.02 15.331c-1.183 0-2.156-1.085-2.156-2.419 0-1.333.955-2.418 2.156-2.418 1.21 0 2.175 1.094 2.156 2.418 0 1.334-.955 2.419-2.156 2.419zm7.974 0c-1.183 0-2.156-1.085-2.156-2.419 0-1.333.955-2.418 2.156-2.418 1.21 0 2.175 1.094 2.156 2.418 0 1.334-.946 2.419-2.156 2.419z"/>
                            </svg>
                            Link Discord Account
                        </button>
                    )}
                </div>
            </div>
            <form onSubmit={handleProfileUpdate} className="space-y-4 mb-8">
                <div>
                    <label className="block mb-1 dark:text-gray-200">Username</label>
                    <input
                        type="text"
                        className="w-full px-3 py-2 border rounded dark:bg-gray-700 dark:text-white"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        placeholder="Enter new username"
                        required
                    />
                </div>
                <div>
                    <label className="block mb-1 dark:text-gray-200">Email</label>
                    <input
                        type="email"
                        className={`w-full px-3 py-2 border rounded dark:bg-gray-700 dark:text-white ${
                            !validation.email ? 'border-red-500' : ''
                        }`}
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="Enter new email"
                        required
                    />
                    {!validation.email && (
                        <div className="text-red-500 text-xs mt-1">Please enter a valid email address.</div>
                    )}
                </div>
                <div>
                    <label className="block mb-1 dark:text-gray-200">Avatar URL</label>
                    <input
                        type="text"
                        className="w-full px-3 py-2 border rounded dark:bg-gray-700 dark:text-white"
                        value={avatarUrl}
                        onChange={e => setAvatarUrl(e.target.value)}
                        placeholder="Enter avatar image URL"
                    />
                    {avatarPreview && (
                        <div className="flex justify-center mt-2">
                            <img
                                src={avatarPreview}
                                alt="Avatar Preview"
                                className="w-12 h-12 rounded-full border object-cover"
                                onError={e => { e.target.style.display = 'none'; }}
                            />
                        </div>
                    )}
                </div>
                <div>
                    <label className="block mb-1 dark:text-gray-200">Profile Visibility</label>
                    <div className="flex items-center gap-4">
                        <label className="flex items-center">
                            <input
                                type="radio"
                                name="profile-visibility"
                                value="public"
                                checked={isPublic}
                                onChange={() => setIsPublic(true)}
                                className="mr-2"
                            />
                            <span className="text-gray-700 dark:text-gray-300">Public</span>
                        </label>
                        <label className="flex items-center">
                            <input
                                type="radio"
                                name="profile-visibility"
                                value="private"
                                checked={!isPublic}
                                onChange={() => setIsPublic(false)}
                                className="mr-2"
                            />
                            <span className="text-gray-700 dark:text-gray-300">Private</span>
                        </label>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                        {isPublic
                            ? "Your profile is visible to other users."
                            : "Your profile is hidden from other users."}
                    </div>
                </div>
                <button
                    type="submit"
                    className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition flex items-center justify-center"
                    disabled={loadingProfile}
                >
                    {loadingProfile && (
                        <svg className="animate-spin h-5 w-5 mr-2 text-white" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                    )}
                    Update Profile
                </button>
            </form>
            <form onSubmit={handlePasswordChange} className="space-y-4">
                <div>
                    <label className="block mb-1 dark:text-gray-200">Old Password</label>
                    <input
                        type="password"
                        className="w-full px-3 py-2 border rounded dark:bg-gray-700 dark:text-white"
                        value={oldPassword}
                        onChange={e => setOldPassword(e.target.value)}
                        placeholder="Enter current password"
                        required
                    />
                </div>
                <div>
                    <label className="block mb-1 dark:text-gray-200">New Password</label>
                    <input
                        type="password"
                        className={`w-full px-3 py-2 border rounded dark:bg-gray-700 dark:text-white ${
                            !validation.password && newPassword ? 'border-red-500' : ''
                        }`}
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        required
                    />
                    {newPassword && (
                        <div className="flex items-center mt-1">
                            <div className={`h-2 w-20 rounded ${passwordStrength.color} mr-2`} />
                            <span className={`text-xs ${passwordStrength.color.replace('bg-', 'text-')}`}>
                                {passwordStrength.label}
                            </span>
                        </div>
                    )}
                    {!validation.password && newPassword && (
                        <div className="text-red-500 text-xs mt-1">
                            Password must be at least 8 characters and include upper, lower, number, and special character.
                        </div>
                    )}
                </div>
                <button
                    type="submit"
                    className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition flex items-center justify-center"
                    disabled={loadingPassword}
                >
                    {loadingPassword && (
                        <svg className="animate-spin h-5 w-5 mr-2 text-white" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                    )}
                    Change Password
                </button>
            </form>
        </div>
    );
}