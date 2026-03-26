import { CircleMarker, MapContainer, Popup, TileLayer } from "react-leaflet";
import { formatNumber, getAqiColor, getAqiLabel } from "../utils/helpers";

export default function MapView({ data }) {
  return (
    <section className="map-card">
      <header className="section-heading">
        <h3>Global AQI Map</h3>
        <p>Marker color = AQI severity, marker size = latest CO2 volume.</p>
      </header>

      <div className="map-shell">
        <MapContainer center={[20, 0]} zoom={2} minZoom={2} className="map-view">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {data.map((item) => {
            const radius = item.latestCo2
              ? Math.max(6, Math.min(20, Math.sqrt(item.latestCo2) / 2))
              : 8;

            return (
              <CircleMarker
                key={item.code}
                center={[item.lat, item.lon]}
                radius={radius}
                pathOptions={{
                  color: getAqiColor(item.aqi),
                  fillColor: getAqiColor(item.aqi),
                  fillOpacity: 0.55,
                  weight: 2,
                }}
              >
                <Popup>
                  <strong>{item.name}</strong>
                  <br />
                  AQI: {formatNumber(item.aqi, 0)} ({getAqiLabel(item.aqi)})
                  <br />
                  Temp: {formatNumber(item.temp, 1)} °C
                  <br />
                  PM2.5: {formatNumber(item.pm25, 1)}
                  <br />
                  Latest CO2: {formatNumber(item.latestCo2, 1)}
                </Popup>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>

      <div className="aqi-legend">
        <span className="legend-item legend-good">Good</span>
        <span className="legend-item legend-moderate">Moderate</span>
        <span className="legend-item legend-unhealthy">Unhealthy</span>
        <span className="legend-item legend-very-unhealthy">Very Unhealthy</span>
        <span className="legend-item legend-hazardous">Hazardous</span>
      </div>
    </section>
  );
}

