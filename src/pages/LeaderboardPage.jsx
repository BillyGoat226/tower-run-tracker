import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { formatLargeNumber } from '../data/runs';
import { Helmet } from '@dr.pogodin/react-helmet';

function LeaderboardPage() {
    const [allRuns, setAllRuns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedMetric, setSelectedMetric] = useState('wave');

    const topCount = 10;

    // Fetch all runs
    useEffect(() => {
        const fetchRuns = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await fetch('/api/runs', {
                    headers: { 'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH' }
                });
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const data = await response.json();
                setAllRuns(data);
            } catch (err) {
                setError(err.message);
                console.error("Failed to fetch runs for leaderboard:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchRuns();
    }, []);

    // Process leaderboard data (finding best run per unique user per tier)
    const processedLeaderboardData = useMemo(() => {
        if (allRuns.length === 0) return {};

        const runsByTier = allRuns.reduce((acc, run) => {
            const tier = run.tier || 'N/A'; // Handle runs with no tier
            if (!acc[tier]) {
                acc[tier] = [];
            }
            acc[tier].push(run);
            return acc;
        }, {});

        const leaderboardByTier = {};

        Object.keys(runsByTier).sort((a, b) => {
            const tierA = parseInt(a.replace('T', '')) || Infinity;
            const tierB = parseInt(b.replace('T', '')) || Infinity;
            return tierA - tierB;
        }).forEach(tier => {
            const bestRunPerUserInTier = new Map();

            for (const run of runsByTier[tier]) {
                if (!bestRunPerUserInTier.has(run.username) || run[selectedMetric] > bestRunPerUserInTier.get(run.username)[selectedMetric]) {
                    bestRunPerUserInTier.set(run.username, run);
                }
            }

            const runsForLeaderboard = Array.from(bestRunPerUserInTier.values());

            const sortedRuns = runsForLeaderboard.sort((a, b) => {
                if (selectedMetric === 'wave') return b.wave - a.wave;
                if (selectedMetric === 'coinsEarned') return b.coinsEarned - a.coinsEarned;
                if (selectedMetric === 'cellsEarned') return b.cellsEarned - a.cellsEarned;
                if (selectedMetric === 'diceEarned') return b.diceEarned - a.diceEarned;
                return 0;
            });

            leaderboardByTier[tier] = sortedRuns.slice(0, topCount);
        });

        return leaderboardByTier;
    }, [allRuns, selectedMetric, topCount]);


    const getMetricDisplayName = (metricKey) => {
        switch (metricKey) {
            case 'wave': return 'Wave Reached';
            case 'coinsEarned': return 'Coins Earned';
            case 'cellsEarned': return 'Cells Earned';
            case 'diceEarned': return 'Dice Earned';
            default: return '';
        }
    };

    const getFormattedMetricValue = (metricKey, value) => {
        if (metricKey === 'wave' || metricKey === 'cellsEarned' || metricKey === 'diceEarned') {
            return value.toFixed(0);
        }
        if (metricKey === 'coinsEarned') {
            return formatLargeNumber(value);
        }
        return value;
    };

    if (loading) {
        return <p className="text-center text-xl text-gray-600 dark:text-gray-400 mt-12">Loading leaderboard...</p>;
    }

    if (error) {
        return <p className="text-center text-xl text-red-600 dark:text-red-400 mt-12">Error: {error}</p>;
    }

    return (
        <div className="container mx-auto p-4 py-8">
            <Helmet>
                <title>Leaderboard | Tower Run Tracker</title>
                <meta name="description" content="Leaderboard page to show the top performers for each Tier on Tower Run Tracker" />
                <meta property="og:title" content="Leaderboard | Tower Run Tracker" />
            </Helmet>
            <h1 className="text-4xl font-extrabold mb-8 text-center text-gray-900 dark:text-white">Leaderboards</h1>
            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700">
                {/* Metric Selection Dropdown */}
                <div className="mb-6 flex justify-center items-center gap-4">
                    <label htmlFor="metricSelect" className="text-lg font-semibold text-gray-700 dark:text-gray-300">Sort by:</label>
                    <select
                        id="metricSelect"
                        value={selectedMetric}
                        onChange={(e) => setSelectedMetric(e.target.value)}
                        className="p-2 border border-gray-300 rounded-lg dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                        <option value="wave">Wave Reached</option>
                        <option value="coinsEarned">Coins Earned</option>
                        <option value="cellsEarned">Cells Earned</option>
                        <option value="diceEarned">Dice Earned</option>
                    </select>
                </div>

                {Object.keys(processedLeaderboardData).length === 0 ? (
                    <p className="text-center text-xl text-gray-600 dark:text-gray-400 mt-12">No runs found to display leaderboards.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-8">
                        {Object.keys(processedLeaderboardData).map(tier => (
                            <div key={tier} className="bg-gray-50 dark:bg-gray-700 p-6 rounded-lg shadow-md">
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4 text-center">
                                    Tier {tier}
                                </h3>
                                {processedLeaderboardData[tier].length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-600">
                                            <thead className="bg-gray-100 dark:bg-gray-600">
                                                <tr>
                                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-900 dark:text-gray-300 uppercase tracking-wider">Rank</th>
                                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-900 dark:text-gray-300 uppercase tracking-wider">User</th>
                                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-900 dark:text-gray-300 uppercase tracking-wider">Time</th>
                                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-900 dark:text-gray-300 uppercase tracking-wider">Wave</th>
                                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-900 dark:text-gray-300 uppercase tracking-wider">Coins</th>
                                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-900 dark:text-gray-300 uppercase tracking-wider">Cells</th>
                                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-900 dark:text-gray-300 uppercase tracking-wider">Dice</th>
                                                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-900 dark:text-gray-300 uppercase tracking-wider">{getMetricDisplayName(selectedMetric)}</th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
                                                {processedLeaderboardData[tier].map((run, index) => (
                                                    <tr key={run.id} className={index % 2 === 0 ? 'bg-gray-50 dark:bg-gray-700' : 'bg-white dark:bg-gray-800'}>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">{index + 1}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                                                            <Link to={`/runs/user/${run.username}`} className="text-blue-600 dark:text-blue-400 hover:underline">{run.username}</Link>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{run.displayTime || 'N/A'}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{run.wave.toFixed(0)}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{formatLargeNumber(run.coinsEarned)}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{run.cellsEarned.toFixed(0)}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">{run.diceEarned.toFixed(0)}</td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600 dark:text-blue-400">
                                                            {getFormattedMetricValue(selectedMetric, run[selectedMetric])}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-center text-gray-600 dark:text-gray-400">No runs for this tier yet.</p>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default LeaderboardPage;