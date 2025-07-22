import React, { useState, useEffect, useMemo, useCallback, useRef, useContext } from 'react';
import AuthContext from '../context/AuthContext';
import useTheme from '../hooks/useTheme';
import { useLocation, useNavigate } from 'react-router-dom';
import { formatLargeNumber, calculateRunStatistics } from '../data/runs';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
} from 'chart.js';
import StatisticsCharts from '../components/StatisticsCharts';
import { Helmet } from '@dr.pogodin/react-helmet';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    ArcElement
);

const userColors = [
    'rgba(75, 192, 192, 0.8)', 'rgba(153, 102, 255, 0.8)', 'rgba(255, 159, 64, 0.8)',
    'rgba(54, 162, 235, 0.8)', 'rgba(255, 99, 132, 0.8)', 'rgba(201, 203, 207, 0.8)',
    'rgba(255, 205, 86, 0.8)', 'rgba(255, 159, 243, 0.8)', 'rgba(129, 140, 248, 0.8)', 'rgba(74, 222, 128, 0.8)'
];
const userBorderColors = userColors.map(color => color.replace('0.8', '1'));

function RunStatisticsPage() {
    const { user } = useContext(AuthContext);

    const [allRuns, setAllRuns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const location = useLocation();
    const navigate = useNavigate();
    const [primarySelectedUsername, setPrimarySelectedUsername] = useState(() => user?.username || 'All Users');
    const [isComparingMultipleUsers, setIsComparingMultipleUsers] = useState(false);
    const [compareAll, setCompareAll] = useState(false);
    const [comparisonUsernames, setComparisonUsernames] = useState([]);
    const [userToAddFromDropdown, setUserToAddFromDropdown] = useState('');
    const [selectedPeriod, setSelectedPeriod] = useState('all');
    const [isDarkMode] = useTheme();
    const [showMax, setShowMax] = useState(false); // NEW: toggle for max/average

    const coinsRef = useRef();
    const cellsRef = useRef();
    const diceRef = useRef();
    const waveRef = useRef();

    const chartRefs = useMemo(() => ({
        coins: coinsRef,
        cells: cellsRef,
        dice: diceRef,
        wave: waveRef,
    }), [coinsRef, cellsRef, diceRef, waveRef]);

    const chartTextColors = isDarkMode ? '#e2e8f0' : '#4a5568';
    const chartGridColors = isDarkMode ? '#4a5568' : '#e2e8f0';

    useEffect(() => {
        const fetchAllRuns = async () => {
            try {
                setLoading(true);
                setError(null);
                const params = new URLSearchParams({ period: selectedPeriod });
                const response = await fetch(`/api/runs?${params.toString()}`, {
                    headers: { 'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH' }
                });
                if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
                const data = await response.json();
                setAllRuns(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchAllRuns();
    }, [selectedPeriod]);

    useEffect(() => {
        const queryParams = new URLSearchParams(location.search);
        const usersParam = queryParams.get('users');
        const periodParam = queryParams.get('period');
        const compareAllParam = queryParams.get('compareAll');

        setCompareAll(compareAllParam === 'true');

        if (usersParam) {
            const usersArray = usersParam.split(',');
            if (compareAllParam === 'true') {
                setPrimarySelectedUsername('All Users');
                setIsComparingMultipleUsers(true);
            } else if (usersArray.includes('All Users') || usersArray.length === 0) {
                setPrimarySelectedUsername('All Users');
                setIsComparingMultipleUsers(false);
                setComparisonUsernames([]);
            } else if (usersArray.length === 1) {
                setPrimarySelectedUsername(usersArray[0]);
                setIsComparingMultipleUsers(false);
                setComparisonUsernames([]);
            } else {
                setPrimarySelectedUsername(usersArray[0]);
                setIsComparingMultipleUsers(true);
                setComparisonUsernames(usersArray.slice(1).sort());
            }
        } else {
            setPrimarySelectedUsername('All Users');
            setIsComparingMultipleUsers(false);
            setComparisonUsernames([]);
        }
        setSelectedPeriod(periodParam || 'all');
    }, [location.search]);

    const updateUrl = (primaryUser, comparing, compareUsers, currentPeriod, isComparingAll) => {
        const newParams = new URLSearchParams();
        if (isComparingAll) {
            newParams.set('compareAll', 'true');
        } else {
            let usersToSet = [];
            if (comparing) {
                usersToSet = [...new Set([primaryUser, ...compareUsers].filter(u => u !== 'All Users'))].sort();
            } else if (primaryUser !== 'All Users') {
                usersToSet = [primaryUser];
            }
            if (usersToSet.length > 0) newParams.set('users', usersToSet.join(','));
        }
        if (currentPeriod !== 'all') newParams.set('period', currentPeriod);
        navigate(`${location.pathname}?${newParams.toString()}`);
    };

    const handlePrimaryUserChange = (event) => {
        const newPrimaryUser = event.target.value;
        setPrimarySelectedUsername(newPrimaryUser);
        setCompareAll(false);
        const isComparing = newPrimaryUser !== 'All Users' && isComparingMultipleUsers;
        if (newPrimaryUser === 'All Users') setIsComparingMultipleUsers(false);
        updateUrl(newPrimaryUser, isComparing, comparisonUsernames, selectedPeriod, false);
    };

    const handleCompareCheckboxChange = (event) => {
        const checked = event.target.checked;
        setIsComparingMultipleUsers(checked);
        updateUrl(primarySelectedUsername, checked, checked ? comparisonUsernames : [], selectedPeriod, false);
    };

    const handleCompareAllChange = (event) => {
        const checked = event.target.checked;
        setCompareAll(checked);
        setIsComparingMultipleUsers(checked);
        setPrimarySelectedUsername('All Users');
        updateUrl('All Users', checked, [], selectedPeriod, checked);
    };

    const handleUserToAddChange = (event) => setUserToAddFromDropdown(event.target.value);

    const handleAddUserToComparison = () => {
        if (userToAddFromDropdown && !comparisonUsernames.includes(userToAddFromDropdown) && userToAddFromDropdown !== primarySelectedUsername) {
            const updatedUsers = [...comparisonUsernames, userToAddFromDropdown].sort();
            setComparisonUsernames(updatedUsers);
            updateUrl(primarySelectedUsername, true, updatedUsers, selectedPeriod, false);
            setUserToAddFromDropdown('');
        }
    };

    const handleRemoveUserFromComparison = (usernameToRemove) => {
        const updatedUsers = comparisonUsernames.filter(name => name !== usernameToRemove);
        setComparisonUsernames(updatedUsers);
        updateUrl(primarySelectedUsername, true, updatedUsers, selectedPeriod, false);
    };

    const handlePeriodChange = (event) => {
        const newPeriod = event.target.value;
        setSelectedPeriod(newPeriod);
        updateUrl(primarySelectedUsername, isComparingMultipleUsers, comparisonUsernames, newPeriod, compareAll);
    };

    const uniqueAllUsernames = useMemo(() => ['All Users', ...Array.from(new Set(allRuns.map(run => run.username))).sort()], [allRuns]);

    const {
        overallStats, tierComparisonData, uniqueTiers, runsForCalculations, tierStats, killedByData,
        overallStatsMax, tierComparisonDataMax, tierStatsMax
    } = useMemo(() => {
        let usersForFiltering;
        if (compareAll) {
            usersForFiltering = uniqueAllUsernames.filter(u => u !== 'All Users');
        } else if (isComparingMultipleUsers) {
            usersForFiltering = [...new Set([primarySelectedUsername, ...comparisonUsernames].filter(u => u !== 'All Users'))];
        } else {
            usersForFiltering = [primarySelectedUsername];
        }
        return calculateRunStatistics({
            allRuns,
            usersForFiltering,
            allUserRuns: allRuns,
            uniqueAllUsernames
        });
    }, [allRuns, primarySelectedUsername, isComparingMultipleUsers, comparisonUsernames, compareAll, uniqueAllUsernames]);

    const usersToChartInComparison = useMemo(() => {
        if (compareAll) {
            return uniqueAllUsernames.filter(u => u !== 'All Users');
        }
        if (isComparingMultipleUsers) {
            return [...new Set([primarySelectedUsername, ...comparisonUsernames])].filter(u => u !== 'All Users').sort();
        }
        return primarySelectedUsername === 'All Users' ? [] : [primarySelectedUsername];
    }, [primarySelectedUsername, isComparingMultipleUsers, comparisonUsernames, compareAll, uniqueAllUsernames]);

    const chartTitleUsers = useMemo(() => {
        if (compareAll) return "All Users";
        if (usersToChartInComparison.length > 1) return usersToChartInComparison.join(', ');
        return primarySelectedUsername;
    }, [usersToChartInComparison, primarySelectedUsername, compareAll]);

    // Helper to get run count for a given tier and user
    const getRunCountForTier = (tier, username) => {
        if (primarySelectedUsername === 'All Users' && !isComparingMultipleUsers && !compareAll) {
            return (showMax
                ? tierStatsMax.find(s => s.tier === tier)?.runCount
                : tierStats.find(s => s.tier === tier)?.runCount
            ) || 0;
        } else {
            return allRuns.filter(run => run.tier === tier && run.username === username).length;
        }
    };

    const handleBarClick = useCallback(
        (event, elements, chartType) => {
            if (!elements.length) return;
            const element = elements[0];
            const chart = chartRefs[chartType].current;
            if (!chart) return;

            const tier = chart.data.labels[element.index];
            const username = chart.data.datasets[element.datasetIndex]?.label;

            if (
                primarySelectedUsername === 'All Users' &&
                !isComparingMultipleUsers &&
                !compareAll
            ) {
                navigate(`/runs?search=tier:${encodeURIComponent(tier)}`);
            } else {
                if (username && username !== 'Overall') {
                    navigate(`/runs/user/${encodeURIComponent(username)}?search=tier:${encodeURIComponent(tier)}`);
                } else {
                    navigate(`/runs?search=tier:${encodeURIComponent(tier)}`);
                }
            }
        },
        [navigate, primarySelectedUsername, isComparingMultipleUsers, compareAll, chartRefs]
    );

    // --- Chart options and data creation ---
    const chartOptionsTemplate = (titleText, valueFormatter = val => formatLargeNumber(val), chartType) => ({
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: usersToChartInComparison.length > 1, position: 'top', labels: { color: chartTextColors } },
            title: { display: true, text: titleText, color: chartTextColors },
            tooltip: {
                callbacks: {
                    label: (context) => {
                        const tier = context.label;
                        const username = context.dataset.label;
                        const value = valueFormatter(context.parsed.y);
                        let runCount = 0;
                        if (primarySelectedUsername === 'All Users' && !isComparingMultipleUsers && !compareAll) {
                            runCount = getRunCountForTier(tier, username);
                        } else {
                            runCount = allRuns.filter(run => run.tier === tier && run.username === username).length;
                        }
                        return `${username || ''}: ${value} (Runs: ${runCount})`;
                    }
                }
            }
        },
        onClick: (event, elements) => handleBarClick(event, elements, chartType),
        scales: {
            x: { title: { display: true, text: 'Tier', color: chartTextColors }, ticks: { color: chartTextColors }, grid: { color: chartGridColors } },
            y: { beginAtZero: true, ticks: { color: chartTextColors, callback: valueFormatter }, grid: { color: chartGridColors } }
        }
    });

    // --- Chart data creation for average and max ---
    const createChartData = (metricKey, maxMetricKey) => {
        let datasets = [];
        if (primarySelectedUsername === 'All Users' && !isComparingMultipleUsers && !compareAll) {
            datasets.push({
                label: 'Overall',
                data: uniqueTiers.map(tier => (showMax
                    ? tierStatsMax.find(s => s.tier === tier)?.[maxMetricKey] || 0
                    : tierStats.find(s => s.tier === tier)?.[metricKey] || 0)),
                backgroundColor: 'rgba(54, 162, 235, 0.6)',
                borderColor: 'rgba(54, 162, 235, 1)',
            });
        } else {
            datasets = usersToChartInComparison.map((username, index) => {
                const colorIndex = index % userColors.length;
                return {
                    label: username,
                    data: uniqueTiers.map(tier =>
                        showMax
                            ? (tierComparisonDataMax[tier]?.[username]?.[maxMetricKey] || 0)
                            : (tierComparisonData[tier]?.[username]?.[metricKey] || 0)
                    ),
                    backgroundColor: userColors[colorIndex],
                    borderColor: userBorderColors[colorIndex],
                };
            });
        }
        return { labels: uniqueTiers, datasets };
    };

    const coinsChartOptions = chartOptionsTemplate(showMax ? 'Max Coins/Hour by Tier' : 'Avg. Coins/Hour by Tier', undefined, 'coins');
    const cellsChartOptions = chartOptionsTemplate(showMax ? 'Max Cells/Hour by Tier' : 'Avg. Cells/Hour by Tier', undefined, 'cells');
    const diceChartOptions = chartOptionsTemplate(showMax ? 'Max Dice/Hour by Tier' : 'Avg. Dice/Hour by Tier', undefined, 'dice');
    const waveChartOptions = chartOptionsTemplate(showMax ? 'Max Wave Reached by Tier' : 'Avg. Wave Reached by Tier', val => val.toFixed(0), 'wave');

    const killedByChartData = {
        labels: killedByData.labels,
        datasets: [{ data: killedByData.data, backgroundColor: userColors, borderColor: userBorderColors, borderWidth: 1 }],
    };
    const killedByChartOptions = {
        responsive: true, maintainAspectRatio: false,
        plugins: {
            legend: { position: 'right', labels: { color: chartTextColors } },
            title: { display: true, text: `Top "Killed By" Distribution (${chartTitleUsers})`, color: chartTextColors },
            tooltip: { callbacks: { label: (c) => `${c.label}: ${c.raw} runs (${((c.raw / c.chart.getDatasetMeta(0).total) * 100).toFixed(1)}%)` } }
        }
    };

    useEffect(() => {
        if (user?.username) {
            setPrimarySelectedUsername(user.username);
        }
    }, [user]);

    if (loading) return <p className="text-center text-xl mt-12">Loading statistics...</p>;
    if (error) return <p className="text-center text-xl text-red-600 mt-12">Error: {error}</p>;

    // --- NEW: overall stats display for max/avg ---
    const statsToShow = showMax ? overallStatsMax : overallStats;

    // Helper to find the tier for a given max value and metric
    const getTierForMax = (metricKey, maxValue) => {
        if (!showMax) return null;
        const stat = tierStatsMax.find(s => s[metricKey] === maxValue);
        return stat ? stat.tier : null;
    };

    return (
        <div className="container mx-auto p-4 py-8">
            <Helmet>
                <title>Run Statistics & Analysis | Tower Run Tracker</title>
                <meta name="description" content="Run Statistics page to see stats broken down by Tier on Tower Run Tracker" />
                <meta property="og:title" content="Run Statistics & Analysis | Tower Run Tracker" />
            </Helmet>
            <h1 className="text-4xl font-extrabold mb-8 text-center">Overall Run Statistics</h1>
            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl border">
                <div className="mb-6 flex flex-wrap justify-center items-center gap-4">
                    <label htmlFor="primaryUsernameFilter" className="text-lg font-semibold">Show Stats For:</label>
                    <select id="primaryUsernameFilter" value={primarySelectedUsername} onChange={handlePrimaryUserChange} className="p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" disabled={compareAll}>
                        {uniqueAllUsernames.map(name => <option key={name} value={name}>{name}</option>)}
                    </select>

                    {primarySelectedUsername === 'All Users' && (
                        <div className="flex items-center">
                            <input type="checkbox" id="compareAllCheckbox" checked={compareAll} onChange={handleCompareAllChange} className="h-5 w-5 rounded" />
                            <label htmlFor="compareAllCheckbox" className="ml-2 text-lg font-semibold">Compare All Users</label>
                        </div>
                    )}

                    {primarySelectedUsername !== 'All Users' && (
                        <div className="flex items-center">
                            <input type="checkbox" id="compareCheckbox" checked={isComparingMultipleUsers} onChange={handleCompareCheckboxChange} className="h-5 w-5 rounded" />
                            <label htmlFor="compareCheckbox" className="ml-2 text-lg font-semibold">Compare Users</label>
                        </div>
                    )}

                    <label htmlFor="periodFilter" className="text-lg font-semibold">Period:</label>
                    <select id="periodFilter" value={selectedPeriod} onChange={handlePeriodChange} className="p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
                        <option value="all">All Time</option><option value="7d">Last 7 Days</option><option value="30d">Last 30 Days</option><option value="90d">Last 90 Days</option>
                    </select>

                    {/* NEW: Toggle for average/max */}
                    <div className="flex items-center ml-4">
                        <input
                            type="checkbox"
                            id="showMaxCheckbox"
                            checked={showMax}
                            onChange={e => setShowMax(e.target.checked)}
                            className="h-5 w-5 rounded"
                        />
                        <label htmlFor="showMaxCheckbox" className="ml-2 text-lg font-semibold">
                            Show Peak/Max Values
                        </label>
                    </div>
                </div>

                {isComparingMultipleUsers && !compareAll && (
                    <div className="flex flex-wrap items-center gap-4 mt-4 w-full justify-center">
                        <label htmlFor="userToAdd" className="text-lg font-semibold">Add to Comparison:</label>
                        <select id="userToAdd" value={userToAddFromDropdown} onChange={handleUserToAddChange} className="p-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
                            <option value="">Select a user</option>
                            {uniqueAllUsernames.filter(name => name !== 'All Users' && name !== primarySelectedUsername && !comparisonUsernames.includes(name)).map(name => <option key={name} value={name}>{name}</option>)}
                        </select>
                        <button onClick={handleAddUserToComparison} className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-full" disabled={!userToAddFromDropdown}>Add</button>
                        {comparisonUsernames.length > 0 && (
                            <div className="mt-2 w-full flex flex-wrap justify-center gap-2">
                                {comparisonUsernames.map(username => (
                                    <span key={username} className="bg-gray-200 dark:bg-gray-600 text-sm font-semibold px-3 py-1 rounded-full flex items-center">
                                        {username}
                                        <button onClick={() => handleRemoveUserFromComparison(username)} className="ml-2 text-gray-500 hover:text-gray-700">&times;</button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {runsForCalculations.length === 0 ? (
                    <p className="text-center text-xl mt-12">No runs found for the selected criteria.</p>
                ) : (
                    <>
                        <h2 className="text-2xl font-bold mb-4">
                            {showMax ? 'Peak/Max' : 'Averages'} for {chartTitleUsers} ({runsForCalculations.length} runs)
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-lg mb-8">
                            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-md shadow-sm">
                                <strong>{showMax ? 'Max Coins/Hour:' : 'Avg. Coins/Hour:'}</strong>{' '}
                                <span className="font-semibold text-green-600">
                                    {formatLargeNumber(showMax ? statsToShow.maxCoinsPerHour : statsToShow.avgCoinsPerHour)}
                                </span>
                                {showMax && (
                                    <span className="ml-2 text-xs text-gray-500">
                                        (Tier: {getTierForMax('maxCoinsPerHour', statsToShow.maxCoinsPerHour) || 'N/A'})
                                    </span>
                                )}
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-md shadow-sm">
                                <strong>{showMax ? 'Max Cells/Hour:' : 'Avg. Cells/Hour:'}</strong>{' '}
                                <span className="font-semibold text-purple-600">
                                    {formatLargeNumber(showMax ? statsToShow.maxCellsPerHour : statsToShow.avgCellsPerHour)}
                                </span>
                                {showMax && (
                                    <span className="ml-2 text-xs text-gray-500">
                                        (Tier: {getTierForMax('maxCellsPerHour', statsToShow.maxCellsPerHour) || 'N/A'})
                                    </span>
                                )}
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-md shadow-sm">
                                <strong>{showMax ? 'Max Dice/Hour:' : 'Avg. Dice/Hour:'}</strong>{' '}
                                <span className="font-semibold text-orange-600">
                                    {formatLargeNumber(showMax ? statsToShow.maxDicePerHour : statsToShow.avgDicePerHour)}
                                </span>
                                {showMax && (
                                    <span className="ml-2 text-xs text-gray-500">
                                        (Tier: {getTierForMax('maxDicePerHour', statsToShow.maxDicePerHour) || 'N/A'})
                                    </span>
                                )}
                            </div>
                            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-md shadow-sm">
                                <strong>{showMax ? 'Max Wave:' : 'Avg. Wave:'}</strong>{' '}
                                <span className="font-semibold text-blue-600">
                                    {showMax
                                        ? (statsToShow.maxWave !== undefined ? statsToShow.maxWave : 0)
                                        : (statsToShow.avgWave !== undefined ? statsToShow.avgWave.toFixed(0) : 0)}
                                </span>
                                {showMax && (
                                    <span className="ml-2 text-xs text-gray-500">
                                        (Tier: {getTierForMax('maxWave', statsToShow.maxWave) || 'N/A'})
                                    </span>
                                )}
                            </div>
                        </div>

                        <StatisticsCharts
                            uniqueTiers={uniqueTiers}
                            chartRefs={chartRefs}
                            createChartData={createChartData}
                            coinsChartOptions={coinsChartOptions}
                            cellsChartOptions={cellsChartOptions}
                            diceChartOptions={diceChartOptions}
                            waveChartOptions={waveChartOptions}
                            killedByData={killedByData}
                            killedByChartData={killedByChartData}
                            killedByChartOptions={killedByChartOptions}
                        />
                    </>
                )}
            </div>
        </div>
    );
}

export default RunStatisticsPage;