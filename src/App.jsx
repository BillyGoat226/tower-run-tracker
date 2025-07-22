import React, { useEffect, useContext } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import AllRunsPage from './pages/AllRunsPage';
import SingleRunPage from './pages/SingleRunPage';
import UserRunsPage from './pages/UserRunsPage';
import RunStatisticsPage from './pages/RunStatisticsPage';
import LeaderboardPage from './pages/LeaderboardPage';
import LoginPage from './pages/LoginPage';
import RegistrationPage from './pages/RegistrationPage';
import UserProfilePage from './pages/UserProfilePage';
import CloudflareUsagePage from './pages/CloudflareUsagePage';
import AccountSettingsPage from './pages/AccountSettingsPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import AddRunPage from './pages/AddRunPage';
import { AuthProvider } from './context/AuthContext';
import AuthContext from './context/AuthContext';

function AppContent() {
    const location = useLocation();
    const navigate = useNavigate();
    const { login } = useContext(AuthContext);

    // Handle authToken in URL after Discord login
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const authToken = params.get('authToken');
        if (authToken) {
            localStorage.setItem('authToken', authToken);
            if (login) login(authToken);
            params.delete('authToken');
            navigate({
                pathname: location.pathname,
                search: params.toString()
            }, { replace: true });
        }
    }, [location, login, navigate]);

    return (
        <div className="flex flex-col min-h-screen bg-gray-100 dark:bg-gray-900 transition-colors duration-300">
            <Header />
            <main className="flex-grow">
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/runs" element={<AllRunsPage />} />
                    <Route path="/runs/:id" element={<SingleRunPage />} />
                    <Route path="/runs/user/:username" element={<UserRunsPage />} />
                    <Route path="/statistics" element={<RunStatisticsPage />} />
                    <Route path="/leaderboard" element={<LeaderboardPage />} />
                    <Route path="/add-run" element={<AddRunPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegistrationPage />} />
                    <Route path="/cloudflare-usage" element={<CloudflareUsagePage />} />
                    <Route path="/profile/:username" element={<UserProfilePage />} />
                    <Route path="/account-settings" element={<AccountSettingsPage />} />
                    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                    <Route path="*" element={<h1 className="text-center text-3xl mt-20 dark:text-white">404 - Page Not Found</h1>} />
                </Routes>
            </main>
            <Footer />
        </div>
    );
}

function App() {
    return (
        <AuthProvider>
            <AppContent />
        </AuthProvider>
    );
}

export default App;