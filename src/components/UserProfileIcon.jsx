import React from 'react';

function UserProfileIcon({
    className = '',
    size = 20, // container size in rem
    iconSize = 12, // icon size in rem
    borderColor = 'border-blue-400 dark:border-blue-600',
    bgColor = 'bg-gray-200 dark:bg-gray-700',
    iconColor = 'text-gray-500 dark:text-gray-300',
}) {
    return (
        <span
            className={`w-${size} h-${size} mb-4 flex items-center justify-center rounded-full ${borderColor} ${bgColor} shadow ${className}`}
            style={{ minWidth: `${size * 0.25}rem`, minHeight: `${size * 0.25}rem` }}
        >
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 40 40"
                fill="none"
                className={`w-${iconSize} h-${iconSize} ${iconColor}`}
            >
                <circle cx="20" cy="20" r="20" fill="currentColor" opacity="0.1" />
                <circle cx="20" cy="16" r="7" fill="currentColor" />
                <path
                    d="M7 33c0-5.523 6.268-10 13-10s13 4.477 13 10"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.5"
                />
            </svg>
        </span>
    );
}

export default UserProfileIcon;