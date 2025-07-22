import React from 'react';

function PeriodSelect({ period, setPeriod, options, excludeAllTime = false }) {
  let opts = options || [
    { label: 'Last 7 Days', value: '7d' },
    { label: 'Last 30 Days', value: '30d' },
    { label: 'Last 90 Days', value: '90d' },
    { label: 'All Time', value: 'all' }
  ];
  if (excludeAllTime) {
    opts = opts.filter(opt => opt.value !== 'all');
  }

  return (
    <select
      value={period}
      onChange={e => setPeriod(e.target.value)}
      className="
        border rounded px-2 py-1
        bg-white text-gray-900
        dark:bg-gray-800 dark:text-gray-100
        dark:border-gray-700
        focus:outline-none focus:ring-2 focus:ring-primary-500
        transition-colors
      "
    >
      {opts.map(opt => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

export default PeriodSelect;