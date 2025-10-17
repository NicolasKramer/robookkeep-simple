// Simple test function to verify client-side tools are working
// Uses Open-Meteo API (no API key required)

export interface GetWeatherParams {
  city: string;
  latitude?: number;
  longitude?: number;
}

export interface WeatherResult extends Record<string, unknown> {
  success: boolean;
  temperature?: number;
  weather_description?: string;
  city?: string;
  error?: string;
}

// Common city coordinates for testing
const CITY_COORDS: Record<string, { lat: number; lon: number }> = {
  london: { lat: 51.5074, lon: -0.1278 },
  "new york": { lat: 40.7128, lon: -74.006 },
  tokyo: { lat: 35.6762, lon: 139.6503 },
  paris: { lat: 48.8566, lon: 2.3522 },
  sydney: { lat: -33.8688, lon: 151.2093 },
  amsterdam: { lat: 52.3676, lon: 4.9041 },
  berlin: { lat: 52.52, lon: 13.405 },
  toronto: { lat: 43.6532, lon: -79.3832 },
};

export async function getWeather(
  params: GetWeatherParams
): Promise<WeatherResult> {
  console.log("[Weather] Function called with params:", params);

  try {
    // Get coordinates
    let lat: number;
    let lon: number;

    if (params.latitude !== undefined && params.longitude !== undefined) {
      lat = params.latitude;
      lon = params.longitude;
    } else {
      // Try to find city in our predefined list
      const cityLower = params.city.toLowerCase().trim();
      const coords = CITY_COORDS[cityLower];

      if (!coords) {
        console.log("[Weather] City not found in predefined list:", params.city);
        return {
          success: false,
          error: `City "${params.city}" not found. Try: London, New York, Tokyo, Paris, Sydney, Amsterdam, Berlin, or Toronto. Or provide latitude and longitude.`,
        };
      }

      lat = coords.lat;
      lon = coords.lon;
    }

    console.log("[Weather] Fetching weather for coordinates:", { lat, lon });

    // Call Open-Meteo API (free, no API key needed)
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
    console.log("[Weather] API URL:", url);

    const response = await fetch(url);

    if (!response.ok) {
      console.error("[Weather] API request failed:", response.status);
      return {
        success: false,
        error: `Weather API returned status ${response.status}`,
      };
    }

    const data = await response.json();
    console.log("[Weather] API response:", data);

    const currentWeather = data.current_weather;

    if (!currentWeather) {
      return {
        success: false,
        error: "No weather data available",
      };
    }

    // Map weather codes to descriptions
    const weatherDescription = getWeatherDescription(
      currentWeather.weathercode
    );

    const result: WeatherResult = {
      success: true,
      temperature: currentWeather.temperature,
      weather_description: weatherDescription,
      city: params.city,
    };

    console.log("[Weather] Returning result:", result);
    return result;
  } catch (error) {
    console.error("[Weather] Error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Map WMO weather codes to descriptions
function getWeatherDescription(code: number): string {
  const descriptions: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    77: "Snow grains",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail",
  };

  return descriptions[code] || `Weather code ${code}`;
}

export async function handleWeatherTool(
  params: GetWeatherParams
): Promise<WeatherResult> {
  console.log("[Weather Tool] Handler invoked");
  return await getWeather(params);
}
