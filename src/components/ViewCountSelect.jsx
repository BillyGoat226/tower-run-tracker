import React from "react";

const options = [10, 25, 50, 100];

const ViewCountSelect = ({ value, onChange }) => (
  <div className="flex flex-col items-start min-w-[140px]">
    <label htmlFor="view-count" className="mb-1 text-xs font-medium text-gray-700 dark:text-gray-200">
      Rows per page
    </label>
    <select
      id="view-count"
      className="block w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 py-1.5 pl-3 pr-8 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
      value={value}
      onChange={e => onChange(Number(e.target.value))}
    >
      {options.map(opt => (
        <option key={opt} value={opt}>{opt}</option>
      ))}
    </select>
  </div>
);

export default ViewCountSelect;