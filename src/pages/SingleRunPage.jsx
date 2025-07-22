import React, { useEffect, useState, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { PhotoIcon, PencilIcon, XCircleIcon, CheckCircleIcon, TrashIcon } from '@heroicons/react/24/outline';
import AuthContext from '../context/AuthContext';
import {
    formatLargeNumber,
    getPerHourValues,
    calculateRunStatistics,
    getPercentChangeForStat,
    getPercentChangeForTotalStat,
    getPercentChangeForWave,
    getLocalTimeString
} from '../data/runs';
import RunCommentsSection from '../components/RunCommentsSection';
import { encodeRunId } from '../utils/idObfuscation';
import { Helmet } from '@dr.pogodin/react-helmet';

function SingleRunPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [run, setRun] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editedRun, setEditedRun] = useState(null);

    const [showScreenshotModal, setShowScreenshotModal] = useState(false);
    const [currentScreenshotUrl, setCurrentScreenshotUrl] = useState('');
    const [screenshotError, setScreenshotError] = useState('');

    const [userRuns, setUserRuns] = useState([]);
    const [userTierMax, setUserTierMax] = useState(null);

    const { user } = useContext(AuthContext);
    const [ownerProfile, setOwnerProfile] = useState(null);

    const isOwner = user && run && user.username === run.username;

    useEffect(() => {
        const fetchRun = async () => {
            try {
                setLoading(true);
                setError(null);
                // Add custom header to all API requests
                const response = await fetch(`/api/runs/${id}`, {
                    headers: {
                        'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
                    }
                });
                if (!response.ok) {
                    if (response.status === 404) throw new Error("Run not found.");
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
                const data = await response.json();
                setRun(data);
                setEditedRun(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchRun();
    }, [id]);

    useEffect(() => {
        if (!run?.username) return;
        async function fetchUserRuns() {
            const response = await fetch(`/api/runs/user/${encodeURIComponent(run.username)}`, {
                headers: {
                    'X-Requested-With': 'import.meta.env.VITE_REQUESTED_WITH'
                }
            });
            const runs = await response.json();
            setUserRuns(runs);

            // Calculate stats for this user
            const stats = calculateRunStatistics({
                allRuns: runs,
                usersForFiltering: [run.username],
                allUserRuns: runs,
            });

            // Find max for this tier and username
            const max = stats.tierComparisonDataMax?.[run.tier]?.[run.username];
            setUserTierMax(max || null);
        }
        fetchUserRuns();
    }, [run]);

    useEffect(() => {
        // Fetch run owner's profile for privacy and friendship status
        async function fetchOwnerProfile() {
            if (!run?.username) return;
            try {
                const response = await fetch(`/api/users/${run.username}`, {
                    headers: user?.authToken ? { 'Authorization': `Bearer ${user.authToken}` } : {}
                });
                if (response.ok) {
                    const data = await response.json();
                    setOwnerProfile(data);
                }
            } catch (error) {
                console.error("Failed to fetch owner profile:", error);
                setOwnerProfile(null);
            }
        }
        fetchOwnerProfile();
    }, [run, user]);

    const handleEditToggle = () => {
        if (!isEditing) {
            setEditedRun({ ...run });
        }
        setIsEditing(!isEditing);
        setError(null);
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setEditedRun(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        try {
            const token = localStorage.getItem('authToken');
            const obfuscatedId = encodeRunId(run.id); // Use obfuscated ID
            const response = await fetch(`/api/runs/${obfuscatedId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(editedRun),
            });
            if (!response.ok) {
                const errData = await response.json();
                throw new Error(errData.error || `HTTP error! status: ${response.status}`);
            }
            const result = await response.json();
            setRun(result.run);
            setIsEditing(false);
        } catch (err) {
            setError(`Failed to update run: ${err.message}`);
        }
    };

    const handleDelete = async () => {
        if (!window.confirm('Are you sure you want to delete this run?')) return;
        try {
            const token = localStorage.getItem('authToken');
            const obfuscatedId = encodeRunId(run.id); // Use obfuscated ID
            const response = await fetch(`/api/runs/${obfuscatedId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                },
            });
            if (!response.ok) {
                const errData = await response.json();
                setError(errData.error || `Failed to delete run (status: ${response.status})`);
                return;
            }
            navigate('/runs');
        } catch (err) {
            setError(`Failed to delete run: ${err.message}`);
        }
    };

    // --- Updated screenshot handler to use obfuscated run id ---
    const handleViewScreenshot = () => {
        if (!run?.id) return;
        setScreenshotError('');
        setCurrentScreenshotUrl(`/api/screenshot/${run.id}`);
        setShowScreenshotModal(true);
    };

    const handleCloseModal = () => setShowScreenshotModal(false);

    const canShowComments =
        isOwner ||
        (ownerProfile &&
            (ownerProfile.is_public || ownerProfile.isFriend)
        );

    if (loading) return <p className="text-center text-xl mt-12">Loading run details...</p>;
    if (error && !isEditing) return (
        <div className="container mx-auto p-4 text-center">
            <p className="text-2xl text-red-600">{`Error: ${error}`}</p>
            <button onClick={() => navigate('/runs')} className="mt-6 bg-blue-500 text-white font-bold py-3 px-6 rounded-full">&larr; Back to All Runs</button>
        </div>
    );
    if (!run) return <p className="text-center text-2xl mt-12">Run not found.</p>;

    const localEntryTime = getLocalTimeString(run.entryDate, run.entryTime);

    // --- Per-hour calculations using helper ---
    const { coinsPerHour, cellsPerHour, dicePerHour } = getPerHourValues(run);

    const coinsPerHourChange = getPercentChangeForStat(
        coinsPerHour,
        'maxCoinsPerHour',
        r => getPerHourValues(r).coinsPerHour,
        userTierMax, // stats object
        userRuns,    // runs array
        run.username,
        run.tier,
        run.id
    );
    const cellsPerHourChange = getPercentChangeForStat(
        cellsPerHour,
        'maxCellsPerHour',
        r => getPerHourValues(r).cellsPerHour,
        userTierMax,
        userRuns,
        run.username,
        run.tier,
        run.id
    );
    const dicePerHourChange = getPercentChangeForStat(
        dicePerHour,
        'maxDicePerHour',
        r => getPerHourValues(r).dicePerHour,
        userTierMax,
        userRuns,
        run.username,
        run.tier,
        run.id
    );
    const waveChange = getPercentChangeForWave(
        run.wave,
        userTierMax,
        userRuns,
        run.username,
        run.tier,
        run.id
    );

    const coinsEarnedChange = getPercentChangeForTotalStat(
        run.coinsEarned,
        r => r.coinsEarned,
        userRuns,
        run.username,
        run.tier,
        run.id
    );
    const cellsEarnedChange = getPercentChangeForTotalStat(
        run.cellsEarned,
        r => r.cellsEarned,
        userRuns,
        run.username,
        run.tier,
        run.id
    );
    const diceEarnedChange = getPercentChangeForTotalStat(
        run.diceEarned,
        r => r.diceEarned,
        userRuns,
        run.username,
        run.tier,
        run.id
    );

    return (
        <div className="container mx-auto p-4 py-8">
            <Helmet>
                <title>Run Details | Tower Run Tracker</title>
                <meta name="description" content="Run Details page for users to see a specific run on Tower Run Tracker" />
                <meta property="og:title" content="Run Details | Tower Run Tracker" />
            </Helmet>
            <button onClick={() => navigate('/runs')} className="mb-8 bg-blue-500 text-white font-bold py-2 px-5 rounded-full flex items-center">&larr; Back to Runs</button>
            <div className="bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl border">
                <div className="flex justify-between items-start mb-6">
                    <h1 className="text-4xl font-extrabold">Run Details by {run.username}</h1>
                    <div className="flex items-center space-x-2">
                        {isOwner && (
                            <>
                                <button onClick={handleEditToggle} className={`font-bold py-2 px-4 rounded-full flex items-center ${isEditing ? 'bg-gray-500' : 'bg-yellow-500'} hover:opacity-80 text-white`}>
                                    {isEditing ? <XCircleIcon className="h-6 w-6 mr-2" /> : <PencilIcon className="h-6 w-6 mr-2" />}
                                    {isEditing ? 'Cancel' : 'Edit'}
                                </button>
                                {!isEditing && (
                                    <button onClick={handleDelete} className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-full flex items-center">
                                        <TrashIcon className="h-6 w-6 mr-2" /> Delete
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {error && isEditing && <p className="text-red-500 mb-4 text-center">{error}</p>}

                {isEditing ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {Object.keys(editedRun)
                            .filter(key => !['id', 'user_id', 'username', 'entryDate', 'entryTime', 'notes', 'tags'].includes(key))
                            .map(key => (
                                <div key={key}>
                                    <label className="block text-sm font-bold mb-2 capitalize">{key.replace(/([A-Z])/g, ' $1')}:</label>
                                    <input
                                        type={typeof run[key] === 'number' ? 'number' : 'text'}
                                        name={key}
                                        value={editedRun[key]}
                                        onChange={handleChange}
                                        className="shadow appearance-none border rounded w-full py-2 px-3 leading-tight focus:outline-none dark:bg-gray-700 dark:border-gray-600"
                                    />
                                </div>
                            ))}
                        {/* Notes textarea */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-bold mb-2">Notes:</label>
                            <textarea
                                name="notes"
                                value={editedRun.notes || ''}
                                onChange={handleChange}
                                rows={3}
                                className="shadow appearance-none border rounded w-full py-2 px-3 leading-tight focus:outline-none dark:bg-gray-700 dark:border-gray-600"
                                placeholder="Add any notes about this run..."
                            />
                        </div>
                        {/* Tags input */}
                        <div className="md:col-span-2">
                            <label className="block text-sm font-bold mb-2">Tags (comma-separated):</label>
                            <input
                                type="text"
                                name="tags"
                                value={editedRun.tags || ''}
                                onChange={handleChange}
                                className="shadow appearance-none border rounded w-full py-2 px-3 leading-tight focus:outline-none dark:bg-gray-700 dark:border-gray-600"
                                placeholder="e.g. overnight, farming, tournament"
                            />
                        </div>
                        <div className="md:col-span-2 flex justify-center mt-6">
                            <button onClick={handleSave} className="bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-6 rounded-full flex items-center">
                                <CheckCircleIcon className="h-6 w-6 mr-2" /> Save Changes
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8 text-lg">
                            <div>
                                <p><strong>Entry Date:</strong> <span className="font-semibold text-blue-400">{run.entryDate || 'N/A'}</span></p>
                                <p><strong>Entry Time:</strong> <span className="font-semibold text-blue-400">{localEntryTime || 'N/A'}</span></p>
                                <p><strong>Run Date:</strong> <span className="font-semibold text-blue-400">{run.runDate || 'N/A'}</span></p>
                                <p><strong>Real Time:</strong> <span className="font-semibold">{run.displayTime}</span></p>
                            </div>
                            <div>
                                <p><strong>Tier:</strong> <span className="font-semibold">{run.tier}</span></p>
                                <p><strong>Killed By:</strong> <span className="font-semibold text-yellow-400">{run.killedBy}</span></p>
                                <p>
                                    <strong>Waves:</strong>
                                    <span className="font-semibold text-green-400 ml-1">{run.wave}</span>
                                    {userTierMax && waveChange != null && (
                                        <span className={`ml-2 font-semibold ${waveChange > 0 ? 'text-green-600' : waveChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                            ({waveChange > 0 ? '+' : ''}{waveChange?.toFixed(2)}%)
                                        </span>
                                    )}
                                </p>
                            </div>
                            <div>
                                <p><strong>Coins Earned:</strong> <span className="font-semibold text-red-400">{formatLargeNumber(run.coinsEarned)}</span>
                                    {userRuns && coinsEarnedChange != null && (
                                        <span className={`ml-2 font-semibold ${coinsEarnedChange > 0 ? 'text-green-600' : coinsEarnedChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                            ({coinsEarnedChange > 0 ? '+' : ''}{coinsEarnedChange?.toFixed(2)}%)
                                        </span>
                                    )}
                                </p>
                                <p><strong>Cells Earned:</strong> <span className="font-semibold text-purple-400">{formatLargeNumber(run.cellsEarned)}</span>
                                    {userRuns && cellsEarnedChange != null && (
                                        <span className={`ml-2 font-semibold ${cellsEarnedChange > 0 ? 'text-green-600' : cellsEarnedChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                            ({cellsEarnedChange > 0 ? '+' : ''}{cellsEarnedChange?.toFixed(2)}%)
                                        </span>
                                    )}
                                </p>
                                <p><strong>Dice Earned:</strong> <span className="font-semibold text-cyan-400">{formatLargeNumber(run.diceEarned)}</span>
                                    {userRuns && diceEarnedChange != null && (
                                        <span className={`ml-2 font-semibold ${diceEarnedChange > 0 ? 'text-green-600' : diceEarnedChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                            ({diceEarnedChange > 0 ? '+' : ''}{diceEarnedChange?.toFixed(2)}%)
                                        </span>
                                    )}
                                </p>
                            </div>
                            <div>
                                <div>
                                    <p>
                                        <strong>Coins/Hour:</strong>
                                        <span className="font-semibold text-red-500 ml-1">{formatLargeNumber(coinsPerHour)}</span>
                                        {userTierMax && coinsPerHourChange != null && (
                                            <span className={`ml-2 font-semibold ${coinsPerHourChange > 0 ? 'text-green-600' : coinsPerHourChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                                ({coinsPerHourChange > 0 ? '+' : ''}{coinsPerHourChange?.toFixed(2)}%)
                                            </span>
                                        )}
                                    </p>
                                    <p>
                                        <strong>Cells/Hour:</strong>
                                        <span className="font-semibold text-purple-500 ml-1">{formatLargeNumber(cellsPerHour)}</span>
                                        {userTierMax && cellsPerHourChange != null && (
                                            <span className={`ml-2 font-semibold ${cellsPerHourChange > 0 ? 'text-green-600' : cellsPerHourChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                                ({cellsPerHourChange > 0 ? '+' : ''}{cellsPerHourChange?.toFixed(2)}%)
                                            </span>
                                        )}
                                    </p>
                                    <p>
                                        <strong>Dice/Hour:</strong>
                                        <span className="font-semibold text-cyan-500 ml-1">{formatLargeNumber(dicePerHour)}</span>
                                        {userTierMax && dicePerHourChange != null && (
                                            <span className={`ml-2 font-semibold ${dicePerHourChange > 0 ? 'text-green-600' : dicePerHourChange < 0 ? 'text-red-600' : 'text-gray-500'}`}>
                                                ({dicePerHourChange > 0 ? '+' : ''}{dicePerHourChange?.toFixed(2)}%)
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>
                        </div>
                        {(run.notes || run.tags) && (
                            <div className="mt-8 bg-gray-50 dark:bg-gray-900 p-4 rounded-lg border">
                                {run.notes && (
                                    <div className="mb-2">
                                        <span className="font-bold">Notes:</span>
                                        <span className="ml-2">{run.notes}</span>
                                    </div>
                                )}
                                {run.tags && (
                                    <div>
                                        <span className="font-bold">Tags:</span>
                                        {run.tags
                                            .split(',')
                                            .map(tag => tag.trim())
                                            .filter(Boolean)
                                            .map(tag => (
                                                <span key={tag} className="inline-block bg-blue-200 dark:bg-blue-700 text-blue-800 dark:text-blue-100 rounded-full px-3 py-1 text-xs font-semibold mr-2 ml-2">
                                                    {tag}
                                                </span>
                                            ))}
                                    </div>
                                )}
                            </div>
                        )}
                        {(run.id && (
                            <div className="mt-8 flex justify-center">
                                <button onClick={handleViewScreenshot} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-full flex items-center">
                                    <PhotoIcon className="h-6 w-6 mr-2" /> See Screenshot
                                </button>
                            </div>
                        ))}
                        {canShowComments && (
                            <RunCommentsSection runId={run.id} runOwner={run.username} />
                        )}
                    </>
                )}
            </div>

            {showScreenshotModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black opacity-75" onClick={handleCloseModal}></div>
                    <div className="relative bg-white dark:bg-gray-800 p-6 rounded-lg shadow-xl max-w-4xl max-h-full overflow-y-auto">
                        <h2 className="text-2xl font-bold mb-4 text-center">
                            Screenshot for Run ID: {encodeRunId(run.id)}
                        </h2>
                        {screenshotError ? (
                            <p className="text-center text-red-500">{screenshotError}</p>
                        ) : (
                            <img
                                src={currentScreenshotUrl}
                                alt={`Screenshot for run ${encodeRunId(run.id)}`}
                                className="max-w-full max-h-[80vh] h-auto object-contain border dark:border-gray-600"
                                onError={() => setScreenshotError("Image failed to load.")}
                            />
                        )}
                        <button
                            onClick={handleCloseModal}
                            className="block mx-auto mt-4 bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-full"
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default SingleRunPage;