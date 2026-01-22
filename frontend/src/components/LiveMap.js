import { MapContainer, TileLayer, Marker, Popup, Polygon, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect } from 'react';
import { MapPin, Activity } from 'lucide-react';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const createCustomIcon = (status) => {
  const color = status === 'active' ? '#3b82f6' : status === 'inactive' ? '#71717a' : '#eab308';
  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="position: relative;">
        <div style="
          width: 24px;
          height: 24px;
          background-color: ${color};
          border: 3px solid #fff;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        "></div>
        <div style="
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 8px;
          height: 8px;
          background-color: #fff;
          border-radius: 50%;
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        "></div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

function MapUpdater({ personnel }) {
  const map = useMap();

  useEffect(() => {
    if (personnel.length > 0) {
      const bounds = personnel.map(p => [p.latitude, p.longitude]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  }, [personnel, map]);

  return null;
}

export default function LiveMap({ personnel, zones, onSelectPersonnel, selectedPersonnel }) {
  const defaultCenter = [40.7128, -74.0060];

  const getZoneColor = (type) => {
    switch (type) {
      case 'safe':
        return '#22c55e';
      case 'restricted':
        return '#eab308';
      case 'danger':
        return '#ef4444';
      default:
        return '#3b82f6';
    }
  };

  return (
    <div className="w-full h-full relative z-0" data-testid="live-map">
      <MapContainer
        center={defaultCenter}
        zoom={15}
        style={{ height: '100%', width: '100%', zIndex: 0 }}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        <MapUpdater personnel={personnel} />

        {zones.map((zone) => (
          <Polygon
            key={zone.id}
            positions={zone.coordinates}
            pathOptions={{
              color: getZoneColor(zone.zone_type),
              fillColor: getZoneColor(zone.zone_type),
              fillOpacity: 0.1,
              weight: 2,
            }}
          >
            <Popup>
              <div className="text-foreground font-body">
                <h3 className="font-semibold">{zone.name}</h3>
                <p className="text-xs text-muted-foreground capitalize">{zone.zone_type} zone</p>
              </div>
            </Popup>
          </Polygon>
        ))}

        {personnel.map((person) => (
          <Marker
            key={person.id}
            position={[person.latitude, person.longitude]}
            icon={createCustomIcon(person.status)}
            eventHandlers={{
              click: () => onSelectPersonnel(person),
            }}
          >
            <Popup>
              <div className="font-body" data-testid={`personnel-popup-${person.id}`}>
                <h3 className="font-semibold text-foreground">{person.name}</h3>
                <p className="text-xs text-muted-foreground">{person.employee_id}</p>
                <p className="text-xs text-muted-foreground">{person.department}</p>
                <div className="flex items-center gap-1 mt-1">
                  <div className={`w-2 h-2 rounded-full ${
                    person.status === 'active' ? 'bg-success' : 'bg-muted-foreground'
                  }`}></div>
                  <span className="text-xs capitalize">{person.status}</span>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <div className="absolute top-4 left-4 z-[1000]">
        <div className="bg-black/80 backdrop-blur-md border border-white/10 rounded-lg p-4 shadow-xl">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-heading font-semibold text-foreground">Live Tracking</h3>
          </div>
          <div className="space-y-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary"></div>
              <span>Active</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-muted-foreground"></div>
              <span>Inactive</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
