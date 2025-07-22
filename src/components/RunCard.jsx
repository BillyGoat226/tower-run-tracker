import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatLargeNumber } from '../data/runs';
import { encodeRunId } from '../utils/idObfuscation';

function RunCard({ run }) {
    const navigate = useNavigate();
    // Use obfuscated run id for details link
    const obfuscatedId = encodeRunId(run.id);

    const handleUsernameClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        navigate(`/runs/user/${run.username}`);
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 border border-gray-200 dark:border-gray-700">
            <Link to={`/runs/${obfuscatedId}`}>
                <h2 className="text-2xl font-bold mb-3 text-gray-900 dark:text-white truncate">
                    <span
                        onClick={handleUsernameClick}
                        className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        aria-label={`View runs by ${run.username}`}
                    >
                        {run.username}
                    </span>'s Run - Wave {run.wave}
                </h2>
                <div className="text-gray-700 dark:text-gray-300 space-y-1">
                    <p><strong>Run Date:</strong> {run.runDate || 'N/A'}</p>
                    <p><strong>Real Time:</strong> {run.displayTime}</p>
                    <p><strong>Tier:</strong> {run.tier}</p>
                    <p><strong>Killed By:</strong> {run.killedBy}</p>
                    <p><strong>Coins Earned:</strong> {formatLargeNumber(run.coinsEarned)}</p>
                    <p><strong>Cells Earned:</strong> {formatLargeNumber(run.cellsEarned)}</p>
                    <p><strong>Dice Earned:</strong> {formatLargeNumber(run.diceEarned)}</p>
                </div>
                <p className="text-sm text-blue-600 dark:text-blue-400 mt-4 hover:underline">View Run Details &rarr;</p>
            </Link>
        </div>
    );
}

export default RunCard;