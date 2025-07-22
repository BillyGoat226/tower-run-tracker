import React, { useEffect, useState } from 'react';

function CloudflareUsagePage() {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        fetch('/api/cf-usage')
            .then(res => res.json())
            .then(data => setStats(data))
            .catch(() => setError('Failed to load usage stats.'));
    }, []);

    if (error) return <div className="p-4 text-red-600">{error}</div>;
    if (!stats) return <div className="p-4">Loading usage statistics...</div>;

    // GraphQL analytics (requests, bytes)
    const analytics = stats.stats || {};

    // D1 database stats
    const d1 = stats.d1 || {};

    return (
        <div className="max-w-2xl mx-auto p-4">
            <h1 className="text-2xl font-bold mb-4">Cloudflare Analytics (GraphQL API)</h1>
            {stats.error ? (
                <div className="text-red-600">{stats.error}</div>
            ) : (
                <ul className="list-disc ml-6 mb-8">
                    <li>
                        <span className="font-semibold">Total Requests (last 24h):</span>{' '}
                        {analytics.requests !== undefined ? analytics.requests.toLocaleString() : 'N/A'}
                    </li>
                    <li>
                        <span className="font-semibold">Total Bandwidth (last 24h):</span>{' '}
                        {analytics.bytes !== undefined
                            ? (analytics.bytes / (1024 * 1024)).toFixed(2) + ' MB'
                            : 'N/A'}
                    </li>
                </ul>
            )}

            <h2 className="text-xl font-semibold mb-2">D1 Database Statistics</h2>
            {d1.error ? (
                <div className="text-red-600">{d1.error}</div>
            ) : (
                <ul className="list-disc ml-6">
                    <li>
                        <span className="font-semibold">Total Runs:</span>{' '}
                        {d1.totalRuns !== undefined ? d1.totalRuns.toLocaleString() : 'N/A'}
                        {d1.limits && d1.limits.maxRowsPerTable && (
                            <> / {d1.limits.maxRowsPerTable.toLocaleString()} rows</>
                        )}
                    </li>
                    <li>
                        <span className="font-semibold">Total Tables:</span>{' '}
                        {d1.totalTables !== undefined ? d1.totalTables : 'N/A'}
                        {d1.limits && d1.limits.maxTables && (
                            <> / {d1.limits.maxTables}</>
                        )}
                    </li>
                    <li>
                        <span className="font-semibold">Database Size:</span>{' '}
                        {d1.dbMB !== undefined ? d1.dbMB : 'N/A'} MB
                        {d1.limits && d1.limits.maxDatabaseSizeMB && (
                            <> / {d1.limits.maxDatabaseSizeMB} MB</>
                        )}
                    </li>
                    {d1.lastRun && (
                        <li>
                            <span className="font-semibold">Last Run:</span>{' '}
                            {d1.lastRun.username} on {d1.lastRun.entryDate} {d1.lastRun.entryTime}
                        </li>
                    )}
                </ul>
            )}

            <div className="mt-8 text-gray-500 text-sm">
                <p>
                    Data is fetched from the Cloudflare Analytics GraphQL API and D1 database statistics endpoint.
                    For more details, see the{' '}
                    <a
                        href="https://developers.cloudflare.com/analytics/graphql-api/tutorials/use-graphql-create-widgets/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 underline"
                    >
                        Cloudflare Analytics GraphQL API docs
                    </a>.
                </p>
            </div>
        </div>
    );
}

export default CloudflareUsagePage;