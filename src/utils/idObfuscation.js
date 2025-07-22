// For UUIDs (string IDs)
export function encodeRunId(id) {
    return btoa(id); // Encodes a string to base64
}

export function decodeRunId(encoded) {
    try {
        return atob(encoded); // Decodes base64 to string
    } catch {
        return null;
    }
}