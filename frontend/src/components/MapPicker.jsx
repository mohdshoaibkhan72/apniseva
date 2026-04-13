import React, { useState, useCallback, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, Marker, Circle } from '@react-google-maps/api';

const containerStyle = {
  width: '100%',
  height: '300px',
  borderRadius: '12px',
};

const MAP_LIBRARIES = ['places'];

const MapPicker = ({ 
  center = { lat: 28.6139, lng: 77.2090 }, 
  onLocationSelect, 
  radius = 5,
  showRadius = false 
}) => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "",
    libraries: MAP_LIBRARIES
  });

  const [markerPos, setMarkerPos] = useState(center);

  useEffect(() => {
    setMarkerPos(center);
  }, [center]);

  const onMapClick = useCallback((e) => {
    const newPos = {
      lat: e.latLng.lat(),
      lng: e.latLng.lng(),
    };
    setMarkerPos(newPos);
    if (onLocationSelect) onLocationSelect(newPos);
  }, [onLocationSelect]);

  const onMarkerDragEnd = (e) => {
    const newPos = {
      lat: e.latLng.lat(),
      lng: e.latLng.lng(),
    };
    setMarkerPos(newPos);
    if (onLocationSelect) onLocationSelect(newPos);
  };

  return isLoaded ? (
    <div className="map-picker-container">
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={center}
        zoom={13}
        onClick={onMapClick}
        options={{
            disableDefaultUI: true,
            zoomControl: true,
        }}
      >
        <Marker
          position={markerPos}
          draggable={true}
          onDragEnd={onMarkerDragEnd}
        />
        {showRadius && (
          <Circle
            center={markerPos}
            radius={radius * 1000} // radius in meters
            options={{
              fillColor: '#3B82F6',
              fillOpacity: 0.2,
              strokeColor: '#3B82F6',
              strokeOpacity: 0.5,
              strokeWeight: 1,
            }}
          />
        )}
      </GoogleMap>
    </div>
  ) : <div className="map-placeholder">Loading Map...</div>;
};

export default React.memo(MapPicker);
