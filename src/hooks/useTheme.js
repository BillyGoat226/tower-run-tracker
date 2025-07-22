// src/hooks/useTheme.js
import { useState, useEffect } from 'react';

function useTheme() {
    const [theme, setTheme] = useState(() => {
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) {
            return savedTheme;
        }
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    });

    const isDarkMode = theme === 'dark'; // Derive isDarkMode here

    useEffect(() => {
        const root = window.document.documentElement;
        if (isDarkMode) { // Use derived isDarkMode
            root.classList.add('dark');
            document.body.classList.add('dark');
        } else {
            root.classList.remove('dark');
            document.body.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme, isDarkMode]); // Dependency on theme and isDarkMode

    const toggleTheme = () => {
        setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
    };

    return [theme, toggleTheme, isDarkMode]; // Export isDarkMode
}

export default useTheme;