import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import AuthContext from '../context/AuthContext';
import { Helmet } from '@dr.pogodin/react-helmet';

export default function LoginPage() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const location = useLocation();
    const { login } = useContext(AuthContext);

    // Handle Discord login error
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        if (params.get('error') === 'discord_not_found') {
            setError('No account is linked to this Discord. Please register or link your Discord in account settings.');
            // Clean up the URL
            params.delete('error');
            navigate({
                pathname: location.pathname,
                search: params.toString()
            }, { replace: true });
        }
    }, [location, navigate]);

    const discordClientId = '1390151707278835777';
    const callbackPath = '/api/auth/discord/callback';
    const redirectUri = `${window.location.protocol}//${window.location.host}${callbackPath}`;
    const encodedRedirectUri = encodeURIComponent(redirectUri);
    const discordAuthUrl = `https://discord.com/oauth2/authorize?client_id=${discordClientId}&redirect_uri=${encodedRedirectUri}&response_type=code&scope=identify&state=login`;

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });
            const data = await res.json();
            const authToken = data.authToken;

            if (!res.ok || !authToken) {
                setError(data.error || 'Login failed');
                return;
            }

            // Call login function from context
            login(authToken);

            // Redirect or update UI
            navigate('/');
        } catch (error) {
            console.error('Login error:', error);
            setError('Network error');
        }
    };

    return (
        <div className="max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded shadow mt-10">
            <Helmet>
                <title>Login | Tower Run Tracker</title>
                <meta name="description" content="Login page for Tower Run Tracker" />
                <meta property="og:title" content="Login | Tower Run Tracker" />
            </Helmet>
            <h2 className="text-2xl font-bold mb-6 text-center dark:text-white">Login</h2>
            <form onSubmit={handleLogin} className="space-y-4">
                <div>
                    <label className="block mb-1 dark:text-gray-200">Username</label>
                    <input
                        type="text"
                        className="w-full px-3 py-2 border rounded dark:bg-gray-700 dark:text-white"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        required
                    />
                </div>
                <div>
                    <label className="block mb-1 dark:text-gray-200">Password</label>
                    <input
                        type="password"
                        className="w-full px-3 py-2 border rounded dark:bg-gray-700 dark:text-white"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />
                </div>
                {error && <div className="text-red-500 text-sm">{error}</div>}
                <button
                    type="submit"
                    className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
                >
                    Login
                </button>
            </form>
            <button
                type="button"
                className="w-full bg-indigo-600 text-white py-2 rounded mt-4 hover:bg-indigo-700 flex items-center justify-center"
                onClick={() => window.location.href = discordAuthUrl}
            >
                <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M20.317 4.369a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.211.375-.447.864-.614 1.249-1.844-.276-3.68-.276-5.515 0-.167-.385-.403-.874-.614-1.249a.077.077 0 00-.079-.037A19.736 19.736 0 003.683 4.369a.07.07 0 00-.032.027C.533 9.045-.32 13.58.099 18.057a.082.082 0 00.031.056c2.073 1.522 4.084 2.444 6.029 3.053a.077.077 0 00.084-.027c.465-.638.88-1.31 1.242-2.011a.076.076 0 00-.041-.104c-.652-.247-1.27-.545-1.872-.877a.077.077 0 01-.008-.127c.126-.094.252-.19.373-.287a.074.074 0 01.077-.01c3.927 1.793 8.18 1.793 12.061 0a.073.073 0 01.078.009c.121.097.247.193.373.287a.077.077 0 01-.007.127c-.603.332-1.221.63-1.874.877a.076.076 0 00-.04.104c.364.701.778 1.373 1.242 2.011a.076.076 0 00.084.027c1.945-.609 3.956-1.531 6.029-3.053a.077.077 0 00.031-.056c.5-5.177-.838-9.653-3.451-13.661a.061.061 0 00-.031-.027zM8.02 15.331c-1.183 0-2.156-1.085-2.156-2.419 0-1.333.955-2.418 2.156-2.418 1.21 0 2.175 1.094 2.156 2.418 0 1.334-.955 2.419-2.156 2.419zm7.974 0c-1.183 0-2.156-1.085-2.156-2.419 0-1.333.955-2.418 2.156-2.418 1.21 0 2.175 1.094 2.156 2.418 0 1.334-.946 2.419-2.156 2.419z"/>
                </svg>
                Login with Discord
            </button>
            <div className="flex justify-between mt-4 text-sm">
                <Link to="/register" className="text-blue-600 hover:underline dark:text-blue-400">
                    Don't have an account? Register
                </Link>
                <Link to="/forgot-password" className="text-blue-600 hover:underline dark:text-blue-400">
                    Forgot password?
                </Link>
            </div>
        </div>
    );
}