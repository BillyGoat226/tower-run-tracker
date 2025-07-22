// src/data/runs.js

// Helper to convert entryDate and entryTime (assumed UTC) to local time string
export function getLocalTimeString(entryDate, entryTime) {
    if (!entryDate || !entryTime) return 'N/A';
    const utcString = `${entryDate}T${entryTime}Z`;
    const date = new Date(utcString);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

// Helper to format large numbers (e.g., 1.5e9 -> 1.5B), now consistently to 2 decimal places
export const formatLargeNumber = (num) => {
    if (typeof num !== 'number') {
        // If it's not a number, try to parse it, or return as is.
        // This handles cases where values might come as strings from DB or API unintentionally.
        const parsedNum = parseFloat(num);
        if (!isNaN(parsedNum)) {
            num = parsedNum;
        } else {
            return num; // Return original if cannot be parsed
        }
    }

    // Check for large numbers and apply suffix
    if (num >= 1e24) return (num / 1e24).toFixed(2) + 'S';
    if (num >= 1e21) return (num / 1e21).toFixed(2) + 's';
    if (num >= 1e18) return (num / 1e18).toFixed(2) + 'Q';
    if (num >= 1e15) return (num / 1e15).toFixed(2) + 'q';
    if (num >= 1e12) return (num / 1e12).toFixed(2) + 'T';
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';

    // For numbers less than 1000, ensure 2 decimal places
    // We use Math.abs() to handle potential negative numbers correctly before toFixed.
    // Then we reapply the sign.
    const sign = Math.sign(num);
    const absoluteNum = Math.abs(num);
    return (sign * absoluteNum).toFixed(2);
};

/**
 * Converts a formatted string like "1.5M" or "250K" into a raw number.
 * @param {string | number} str - The formatted string or a number.
 * @returns {number} The raw numeric value.
 */
export const unformatLargeNumber = (str) => {
    // If it's already a number, return it.
    if (typeof str === 'number') {
        return str;
    }
    if (typeof str !== 'string') {
        return 0;
    }

    const s = str.trim().toUpperCase();
    const lastChar = s.slice(-1);

    let multiplier = 1;
    let numPartStr = s;

    switch (lastChar) {
        case 'T':
            multiplier = 1e12;
            numPartStr = s.slice(0, -1);
            break;
        case 'B':
            multiplier = 1e9;
            numPartStr = s.slice(0, -1);
            break;
        case 'M':
            multiplier = 1e6;
            numPartStr = s.slice(0, -1);
            break;
        case 'K':
            multiplier = 1e3;
            numPartStr = s.slice(0, -1);
            break;
    }

    const numPart = parseFloat(numPartStr);
    return isNaN(numPart) ? 0 : numPart * multiplier;
};

// --- THIS HELPER MUST BE PRESENT IN src/data/runs.js ---
export const formatUtcToLocal = (dateStr, timeStr) => {
    if (!dateStr || !timeStr) return 'N/A';
    const utcDateTimeString = `${dateStr}T${timeStr}Z`; // Append 'Z' to treat as UTC
    const date = new Date(utcDateTimeString);
    return date.toLocaleString(); // Convert to local timezone string
};

// Converts "HH:MM:SS" to hours as a float
export function timeToHours(timeStr) {
    if (typeof timeStr !== 'string') return 0;
    const parts = timeStr.split(':');
    if (parts.length === 3) {
        const hours = parseInt(parts[0], 10);
        const minutes = parseInt(parts[1], 10);
        const seconds = parseInt(parts[2], 10);
        return hours + (minutes / 60) + (seconds / 3600);
    }
    return 0;
}

// Parse time string "HH:MM:SS" to seconds
export function parseTimeToSeconds(timeStr) {
    if (!timeStr) return 0;
    const [h = 0, m = 0, s = 0] = timeStr.split(':').map(Number);
    return h * 3600 + m * 60 + s;
}

// Percent change utility
export function percentChange(current, previous) {
    if (previous === 0) return current === 0 ? 0 : 100;
    return ((current - previous) / Math.abs(previous)) * 100;
}

// Array of percent changes
export function getPercentChangeArray(values) {
    return values.map((val, idx, arr) => {
        if (idx === 0) return null;
        const prev = arr[idx - 1];
        if (prev === 0 || prev === null || prev === undefined) return null;
        return ((val - prev) / Math.abs(prev)) * 100;
    });
}

// Returns { coinsPerHour, cellsPerHour, dicePerHour } for a run object
export function getPerHourValues(run) {
    const hours = timeToHours(run.realTime);
    return {
        coinsPerHour: hours > 0 ? run.coinsEarned / hours : 0,
        cellsPerHour: hours > 0 ? run.cellsEarned / hours : 0,
        dicePerHour: hours > 0 ? run.diceEarned / hours : 0,
    };
}

// Returns the average coins earned per day for a set of runs
export function getAvgCoinsPerDay(runs) {
    if (!Array.isArray(runs) || runs.length === 0) return 0;
    const coinsPerDay = {};
    runs.forEach(run => {
        if (run.runDate) {
            coinsPerDay[run.runDate] = (coinsPerDay[run.runDate] || 0) + run.coinsEarned;
        }
    });
    const dailySums = Object.values(coinsPerDay);
    return dailySums.length > 0
        ? dailySums.reduce((a, b) => a + b, 0) / dailySums.length
        : 0;
}

// Filter runs by period string ('7d', '30d', '90d', 'all')
export function filterRunsByPeriod(runs, period) {
    if (period === 'all') return runs;
    let days = 7;
    if (period === '30d') days = 30;
    if (period === '90d') days = 90;
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - days);
    return runs.filter(run => {
        if (!run.runDate) return false;
        const d = new Date(run.runDate);
        return d >= cutoff && d <= now;
    });
}

// Calculate stats for a set of runs
export function calcStats(runs) {
    if (!runs.length) return {
        avgCoinsPerHour: 0, avgCellsPerHour: 0, avgDicePerHour: 0,
        avgCoinsPerDay: 0, avgCellsPerDay: 0, avgDicePerDay: 0,
        avgWave: 0, totalRuns: 0
    };
    let totalWaves = 0;
    const coinsPerDay = {}, cellsPerDay = {}, dicePerDay = {};

    let coinsPerHourSum = 0, cellsPerHourSum = 0, dicePerHourSum = 0;
    let validCoinsRunsCount = 0, validCellsRunsCount = 0, validDiceRunsCount = 0;

    runs.forEach(run => {
        totalWaves += run.wave;
        if (run.runDate) {
            coinsPerDay[run.runDate] = (coinsPerDay[run.runDate] || 0) + run.coinsEarned;
            cellsPerDay[run.runDate] = (cellsPerDay[run.runDate] || 0) + run.cellsEarned;
            dicePerDay[run.runDate] = (dicePerDay[run.runDate] || 0) + run.diceEarned;
        }

        const { coinsPerHour, cellsPerHour, dicePerHour } = getPerHourValues(run);
        if (coinsPerHour > 0) {
            coinsPerHourSum += coinsPerHour;
            validCoinsRunsCount++;
        }
        if (cellsPerHour > 0) {
            cellsPerHourSum += cellsPerHour;
            validCellsRunsCount++;
        }
        if (dicePerHour > 0) {
            dicePerHourSum += dicePerHour;
            validDiceRunsCount++;
        }
    });
    const avgCoinsPerHour = validCoinsRunsCount > 0 ? coinsPerHourSum / validCoinsRunsCount : 0;
    const avgCellsPerHour = validCellsRunsCount > 0 ? cellsPerHourSum / validCellsRunsCount : 0;
    const avgDicePerHour = validDiceRunsCount > 0 ? dicePerHourSum / validDiceRunsCount : 0;
    const avgCoinsPerDay = (() => {
        const dailySums = Object.values(coinsPerDay);
        return dailySums.length > 0
            ? dailySums.reduce((a, b) => a + b, 0) / dailySums.length
            : 0;
    })();
    const avgCellsPerDay = (() => {
        const dailySums = Object.values(cellsPerDay);
        return dailySums.length > 0
            ? dailySums.reduce((a, b) => a + b, 0) / dailySums.length
            : 0;
    })();
    const avgDicePerDay = (() => {
        const dailySums = Object.values(dicePerDay);
        return dailySums.length > 0
            ? dailySums.reduce((a, b) => a + b, 0) / dailySums.length
            : 0;
    })();
    const avgWave = runs.length > 0 ? totalWaves / runs.length : 0;
    return {
        avgCoinsPerHour, avgCellsPerHour, avgDicePerHour,
        avgCoinsPerDay, avgCellsPerDay, avgDicePerDay,
        avgWave, totalRuns: runs.length
    };
}

// Prepare line graph data for a set of runs
export function getLineGraphData(runs) {
    const byDate = {};
    runs.forEach(run => {
        if (!run.runDate) return;
        if (!byDate[run.runDate]) byDate[run.runDate] = { coins: 0, cells: 0, dice: 0, seconds: 0, wave: 0, count: 0 };
        byDate[run.runDate].coins += run.coinsEarned;
        byDate[run.runDate].cells += run.cellsEarned;
        byDate[run.runDate].dice += run.diceEarned;
        byDate[run.runDate].seconds += parseTimeToSeconds(run.realTime);
        byDate[run.runDate].wave += run.wave;
        byDate[run.runDate].count += 1;
    });
    const dates = Object.keys(byDate).sort();
    const coinsPerHour = dates.map(date => {
        const { coins, seconds } = byDate[date];
        return seconds > 0 ? coins / (seconds / 3600) : 0;
    });
    const cellsPerHour = dates.map(date => {
        const { cells, seconds } = byDate[date];
        return seconds > 0 ? cells / (seconds / 3600) : 0;
    });
    const dicePerHour = dates.map(date => {
        const { dice, seconds } = byDate[date];
        return seconds > 0 ? dice / (seconds / 3600) : 0;
    });
    const coinsPerDay = dates.map(date => byDate[date].coins);
    const cellsPerDay = dates.map(date => byDate[date].cells);
    const dicePerDay = dates.map(date => byDate[date].dice);
    const avgWave = dates.map(date => byDate[date].count > 0 ? byDate[date].wave / byDate[date].count : 0);

    // Calculate percent changes
    const coinsPerHourChange = getPercentChangeArray(coinsPerHour);
    const cellsPerHourChange = getPercentChangeArray(cellsPerHour);
    const dicePerHourChange = getPercentChangeArray(dicePerHour);
    const coinsPerDayChange = getPercentChangeArray(coinsPerDay);
    const cellsPerDayChange = getPercentChangeArray(cellsPerDay);
    const dicePerDayChange = getPercentChangeArray(dicePerDay);
    const avgWaveChange = getPercentChangeArray(avgWave);

    return {
        dates, coinsPerHour, cellsPerHour, dicePerHour,
        coinsPerDay, cellsPerDay, dicePerDay,
        avgWave,
        coinsPerHourChange, cellsPerHourChange, dicePerHourChange,
        coinsPerDayChange, cellsPerDayChange, dicePerDayChange,
        avgWaveChange
    };
}

// Calculate overall and per-tier stats (avg/max) for a set of runs
export function calculateRunStatistics({
    allRuns,
    usersForFiltering,
    allUserRuns,
}) {
    // Filter runs for selected users
    const runsFilteredByCombinedUsers = usersForFiltering.includes('All Users')
        ? allRuns
        : allRuns.filter(run => usersForFiltering.includes(run.username));

    // KilledBy stats
    const killedByCounts = runsFilteredByCombinedUsers.reduce((acc, run) => {
        const killedBy = run.killedBy || 'Unknown';
        acc[killedBy] = (acc[killedBy] || 0) + 1;
        return acc;
    }, {});
    const sortedKilledBy = Object.entries(killedByCounts).sort(([, a], [, b]) => b - a).slice(0, 10);
    const calculatedKilledByData = { labels: sortedKilledBy.map(([l]) => l), data: sortedKilledBy.map(([, c]) => c) };

    if (runsFilteredByCombinedUsers.length === 0) {
        return {
            overallStats: null, tierComparisonData: {}, uniqueTiers: [], runsForCalculations: [], tierStats: [], killedByData: { labels: [], data: [] },
            overallStatsMax: null, tierComparisonDataMax: {}, tierStatsMax: []
        };
    }

    // --- Averages ---
    let totalCoinsPerHour = 0, totalCellsPerHour = 0, totalDicePerHour = 0, totalWaves = 0, validRunsCount = 0;
    let maxCoinsPerHour = 0, maxCellsPerHour = 0, maxDicePerHour = 0, maxWave = 0;
    runsFilteredByCombinedUsers.forEach(run => {
        const { coinsPerHour, cellsPerHour, dicePerHour } = getPerHourValues(run);
        if (coinsPerHour > 0 || cellsPerHour > 0 || dicePerHour > 0) {
            totalCoinsPerHour += coinsPerHour;
            totalCellsPerHour += cellsPerHour;
            totalDicePerHour += dicePerHour;
            maxCoinsPerHour = Math.max(maxCoinsPerHour, coinsPerHour);
            maxCellsPerHour = Math.max(maxCellsPerHour, cellsPerHour);
            maxDicePerHour = Math.max(maxDicePerHour, dicePerHour);
            validRunsCount++;
        }
        totalWaves += run.wave;
        maxWave = Math.max(maxWave, run.wave);
    });
    const calculatedOverallStats = {
        avgCoinsPerHour: validRunsCount > 0 ? totalCoinsPerHour / validRunsCount : 0,
        avgCellsPerHour: validRunsCount > 0 ? totalCellsPerHour / validRunsCount : 0,
        avgDicePerHour: validRunsCount > 0 ? totalDicePerHour / validRunsCount : 0,
        avgWave: runsFilteredByCombinedUsers.length > 0 ? totalWaves / runsFilteredByCombinedUsers.length : 0,
        totalRuns: runsFilteredByCombinedUsers.length
    };
    const calculatedOverallStatsMax = {
        maxCoinsPerHour: maxCoinsPerHour,
        maxCellsPerHour: maxCellsPerHour,
        maxDicePerHour: maxDicePerHour,
        maxWave: maxWave,
        totalRuns: runsFilteredByCombinedUsers.length
    };

    // --- Per Tier/Per User: Averages and Max ---
    const tierRawData = {};
    const tierRawDataMax = {};
    runsFilteredByCombinedUsers.forEach(run => {
        const tier = run.tier || 'N/A';
        const username = run.username;
        if (!tierRawData[tier]) tierRawData[tier] = {};
        if (!tierRawData[tier][username]) {
            tierRawData[tier][username] = { totalCoinsPerHour: 0, totalCellsPerHour: 0, totalDicePerHour: 0, totalWaves: 0, runCount: 0, validRunsCount: 0 };
        }
        if (!tierRawDataMax[tier]) tierRawDataMax[tier] = {};
        if (!tierRawDataMax[tier][username]) {
            tierRawDataMax[tier][username] = { maxCoinsPerHour: 0, maxCellsPerHour: 0, maxDicePerHour: 0, maxWave: 0 };
        }
        const data = tierRawData[tier][username];
        const dataMax = tierRawDataMax[tier][username];
        const { coinsPerHour, cellsPerHour, dicePerHour } = getPerHourValues(run);
        if (coinsPerHour > 0 || cellsPerHour > 0 || dicePerHour > 0) {
            data.totalCoinsPerHour += coinsPerHour;
            data.totalCellsPerHour += cellsPerHour;
            data.totalDicePerHour += dicePerHour;
            data.validRunsCount++;
            dataMax.maxCoinsPerHour = Math.max(dataMax.maxCoinsPerHour, coinsPerHour);
            dataMax.maxCellsPerHour = Math.max(dataMax.maxCellsPerHour, cellsPerHour);
            dataMax.maxDicePerHour = Math.max(dataMax.maxDicePerHour, dicePerHour);
        }
        data.totalWaves += run.wave;
        data.runCount++;
        dataMax.maxWave = Math.max(dataMax.maxWave, run.wave);
    });

    const finalTierComparisonData = {};
    const finalTierComparisonDataMax = {};
    const tiersFound = new Set();
    Object.keys(tierRawData).forEach(tier => {
        tiersFound.add(tier);
        finalTierComparisonData[tier] = {};
        finalTierComparisonDataMax[tier] = {};
        Object.keys(tierRawData[tier]).forEach(username => {
            const data = tierRawData[tier][username];
            const dataMax = tierRawDataMax[tier][username];
            finalTierComparisonData[tier][username] = {
                avgCoinsPerHour: data.validRunsCount > 0 ? data.totalCoinsPerHour / data.validRunsCount : 0,
                avgCellsPerHour: data.validRunsCount > 0 ? data.totalCellsPerHour / data.validRunsCount : 0,
                avgDicePerHour: data.validRunsCount > 0 ? data.totalDicePerHour / data.validRunsCount : 0,
                avgWave: data.runCount > 0 ? data.totalWaves / data.runCount : 0,
            };
            finalTierComparisonDataMax[tier][username] = {
                maxCoinsPerHour: dataMax.maxCoinsPerHour,
                maxCellsPerHour: dataMax.maxCellsPerHour,
                maxDicePerHour: dataMax.maxDicePerHour,
                maxWave: dataMax.maxWave,
            };
        });
    });
    const uniqueSortedTiers = Array.from(tiersFound).sort((a, b) => (parseInt(a.replace('T', ''), 10) || 0) - (parseInt(b.replace('T', ''), 10) || 0));

    const tierStatsForCurrentSelection = uniqueSortedTiers.map(tier => {
        const runsInTier = allUserRuns.filter(run => (run.tier || 'N/A') === tier);
        const validCount = runsInTier.filter(run => timeToHours(run.realTime) > 0).length;
        const totalCoins = runsInTier.reduce((sum, run) => sum + getPerHourValues(run).coinsPerHour, 0);
        const totalCells = runsInTier.reduce((sum, run) => sum + getPerHourValues(run).cellsPerHour, 0);
        const totalDice = runsInTier.reduce((sum, run) => sum + getPerHourValues(run).dicePerHour, 0);
        const totalWaves = runsInTier.reduce((sum, run) => sum + run.wave, 0);
        const maxCoins = Math.max(...runsInTier.map(run => getPerHourValues(run).coinsPerHour));
        const maxCells = Math.max(...runsInTier.map(run => getPerHourValues(run).cellsPerHour));
        const maxDice = Math.max(...runsInTier.map(run => getPerHourValues(run).dicePerHour));
        const maxWave = Math.max(...runsInTier.map(run => run.wave));
        return {
            tier,
            avgCoinsPerHour: validCount > 0 ? totalCoins / validCount : 0,
            avgCellsPerHour: validCount > 0 ? totalCells / validCount : 0,
            avgDicePerHour: validCount > 0 ? totalDice / validCount : 0,
            avgWave: runsInTier.length > 0 ? totalWaves / runsInTier.length : 0,
            maxCoinsPerHour: isFinite(maxCoins) ? maxCoins : 0,
            maxCellsPerHour: isFinite(maxCells) ? maxCells : 0,
            maxDicePerHour: isFinite(maxDice) ? maxDice : 0,
            maxWave: isFinite(maxWave) ? maxWave : 0,
            runCount: runsInTier.length
        };
    });

    const tierStatsForCurrentSelectionMax = uniqueSortedTiers.map(tier => {
        const runsInTier = allUserRuns.filter(run => (run.tier || 'N/A') === tier);
        const maxCoins = Math.max(...runsInTier.map(run => getPerHourValues(run).coinsPerHour));
        const maxCells = Math.max(...runsInTier.map(run => getPerHourValues(run).cellsPerHour));
        const maxDice = Math.max(...runsInTier.map(run => getPerHourValues(run).dicePerHour));
        const maxWave = Math.max(...runsInTier.map(run => run.wave));
        return {
            tier,
            maxCoinsPerHour: isFinite(maxCoins) ? maxCoins : 0,
            maxCellsPerHour: isFinite(maxCells) ? maxCells : 0,
            maxDicePerHour: isFinite(maxDice) ? maxDice : 0,
            maxWave: isFinite(maxWave) ? maxWave : 0,
            runCount: runsInTier.length
        };
    });

    return {
        overallStats: calculatedOverallStats,
        tierComparisonData: finalTierComparisonData,
        uniqueTiers: uniqueSortedTiers,
        runsForCalculations: runsFilteredByCombinedUsers,
        tierStats: tierStatsForCurrentSelection,
        killedByData: calculatedKilledByData,
        overallStatsMax: calculatedOverallStatsMax,
        tierComparisonDataMax: finalTierComparisonDataMax,
        tierStatsMax: tierStatsForCurrentSelectionMax
    };
}

/**
 * Returns a combined Date object from entryDate and entryTime fields of a run.
 * If either is missing or invalid, returns null.
 * @param {Object} run - The run object with entryDate and entryTime fields.
 * @returns {Date|null}
 */
export function getEntryDateTime(run) {
    if (!run || !run.entryDate || !run.entryTime) return null;
    // entryDate: "YYYY-MM-DD", entryTime: "HH:MM:SS"
    const dateTimeStr = `${run.entryDate}T${run.entryTime}Z`;
    const date = new Date(dateTimeStr);
    return isNaN(date.getTime()) ? null : date;
}

/**
 * Returns the second highest value for a given stat, username, and tier from a list of runs.
 * @param {Array} runs - Array of run objects.
 * @param {string} username
 * @param {string|number} tier
 * @param {function} valueSelector - Function to extract the stat (e.g., run => getPerHourValues(run).coinsPerHour)
 * @param {object|string} [excludeRun] - Optionally exclude a specific run (e.g., the current run or its id)
 * @returns {number|null}
 */
export function getSecondHighestValue(runs, username, tier, valueSelector, excludeRun = null) {
    const filtered = runs
        .filter(run =>
            run.username === username &&
            (run.tier || 'N/A') === (tier || 'N/A') &&
            (!excludeRun || run === excludeRun || run.id === excludeRun ? false : true)
        )
        .map(valueSelector)
        .filter(v => typeof v === 'number' && !isNaN(v));
    if (filtered.length === 0) return null;
    const sorted = filtered.sort((a, b) => b - a);
    return sorted[0] ?? null;
}

/**
 * Returns the percent change for a stat (e.g., coinsPerHour) for a run compared to the user's previous best in the same tier.
 * @param {number} currentValue - The value for the current run.
 * @param {string} statKey - The key for the max stat in the stats object (e.g., 'maxCoinsPerHour').
 * @param {function} valueSelector - Function to extract the stat from a run.
 * @param {object} stats - The stats object (e.g., from calculateRunStatistics).
 * @param {Array} runs - All runs for the user.
 * @param {string} username - The username for filtering.
 * @param {string|number} tier - The tier for filtering.
 * @param {object} [excludeRun] - Optionally exclude a specific run (e.g., the current run).
 * @returns {number|null}
 */

export function getPercentChangeForStat(
  currentValue,
  statKey,
  valueSelector,
  stats,
  runs,
  username,
  tier,
  excludeRun = null
) {
  if (!stats || !stats[statKey]) return null;
  // Find the previous best (second highest) value for this stat
  const previousBest = getSecondHighestValue(runs, username, tier, valueSelector, excludeRun);
  if (previousBest == null) return null;
  return percentChange(currentValue, previousBest);
}

/**
 * Returns the percent change for wave for a run compared to the user's previous best in the same tier.
 * @param {number} currentWave - The wave for the current run.
 * @param {object} stats - The stats object (e.g., from calculateRunStatistics).
 * @param {Array} runs - All runs for the user.
 * @param {string} username - The username for filtering.
 * @param {string|number} tier - The tier for filtering.
 * @param {object} [excludeRun] - Optionally exclude a specific run (e.g., the current run).
 * @returns {number|null}
 */
export function getPercentChangeForWave(
  currentWave,
  stats,
  runs,
  username,
  tier,
  excludeRun = null
) {
  if (!stats || !stats.maxWave) return null;
  // Find the previous best (second highest) wave
  const previousBest = getSecondHighestValue(runs, username, tier, run => run.wave, excludeRun);
  if (previousBest == null) return null;
  return percentChange(currentWave, previousBest);
}

/**
 * Returns the percent change for a total stat (e.g., coinsEarned) for a run compared to the user's previous best in the same tier.
 * @param {number} currentValue - The value for the current run.
 * @param {function} valueSelector - Function to extract the stat from a run.
 * @param {Array} runs - All runs for the user.
 * @param {string} username - The username for filtering.
 * @param {string|number} tier - The tier for filtering.
 * @param {object|string} [excludeRun] - Optionally exclude a specific run (e.g., the current run or its id)
 * @returns {number|null}
 */
export function getPercentChangeForTotalStat(
  currentValue,
  valueSelector,
  runs,
  username,
  tier,
  excludeRun = null
) {
  if (!runs || !runs.length) return null;
  const previousBest = getSecondHighestValue(runs, username, tier, valueSelector, excludeRun);
  if (previousBest == null) return null;
  return percentChange(currentValue, previousBest);
}