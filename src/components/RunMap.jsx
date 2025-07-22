import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css'; // Import Leaflet CSS
import L from 'leaflet'; // Import Leaflet itself for custom icons

// Fix for default marker icons not showing up with Leaflet/React-Leaflet
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to fit map bounds to the polyline
function FitBoundsToPolyline({ positions }) {
    const map = useMap();
    useEffect(() => {
        if (positions && positions.length > 0) {
            const bounds = L.latLngBounds(positions.map(p => [p.lat, p.lng]));
            map.fitBounds(bounds, { padding: [50, 50] }); // Add padding for better view
        }
    }, [positions, map]);
    return null;
}

function RunMap({ route }) {
    if (!route || route.length === 0) {
        return <p className="text-center text-gray-600 dark:text-gray-400">No route data available for this run.</p>;
    }

    // Convert route data to Leaflet LatLng format: [[lat1, lng1], [lat2, lng2], ...]
    const polylinePositions = route.map(point => [point.lat, point.lng]);

    // Determine initial center and zoom (can be refined by fitting bounds)
    const initialCenter = polylinePositions[0] || [38.9072, -77.0369]; // Default to a general area if no route

    return (
        <div className="w-full h-96 bg-gray-200 dark:bg-gray-700 rounded-lg shadow-inner overflow-hidden">
            <MapContainer
                center={initialCenter}
                zoom={13}
                scrollWheelZoom={true}
                className="h-full w-full"
            >
                <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {/* Dark mode friendly tile layer (requires changing URL and attribution)
        <TileLayer
            attribution='&copy; <a href="https://stadiamaps.com/" target="_blank">Stadia Maps</a> &copy; <a href="https://openmaptiles.org/" target="_blank">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png"
        />
        */}
                <Polyline positions={polylinePositions} color="#3b82f6" weight={5} /> {/* blue-500 */}

                {/* Start Marker */}
                {polylinePositions.length > 0 && (
                    <Marker position={polylinePositions[0]} />
                )}
                {/* End Marker */}
                {polylinePositions.length > 1 && (
                    <Marker position={polylinePositions[polylinePositions.length - 1]} />
                )}

                {/* Fit map to the entire route */}
                <FitBoundsToPolyline positions={polylinePositions} />
            </MapContainer>
        </div>
    );
}

export default RunMap;