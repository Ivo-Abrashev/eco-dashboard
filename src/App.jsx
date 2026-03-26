import { useEffect, useMemo, useState } from "react";
import MapView from "./components/MapView";
import StatCard from "./components/StatCard";
import {
  AverageTrendChart,
  CountryComparisonChart,
  TopCountriesBarChart,
} from "./components/Charts";
import { CONTINENTS, COUNTRIES, PERIOD_OPTIONS } from "./data/countries";
import { fetchCO2Data, fetchEnvironmentalBatch } from "./services/api";
import {
  buildAverageTrend,
  buildCO2Series,
  buildComparisonData,
  buildTopBarData,
  calcEnvironmentalSummary,
  filterCountries,
  formatNumber,
  getLatestCO2ByCountry,
  resolveStartYear,
} from "./utils/helpers";

export default function App() {
  const [environmentalData, setEnvironmentalData] = useState([]);
  const [co2Rows, setCo2Rows] = useState([]);

  const [continent, setContinent] = useState("All");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("20");

  const [compareA, setCompareA] = useState("BGR");
  const [compareB, setCompareB] = useState("DEU");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      setLoading(true);
      setError("");

      try {
        const [envBatch, co2Batch] = await Promise.all([
          fetchEnvironmentalBatch(COUNTRIES),
          fetchCO2Data(COUNTRIES.map((country) => country.code)),
        ]);

        if (!mounted) {
          return;
        }

        setEnvironmentalData(envBatch);
        setCo2Rows(co2Batch);
      } catch {
        if (!mounted) {
          return;
        }

        setError(
          "Could not load all data sources. Check internet access and try again."
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  const environmentByCountry = useMemo(() => {
    return new Map(environmentalData.map((entry) => [entry.code, entry]));
  }, [environmentalData]);

  const latestCO2ByCountry = useMemo(() => {
    return getLatestCO2ByCountry(co2Rows);
  }, [co2Rows]);

  const filteredCountries = useMemo(() => {
    return filterCountries(COUNTRIES, { continent, search });
  }, [continent, search]);

  const countriesWithMetrics = useMemo(() => {
    return filteredCountries.map((country) => {
      const env = environmentByCountry.get(country.code);
      const latestCO2 = latestCO2ByCountry.get(country.code);

      return {
        ...country,
        aqi: env?.aqi ?? null,
        temp: env?.temp ?? null,
        pm25: env?.pm25 ?? null,
        latestCo2: latestCO2?.co2 ?? null,
        latestCo2Year: latestCO2?.year ?? null,
      };
    });
  }, [environmentByCountry, filteredCountries, latestCO2ByCountry]);

  const maxYear = useMemo(() => {
    return co2Rows.reduce((acc, row) => (row.year > acc ? row.year : acc), 0);
  }, [co2Rows]);

  const startYear = useMemo(() => {
    return resolveStartYear(maxYear, period);
  }, [maxYear, period]);

  const trendSeriesByCountry = useMemo(() => {
    return buildCO2Series(
      co2Rows,
      startYear,
      filteredCountries.map((country) => country.code)
    );
  }, [co2Rows, filteredCountries, startYear]);

  const averageTrend = useMemo(() => {
    return buildAverageTrend(trendSeriesByCountry);
  }, [trendSeriesByCountry]);

  const topBarData = useMemo(() => {
    return buildTopBarData(filteredCountries, latestCO2ByCountry);
  }, [filteredCountries, latestCO2ByCountry]);

  const comparisonOptions = useMemo(() => {
    return filteredCountries.length >= 2 ? filteredCountries : COUNTRIES;
  }, [filteredCountries]);

  useEffect(() => {
    if (!comparisonOptions.some((country) => country.code === compareA)) {
      setCompareA(comparisonOptions[0]?.code || "BGR");
    }

    if (!comparisonOptions.some((country) => country.code === compareB)) {
      setCompareB(comparisonOptions[1]?.code || comparisonOptions[0]?.code || "DEU");
    }
  }, [compareA, compareB, comparisonOptions]);

  useEffect(() => {
    if (compareA === compareB) {
      const alternative = comparisonOptions.find((country) => country.code !== compareA);
      if (alternative) {
        setCompareB(alternative.code);
      }
    }
  }, [compareA, compareB, comparisonOptions]);

  const comparisonSeries = useMemo(() => {
    const pairSeries = buildCO2Series(co2Rows, startYear, [compareA, compareB]);
    const firstRows = pairSeries.get(compareA) || [];
    const secondRows = pairSeries.get(compareB) || [];

    const firstCountryName =
      COUNTRIES.find((country) => country.code === compareA)?.name || compareA;
    const secondCountryName =
      COUNTRIES.find((country) => country.code === compareB)?.name || compareB;

    return {
      data: buildComparisonData(
        firstRows,
        secondRows,
        firstCountryName,
        secondCountryName
      ),
      firstCountryName,
      secondCountryName,
    };
  }, [co2Rows, compareA, compareB, startYear]);

  const summary = useMemo(() => {
    return calcEnvironmentalSummary(countriesWithMetrics, latestCO2ByCountry);
  }, [countriesWithMetrics, latestCO2ByCountry]);

  const matchedCountry = useMemo(() => {
    if (!search.trim()) {
      return null;
    }

    return countriesWithMetrics[0] || null;
  }, [countriesWithMetrics, search]);

  const lastUpdatedAt = useMemo(() => {
    const valid = environmentalData
      .map((item) => item.updatedAt)
      .filter((value) => Boolean(value));

    if (!valid.length) {
      return "N/A";
    }

    return new Date(valid.sort().at(-1)).toLocaleString();
  }, [environmentalData]);

  return (
    <main className="app-shell">
      <header className="hero-panel">
        <div>
          <p className="eyebrow">Environmental Intelligence Dashboard</p>
          <h1>Global Climate and Air Quality Monitor</h1>
          <p className="subtitle">
            Aggregated from Open-Meteo (temperature + AQI) and Our World in Data
            (CO2 emissions).
          </p>
        </div>
        <p className="update-note">Last environmental refresh: {lastUpdatedAt}</p>
      </header>

      <section className="filters-panel">
        <label>
          Continent
          <select value={continent} onChange={(event) => setContinent(event.target.value)}>
            {CONTINENTS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label>
          Period
          <select value={period} onChange={(event) => setPeriod(event.target.value)}>
            {PERIOD_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="search-field">
          Search Country
          <input
            type="search"
            placeholder="Type country, code or city"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </section>

      {error ? <p className="error-banner">{error}</p> : null}

      <section className="stats-grid">
        <StatCard
          title="Countries in view"
          value={formatNumber(filteredCountries.length, 0)}
          hint={`${continent === "All" ? "All continents" : continent}`}
        />
        <StatCard
          title="Average AQI"
          value={formatNumber(summary.avgAqi, 0)}
          hint="Lower is better"
        />
        <StatCard
          title="Average Temperature"
          value={`${formatNumber(summary.avgTemp, 1)} °C`}
          hint="Current observations"
        />
        <StatCard
          title="Highest CO2 (latest)"
          value={
            summary.highestCo2Country
              ? `${summary.highestCo2Country.name} - ${formatNumber(
                  summary.highestCo2Country.co2,
                  1
                )}`
              : "N/A"
          }
          hint={
            summary.highestCo2Country
              ? `Year ${summary.highestCo2Country.year}`
              : "No CO2 data"
          }
        />
      </section>

      {loading ? <p className="loading-text">Loading data sources...</p> : null}

      <MapView data={countriesWithMetrics} />

      {matchedCountry ? (
        <section className="country-profile">
          <h3>Country Snapshot: {matchedCountry.name}</h3>
          <div className="country-profile-grid">
            <p>AQI: {formatNumber(matchedCountry.aqi, 0)}</p>
            <p>Temperature: {formatNumber(matchedCountry.temp, 1)} °C</p>
            <p>PM2.5: {formatNumber(matchedCountry.pm25, 1)}</p>
            <p>
              Latest CO2: {formatNumber(matchedCountry.latestCo2, 1)} (year{" "}
              {matchedCountry.latestCo2Year ?? "N/A"})
            </p>
          </div>
        </section>
      ) : null}

      <section className="compare-controls">
        <h3>Compare Two Countries</h3>
        <div className="compare-selects">
          <label>
            Country A
            <select value={compareA} onChange={(event) => setCompareA(event.target.value)}>
              {comparisonOptions.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Country B
            <select value={compareB} onChange={(event) => setCompareB(event.target.value)}>
              {comparisonOptions.map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="charts-grid">
        <AverageTrendChart data={averageTrend} />
        <TopCountriesBarChart data={topBarData} />
        <CountryComparisonChart
          data={comparisonSeries.data}
          firstLabel={comparisonSeries.firstCountryName}
          secondLabel={comparisonSeries.secondCountryName}
        />
      </section>

      <footer className="footer-note">
        <p>
          Data sources: Open-Meteo APIs and Our World in Data CO2 dataset.
        </p>
      </footer>
    </main>
  );
}

