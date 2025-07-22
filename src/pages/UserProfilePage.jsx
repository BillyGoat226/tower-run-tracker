import React, { useEffect, useState, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import PeriodSelect from '../components/PeriodSelect';
import LineGraph from '../components/LineGraph';
import Modal from '../components/Modal';
import { formatLargeNumber, filterRunsByPeriod, percentChange, calcStats, getLineGraphData } from '../data/runs';
import AuthContext from '../context/AuthContext';
import { Helmet } from '@dr.pogodin/react-helmet';

// Helper to get previous period string for API
function getPreviousPeriod(period) {
    if (period === '7d') return { period: '30d', offset: 7 };
    if (period === '30d') return { period: '60d', offset: 30 };
    if (period === '90d') return { period: '180d', offset: 90 };
    // fallback
    return { period: '30d', offset: 7 };
}

const StatCard = ({ label, value, percent, percentLabel = "", color = "text-blue-600" }) => (
    <div className="flex flex-col items-center justify-center bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6 min-w-[160px]">
        <span className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</span>
        <span className={`text-2xl font-bold ${color}`}>{value}</span>
        {percent !== undefined && percent !== null && (
            <span className={`mt-1 text-xs font-semibold ${percent >= 0 ? "text-green-600" : "text-red-500"}`}>
                {percent >= 0 ? "+" : ""}{percent.toFixed(1)}%
            </span>
        )}
        {percentLabel && (
            <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">{percentLabel}</span>
        )}
    </div>
);

const PERIOD_OPTIONS = [
    { label: 'Last 7 Days', value: '7d' },
    { label: 'Last 30 Days', value: '30d' },
    { label: 'Last 90 Days', value: '90d' }
];

const UserProfilePage = () => {
    const { username } = useParams();
    const { authToken, user } = useContext(AuthContext);
    const [runs, setRuns] = useState([]);
    const [prevRuns, setPrevRuns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [period, setPeriod] = useState('7d');
    const [selectedTier, setSelectedTier] = useState('All');
    const [profile, setProfile] = useState(null);
    const [form, setForm] = useState({ avatar_url: '', bio: '', is_public: true });
    const [editModalOpen, setEditModalOpen] = useState(false);

    const uniqueTiers = React.useMemo(() => {
        const tiers = new Set(runs.map(r => r.tier).filter(Boolean));
        return ['All', ...Array.from(tiers).sort()];
    }, [runs]);

    // Fetch user profile info
    useEffect(() => {
        const fetchProfileAndRuns = async () => {
            setLoading(true);
            setError(null);
            try {
                // Fetch Profile
                const profileRes = await fetch(`/api/users/${username}`, {
                    headers: {
                        ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {}),
                        'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
                    }
                });
                if (!profileRes.ok) {
                    const errorData = await profileRes.json();
                    throw new Error(errorData.error || `Profile not found.`);
                }
                const profileData = await profileRes.json();
                setProfile(profileData);
                setForm({
                    avatar_url: profileData.avatar_url || '',
                    bio: profileData.bio || '',
                    is_public: !!profileData.is_public
                });

                // Fetch Runs
                const runsRes = await fetch(`/api/runs/user/${username}?period=${period}`, {
                    headers: { 'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH' }
                });
                const runsData = await runsRes.json();
                setRuns(runsData || []);

                // Fetch Previous Runs
                const prev = getPreviousPeriod(period);
                const prevRunsRes = await fetch(`/api/runs/user/${username}?period=${prev.period}`, {
                    headers: { 'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH' }
                });
                const allPrev = await prevRunsRes.json();
                const now = new Date();
                const prevStart = new Date(now);
                prevStart.setDate(now.getDate() - prev.offset * 2);
                const prevEnd = new Date(now);
                prevEnd.setDate(now.getDate() - prev.offset);
                const prevPeriodRuns = (allPrev || []).filter(run => {
                    const d = new Date(run.runDate);
                    return d >= prevStart && d < prevEnd;
                });
                setPrevRuns(prevPeriodRuns);

            } catch (e) {
                setError(e.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProfileAndRuns();
    }, [username, period, authToken]);

    const filteredRuns = filterRunsByPeriod(
        selectedTier === 'All' ? runs : runs.filter(r => r.tier === selectedTier),
        period
    );
    const stats = calcStats(filteredRuns);
    const filteredPrevRuns = filterRunsByPeriod(
        selectedTier === 'All' ? prevRuns : prevRuns.filter(r => r.tier === selectedTier),
        getPreviousPeriod(period).period
    );

    const prevStats = calcStats(filteredPrevRuns);
    const lineData = getLineGraphData(filteredRuns);

    // Profile edit/save handlers
    const handleSave = async () => {
        await fetch(`/api/users/${username}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`,
                'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
            },
            body: JSON.stringify(form)
        });
        setEditModalOpen(false); // Close modal after save
        window.location.reload();
    };

    if (loading) {
        return <div className="text-center p-8">Loading...</div>;
    }

    if (error && !profile) {
        return (
            <div className="flex flex-col items-center justify-center h-64">
                <div className="text-4xl mb-4">🔒</div>
                <div className="text-lg font-semibold mb-2">{error}</div>
                <div className="text-gray-500">This profile may be private. Only the user and their friends can view this profile.</div>
            </div>
        );
    }

    // Determine if profile should be visible
    const canViewProfile = profile && (profile.is_public || user?.username === username);

    if (!canViewProfile) {
        return (
            <div className="flex flex-col items-center justify-center h-64">
                <div className="text-4xl mb-4">🔒</div>
                <div className="text-lg font-semibold mb-2">This profile is private.</div>
                <div className="text-gray-500">Only the user can view this profile.</div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto p-6">
            <Helmet>
                <title>{username}'s Profile | Tower Run Tracker</title>
                <meta name="description" content="User Profile page for users to see their average per hour and total per day values over time on Tower Run Tracker" />
                <meta property="og:title" content={`${username}'s Profile | Tower Run Tracker`} />
            </Helmet>
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-3xl font-bold">{username}'s Profile</h1>
            </div>
            {/* Profile Info Section */}
            {profile && (
                <div className="mb-6 flex items-center gap-6">
                    <img
                        src={profile.avatar_url || '/default-avatar.png'}
                        alt="Avatar"
                        className="w-24 h-24 rounded-full border"
                    />
                    <div>
                        <p className="mb-1">{profile.bio}</p>
                        <p className="text-sm text-gray-500">{profile.is_public ? 'Public' : 'Private'}</p>
                        {user?.username === username && (
                            <button
                                type="button"
                                className="btn btn-secondary mt-2"
                                onClick={() => setEditModalOpen(true)}
                            >
                                Edit Profile
                            </button>
                        )}
                        {/* Only show friend request buttons if authenticated */}
                        {user && user?.username !== username && (
                            <>
                                {profile.isFriend ? (
                                    <button
                                        type="button"
                                        className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded mt-2"
                                        onClick={async () => {
                                            await fetch('/api/friends/remove', {
                                                method: 'POST',
                                                headers: {
                                                    'Content-Type': 'application/json',
                                                    'Authorization': `Bearer ${authToken}`,
                                                    'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
                                                },
                                                body: JSON.stringify({ friendUsername: username })
                                            });
                                            window.location.reload();
                                        }}
                                    >
                                        Remove Friend
                                    </button>
                                ) : profile.pendingRequest ? (
                                    <span className="inline-block bg-yellow-100 text-yellow-800 font-semibold py-2 px-4 rounded mt-2">
                                        Pending Friend Request
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded mt-2"
                                        onClick={async () => {
                                            await fetch('/api/friends/request', {
                                                method: 'POST',
                                                headers: {
                                                    'Content-Type': 'application/json',
                                                    'Authorization': `Bearer ${authToken}`,
                                                    'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
                                                },
                                                body: JSON.stringify({ friendUsername: username })
                                            });
                                            window.location.reload();
                                        }}
                                    >
                                        Send Friend Request
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            <Modal
                isOpen={editModalOpen}
                onClose={() => setEditModalOpen(false)}
                title="Edit Profile"
                hideClose
            >
                <div className="p-4">
                    <div className="mb-4">
                        <label htmlFor="avatar_url" className="block text-sm font-bold mb-2">
                            Avatar URL
                        </label>
                        <input
                            id="avatar_url"
                            type="text"
                            value={form.avatar_url}
                            onChange={e => setForm({ ...form, avatar_url: e.target.value })}
                            placeholder="Avatar URL"
                            className="block w-full rounded border dark:bg-gray-700 dark:text-white"
                        />
                    </div>
                    <div className="mb-4">
                        <label htmlFor="bio" className="block text-sm font-bold mb-2">
                            Bio
                        </label>
                        <textarea
                            id="bio"
                            value={form.bio}
                            onChange={e => setForm({ ...form, bio: e.target.value })}
                            placeholder="Bio"
                            className="block w-full rounded border dark:bg-gray-700 dark:text-white"
                        />
                    </div>
                    <label className="flex items-center mb-4" htmlFor="is_public">
                        <input
                            id="is_public"
                            type="checkbox"
                            checked={form.is_public}
                            onChange={e => setForm({ ...form, is_public: e.target.checked })}
                            className="mr-2"
                        /> Public Profile
                    </label>
                    <div className="flex justify-end gap-2 mt-6">
                        <button
                            onClick={() => setEditModalOpen(false)}
                            className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded"
                            type="button"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded"
                            type="button"
                        >
                            Save
                        </button>
                    </div>
                </div>
            </Modal>

            {/* Existing stats and graphs */}
            <div className="mb-4 flex gap-4 items-center">
                <PeriodSelect
                    period={period}
                    setPeriod={setPeriod}
                    options={PERIOD_OPTIONS}
                    excludeAllTime={true}
                />
                <label className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    Tier:
                    <select
                        className="ml-2 px-2 py-1 rounded border dark:bg-gray-800 dark:text-gray-100"
                        value={selectedTier}
                        onChange={e => setSelectedTier(e.target.value)}
                    >
                        {uniqueTiers.map(tier => (
                            <option key={tier} value={tier}>{tier}</option>
                        ))}
                    </select>
                </label>
            </div>
            <>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <StatCard
                        label="Avg Coins/Hour"
                        value={formatLargeNumber(stats.avgCoinsPerHour)}
                        percent={prevRuns.length > 0
                            ? percentChange(stats.avgCoinsPerHour, prevStats.avgCoinsPerHour)
                            : null}
                        percentLabel={prevRuns.length > 0 ? `vs previous ${period.replace('d', '')} days` : ''}
                        color="text-blue-600"
                    />
                    <StatCard
                        label="Avg Coins/Day"
                        value={formatLargeNumber(stats.avgCoinsPerDay)}
                        percent={prevRuns.length > 0
                            ? percentChange(stats.avgCoinsPerDay, prevStats.avgCoinsPerDay)
                            : null}
                        percentLabel={prevRuns.length > 0 ? `vs previous ${period.replace('d', '')} days` : ''}
                        color="text-green-600"
                    />
                    <StatCard
                        label="Avg Cells/Hour"
                        value={formatLargeNumber(stats.avgCellsPerHour)}
                        percent={prevRuns.length > 0
                            ? percentChange(stats.avgCellsPerHour, prevStats.avgCellsPerHour)
                            : null}
                        percentLabel={prevRuns.length > 0 ? `vs previous ${period.replace('d', '')} days` : ''}
                        color="text-cyan-600"
                    />
                    <StatCard
                        label="Avg Cells/Day"
                        value={formatLargeNumber(stats.avgCellsPerDay)}
                        percent={prevRuns.length > 0
                            ? percentChange(stats.avgCellsPerDay, prevStats.avgCellsPerDay)
                            : null}
                        percentLabel={prevRuns.length > 0 ? `vs previous ${period.replace('d', '')} days` : ''}
                        color="text-teal-600"
                    />
                    <StatCard
                        label="Avg Dice/Hour"
                        value={formatLargeNumber(stats.avgDicePerHour)}
                        percent={prevRuns.length > 0
                            ? percentChange(stats.avgDicePerHour, prevStats.avgDicePerHour)
                            : null}
                        percentLabel={prevRuns.length > 0 ? `vs previous ${period.replace('d', '')} days` : ''}
                        color="text-yellow-600"
                    />
                    <StatCard
                        label="Avg Dice/Day"
                        value={formatLargeNumber(stats.avgDicePerDay)}
                        percent={prevRuns.length > 0
                            ? percentChange(stats.avgDicePerDay, prevStats.avgDicePerDay)
                            : null}
                        percentLabel={prevRuns.length > 0 ? `vs previous ${period.replace('d', '')} days` : ''}
                        color="text-orange-600"
                    />
                    <StatCard
                        label="Avg Wave"
                        value={stats.avgWave.toFixed(1)}
                        percent={prevRuns.length > 0
                            ? percentChange(stats.avgWave, prevStats.avgWave)
                            : null}
                        percentLabel={prevRuns.length > 0 ? `vs previous ${period.replace('d', '')} days` : ''}
                        color="text-purple-600"
                    />
                    <StatCard
                        label="Total Runs"
                        value={stats.totalRuns}
                        color="text-gray-700 dark:text-gray-200"
                    />
                </div>
                <div className="flex flex-col gap-6">
                    <LineGraph
                        labels={lineData.dates}
                        datasets={[
                            {
                                label: 'Coins',
                                data: lineData.coinsPerHour,
                                borderColor: '#3b82f6',
                                backgroundColor: 'rgba(59,130,246,0.1)',
                                tension: 0.3,
                                fill: true,
                                yAxisID: 'y',
                            },
                            {
                                label: 'Cells',
                                data: lineData.cellsPerHour,
                                borderColor: '#06b6d4',
                                backgroundColor: 'rgba(6,182,212,0.1)',
                                tension: 0.3,
                                fill: true,
                                yAxisID: 'y1',
                            },
                            {
                                label: 'Dice',
                                data: lineData.dicePerHour,
                                borderColor: '#facc15',
                                backgroundColor: 'rgba(250,204,21,0.1)',
                                tension: 0.3,
                                fill: true,
                                yAxisID: 'y2',
                            }
                        ]}
                        options={{
                            locale: 'en',
                            scales: {
                                y: {
                                    type: 'linear',
                                    position: 'left',
                                    title: { display: true, text: 'Coins' },
                                    ticks: {
                                        callback: (value) => formatLargeNumber(Number(value))
                                    }
                                },
                                y1: {
                                    type: 'linear',
                                    position: 'right',
                                    title: { display: true, text: 'Cells' },
                                    grid: { drawOnChartArea: false },
                                    ticks: {
                                        callback: (value) => formatLargeNumber(Number(value))
                                    }
                                },
                                y2: {
                                    type: 'linear',
                                    position: 'right',
                                    title: { display: true, text: 'Dice' },
                                    grid: { drawOnChartArea: false },
                                    ticks: {
                                        callback: (value) => formatLargeNumber(Number(value))
                                    }
                                }
                            },
                            percentChangeArrays: {
                                'Coins': lineData.coinsPerHourChange,
                                'Cells': lineData.cellsPerHourChange,
                                'Dice': lineData.dicePerHourChange,
                            }
                        }}
                        title="Average Per Hour Values Over Time"
                    />
                    <LineGraph
                        labels={lineData.dates}
                        datasets={[
                            {
                                label: 'Coins',
                                data: lineData.coinsPerDay,
                                borderColor: '#22c55e',
                                backgroundColor: 'rgba(34,197,94,0.1)',
                                tension: 0.3,
                                fill: true,
                                yAxisID: 'y',
                            },
                            {
                                label: 'Cells',
                                data: lineData.cellsPerDay,
                                borderColor: '#14b8a6',
                                backgroundColor: 'rgba(20,184,166,0.1)',
                                tension: 0.3,
                                fill: true,
                                yAxisID: 'y1',
                            },
                            {
                                label: 'Dice',
                                data: lineData.dicePerDay,
                                borderColor: '#fb923c',
                                backgroundColor: 'rgba(251,146,60,0.1)',
                                tension: 0.3,
                                fill: true,
                                yAxisID: 'y2',
                            }
                        ]}
                        options={{
                            locale: 'en',
                            scales: {
                                y: {
                                    type: 'linear',
                                    position: 'left',
                                    title: { display: true, text: 'Coins' },
                                    ticks: {
                                        callback: (value) => formatLargeNumber(Number(value))
                                    }
                                },
                                y1: {
                                    type: 'linear',
                                    position: 'right',
                                    title: { display: true, text: 'Cells' },
                                    grid: { drawOnChartArea: false },
                                    ticks: {
                                        callback: (value) => formatLargeNumber(Number(value))
                                    }
                                },
                                y2: {
                                    type: 'linear',
                                    position: 'right',
                                    title: { display: true, text: 'Dice' },
                                    grid: { drawOnChartArea: false },
                                    ticks: {
                                        callback: (value) => formatLargeNumber(Number(value))
                                    }
                                }
                            },
                            percentChangeArrays: {
                                'Coins': lineData.coinsPerDayChange,
                                'Cells': lineData.cellsPerDayChange,
                                'Dice': lineData.dicePerDayChange,
                            }
                        }}
                        title="Total Per Day Values Over Time"
                    />
                    <LineGraph
                        labels={lineData.dates}
                        datasets={[
                            {
                                label: 'Wave',
                                data: lineData.avgWave,
                                borderColor: '#a855f7',
                                backgroundColor: 'rgba(168,85,247,0.1)',
                                tension: 0.3,
                                fill: true,
                            }
                        ]}
                        options={{
                            locale: 'en',
                            scales: {
                                y: {
                                    type: 'linear',
                                    position: 'left',
                                    title: { display: true, text: 'Wave' },
                                    ticks: {
                                        callback: (value) => formatLargeNumber(Number(value))
                                    }
                                }
                            },
                            percentChangeArrays: {
                                'Wave': lineData.avgWaveChange
                            }
                        }}
                        title="Average Wave Over Time"
                    />
                </div>
            </>
        </div>
    );
};

export default UserProfilePage;