import { getCache, setCache } from "./cache";
import Papa from "papaparse";
import { safeNumber } from "../utils/helpers";

const WEATHER_ENDPOINT = "https://api.open-meteo.com/v1/forecast";
const AIR_QUALITY_ENDPOINT = "https://air-quality-api.open-meteo.com/v1/air-quality";
const CO2_ENDPOINT =
  "https://raw.githubusercontent.com/owid/co2-data/master/owid-co2-data.csv";

const ENV_TTL = 20 * 60 * 1000;
const CO2_TTL = 12 * 60 * 60 * 1000;

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.json();
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return response.text();
}

export async function fetchEnvironmentalSnapshot(country) {
  const key = `env-${country.code}`;
  const cached = getCache(key);
  if (cached) {
    return cached;
  }

  const weatherUrl =
    `${WEATHER_ENDPOINT}?latitude=${country.lat}&longitude=${country.lon}` +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m&timezone=auto";

  const airQualityUrl =
    `${AIR_QUALITY_ENDPOINT}?latitude=${country.lat}&longitude=${country.lon}` +
    "&current=us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide&timezone=auto";

  const [weather, air] = await Promise.all([
    fetchJson(weatherUrl),
    fetchJson(airQualityUrl),
  ]);

  const result = {
    ...country,
    temp: safeNumber(weather?.current?.temperature_2m, null),
    feelsLike: safeNumber(weather?.current?.apparent_temperature, null),
    humidity: safeNumber(weather?.current?.relative_humidity_2m, null),
    aqi: safeNumber(air?.current?.us_aqi, null),
    pm25: safeNumber(air?.current?.pm2_5, null),
    pm10: safeNumber(air?.current?.pm10, null),
    carbonMonoxide: safeNumber(air?.current?.carbon_monoxide, null),
    nitrogenDioxide: safeNumber(air?.current?.nitrogen_dioxide, null),
    updatedAt: weather?.current?.time || air?.current?.time || null,
  };

  setCache(key, result, ENV_TTL);
  return result;
}

export async function fetchEnvironmentalBatch(countries) {
  const requests = countries.map((country) => fetchEnvironmentalSnapshot(country));
  const settled = await Promise.allSettled(requests);

  return settled
    .filter((entry) => entry.status === "fulfilled")
    .map((entry) => entry.value);
}

export async function fetchCO2Data(countryCodes) {
  const sortedCodes = [...countryCodes].sort().join(",");
  const key = `co2-${sortedCodes}`;
  const cached = getCache(key);
  if (cached) {
    return cached;
  }

  const csvText = await fetchText(CO2_ENDPOINT);
  const allowedCodes = new Set(countryCodes);
  const rows = [];

  Papa.parse(csvText, {
    header: true,
    skipEmptyLines: true,
    step: ({ data }) => {
      if (!allowedCodes.has(data.iso_code)) {
        return;
      }

      const year = safeNumber(data.year, null);
      const co2 = safeNumber(data.co2, null);

      if (year === null || co2 === null) {
        return;
      }

      rows.push({
        country: data.country,
        isoCode: data.iso_code,
        year,
        co2,
      });
    },
  });

  setCache(key, rows, CO2_TTL);
  return rows;
}
