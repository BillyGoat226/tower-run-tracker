import React from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';

function StatisticsCharts({
    uniqueTiers,
    chartRefs,
    createChartData,
    coinsChartOptions,
    cellsChartOptions,
    diceChartOptions,
    waveChartOptions,
    killedByData,
    killedByChartData,
    killedByChartOptions
}) {
    return (
        <>
            {uniqueTiers.length > 0 && (
                <>
                    <h2 className="text-2xl font-bold mb-6 mt-8">Tier Breakdown</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="w-full h-80 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-md">
                            <Bar ref={chartRefs.coins} data={createChartData('avgCoinsPerHour', 'maxCoinsPerHour')} options={coinsChartOptions} />
                        </div>
                        <div className="w-full h-80 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-md">
                            <Bar ref={chartRefs.cells} data={createChartData('avgCellsPerHour', 'maxCellsPerHour')} options={cellsChartOptions} />
                        </div>
                        <div className="w-full h-80 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-md">
                            <Bar ref={chartRefs.dice} data={createChartData('avgDicePerHour', 'maxDicePerHour')} options={diceChartOptions} />
                        </div>
                        <div className="w-full h-80 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-md">
                            <Bar ref={chartRefs.wave} data={createChartData('avgWave', 'maxWave')} options={waveChartOptions} />
                        </div>
                    </div>
                </>
            )}
            {killedByData.labels.length > 0 && (
                <>
                    <h2 className="text-2xl font-bold mb-6 mt-8 text-center">"Killed By" Analysis</h2>
                    <div className="w-full md:w-3/4 lg:w-1/2 mx-auto h-96 bg-gray-50 dark:bg-gray-700 p-4 rounded-lg shadow-md">
                        <Doughnut data={killedByChartData} options={killedByChartOptions} />
                    </div>
                </>
            )}
        </>
    );
}

export default StatisticsCharts;