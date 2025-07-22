import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import RunList from '../components/RunList';
import RunTable from '../components/RunTable'; 
import SortBySelect from '../components/SortBySelect';
import PeriodSelect from '../components/PeriodSelect';
import ViewModeSelect from '../components/ViewModeSelect';
import Pagination from '../components/Pagination';
import ViewCountSelect from '../components/ViewCountSelect';
import { getPerHourValues } from '../data/runs';
import { Helmet } from '@dr.pogodin/react-helmet';

function AllRunsPage() {
    const [runs, setRuns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [viewCount, setViewCount] = useState(25);
    const [sortDir, setSortDir] = useState('desc');

    const location = useLocation();
    const navigate = useNavigate();

    // Get initial state from URL query parameters
    const queryParams = React.useMemo(() => new URLSearchParams(location.search), [location.search]);
    const initialSearchTerm = queryParams.get('search') || '';
    const initialSortBy = queryParams.get('sort') || 'entryDateDesc';
    const initialPeriod = queryParams.get('period') || 'all';
    const initialView = queryParams.get('view') || 'table';

    const [searchTerm, setSearchTerm] = useState(initialSearchTerm);
    const [sortBy, setSortBy] = useState(initialSortBy);
    const [selectedPeriod, setSelectedPeriod] = useState(initialPeriod);
    const [viewMode, setViewMode] = useState(initialView);

    // --- Data Fetching ---
    useEffect(() => {
        const fetchRuns = async () => {
            try {
                setLoading(true);
                setError(null);

                const params = new URLSearchParams();
                if (selectedPeriod !== 'all') { // Add period to API call
                    params.set('period', selectedPeriod);
                }
                const queryString = params.toString();
                const url = `/api/runs${queryString ? `?${queryString}` : ''}`;

                // Add custom header to all API requests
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
                console.error("Failed to fetch runs:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchRuns();
    }, [selectedPeriod]); // Rerun fetch when period changes

    // --- Handlers for Filters and Sorting ---
    // This handler updates search, sort, period, and view mode, then updates the URL and triggers API fetch (via selectedPeriod dependency)
    const handleFilterChange = (newSearchTerm, newSortBy, newPeriod, newViewMode = viewMode) => {
        setSearchTerm(newSearchTerm);
        setSortBy(newSortBy);
        setSelectedPeriod(newPeriod); // Update state
        setViewMode(newViewMode); // Update view mode

        // Update URL query parameters
        const params = new URLSearchParams();
        if (newSearchTerm) params.set('search', newSearchTerm);
        if (newSortBy !== 'entryDateDesc') params.set('sort', newSortBy); // Only add if not default
        if (newPeriod !== 'all') params.set('period', newPeriod); // Add period to URL
        if (newViewMode !== 'card') params.set('view', newViewMode); // Add view mode to URL

        navigate(`${location.pathname}?${params.toString()}`);
    };

    // Dedicated handler for period changes (calls handleFilterChange indirectly)
    const handlePeriodChange = (event) => {
        handleFilterChange(searchTerm, sortBy, event.target.value);
    };

    const handleSort = (colKey) => {
        if (sortBy === colKey) {
            setSortDir(dir => (dir === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortBy(colKey);
            setSortDir('asc');
        }
        setCurrentPage(1); // Reset to first page when sorting changes
        // Optionally update URL query params if you want sorting to be reflected in the URL
        const params = new URLSearchParams(location.search);
        if (colKey !== 'entryDateDesc') params.set('sort', colKey);
        else params.delete('sort');
        navigate(`${location.pathname}?${params.toString()}`, { replace: true });
    };

    const filteredRuns = runs.filter(run => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        if (lowerCaseSearchTerm.startsWith('tier:')) {
            const tierValue = lowerCaseSearchTerm.split(':')[1].trim();
            return run.tier.toLowerCase() === tierValue;
        }
        return run.username.toLowerCase().includes(lowerCaseSearchTerm) ||
            run.tier.toLowerCase().includes(lowerCaseSearchTerm) ||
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
            aVal = a[sortBy.replace(/(Asc|Desc)$/, '')];
            bVal = b[sortBy.replace(/(Asc|Desc)$/, '')];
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

    // Pagination logic
    const totalPages = Math.ceil(sortedRuns.length / viewCount);
    const paginatedRuns = sortedRuns.slice((currentPage - 1) * viewCount, currentPage * viewCount);

    // Reset to page 1 if viewCount changes
    useEffect(() => { setCurrentPage(1); }, [viewCount]);

    if (loading) {
        return <p className="text-center text-xl text-gray-600 dark:text-gray-400 mt-12">Loading runs...</p>;
    }

    if (error) {
        return <p className="text-center text-xl text-red-600 dark:text-red-400 mt-12">Error: {error}</p>;
    }

    return (
        <div className="container mx-auto p-4 py-8">
            <Helmet>
                <title>All Game Runs | Tower Run Tracker</title>
                <meta name="description" content="Game Runs page for all users to see all Run Data on Tower Run Tracker" />
                <meta property="og:title" content="All Game Runs | Tower Run Tracker" />
            </Helmet>
            <h1 className="text-4xl font-extrabold mb-8 text-center text-gray-900 dark:text-white">All Game Runs</h1>
            <div className="flex flex-col md:flex-row justify-between items-center mb-8 space-y-4 md:space-y-0">
                <input
                    type="text"
                    placeholder="Search by Username, Tier, Wave, or Killed By..."
                    className="p-3 border border-gray-300 rounded-lg w-full md:w-1/2 md:mr-4 dark:bg-gray-700 dark:border-gray-600 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent md:flex-1"
                    value={searchTerm}
                    onChange={(e) => handleFilterChange(e.target.value, sortBy, selectedPeriod)}
                />
                <div className="flex items-center md:ml-auto space-x-2 justify-end w-full md:w-auto">
                    {viewMode === 'card' && (
                        <SortBySelect
                            value={sortBy}
                            onChange={e => handleSort(e.target.value)}
                        />
                    )}
                    <PeriodSelect value={selectedPeriod} onChange={handlePeriodChange} />
                    <ViewModeSelect viewMode={viewMode} setViewMode={setViewMode} />
                </div>
            </div>

            {paginatedRuns.length === 0 ? (
                <p className="text-center text-xl text-gray-600 dark:text-gray-400 mt-12">No runs found matching your criteria.</p>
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

            <div className="flex flex-col sm:flex-row justify-between items-center mt-4 gap-2">
                <ViewCountSelect value={viewCount} onChange={setViewCount} />
                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={page => setCurrentPage(page)}
                />
            </div>
        </div>
    );
}

export default AllRunsPage;