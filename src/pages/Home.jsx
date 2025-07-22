import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { formatLargeNumber, formatUtcToLocal, filterRunsByPeriod, getPerHourValues, getAvgCoinsPerDay, parseTimeToSeconds } from '../data/runs';
import UserProfileIcon from '../components/UserProfileIcon';
import { encodeRunId } from '../utils/idObfuscation';
import { Helmet } from '@dr.pogodin/react-helmet';

function Home() {
    const [usersDisplayData, setUsersDisplayData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchRunsAndCalculateStats = async () => {
            try {
                setLoading(true);
                setError(null);
                // Always include the custom header
                const response = await fetch('/api/runs', {
                    headers: {
                        'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
                    }
                });
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const runs = await response.json();

                if (runs.length > 0) {
                    const userMap = new Map();
                    const latestUniqueUsernames = [];

                    for (const run of runs) {
                        if (latestUniqueUsernames.length < 5 && !userMap.has(run.username)) {
                            latestUniqueUsernames.push(run.username);
                        }
                        if (latestUniqueUsernames.includes(run.username)) {
                            if (!userMap.has(run.username)) {
                                userMap.set(run.username, {
                                    latestRun: run,
                                    totalCoins: 0,
                                    totalWaves: 0,
                                    runCount: 0,
                                    runs: [],
                                    totalSeconds: 0,
                                    uniqueDays: new Set(),
                                });
                            }
                            const userStats = userMap.get(run.username);
                            userStats.runs.push(run);
                            userStats.totalCoins += run.coinsEarned;
                            userStats.totalWaves += run.wave;
                            userStats.runCount++;
                            userStats.totalSeconds += parseTimeToSeconds(run.realTime);
                            if (run.entryDate) {
                                userStats.uniqueDays.add(run.entryDate);
                            }
                        }
                    }

                    // Fetch avatar URLs for each user
                    const displayData = [];
                    for (const username of latestUniqueUsernames) {
                        const stats = userMap.get(username);
                        if (stats) {
                            // Fetch avatar_url from user profile
                            let avatarUrl = null;
                            try {
                                const profileRes = await fetch(`/api/user/${username}`, {
                                    headers: {
                                        'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
                                    }
                                });
                                if (profileRes.ok) {
                                    const profile = await profileRes.json();
                                    avatarUrl = profile.avatar_url || null;
                                }
                            } catch {
                                avatarUrl = null;
                            }

                            // Filter runs to last 7 days using runDate
                            const runsLast7Days = filterRunsByPeriod(stats.runs, '7d');
                            let coinsPerHourSum = 0;
                            let validRunsCount = 0;
                            let totalWaves = 0;

                            runsLast7Days.forEach(run => {
                                const { coinsPerHour } = getPerHourValues(run);
                                if (coinsPerHour > 0) {
                                    coinsPerHourSum += coinsPerHour;
                                    validRunsCount++;
                                }
                                totalWaves += run.wave;
                            });

                            const avgCoinsPerHour = validRunsCount > 0 ? coinsPerHourSum / validRunsCount : 0;
                            const avgWave = runsLast7Days.length > 0 ? totalWaves / runsLast7Days.length : 0;
                            const totalRuns = runsLast7Days.length;
                            const avgCoinsPerDay = getAvgCoinsPerDay(runsLast7Days);

                            displayData.push({
                                username: username,
                                avatarUrl,
                                overallStats: {
                                    avgCoinsPerHour,
                                    avgWave,
                                    totalRuns,
                                    avgCoinsPerDay,
                                },
                                latestRun: stats.latestRun,
                            });
                        }
                    }
                    setUsersDisplayData(displayData);

                } else {
                    setUsersDisplayData([]);
                }
            } catch (err) {
                setError(err.message);
                console.error("Failed to fetch homepage data:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchRunsAndCalculateStats();
    }, []);

    if (loading) {
        return <p className="text-center text-xl text-gray-600 dark:text-gray-400 mt-12">Loading homepage data...</p>;
    }

    if (error) {
        return <p className="text-center text-xl text-red-600 dark:text-red-400 mt-12">Error: {error}</p>;
    }

    return (
        <div className="min-h-[calc(100vh-180px)] flex flex-col items-center justify-center text-center p-8">
            <Helmet>
                <title>Home | Tower Run Tracker</title>
                <meta name="description" content="Home page for Tower Run Tracker" />
                <meta property="og:title" content="Home | Tower Run Tracker" />
            </Helmet>
            <h1 className="text-5xl font-extrabold text-blue-700 dark:text-blue-400 mb-8 animate-fade-in">
                Welcome to Tower Run Tracker!
            </h1>
            <p className="text-xl text-gray-700 dark:text-gray-300 mb-10 max-w-2xl">
                Track your game runs, analyze performance, and refine your strategies.
            </p>

            {usersDisplayData.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-6xl mb-12">
                    {usersDisplayData.map(userData => (
                        <div key={userData.username} className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 flex flex-col items-center">
                            <Link to={`/profile/${userData.username}`} className="mb-4 block focus:outline-none focus:ring-2 focus:ring-blue-400 rounded-full">
                                {userData.avatarUrl ? (
                                    <img
                                        src={userData.avatarUrl}
                                        alt={`${userData.username} avatar`}
                                        className="w-20 h-20 rounded-full border-4 border-blue-400 dark:border-blue-600 shadow"
                                    />
                                ) : (
                                    <UserProfileIcon className="mx-auto" />
                                )}
                            </Link>
                            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                                <Link to={`/runs/user/${userData.username}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                                    {userData.username}'s Stats
                                </Link>
                            </h2>
                            <h3 className="text-xl font-semibold mb-2 text-gray-800 dark:text-gray-200">Overall (Last 7 Days)</h3>
                            <p className="text-lg text-gray-700 dark:text-gray-300 mb-1">
                                Total Runs: <span className="font-semibold">{userData.overallStats.totalRuns}</span>
                            </p>
                            <p className="text-lg text-gray-700 dark:text-gray-300 mb-1">
                                Avg. Coins/Day: <span className="font-semibold">
                                    {formatLargeNumber(userData.overallStats.avgCoinsPerDay)}
                                </span>
                            </p>
                            <p className="text-lg text-gray-700 dark:text-gray-300 mb-1">
                                Avg. Coins/Hour: <span className="font-semibold">
                                    {formatLargeNumber(userData.overallStats.avgCoinsPerHour)}
                                </span>
                            </p>
                            <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">Avg. Wave: <span className="font-semibold">{userData.overallStats.avgWave.toFixed(0)}</span></p>
                            {userData.latestRun && (
                                <>
                                    <h3 className="text-xl font-semibold mb-2 text-gray-800 dark:text-gray-200">Latest Run Details</h3>
                                    <p className="text-lg text-gray-700 dark:text-gray-300 mb-1">Wave: <span className="font-semibold">{userData.latestRun.wave}</span></p>
                                    <p className="text-lg text-gray-700 dark:text-gray-300 mb-1">Tier: <span className="font-semibold">{userData.latestRun.tier}</span></p>
                                    <p className="text-lg text-gray-700 dark:text-gray-300 mb-4">Recorded: <span className="font-semibold">{formatUtcToLocal(userData.latestRun.entryDate, userData.latestRun.entryTime)}</span></p>
                                    <Link
                                        to={`/runs/${encodeRunId(userData.latestRun.id)}`}
                                        className="inline-block bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-full transition-colors duration-200 text-sm"
                                    >
                                        View Run Details
                                    </Link>
                                </>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 w-full max-w-md mx-auto mb-12">
                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">No Runs Yet!</h2>
                </div>
            )}

            <Link to="/add-run" className="bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-8 rounded-full text-xl shadow-lg hover:shadow-xl transition-all duration-300">
                Add New Run
            </Link>
        </div>
    );
}

export default Home;