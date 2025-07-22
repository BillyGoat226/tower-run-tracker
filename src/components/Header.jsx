import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useTheme from '../hooks/useTheme';
import { SunIcon, MoonIcon, ChartBarIcon, TrophyIcon, UserCircleIcon, Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/useAuth';
import NotificationsIcon from './NotificationsIcon';

function Header() {
    const [, toggleTheme, isDarkMode] = useTheme();
    const { isAuthenticated, logout, user, isLoading } = useAuth();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();

    // Close dropdown on outside click
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setDropdownOpen(false);
            }
        }
        if (dropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [dropdownOpen]);

    // Close mobile menu on navigation
    useEffect(() => {
        if (mobileMenuOpen) {
            const closeMenu = () => setMobileMenuOpen(false);
            window.addEventListener('resize', closeMenu);
            return () => window.removeEventListener('resize', closeMenu);
        }
    }, [mobileMenuOpen]);

    const handleLogout = () => {
        logout();
        setDropdownOpen(false);
        setMobileMenuOpen(false);
        navigate('/');
    };

    // Navigation links for reuse
    const navLinks = (
        <>
            <li>
                <Link to="/statistics" className="flex items-center py-2 px-4 text-lg hover:text-blue-200 dark:hover:text-gray-300 transition-colors duration-200">
                    <ChartBarIcon className="h-6 w-6 mr-1" /> Statistics
                </Link>
            </li>
            <li>
                <Link to="/leaderboard" className="flex items-center py-2 px-4 text-lg hover:text-blue-200 dark:hover:text-gray-300 transition-colors duration-200">
                    <TrophyIcon className="h-6 w-6 mr-1" /> Leaderboard
                </Link>
            </li>
            <li>
                <button
                    onClick={toggleTheme}
                    className="p-2 rounded-full hover:bg-white hover:bg-opacity-20 transition-all duration-200"
                    aria-label="Toggle theme"
                >
                    {isDarkMode ? (
                        <SunIcon className="h-6 w-6 text-yellow-300" />
                    ) : (
                        <MoonIcon className="h-6 w-6 text-gray-200" />
                    )}
                </button>
            </li>
        </>
    );

    const renderAuthControls = () => {
        if (isLoading) {
            return <div className="h-8 w-20 rounded bg-gray-500 animate-pulse"></div>; // Placeholder
        }

        if (!isAuthenticated) {
            return (
                <button
                    onClick={() => navigate('/login')}
                    className="ml-2 px-4 py-2 bg-blue-600 rounded hover:bg-blue-700 transition"
                >
                    Login
                </button>
            );
        }

        return (
            <div className="relative" ref={dropdownRef}>
                <button
                    className="flex items-center focus:outline-none"
                    onClick={() => setDropdownOpen((open) => !open)}
                    aria-label="User menu"
                >
                    <UserCircleIcon className="h-8 w-8 text-blue-200" />
                    <span className="ml-2">{user?.username}</span>
                </button>
                {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-40 bg-white text-gray-900 rounded shadow-lg z-50">
                        <Link
                            to={`/add-run`}
                            className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                            onClick={() => setDropdownOpen(false)}
                        >
                            Add Run
                        </Link>
                        <Link
                            to={`/account-settings`}
                            className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                            onClick={() => setDropdownOpen(false)}
                        >
                            Account Settings
                        </Link>
                        <Link
                            to={`/profile/${user?.username}`}
                            className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                            onClick={() => setDropdownOpen(false)}
                        >
                            My Profile
                        </Link>
                        <Link
                            to={`/runs/user/${user?.username}`}
                            className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                            onClick={() => setDropdownOpen(false)}
                        >
                            My Runs
                        </Link>
                        <button
                            className="block w-full text-left px-4 py-2 hover:bg-gray-100"
                            onClick={handleLogout}
                        >
                            Logout
                        </button>
                    </div>
                )}
            </div>
        );
    };

    return (
        <header className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-4 shadow-lg dark:from-ui-bg-dark dark:to-ui-bg-darker">
            <nav className="container mx-auto flex justify-between items-center">
                <Link to="/" className="text-3xl font-extrabold flex items-center gap-2">
                    <img src="/favicon.ico" alt="Tower Run Tracker Icon" className="h-8 w-8 mr-1" />
                    Tower Runs
                </Link>
                {/* Desktop Nav */}
                <ul className="hidden md:flex items-center space-x-6">
                    {navLinks}
                    <li>
                        <NotificationsIcon />
                    </li>
                    <li>
                        {renderAuthControls()}
                    </li>
                </ul>
                {/* Mobile Hamburger */}
                <button
                    className="md:hidden p-2 rounded focus:outline-none"
                    onClick={() => setMobileMenuOpen((open) => !open)}
                    aria-label="Open menu"
                >
                    {mobileMenuOpen ? (
                        <XMarkIcon className="h-8 w-8 text-white" />
                    ) : (
                        <Bars3Icon className="h-8 w-8 text-white" />
                    )}
                </button>
                {/* Mobile Menu */}
                {mobileMenuOpen && (
                    <div className="fixed inset-0 z-50 bg-black bg-opacity-60 flex flex-col md:hidden">
                        <div className="bg-gradient-to-r from-primary-600 to-primary-700 p-4 flex flex-col h-full">
                            <div className="flex justify-between items-center mb-6">
                                <Link to="/" className="text-2xl font-extrabold flex items-center gap-2" onClick={() => setMobileMenuOpen(false)}>
                                    <img src="/favicon.ico" alt="Tower Run Tracker Icon" className="h-8 w-8 mr-1" />
                                    Tower Runs
                                </Link>
                                <button
                                    className="p-2 rounded focus:outline-none"
                                    onClick={() => setMobileMenuOpen(false)}
                                    aria-label="Close menu"
                                >
                                    <XMarkIcon className="h-8 w-8 text-white" />
                                </button>
                            </div>
                            <ul className="flex flex-col space-y-2 flex-1">
                                {React.Children.map(navLinks.props.children, (child) =>
                                    React.cloneElement(child, {
                                        onClick: () => setMobileMenuOpen(false),
                                    })
                                )}
                                <li>
                                    {!isAuthenticated ? (
                                        <button
                                            onClick={() => navigate('/login')}
                                            className="block w-full px-4 py-2 bg-blue-600 rounded hover:bg-blue-700 transition text-center"
                                        >
                                            Login
                                        </button>
                                    ) : (
                                        <button
                                            className="flex items-center w-full px-4 py-2 text-left hover:bg-blue-700 rounded transition"
                                            onClick={handleLogout}
                                        >
                                            <UserCircleIcon className="h-8 w-8 text-blue-200 mr-2" />
                                            Logout
                                        </button>
                                    )}
                                </li>
                            </ul>
                        </div>
                    </div>
                )}
            </nav>
        </header>
    );
}

export default Header;