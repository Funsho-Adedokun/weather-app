import React, { useState, useEffect } from "react";
import "./index.css";

const api = {
  key: "1785cb56477d6b245e67cfe383674ac6",
  base: "https://api.openweathermap.org/data/2.5/",
};

function App() {
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [units, setUnits] = useState("metric"); // "metric" or "imperial"
  const [favorites, setFavorites] = useState(() => {
    return JSON.parse(localStorage.getItem("favorites")) || [];
  });

  const fetchWeather = async (searchQuery) => {
    try {
      setLoading(true);
      setError("");

      const weatherRes = await fetch(
        `${api.base}weather?q=${searchQuery}&units=${units}&appid=${api.key}`
      );
      const weatherData = await weatherRes.json();

      if (weatherData.cod !== 200) {
        throw new Error(weatherData.message);
      }

      setWeather(weatherData);

      const forecastRes = await fetch(
        `${api.base}forecast?q=${searchQuery}&units=${units}&appid=${api.key}`
      );
      const forecastData = await forecastRes.json();

      if (forecastData.cod !== "200") {
        throw new Error(forecastData.message);
      }

      setForecast(forecastData);
      setLoading(false);
      setQuery("");
    } catch (err) {
      setLoading(false);
      setError(err.message);
      setWeather(null);
      setForecast(null);
    }
  };

  const fetchWeatherByCoords = async (lat, lon) => {
    try {
      setLoading(true);
      setError("");

      const weatherRes = await fetch(
        `${api.base}weather?lat=${lat}&lon=${lon}&units=${units}&appid=${api.key}`
      );
      const weatherData = await weatherRes.json();

      if (weatherData.cod !== 200) {
        throw new Error(weatherData.message);
      }

      setWeather(weatherData);

      const forecastRes = await fetch(
        `${api.base}forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${api.key}`
      );
      const forecastData = await forecastRes.json();

      if (forecastData.cod !== "200") {
        throw new Error(forecastData.message);
      }

      setForecast(forecastData);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      setError(err.message);
      setWeather(null);
      setForecast(null);
    }
  };

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
        },
        () => {
          fetchWeather("New York"); // fallback
        }
      );
    } else {
      fetchWeather("New York");
    }
  }, [units]);

  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  const search = (evt) => {
    if (evt.key === "Enter" && query.trim() !== "") {
      fetchWeather(query.trim());
    }
  };

  const addFavorite = () => {
    if (weather && !favorites.find((fav) => fav.id === weather.id)) {
      setFavorites([...favorites, weather]);
    }
  };

  const removeFavorite = (id) => {
    setFavorites(favorites.filter((fav) => fav.id !== id));
  };

  const toggleUnits = () => {
    setUnits(units === "metric" ? "imperial" : "metric");
    if (weather) {
      fetchWeather(weather.name);
    }
  };

  const dateBuilder = (dt, timezone) => {
    const localDate = new Date((dt + timezone) * 1000);
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    let day = days[localDate.getUTCDay()];
    let date = localDate.getUTCDate();
    let month = months[localDate.getUTCMonth()];
    let year = localDate.getUTCFullYear();
    let hours = localDate.getUTCHours();
    let minutes = localDate.getUTCMinutes();
    if (minutes < 10) minutes = `0${minutes}`;

    return `${day} ${date} ${month} ${year} | ${hours}:${minutes} local time`;
  };

  const getDailyForecast = () => {
    if (!forecast) return [];

    const daysMap = {};
    forecast.list.forEach((item) => {
      const date = item.dt_txt.split(" ")[0];
      if (!daysMap[date]) {
        daysMap[date] = [];
      }
      daysMap[date].push(item);
    });

    const daily = Object.keys(daysMap).map((date) => {
      const dayData = daysMap[date];
      const midday = dayData.find((d) => d.dt_txt.includes("12:00:00")) || dayData[0];
      return midday;
    });

    return daily.slice(1, 6);
  };

  return (
    <div
      className={
        weather
          ? weather.main.temp > (units === "metric" ? 16 : 60)
            ? "app warm"
            : "app"
          : "app"
      }
    >
      <main>
        <div className="search-box">
          <input
            type="text"
            className="search-bar"
            placeholder="Search..."
            onChange={(e) => setQuery(e.target.value)}
            value={query}
            onKeyPress={search}
            disabled={loading}
            aria-label="Search city"
          />
          {query && (
            <button
              className="clear-btn"
              onClick={() => setQuery("")}
              aria-label="Clear search input"
              type="button"
            >
              ✕
            </button>
          )}
        </div>

        <div className="unit-toggle">
          <button onClick={toggleUnits}>
            Switch to {units === "metric" ? "°F" : "°C"}
          </button>
        </div>

        {loading && <div className="loading">Loading...</div>}

        {error && <div className="error">{error}</div>}

        {weather && !loading && (
          <>
            <div className="location-box">
              <div className="location">
                {weather.name}, {weather.sys.country}
              </div>
              <div className="date">{dateBuilder(weather.dt, weather.timezone)}</div>
            </div>

            <div className="weather-box">
              <div className="temp">
                {Math.round(weather.main.temp)}°{units === "metric" ? "C" : "F"}
              </div>
              <div className="weather">
                <img
                  src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@2x.png`}
                  alt={weather.weather[0].description}
                  title={weather.weather[0].description}
                />
                {weather.weather[0].main}
              </div>
              <div className="details">
                <p>
                  Feels like: {Math.round(weather.main.feels_like)}°
                  {units === "metric" ? "C" : "F"}
                </p>
                <p>Humidity: {weather.main.humidity}%</p>
                <p>
                  Wind Speed: {weather.wind.speed}{" "}
                  {units === "metric" ? "m/s" : "mph"}
                </p>
              </div>
              <button className="fav-btn" onClick={addFavorite}>
                Add to Favorites
              </button>
            </div>

            {forecast && (
              <div className="forecast">
                <h3>5 Day Forecast</h3>
                <div className="forecast-days">
                  {getDailyForecast().map((day) => (
                    <div key={day.dt} className="forecast-day">
                      <div>
                        {new Date(day.dt * 1000).toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                      <img
                        src={`https://openweathermap.org/img/wn/${day.weather[0].icon}.png`}
                        alt={day.weather[0].description}
                        title={day.weather[0].description}
                      />
                      <div>
                        {Math.round(day.main.temp)}°
                        {units === "metric" ? "C" : "F"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {favorites.length > 0 && (
              <div className="favorites">
                <h3>Favorite Locations</h3>
                <ul>
                  {favorites.map((fav) => (
                    <li key={fav.id}>
                      <button onClick={() => fetchWeather(fav.name)}>
                        {fav.name}, {fav.sys.country}
                      </button>
                      <button
                        className="remove-fav"
                        onClick={() => removeFavorite(fav.id)}
                        aria-label={`Remove ${fav.name} from favorites`}
                      >
                        ✕
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
