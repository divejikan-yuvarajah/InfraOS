import { isFiniteNumber, type ChartDatum, type ChartSeries } from "./chart-theme";

/** Visually hidden table with the plotted data, for screen readers. Missing values read as "Not available", never 0. */
export function ChartDataTable({
  caption,
  xKey,
  xLabel,
  data,
  series,
  formatValue,
}: {
  caption: string;
  xKey: string;
  xLabel: string;
  data: readonly ChartDatum[];
  series: readonly ChartSeries[];
  formatValue?: (value: number, key: string) => string;
}) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{xLabel}</th>
          {series.map((s) => (
            <th key={s.key} scope="col">
              {s.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={`${String(row[xKey])}-${i}`}>
            <th scope="row">{String(row[xKey] ?? "")}</th>
            {series.map((s) => {
              const v = row[s.key];
              return <td key={s.key}>{isFiniteNumber(v) ? (formatValue ? formatValue(v, s.key) : v) : "Not available"}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
