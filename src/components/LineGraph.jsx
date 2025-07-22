import React, { useRef, useEffect } from 'react';
import { Line } from 'react-chartjs-2';
import { Chart, LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend, Filler } from 'chart.js';
import { formatLargeNumber } from '../data/runs';

Chart.register(LineElement, PointElement, LinearScale, CategoryScale, Tooltip, Legend, Filler);

const CUSTOM_TOOLTIP_ID = 'chartjs-custom-tooltip';

function createOrGetTooltipEl() {
    let tooltipEl = document.getElementById(CUSTOM_TOOLTIP_ID);
    if (!tooltipEl) {
        tooltipEl = document.createElement('div');
        tooltipEl.id = CUSTOM_TOOLTIP_ID;
        tooltipEl.style.position = 'absolute';
        tooltipEl.style.pointerEvents = 'none';
        tooltipEl.style.zIndex = 1000;
        document.body.appendChild(tooltipEl);
    }
    return tooltipEl;
}

const hideUnusedYAxesPlugin = {
    id: 'hideUnusedYAxes',
    beforeUpdate: (chart) => {
        const usedAxes = {};
        chart.data.datasets.forEach((ds, i) => {
            const isVisible = chart.isDatasetVisible ? chart.isDatasetVisible(i) : !ds.hidden;
            const axis = ds.yAxisID || 'y';
            if (isVisible) usedAxes[axis] = true;
        });
        if (chart.options.scales) {
            Object.keys(chart.options.scales).forEach(axis => {
                // Only update y-axes, not x
                if (axis.startsWith('y')) {
                    chart.options.scales[axis].display = !!usedAxes[axis];
                }
            });
        }
    }
};

const LineGraph = ({ labels, datasets, title, options = {} }) => {
    const chartRef = useRef();

    // Clean up tooltip on unmount
    useEffect(() => {
        return () => {
            const tooltipEl = document.getElementById(CUSTOM_TOOLTIP_ID);
            if (tooltipEl) tooltipEl.remove();
        };
    }, []);

    const defaultOptions = {
        responsive: true,
        plugins: {
            legend: { display: true },
            title: { display: false },
            tooltip: {
                enabled: false, // Disable built-in tooltip
                external: function (context) {
                    // Tooltip Element
                    const tooltipEl = createOrGetTooltipEl();
                    const { chart, tooltip } = context;

                    // Hide if no tooltip
                    if (!tooltip || tooltip.opacity === 0) {
                        tooltipEl.style.opacity = 0;
                        return;
                    }

                    // Build tooltip for all visible datasets at this index
                    const dataIndex = tooltip.dataPoints?.[0]?.dataIndex;
                    const percentChangeArrays = chart.options.percentChangeArrays || {};
                    let html = `<div style="background:#fff;border-radius:8px;padding:8px 12px;box-shadow:0 2px 8px rgba(0,0,0,0.15);border:1px solid #e5e7eb;">`;

                    tooltip.dataPoints.forEach((dp) => {
                        const label = dp.dataset.label;
                        const value = dp.parsed.y;
                        html += `<div style="color:#111827;font-weight:600;margin-bottom:2px;">${label ? label + ': ' : ''}${formatLargeNumber(value)}</div>`;
                        const arr = percentChangeArrays[label];
                        if (arr && arr[dataIndex] !== null && arr[dataIndex] !== undefined) {
                            const percent = arr[dataIndex];
                            const color = percent >= 0 ? '#16a34a' : '#dc2626';
                            html += `<div style="color:#111827;">Percent Change: <span style="color:${color};font-weight:bold;">${percent >= 0 ? '+' : ''}${percent.toFixed(1)}%</span></div>`;
                        }
                    });

                    html += `</div>`;

                    tooltipEl.innerHTML = html;

                    // Position
                    const canvasRect = chart.canvas.getBoundingClientRect();
                    tooltipEl.style.opacity = 1;
                    tooltipEl.style.left = window.scrollX + canvasRect.left + tooltip.caretX + 'px';
                    tooltipEl.style.top = window.scrollY + canvasRect.top + tooltip.caretY + 'px';
                }
            }
        },
        scales: {
            x: { title: { display: true, text: 'Date' } },
            y: { beginAtZero: true }
        }
    };

    const mergedOptions = {
        ...defaultOptions,
        ...options,
        plugins: {
            ...defaultOptions.plugins,
            ...options.plugins,
            tooltip: {
                ...defaultOptions.plugins.tooltip,
                ...options.plugins?.tooltip,
                enabled: false, // Always disable built-in tooltip
                external: defaultOptions.plugins.tooltip.external
            }
        },
        scales: { ...defaultOptions.scales, ...options.scales },
        percentChangeArrays: options.percentChangeArrays,
        pluginsArray: [hideUnusedYAxesPlugin, ...(options.pluginsArray || [])] // <-- add this line
    };

    return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold mb-2">{title}</h3>
            <Line
                ref={chartRef}
                data={{ labels, datasets }}
                options={mergedOptions}
                plugins={mergedOptions.pluginsArray}
            />
        </div>
    );
};

export default LineGraph;