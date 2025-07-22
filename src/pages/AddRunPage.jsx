import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { unformatLargeNumber } from '../data/runs';
import { encodeRunId } from '../utils/idObfuscation';
import { Helmet } from '@dr.pogodin/react-helmet';

const convertDisplayTimeToHms = (displayTime) => {
    if (typeof displayTime !== 'string') return '00:00:00';
    let hours = 0, minutes = 0, seconds = 0;

    const hourMatch = displayTime.match(/(\d+)\s*h/);
    if (hourMatch) hours = parseInt(hourMatch[1], 10);

    const minMatch = displayTime.match(/(\d+)\s*m/);
    if (minMatch) minutes = parseInt(minMatch[1], 10);

    const secMatch = displayTime.match(/(\d+)\s*s/);
    if (secMatch) seconds = parseInt(secMatch[1], 10);

    return [
        String(hours).padStart(2, '0'),
        String(minutes).padStart(2, '0'),
        String(seconds).padStart(2, '0')
    ].join(':');
};

function AddRunPage() {
    const [screenshotFile, setScreenshotFile] = useState(null);
    const [screenshotPreview, setScreenshotPreview] = useState(null);
    const [extractedData, setExtractedData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const { authToken, user } = useAuth();

    useEffect(() => {
        if (extractedData && !extractedData.runDate) {
            setExtractedData(prev => ({
                ...prev,
                runDate: new Date().toISOString().split('T')[0]
            }));
        }
    }, [extractedData]);

    useEffect(() => {
        return () => {
            if (screenshotPreview) {
                URL.revokeObjectURL(screenshotPreview);
            }
        };
    }, [screenshotPreview]);

    const handleScreenshotChange = (e) => {
        const file = e.target.files[0];
        setScreenshotFile(file);
        setExtractedData(null);

        if (file) {
            const previewUrl = URL.createObjectURL(file);
            setScreenshotPreview(previewUrl);
        } else {
            setScreenshotPreview(null);
        }
    };

    const handleExtractData = async () => {
        if (!user || !user.username) {
            setError('You must be logged in to extract data from an image.');
            return;
        }
        if (!screenshotFile) {
            setError('Please select a screenshot file.');
            return;
        }
        setLoading(true);
        setError('');
        const formData = new FormData();
        formData.append('screenshot', screenshotFile);
        formData.append('lastModified', screenshotFile.lastModified);

        try {
            const response = await fetch('/api/process-run', {
                method: 'POST',
                body: formData,
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Failed to extract data.');
            }
            setExtractedData(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleDataChange = (e) => {
        setExtractedData({
            ...extractedData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmitRun = async () => {
        if (!extractedData) {
            setError('No data to submit.');
            return;
        }
        setLoading(true);
        setError('');

        if (!user || !user.username) {
            setError('You must be logged in to submit a run.');
            setLoading(false);
            return;
        }

        // Prepare the run data
        const submissionData = {
            ...extractedData,
            username: user.username,
            realTime: convertDisplayTimeToHms(extractedData.displayTime),
            coinsEarned: unformatLargeNumber(extractedData.coinsEarned),
            cellsEarned: parseInt(unformatLargeNumber(extractedData.cellsEarned), 10),
            diceEarned: parseInt(unformatLargeNumber(extractedData.diceEarned), 10),
            wave: parseInt(extractedData.wave, 10)
        };

        // If screenshotFile is present, convert to base64 and add to payload
        if (screenshotFile) {
            try {
                const base64 = await fileToBase64(screenshotFile);
                submissionData.screenshotBase64 = base64.split(',')[1]; // Remove data:mime/type;base64, prefix
                submissionData.screenshotMimeType = screenshotFile.type;
            } catch (error) {
                console.error('Error converting screenshot to base64:', error);
                setError('Failed to process screenshot file.');
                setLoading(false);
                return;
            }
        }

        try {
            const response = await fetch('/api/runs', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authToken}`
                },
                body: JSON.stringify(submissionData),
            });
            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || 'Failed to submit run.');
            }
            // Use the obfuscated run id for navigation
            const runId = result.run?.id || submissionData.id;
            navigate(`/runs/${encodeRunId(runId)}`);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Helper to convert file to base64
    function fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    return (
        <div className="container mx-auto p-4 py-8">
            <Helmet>
                <title>Add Run | Tower Run Tracker</title>
                <meta name="description" content="Add Run page for submitting and tracking run data on Tower Run Tracker" />
                <meta property="og:title" content="Add Run | Tower Run Tracker" />
            </Helmet>
            <h1 className="text-4xl font-extrabold mb-8 text-center">Add New Run via Screenshot</h1>
            <div className="max-w-2xl mx-auto bg-white dark:bg-gray-800 p-8 rounded-lg shadow-xl border">
                <div className="mb-6">
                    <label className="block text-lg font-semibold mb-2">1. Upload Screenshot</label>
                    <input
                        type="file"
                        accept="image/*"
                        onChange={handleScreenshotChange}
                        className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    {screenshotPreview && <img src={screenshotPreview} alt="Screenshot Preview" className="mt-4 rounded-lg shadow-md max-w-full h-auto" />}
                </div>

                <div className="text-center mb-6">
                    <button
                        onClick={handleExtractData}
                        disabled={!screenshotFile || loading}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-full disabled:opacity-50"
                    >
                        {loading ? 'Processing...' : '2. Extract Data from Image'}
                    </button>
                </div>

                {error && <p className="text-red-500 text-center mb-4">{error}</p>}

                {extractedData && (
                    <div>
                        <h2 className="text-2xl font-bold mb-4">3. Verify Extracted Data</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.entries(extractedData).map(([key, value]) => (
                                <div key={key}>
                                    <label className="block text-sm font-bold mb-1 capitalize">{key.replace(/([A-Z])/g, ' $1')}</label>
                                    <input
                                        type={key === 'runDate' ? 'date' : 'text'}
                                        name={key}
                                        value={value}
                                        onChange={handleDataChange}
                                        readOnly={key === 'id'}
                                        className="shadow appearance-none border rounded w-full py-2 px-3 leading-tight focus:outline-none dark:bg-gray-700 dark:border-gray-600"
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="mt-4">
                            <label className="block text-sm font-bold mb-1">Notes</label>
                            <textarea
                                name="notes"
                                value={extractedData.notes || ''}
                                onChange={handleDataChange}
                                rows={3}
                                className="shadow appearance-none border rounded w-full py-2 px-3 leading-tight focus:outline-none dark:bg-gray-700 dark:border-gray-600"
                                placeholder="Add any notes about this run..."
                            />
                        </div>
                        <div className="mt-4">
                            <label className="block text-sm font-bold mb-1">Tags (comma-separated)</label>
                            <input
                                type="text"
                                name="tags"
                                value={extractedData.tags || ''}
                                onChange={handleDataChange}
                                className="shadow appearance-none border rounded w-full py-2 px-3 leading-tight focus:outline-none dark:bg-gray-700 dark:border-gray-600"
                                placeholder="e.g. T5, challenge, fast"
                            />
                        </div>
                        <div className="text-center mt-6">
                            <button
                                onClick={handleSubmitRun}
                                disabled={loading}
                                className="bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-full disabled:opacity-50"
                            >
                                {loading ? 'Submitting...' : '4. Submit Run'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default AddRunPage;