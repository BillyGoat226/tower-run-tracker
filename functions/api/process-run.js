// functions/api/process-run.js

export async function onRequestPost({ request, env }) {
    const GEMINI_API_KEY = env.GEMINI_API_KEY;
    if (!GEMINI_API_KEY) {
        return new Response(
            JSON.stringify({ error: 'Gemini API key not configured.' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }

    const formData = await request.formData();
    const file = formData.get('screenshot');
    const lastModified = formData.get('lastModified');

    if (!file) {
        return new Response(
            JSON.stringify({ error: 'No screenshot file provided.' }),
            { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Image = bufferToBase64(arrayBuffer);

    const geminiBody = {
        contents: [
            {
                parts: [
                    {
                        text: "Extract the following fields from the image of the game 'The Tower - Idle Tower Defense' end-of-run screen: Tier, Wave, Coins Earned, Cells Earned, Reroll Shards Earned, the entity that killed the player, and the human-readable Real Time string (not Game Time; Real Time is displayed below Game Time). Return the data as a JSON object with these exact keys: tier, wave, coinsEarned, cellsEarned, diceEarned (from 'Reroll Shards Earned'), killedBy, displayTime (set to Real Time only). Do not use Game Time for displayTime."
                    },
                    {
                        inline_data: {
                            mime_type: file.type,
                            data: base64Image
                        }
                    }
                ]
            }
        ],
        generationConfig: {
            responseMimeType: "application/json"
        }
    };

    try {
        const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(geminiBody),
        });

        if (!geminiResponse.ok) {
            const errorText = await geminiResponse.text();
            throw new Error(`Gemini API error: ${errorText}`);
        }

        const geminiData = await geminiResponse.json();
        const extractedText = geminiData.candidates[0].content.parts[0].text;
        const extractedJson = JSON.parse(extractedText);

        const lastModifiedDate = new Date(parseInt(lastModified, 10));
        const runDate = lastModifiedDate.toISOString().split('T')[0];

        extractedJson.id = crypto.randomUUID();
        extractedJson.runDate = runDate;

        return new Response(JSON.stringify(extractedJson), {
            headers: { 'Content-Type': 'application/json' },
        });

    } catch (error) {
        console.error('Error processing with Gemini:', error);
        return new Response(
            JSON.stringify({ error: 'Failed to process screenshot with Gemini.' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
    }
}

function bufferToBase64(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}