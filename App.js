import React, { useState } from "react";
import "./App.css";

function App() {
  const [query, setQuery] = useState("");
  const [forecast, setForecast] = useState(null);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setError("Enter a city or place name");
      return;
    }
    setError("");
    setLoading(true);
    setForecast(null);
    setLocation(null);

    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=1&language=en&format=json`
      );
      if (!geoRes.ok) throw new Error("Geocoding failed");
      const geoJson = await geoRes.json();
      if (!geoJson.results || geoJson.results.length === 0) {
        throw new Error("Location not found");
      }
      const best = geoJson.results[0];
      setLocation({
        name: best.name,
        country: best.country,
        admin1: best.admin1,
        latitude: best.latitude,
        longitude: best.longitude
      });

      const wxRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${best.latitude}&longitude=${best.longitude}&current_weather=true&hourly=temperature_2m,relative_humidity_2m,weathercode&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`
      );
      if (!wxRes.ok) throw new Error("Weather fetch failed");
      const wxJson = await wxRes.json();
      setForecast(wxJson);
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const formatPlace = (loc) => {
    if (!loc) return "";
    return [loc.name, loc.admin1, loc.country].filter(Boolean).join(", ");
  };

  const toC = (v) => `${Math.round(v)}°C`;

  return (
    <div className="App">
      <div className="container">
        <h1 className="app-title">Weather Forecast</h1>

        <div className="form-section">
          <h2 className="section-title">Search Location</h2>
          <form onSubmit={handleSearch} className="item-form">
            <div className="form-group">
              <label htmlFor="query" className="form-label">City or Place</label>
              <input
                type="text"
                id="query"
                name="query"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="form-input"
                placeholder="e.g., London, Nairobi, New York"
              />
            </div>
            <button type="submit" className="btn btn-submit" disabled={loading}>
              {loading ? "Searching..." : "Get Forecast"}
            </button>
          </form>
          {error && <p className="no-items" role="alert">{error}</p>}
        </div>

        <div className="list-section">
          <h2 className="section-title">Results</h2>
          {!forecast && !loading && !error && (
            <p className="no-items">Enter a location to see the forecast.</p>
          )}

          {location && forecast && (
            <div className="items-list">
              <div className="item-card">
                <div className="item-header">
                  <h3 className="item-name">{formatPlace(location)}</h3>
                </div>
                {forecast.current_weather && (
                  <div>
                    <p className="item-description">Current temperature</p>
                    <div className="item-quantity">
                      <span className="quantity-label">Now:</span>
                      <span className="quantity-value">{toC(forecast.current_weather.temperature)}</span>
                    </div>
                  </div>
                )}
              </div>

              {forecast.daily && (
                <div className="item-card">
                  <div className="item-header">
                    <h3 className="item-name">Next 7 Days</h3>
                  </div>
                  <div className="items-list">
                    {forecast.daily.time.map((day, idx) => (
                      <div key={day} className="item-card">
                        <div className="item-header">
                          <h4 className="item-name">{new Date(day).toLocaleDateString()}</h4>
                        </div>
                        <div className="item-quantity">
                          <span className="quantity-label">High:</span>
                          <span className="quantity-value">{toC(forecast.daily.temperature_2m_max[idx])}</span>
                        </div>
                        <div className="item-quantity" style={{ marginTop: 8 }}>
                          <span className="quantity-label">Low:</span>
                          <span className="quantity-value">{toC(forecast.daily.temperature_2m_min[idx])}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
