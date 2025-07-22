import React, { useEffect, useRef } from 'react';

const MOBILE_BREAKPOINT = 768; // Tailwind's md: 768px

function getDefaultViewMode(width) {
    return width < MOBILE_BREAKPOINT ? 'card' : 'table';
}

const ViewModeSelect = ({ viewMode, setViewMode }) => {
    if (typeof setViewMode !== 'function') {
        throw new Error('setViewMode prop must be a function');
    }

    // Track the last breakpoint side: 'mobile' or 'desktop'
    const lastBreakpoint = useRef(
        typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT ? 'mobile' : 'desktop'
    );

    useEffect(() => {
        // Set initial view mode based on screen size
        setViewMode(getDefaultViewMode(window.innerWidth));

        const handleResize = () => {
            const isMobile = window.innerWidth < MOBILE_BREAKPOINT;
            const currentBreakpoint = isMobile ? 'mobile' : 'desktop';
            if (currentBreakpoint !== lastBreakpoint.current) {
                // Only override if crossing the breakpoint
                setViewMode(getDefaultViewMode(window.innerWidth));
                lastBreakpoint.current = currentBreakpoint;
            }
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [setViewMode]);

    const handleChange = (e) => {
        setViewMode(e.target.value);
        // Do not update lastBreakpoint here; let resize logic handle breakpoint crossing
    };

    return (
        <div className="flex items-center gap-2">
            <label htmlFor="view-mode-select" className="text-sm font-medium">
                View:
            </label>
            <select
                id="view-mode-select"
                className="px-3 py-1 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm"
                value={viewMode}
                onChange={handleChange}
            >
                <option value="table">Table</option>
                <option value="card">Card</option>
            </select>
        </div>
    );
};

export default ViewModeSelect;