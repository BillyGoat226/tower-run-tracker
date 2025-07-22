import React from 'react';

const SORT_OPTIONS = [
    { value: 'entryDateDesc', label: 'Entry Date (Newest)' },
    { value: 'entryDateAsc', label: 'Entry Date (Oldest)' },
    { value: 'waveDesc', label: 'Waves (High to Low)' },
    { value: 'waveAsc', label: 'Waves (Low to High)' },
    { value: 'coinsEarnedDesc', label: 'Coins (High to Low)' },
    { value: 'coinsEarnedAsc', label: 'Coins (Low to High)' },
    { value: 'realTimeDesc', label: 'Real Time (Longest)' },
    { value: 'realTimeAsc', label: 'Real Time (Shortest)' },
    { value: 'coinsPerHourDesc', label: 'Coins/Hour (High to Low)' },
    { value: 'coinsPerHourAsc', label: 'Coins/Hour (Low to High)' },
    { value: 'cellsPerHourDesc', label: 'Cells/Hour (High to Low)' },
    { value: 'cellsPerHourAsc', label: 'Cells/Hour (Low to High)' },
    { value: 'dicePerHourDesc', label: 'Dice/Hour (High to Low)' },
    { value: 'dicePerHourAsc', label: 'Dice/Hour (Low to High)' },
    { value: 'usernameAsc', label: 'Username (A-Z)' },
    { value: 'usernameDesc', label: 'Username (Z-A)' },
];

function SortBySelect({ value, onChange, className = '', excludeUsernameOptions = false }) {
    const options = excludeUsernameOptions
        ? SORT_OPTIONS.filter(opt => !opt.value.startsWith('username'))
        : SORT_OPTIONS;

    return (
        <select
            className={`p-3 border border-gray-300 rounded-lg w-full md:w-1/4 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent ${className}`}
            value={value}
            onChange={onChange}
        >
            {options.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
        </select>
    );
}

export default SortBySelect;