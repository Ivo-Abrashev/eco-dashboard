import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function ChartShell({ title, children }) {
  return (
    <section className="chart-card">
      <h3>{title}</h3>
      <div className="chart-wrap">{children}</div>
    </section>
  );
}

function EmptyChart({ message }) {
  return <div className="chart-empty">{message}</div>;
}

export function AverageTrendChart({ data }) {
  if (!data.length) {
    return (
      <ChartShell title="Average CO2 Trend">
        <EmptyChart message="No trend data for the selected filters." />
      </ChartShell>
    );
  }

  return (
    <ChartShell title="Average CO2 Trend">
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="4 4" stroke="#3f4b5d" />
          <XAxis dataKey="year" tick={{ fill: "#d5e1ef" }} />
          <YAxis tick={{ fill: "#d5e1ef" }} />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="co2"
            stroke="#22d3ee"
            strokeWidth={3}
            dot={false}
            name="Average CO2"
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function TopCountriesBarChart({ data }) {
  if (!data.length) {
    return (
      <ChartShell title="Top CO2 Emitters (Latest Year)">
        <EmptyChart message="No country comparison data available." />
      </ChartShell>
    );
  }

  return (
    <ChartShell title="Top CO2 Emitters (Latest Year)">
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="4 4" stroke="#3f4b5d" />
          <XAxis dataKey="name" tick={{ fill: "#d5e1ef" }} interval={0} angle={-25} textAnchor="end" height={75} />
          <YAxis tick={{ fill: "#d5e1ef" }} />
          <Tooltip />
          <Bar dataKey="co2" fill="#34d399" name="CO2" />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function CountryComparisonChart({ data, firstLabel, secondLabel }) {
  if (!data.length) {
    return (
      <ChartShell title="Country-vs-Country CO2">
        <EmptyChart message="Select countries with available CO2 history." />
      </ChartShell>
    );
  }

  return (
    <ChartShell title="Country-vs-Country CO2">
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="4 4" stroke="#3f4b5d" />
          <XAxis dataKey="year" tick={{ fill: "#d5e1ef" }} />
          <YAxis tick={{ fill: "#d5e1ef" }} />
          <Tooltip />
          <Legend />
          <Line
            type="monotone"
            dataKey={firstLabel}
            stroke="#f59e0b"
            strokeWidth={3}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey={secondLabel}
            stroke="#60a5fa"
            strokeWidth={3}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

