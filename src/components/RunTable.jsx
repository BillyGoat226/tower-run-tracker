import React, { useMemo } from 'react';
import { formatLargeNumber, timeToHours } from '../data/runs';
import { encodeRunId } from '../utils/idObfuscation';

const columns = [
    { key: 'username', label: 'User' },
    { key: 'tier', label: 'Tier' },
    { key: 'wave', label: 'Wave' },
    { key: 'realTime', label: 'Time' },
    { key: 'coinsEarned', label: 'Coins' },
    { key: 'cellsEarned', label: 'Cells' },
    { key: 'diceEarned', label: 'Dice' },
    { key: 'coinsPerHour', label: 'Coins/Hour' },
    { key: 'cellsPerHour', label: 'Cells/Hour' },
    { key: 'dicePerHour', label: 'Dice/Hour' },
    { key: 'killedBy', label: 'Killed By' }
];

function RunTable({ runs, sortBy, sortDir, onSort }) {
    // Prepare runs with per-hour values and obfuscatedId
    const runsWithDerived = useMemo(() => {
        return runs.map(run => {
            const hours = timeToHours(run.realTime);
            return {
                ...run,
                coinsPerHour: hours > 0 ? run.coinsEarned / hours : 0,
                cellsPerHour: hours > 0 ? run.cellsEarned / hours : 0,
                dicePerHour: hours > 0 ? run.diceEarned / hours : 0,
                obfuscatedId: encodeRunId(run.id),
            };
        });
    }, [runs]);

    if (!runs || runs.length === 0) {
        return <p className="text-center text-xl text-gray-600 dark:text-gray-400">No runs to display.</p>;
    }

    return (
        <div className="overflow-x-auto rounded-lg shadow-md bg-white dark:bg-gray-800">
            <table className="min-w-full">
                <thead>
                    <tr>
                        {columns.map(col => (
                            <th key={col.key} className="px-4 py-2 text-left select-none">
                                <button
                                    className="cursor-pointer bg-transparent border-none p-0 text-left"
                                    onClick={() => onSort(col.key)}
                                >
                                    {col.label}
                                    {sortBy === col.key && (
                                        <span className="ml-1">{sortDir === 'asc' ? '▲' : '▼'}</span>
                                    )}
                                </button>
                            </th>
                        ))}
                        <th className="px-4 py-2"></th>
                    </tr>
                </thead>
                <tbody>
                    {runsWithDerived.map(run => (
                        <tr key={run.id} className="border-t border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-900">
                            <td className="px-4 py-2 text-blue-600 dark:text-blue-400 text-left">
                                <a href={`/runs/user/${run.username}`} className="hover:underline">{run.username}</a>
                            </td>
                            <td className="px-4 py-2 text-left">{run.tier}</td>
                            <td className="px-4 py-2 text-left">{run.wave}</td>
                            <td className="px-4 py-2 text-left">{run.realTime}</td>
                            <td className="px-4 py-2 text-left">{formatLargeNumber(run.coinsEarned)}</td>
                            <td className="px-4 py-2 text-left">{formatLargeNumber(run.cellsEarned)}</td>
                            <td className="px-4 py-2 text-left">{formatLargeNumber(run.diceEarned)}</td>
                            <td className="px-4 py-2 text-left">{formatLargeNumber(run.coinsPerHour)}</td>
                            <td className="px-4 py-2 text-left">{formatLargeNumber(run.cellsPerHour)}</td>
                            <td className="px-4 py-2 text-left">{formatLargeNumber(run.dicePerHour)}</td>
                            <td className="px-4 py-2 text-left">{run.killedBy}</td>
                            <td className="px-4 py-2">
                                <a href={`/runs/${run.obfuscatedId}`} className="text-blue-600 dark:text-blue-400 hover:underline">Details</a>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default RunTable;