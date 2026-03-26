export function getAqiColor(aqi) {
  if (aqi === null || aqi === undefined) return "#7a8a99";
  if (aqi <= 50) return "#22c55e";
  if (aqi <= 100) return "#facc15";
  if (aqi <= 150) return "#f97316";
  if (aqi <= 200) return "#ef4444";
  if (aqi <= 300) return "#7c3aed";
  return "#7f1d1d";
}

export function getAqiLabel(aqi) {
  if (aqi === null || aqi === undefined) return "No data";
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy (Sensitive)";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very unhealthy";
  return "Hazardous";
}

export function safeNumber(value, fallback = 0) {
  const num = Number(value);
  return isNaN(num) ? fallback : num;
}

export function formatNumber(value, digits = 1) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return "N/A";
  }

  return Number(value).toLocaleString(undefined, {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

export function filterCountries(countries, { continent, search }) {
  const query = search.trim().toLowerCase();

  return countries.filter((country) => {
    const byContinent = continent === "All" || country.continent === continent;
    if (!byContinent) {
      return false;
    }

    if (!query) {
      return true;
    }

    return (
      country.name.toLowerCase().includes(query) ||
      country.code.toLowerCase().includes(query) ||
      country.city.toLowerCase().includes(query)
    );
  });
}

export function resolveStartYear(maxYear, period) {
  if (!maxYear) {
    return null;
  }

  return maxYear - Number(period) + 1;
}

export function buildCO2Series(rows, startYear, allowedCodes) {
  const codes = new Set(allowedCodes);
  const series = new Map();

  for (const row of rows) {
    if (!codes.has(row.isoCode)) {
      continue;
    }

    if (startYear && row.year < startYear) {
      continue;
    }

    if (!series.has(row.isoCode)) {
      series.set(row.isoCode, []);
    }

    series.get(row.isoCode).push(row);
  }

  for (const [code, countryRows] of series.entries()) {
    series.set(
      code,
      countryRows.sort((a, b) => a.year - b.year)
    );
  }

  return series;
}

export function buildAverageTrend(seriesByCountry) {
  const years = new Map();

  for (const countryRows of seriesByCountry.values()) {
    for (const row of countryRows) {
      if (!years.has(row.year)) {
        years.set(row.year, { sum: 0, count: 0 });
      }

      const item = years.get(row.year);
      item.sum += row.co2;
      item.count += 1;
    }
  }

  return [...years.entries()]
    .map(([year, item]) => ({
      year,
      co2: item.count ? item.sum / item.count : null,
    }))
    .sort((a, b) => a.year - b.year);
}

export function getLatestCO2ByCountry(rows) {
  const latest = new Map();

  for (const row of rows) {
    if (!latest.has(row.isoCode) || latest.get(row.isoCode).year < row.year) {
      latest.set(row.isoCode, row);
    }
  }

  return latest;
}

export function buildTopBarData(countries, latestCO2Map) {
  return countries
    .map((country) => ({
      name: country.name,
      code: country.code,
      co2: latestCO2Map.get(country.code)?.co2 ?? null,
    }))
    .filter((item) => item.co2 !== null)
    .sort((a, b) => b.co2 - a.co2)
    .slice(0, 12);
}

export function buildComparisonData(firstRows, secondRows, firstName, secondName) {
  const byYear = new Map();

  for (const row of firstRows) {
    if (!byYear.has(row.year)) {
      byYear.set(row.year, { year: row.year, first: null, second: null });
    }
    byYear.get(row.year).first = row.co2;
  }

  for (const row of secondRows) {
    if (!byYear.has(row.year)) {
      byYear.set(row.year, { year: row.year, first: null, second: null });
    }
    byYear.get(row.year).second = row.co2;
  }

  return [...byYear.values()]
    .sort((a, b) => a.year - b.year)
    .map((row) => ({
      ...row,
      [firstName]: row.first,
      [secondName]: row.second,
    }));
}

export function calcEnvironmentalSummary(countriesWithEnv, latestCO2Map) {
  if (!countriesWithEnv.length) {
    return {
      avgAqi: null,
      avgTemp: null,
      hottestCountry: null,
      highestCo2Country: null,
    };
  }

  let aqiSum = 0;
  let aqiCount = 0;
  let tempSum = 0;
  let tempCount = 0;
  let hottestCountry = null;
  let highestCo2Country = null;

  for (const country of countriesWithEnv) {
    if (country.aqi !== null) {
      aqiSum += country.aqi;
      aqiCount += 1;
    }

    if (country.temp !== null) {
      tempSum += country.temp;
      tempCount += 1;
      if (!hottestCountry || country.temp > hottestCountry.temp) {
        hottestCountry = country;
      }
    }

    const latestCO2 = latestCO2Map.get(country.code);
    if (latestCO2) {
      if (!highestCo2Country || latestCO2.co2 > highestCo2Country.co2) {
        highestCo2Country = {
          name: country.name,
          co2: latestCO2.co2,
          year: latestCO2.year,
        };
      }
    }
  }

  return {
    avgAqi: aqiCount ? aqiSum / aqiCount : null,
    avgTemp: tempCount ? tempSum / tempCount : null,
    hottestCountry,
    highestCo2Country,
  };
}
