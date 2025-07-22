import React, { useState, useEffect, useContext } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import Papa from 'papaparse';
import AuthContext from '../context/AuthContext';
import RunList from '../components/RunList';
import RunTable from '../components/RunTable';
import SortBySelect from '../components/SortBySelect';
import PeriodSelect from '../components/PeriodSelect';
import ViewModeSelect from '../components/ViewModeSelect';
import Pagination from '../components/Pagination';
import ViewCountSelect from '../components/ViewCountSelect';
import { getPerHourValues } from '../data/runs';
import { Helmet } from '@dr.pogodin/react-helmet';

function UserRunsPage() {
    const { username } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { user, token } = useContext(AuthContext);

    // Get initial state from URL query parameterse
    const queryParams = React.useMemo(() => new URLSearchParams(location.search), [location.search]);
    const initialSearchTerm = queryParams.get('search') || '';
    const initialSortBy = queryParams.get('sort') || 'entryDateDesc';
    const initialView = queryParams.get('view') || 'table'; 
    const initialPeriod = queryParams.get('period') || 'all'; 

    const [runs, setRuns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
    const [sortBy, setSortBy] = useState(initialSortBy);
    const [sortDir, setSortDir] = useState('desc'); // default direction
    const [viewMode, setViewMode] = useState(initialView);
    const [selectedPeriod, setSelectedPeriod] = useState(initialPeriod);
    const [currentPage, setCurrentPage] = useState(1);
    const [viewCount, setViewCount] = useState(25);

    // Fetch runs for user and period
    useEffect(() => {
        const fetchRuns = async () => {
            try {
                setLoading(true);
                setError(null);
                const params = new URLSearchParams();
                if (selectedPeriod !== 'all') {
                    params.set('period', selectedPeriod);
                }
                const url = `/api/runs/user/${username}${params.toString() ? `?${params.toString()}` : ''}`;
                const response = await fetch(url, {
                    headers: {
                        'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
                    }
                });
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const data = await response.json();
                setRuns(data);
            } catch (err) {
                setError(err.message);
                console.error("Failed to fetch user's runs:", err);
            } finally {
                setLoading(false);
            }
        };

        if (username) {
            fetchRuns();
        }
    }, [username, selectedPeriod]);

    // Update URL when searchTerm, sortBy, viewMode, or selectedPeriod changes
    useEffect(() => {
        const params = new URLSearchParams();
        if (searchTerm) params.set('search', searchTerm);
        if (sortBy !== 'entryDateDesc') params.set('sort', sortBy);
        if (viewMode !== 'card') params.set('view', viewMode);
        if (selectedPeriod !== 'all') params.set('period', selectedPeriod);
        navigate(`${location.pathname}?${params.toString()}`, { replace: true });
    }, [searchTerm, sortBy, viewMode, selectedPeriod, location.pathname, navigate]);

    useEffect(() => { setCurrentPage(1); }, [viewCount, username]);

    const handlePeriodChange = (event) => {
        setSelectedPeriod(event.target.value);
    };

    const handleSort = (colKey) => {
        if (sortBy === colKey) {
            setSortDir(dir => (dir === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortBy(colKey);
            setSortDir('asc');
        }
        setCurrentPage(1); // Reset to first page on sort
    };

    const handleExportCSV = async () => {
        if (!user || !user.username) return;
        const res = await fetch(`/api/runs/user/${encodeURIComponent(user.username)}`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) {
            alert('Failed to fetch runs for export.');
            return;
        }
        const runs = await res.json();
        const csv = Papa.unparse(runs);
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tower-runs-${user.username}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const filteredRuns = runs.filter(run => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        if (lowerCaseSearchTerm.startsWith('tier:')) {
            const tierValue = lowerCaseSearchTerm.split(':')[1].trim();
            return run.tier.toLowerCase() === tierValue;
        }
        return run.tier.toLowerCase().includes(lowerCaseSearchTerm) ||
            run.wave.toString().includes(lowerCaseSearchTerm) ||
            run.killedBy.toLowerCase().includes(lowerCaseSearchTerm);
    });

    const sortedRuns = [...filteredRuns].sort((a, b) => {
        let aVal, bVal;
        // Per-hour values
        if (sortBy === 'coinsPerHour' || sortBy === 'cellsPerHour' || sortBy === 'dicePerHour') {
            aVal = getPerHourValues(a)[sortBy];
            bVal = getPerHourValues(b)[sortBy];
        } else {
            aVal = a[sortBy];
            bVal = b[sortBy];
        }
        // Handle undefined/null
        if (aVal == null) aVal = '';
        if (bVal == null) bVal = '';
        // Numeric sort
        if (typeof aVal === 'number' && typeof bVal === 'number') {
            return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
        }
        // String sort
        return sortDir === 'asc'
            ? aVal.toString().localeCompare(bVal.toString())
            : bVal.toString().localeCompare(aVal.toString());
    });

    const paginatedRuns = sortedRuns.slice((currentPage - 1) * viewCount, currentPage * viewCount);

    const totalPages = Math.ceil(filteredRuns.length / viewCount);

    if (loading) {
        return <p className="text-center text-xl text-gray-600 dark:text-gray-400 mt-12">Loading {username}'s runs...</p>;
    }

    if (error) {
        return <p className="text-center text-xl text-red-600 dark:text-red-400 mt-12">Error: {error}</p>;
    }

    return (
        <div className="container mx-auto p-4 py-8">
            <Helmet>
                <title>Game Runs for {username} | Tower Run Tracker</title>
                <meta name="description" content="Game Runs page for a specific user to see all their Run Data on Tower Run Tracker" />
                <meta property="og:title" content={`Game Runs for ${username} | Tower Run Tracker`} />
            </Helmet>
            <h1 className="text-4xl font-extrabold mb-8 text-center text-gray-900 dark:text-white">
                Runs by <span className="text-blue-600 dark:text-blue-400">{username}</span>
            </h1>

            {/* Search, Sort, Period, View, Pagination, and View Count UI */}
            <div className="flex flex-col md:flex-row justify-between items-center mb-8 space-y-4 md:space-y-0">
                <input
                    type="text"
                    placeholder="Filter by Tier, Wave, or Killed By..."
                    className="p-3 border border-gray-300 rounded-lg w-full md:w-1/2 md:mr-4 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent md:flex-1"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
                <div className="flex items-center md:ml-auto space-x-2 justify-end w-full md:w-auto">
                    {viewMode === 'card' && (
                        <SortBySelect
                            value={sortBy}
                            onChange={e => setSortBy(e.target.value)}
                            excludeUsernameOptions={true}
                        />
                    )}
                    <PeriodSelect value={selectedPeriod} onChange={handlePeriodChange} />
                    <ViewModeSelect viewMode={viewMode} setViewMode={setViewMode} />
                </div>
            </div>

            {paginatedRuns.length === 0 ? (
                <p className="text-center text-xl text-gray-600 dark:text-gray-400 mt-12">No runs found for this user.</p>
            ) : (
                viewMode === 'table'
                    ? <RunTable
                        runs={paginatedRuns}
                        sortBy={sortBy}
                        sortDir={sortDir}
                        onSort={handleSort}
                      />
                    : <RunList runs={paginatedRuns} />
            )}

            <div className="flex flex-col sm:flex-row justify-between items-center mt-4 gap-2 sm:gap-x-4">
                {/* Left: ViewCountSelect */}
                <div className="sm:w-1/3 flex justify-start w-full">
                    <ViewCountSelect value={viewCount} onChange={setViewCount} />
                </div>
                {/* Center: Pagination */}
                <div className="sm:w-1/3 flex justify-center w-full">
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={page => setCurrentPage(page)}
                    />
                </div>
                {/* Right: Export CSV Button */}
                <div className="sm:w-1/3 flex justify-end w-full">
                    {user && user.username === username && (
                        <button
                            onClick={handleExportCSV}
                            className="px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-700 text-white font-semibold rounded-lg shadow-lg hover:from-blue-600 hover:to-blue-800 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 transition-all duration-200 flex items-center gap-2"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
                            </svg>
                            Export CSV
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}

export default UserRunsPage;