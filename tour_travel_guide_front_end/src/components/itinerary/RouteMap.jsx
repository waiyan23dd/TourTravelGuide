import { useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { toLeaflet } from "./utils";

const pin = (color, label) =>
  L.divIcon({
    className: "totrip-map-pin-wrap",
    html: `<div class="totrip-map-pin ${color}">${label}</div>`,
    iconSize: [30, 38],
    iconAnchor: [15, 34],
  });
const startIcon = pin("pin-start", "S");
const endIcon = pin("pin-end", "E");
const stopIcon = pin("pin-stop", "•");

function FitBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points.length)
      map.fitBounds(points, { padding: [32, 32], maxZoom: 14 });
  }, [map, points]);
  return null;
}

export default function RouteMap({
  stops = [],
  route = null,
  routes = [],
  selectedRoute = 0,
  height = 340,
}) {
  const points = stops
    .filter(
      (s) =>
        Number.isFinite(Number(s.latitude)) &&
        Number.isFinite(Number(s.longitude)),
    )
    .map((s) => [Number(s.latitude), Number(s.longitude)]);
  const activeRoutes = routes.length ? routes : route ? [route] : [];
  const activeGeometry = toLeaflet(
    activeRoutes[selectedRoute]?.geometry ||
      activeRoutes[0]?.geometry ||
      route?.geometry,
  );
  const allGeometry = activeRoutes
    .map((r) => toLeaflet(r.geometry))
    .filter((x) => x.length);
  const bounds = [...points, ...activeGeometry];
  const center = points[0] || [21.9588, 96.0891];
  return (
    <div className="route-map" style={{ height }}>
      <MapContainer
        center={center}
        zoom={12}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((position, i) => (
          <Marker
            key={`${position.join(",")}-${i}`}
            position={position}
            icon={
              i === 0 ? startIcon : i === points.length - 1 ? endIcon : stopIcon
            }
          >
            <Popup>
              <strong>{stops[i]?.name || `Stop ${i + 1}`}</strong>
            </Popup>
          </Marker>
        ))}
        {allGeometry.map((line, i) => (
          <Polyline
            key={i}
            positions={line}
            pathOptions={{
              color: i === selectedRoute ? "#c92f3b" : "#9ca3af",
              weight: i === selectedRoute ? 6 : 3,
              opacity: i === selectedRoute ? 0.95 : 0.55,
              dashArray: i === selectedRoute ? undefined : "7 8",
            }}
          />
        ))}
        {!allGeometry.length && activeGeometry.length > 1 && (
          <Polyline
            positions={activeGeometry}
            pathOptions={{ color: "#c92f3b", weight: 5 }}
          />
        )}
        {bounds.length > 1 && <FitBounds points={bounds} />}
      </MapContainer>
      <div className="map-legend">
        <span>
          <i className="legend-start" /> Start
        </span>
        <span>
          <i className="legend-end" /> Destination
        </span>
        <span>
          <i className="legend-route" /> OSRM route
        </span>
      </div>
    </div>
  );
}
