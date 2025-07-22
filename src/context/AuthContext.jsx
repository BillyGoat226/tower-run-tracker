import React, { createContext, useState, useEffect } from 'react';
import { jwtDecode } from 'jwt-decode';

const AuthContext = createContext(null);

/**
 * Checks if a JWT token is expired.
 * @param {string} token The JWT token.
 * @returns {boolean} True if the token is expired, false otherwise.
 */
const isTokenExpired = (token) => {
    if (!token) return true;
    try {
        const { exp } = jwtDecode(token);
        return Date.now() >= exp * 1000;
    } catch (error) {
        console.error('Invalid token format:', error);
        return true;
    }
};

export const AuthProvider = ({ children }) => {
    const [authToken, setAuthToken] = useState(null);
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // On mount, check for token in localStorage and set state
    useEffect(() => {
        const token = localStorage.getItem('authToken');
        if (token && !isTokenExpired(token)) {
            setAuthToken(token);
            try {
                setUser(jwtDecode(token));
            } catch (error) {
                console.error('Failed to decode token:', error);
                setUser(null);
            }
        } else {
            localStorage.removeItem('authToken');
            setAuthToken(null);
            setUser(null);
        }
        setIsLoading(false);
    }, []);

    // Login: store token, set state
    const login = (token) => {
        if (token && !isTokenExpired(token)) {
            localStorage.setItem('authToken', token);
            setAuthToken(token);
            try {
                setUser(jwtDecode(token));
            } catch (error) {
                setUser(null);
            }
        }
    };

    // Logout: clear token and state
    const logout = () => {
        localStorage.removeItem('authToken');
        setAuthToken(null);
        setUser(null);
    };

    const authContextValue = {
        authToken,
        user,
        login,
        logout,
        isAuthenticated: !!authToken && !isTokenExpired(authToken),
        isLoading,
    };

    return (
        <AuthContext.Provider value={authContextValue}>
            {!isLoading && children}
        </AuthContext.Provider>
    );
};

export default AuthContext;