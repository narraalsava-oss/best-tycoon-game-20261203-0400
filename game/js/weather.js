// weather.js — weather and day types.
// One job: what tonight is like, and what tomorrow looks like.

// Roll tomorrow's weather: clear is common, storms are rare, and rain
// likes to linger a day (so a bad forecast is a real decision).
function rollWeather(rng, yesterday) {
  const r = rng();
  if (yesterday === 'rain' && r < 0.45) return 'rain';
  if (yesterday === 'storm' && r < 0.30) return 'rain';
  if (r < 0.42) return 'clear';
  if (r < 0.70) return 'cloudy';
  if (r < 0.90) return 'rain';
  return 'storm';
}

// Roll the day type for a day number: festivals cluster on weekends
// (days 6-7, 13-14, 20-21, 27-28) and the Grand Festival lands day 28.
function rollDayType(day, rng) {
  if (day === 28) return 'grand';
  if (day === 27) return 'festival';
  const weekend = day % 7 === 6 || day % 7 === 0;
  if (weekend) return rng() < 0.7 ? 'festival' : 'normal';
  return rng() < 0.12 ? 'festival' : 'normal';
}

// Start a day: set tonight's weather/type from the forecast, roll tomorrow.
function beginDay(day) {
  const rng = makeRng(1000 + day * 77);
  G.weather = G.forecast.weather;
  G.dayType = G.forecast.dayType;
  G.forecast = {
    weather: rollWeather(rng, G.weather),
    dayType: rollDayType(day + 1, rng),
  };
}

// First forecast, rolled when a run starts.
function firstForecast() {
  const rng = makeRng(42);
  G.weather = 'clear';
  G.dayType = 'normal';
  G.forecast = { weather: rollWeather(rng, 'clear'), dayType: rollDayType(2, rng) };
}
