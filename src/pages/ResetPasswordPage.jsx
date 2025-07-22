import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { validatePassword, getPasswordStrength } from "../utils/validation";
import { Helmet } from '@dr.pogodin/react-helmet';

export default function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");
    const [newPassword, setNewPassword] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [passwordError, setPasswordError] = useState("");
    const [passwordStrength, setPasswordStrength] = useState({ label: '', color: '' });

    const handlePasswordChange = (e) => {
        const value = e.target.value;
        setNewPassword(value);
        setPasswordError(validatePassword(value));
        setPasswordStrength(getPasswordStrength(value));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        setPasswordError(validatePassword(newPassword));
        setPasswordStrength(getPasswordStrength(newPassword));
        if (validatePassword(newPassword)) return;
        setLoading(true);
        try {
            const res = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ token, newPassword }),
            });
            const data = await res.json();
            if (res.ok) {
                setMessage("Password reset successful. You can now log in.");
                setNewPassword("");
                setPasswordStrength({ label: '', color: '' });
            } else {
                setError(data.error || "Reset failed.");
            }
        } catch {
            setError("Network error. Please try again.");
        }
        setLoading(false);
    };

    if (!token) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-8 w-full max-w-md">
                    <h2 className="text-2xl font-bold mb-4 text-center">Invalid or Missing Token</h2>
                    <p className="text-gray-600 dark:text-gray-300 mb-4 text-center">
                        The password reset link is invalid or has expired.
                    </p>
                    <div className="text-center">
                        <Link to="/forgot-password" className="text-blue-600 hover:underline">
                            Request a new reset link
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <Helmet>
                <title>Reset Password | Tower Run Tracker</title>
                <meta name="description" content="Reset Password page for users to update their password from a Forgot Your Password Email on Tower Run Tracker" />
                <meta property="og:title" content="Reset Password Page | Tower Run Tracker" />
            </Helmet>
            <form
                onSubmit={handleSubmit}
                className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-8 w-full max-w-md"
            >
                <h2 className="text-2xl font-bold mb-6 text-center">Reset Password</h2>
                <div className="mb-4">
                    <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="new-password">
                        New Password
                    </label>
                    <input
                        id="new-password"
                        type="password"
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-white"
                        placeholder="Enter new password"
                        value={newPassword}
                        minLength={8}
                        onChange={handlePasswordChange}
                        required
                        autoComplete="new-password"
                    />
                    {passwordError && (
                        <div className="mt-2 text-red-600 text-sm">{passwordError}</div>
                    )}
                    {passwordStrength.label && (
                        <div className={`mt-2 text-sm font-semibold ${passwordStrength.color} text-white rounded px-2 py-1 inline-block`}>
                            {passwordStrength.label} Password
                        </div>
                    )}
                </div>
                <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors duration-200 disabled:opacity-60"
                    disabled={loading || !!passwordError}
                >
                    {loading ? "Resetting..." : "Reset Password"}
                </button>
                {message && (
                    <div className="mt-4 text-green-600 text-center">{message}</div>
                )}
                {error && (
                    <div className="mt-4 text-red-600 text-center">{error}</div>
                )}
            </form>
        </div>
    );
}