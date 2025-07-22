import React, { useState } from "react";
import { getPasswordStrength, validateEmail, validatePassword } from "../utils/validation";
import { Link, useNavigate } from "react-router-dom";
import { Helmet } from '@dr.pogodin/react-helmet';

export default function RegistrationPage() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);
    const [validation, setValidation] = useState({ email: true, password: true, confirm: true });
    const [passwordStrength, setPasswordStrength] = useState({ label: '', color: '' });

    const navigate = useNavigate();

    const handlePasswordChange = (e) => {
        const value = e.target.value;
        setPassword(value);
        setPasswordStrength(getPasswordStrength(value));
        setValidation(v => ({ ...v, password: !validatePassword(value) }));
    };

    const handleEmailChange = (e) => {
        const value = e.target.value;
        setEmail(value);
        setValidation(v => ({ ...v, email: validateEmail(value) }));
    };

    const handleConfirmPasswordChange = (e) => {
        const value = e.target.value;
        setConfirmPassword(value);
        setValidation(v => ({ ...v, confirm: password === value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        // Validate fields
        if (!username || !email || !password || !confirmPassword) {
            setError("Please fill in all fields.");
            return;
        }
        if (!validateEmail(email)) {
            setValidation(v => ({ ...v, email: false }));
            setError("Please enter a valid email address.");
            return;
        }
        if (validatePassword(password)) {
            setValidation(v => ({ ...v, password: false }));
            setError(validatePassword(password));
            return;
        }
        if (password !== confirmPassword) {
            setValidation(v => ({ ...v, confirm: false }));
            setError("Passwords do not match.");
            return;
        }
        const strength = getPasswordStrength(password);
        if (strength.label !== "Strong") {
            setValidation(v => ({ ...v, password: false }));
            setError("Password must be at least 8 characters and include upper, lower, number, and special character.");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, email, password }),
            });
            const data = await res.json();
            if (res.ok) {
                setSuccess("Registration successful! You can now log in.");
                setUsername("");
                setEmail("");
                setPassword("");
                setConfirmPassword("");
                setPasswordStrength({ label: '', color: '' });
                setTimeout(() => navigate("/login"), 1500);
            } else {
                setError(data.error || "Registration failed.");
            }
        } catch {
            setError("Network error. Please try again.");
        }
        setLoading(false);
    };

    return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <Helmet>
                <title>Register | Tower Run Tracker</title>
                <meta name="description" content="Registration page for creating an account on Tower Run Tracker" />
                <meta property="og:title" content="Register | Tower Run Tracker" />
            </Helmet>
            <form
                onSubmit={handleSubmit}
                className="bg-white dark:bg-gray-800 shadow-md rounded-lg p-8 w-full max-w-md"
            >
                <h2 className="text-2xl font-bold mb-6 text-center">Register</h2>
                {error && (
                    <div className="mb-4 text-red-600 text-center">{error}</div>
                )}
                {success && (
                    <div className="mb-4 text-green-600 text-center">{success}</div>
                )}
                <div className="mb-4">
                    <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="username">
                        Username
                    </label>
                    <input
                        id="username"
                        type="text"
                        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-white"
                        placeholder="Enter username"
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        required
                        autoComplete="username"
                    />
                </div>
                <div className="mb-4">
                    <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="email">
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        className={`w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-white ${
                            !validation.email && email ? "border-red-500" : "border-gray-300 dark:border-gray-700"
                        }`}
                        placeholder="Enter email"
                        value={email}
                        onChange={handleEmailChange}
                        required
                        autoComplete="email"
                    />
                    {!validation.email && email && (
                        <div className="text-red-500 text-xs mt-1">Please enter a valid email address.</div>
                    )}
                </div>
                <div className="mb-4">
                    <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="password">
                        Password
                    </label>
                    <input
                        id="password"
                        type="password"
                        className={`w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-white ${
                            !validation.password && password ? "border-red-500" : "border-gray-300 dark:border-gray-700"
                        }`}
                        placeholder="Enter password"
                        value={password}
                        onChange={handlePasswordChange}
                        required
                        autoComplete="new-password"
                    />
                    {password && (
                        <div className="flex items-center mt-1">
                            <div className={`h-2 w-20 rounded ${passwordStrength.color} mr-2`} />
                            <span className={`text-xs ${passwordStrength.color.replace('bg-', 'text-')}`}>
                                {passwordStrength.label}
                            </span>
                        </div>
                    )}
                    {!validation.password && password && (
                        <div className="text-red-500 text-xs mt-1">
                            Password must be at least 8 characters and include upper, lower, number, and special character.
                        </div>
                    )}
                </div>
                <div className="mb-6">
                    <label className="block text-gray-700 dark:text-gray-200 mb-2" htmlFor="confirm-password">
                        Confirm Password
                    </label>
                    <input
                        id="confirm-password"
                        type="password"
                        className={`w-full px-4 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:text-white ${
                            !validation.confirm && confirmPassword ? "border-red-500" : "border-gray-300 dark:border-gray-700"
                        }`}
                        placeholder="Confirm password"
                        value={confirmPassword}
                        onChange={handleConfirmPasswordChange}
                        required
                        autoComplete="new-password"
                    />
                    {!validation.confirm && confirmPassword && (
                        <div className="text-red-500 text-xs mt-1">
                            Passwords do not match.
                        </div>
                    )}
                </div>
                <button
                    type="submit"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded transition-colors duration-200 disabled:opacity-60"
                    disabled={loading}
                >
                    {loading ? "Registering..." : "Register"}
                </button>
                <div className="mt-4 text-center text-sm text-gray-600 dark:text-gray-300">
                    Already have an account?{" "}
                    <Link to="/login" className="text-blue-600 hover:underline">
                        Log in
                    </Link>
                </div>
            </form>
        </div>
    );
}