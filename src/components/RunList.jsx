import React from 'react';
import RunCard from './RunCard';
import { encodeRunId } from '../utils/idObfuscation';

function RunList({ runs }) {
    if (!runs || runs.length === 0) {
        return <p className="text-center text-xl text-gray-600 dark:text-gray-400">No runs to display.</p>;
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {runs.map(run => (
                <RunCard key={run.id} run={{ ...run, obfuscatedId: encodeRunId(run.id) }} />
            ))}
        </div>
    );
}

export default RunList;