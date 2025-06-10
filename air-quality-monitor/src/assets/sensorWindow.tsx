import "../sensorWindow.css";
import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  ReferenceDot,
} from "recharts";

type SensorMarker = {
  sensor_id: number;
  city: string;
  street: string;
  lat: number;
  lng: number;
  value: number | null;
  good_limit: number | null;
  moderate_limit: number | null;
  unhealthy_sensitive_limit: number | null;
  unhealthy_limit: number | null;
  hazardous_limit: number | null;
  pollutant_code: string | null;
};

type Measurement = {
  timestamp: string;
  value: number;
  unit: string;
};

type DailyAggregate = {
  date: string;
  avg_value: number;
  max_value: number;
  min_value: number;
};

type Props = {
  marker: SensorMarker;
  onClose: () => void;
};

const SensorModal = ({ marker, onClose }: Props) => {
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);

  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);
  const [dailyData, setDailyData] = useState<DailyAggregate | null>(null);

  useEffect(() => {
    if (!marker.sensor_id) return;

    setLoading(true);
    // 1. Запрос измерений
    fetch(`http://localhost:3001/measurements/${marker.sensor_id}`)
        .then((r) => r.json())
        .then((meas: Measurement[]) => {
          setMeasurements(meas);
          setLoading(false);

          // Извлечь уникальные даты из измерений
          const measDates = Array.from(
              new Set(meas.map((m) => m.timestamp.slice(0, 10)))
          );

          // 2. Запрос агрегатов
          fetch(`http://localhost:3001/aggregates/${marker.sensor_id}`)
              .then((r) => r.json())
              .then((agg: DailyAggregate[]) => {
                // Даты из агрегатов
                const aggDates = agg.map((a) => a.date.slice(0, 10));

                // Объединяем и сортируем (по возрастанию)
                const allDates = Array.from(
                    new Set([...aggDates, ...measDates])
                ).sort(
                    (a, b) =>
                        new Date(a).getTime() - new Date(b).getTime()
                );
                const dates = allDates.slice(1);
                setAvailableDates(dates);
                // по умолчанию — самая свежая
                setSelectedDateIndex(dates.length - 1);
              });
        })
        .catch(console.error);
  }, [marker.sensor_id]);


  useEffect(() => {
    if (availableDates.length > 0) {
      fetchDailyData(availableDates[selectedDateIndex]);
    }
  }, [availableDates, selectedDateIndex]);

  const fetchDailyData = (date: string) => {
    fetch(`http://localhost:3001/aggregates/${marker.sensor_id}?date=${date}`)
        .then(res => res.json())
        .then(data => {
          const record = Array.isArray(data) ? data[0] : data;
          if (record && record.avg_value != null) {
            setDailyData(record);
          } else {
            setDailyData(null);
          }
        })
        .catch(err => console(err));
  };


  const chartData = measurements
    .slice()
    .sort(
      (a, b) =>
        new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    )
    .map((m) => ({
      timestamp: new Date(m.timestamp).toLocaleString("pl-PL", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: 'UTC'
      }),
      value: m.value,
    }));

  const lastPoint = chartData[chartData.length - 1];

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <button className="modal-close" onClick={onClose}>
          ✖
        </button>

        <h2 style={{ color: "#14532d" }}>
          {marker.city && `Miasto: ${marker.city}`}
          {marker.street && marker.city
            ? `, Ulica: ${marker.street}`
            : marker.street
            ? `Ulica: ${marker.street}`
            : ""}
        </h2>

        <div className="pollutant-row">
          <span>
            <strong>Zanieczyszczenie:</strong>{" "}
            {marker.pollutant_code ?? "?"}
          </span>
          <span style={{ marginLeft: "40px" }}>
            <strong>Poziom:</strong> {marker.value ?? "brak danych"}
          </span>
        </div>

        <div className="limits-row">
          {marker.good_limit !== null && (
            <span className="limit-item">
              <span className="dot green"></span> Dobry: {marker.good_limit}
            </span>
          )}
          {marker.moderate_limit !== null && (
            <span className="limit-item">
              <span className="dot yellow"></span> Umiarkowany:{" "}
              {marker.moderate_limit}
            </span>
          )}
          {marker.unhealthy_sensitive_limit !== null && (
            <span className="limit-item">
              <span className="dot orange"></span> Wrażliwi:{" "}
              {marker.unhealthy_sensitive_limit}
            </span>
          )}
          {marker.unhealthy_limit !== null && (
            <span className="limit-item">
              <span className="dot red"></span> Niezdrowy:{" "}
              {marker.unhealthy_limit}
            </span>
          )}
          {marker.hazardous_limit !== null && (
            <span className="limit-item">
              <span className="dot darkred"></span> Niebezpieczny:{" "}
              {marker.hazardous_limit}
            </span>
          )}
        </div>

        <h3 style={{ marginTop: "24px", color: "#14532d" }}>
          Ostatnie pomiary:
        </h3>

        {loading ? (
          <p>Ładowanie danych...</p>
        ) : measurements.length === 0 ? (
          <p>Brak danych</p>
        ) : (
          <>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={chartData}>
                  <XAxis
                    dataKey="timestamp"
                    angle={-35}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis domain={[0, "dataMax + 10"]} />
                  <Tooltip
                    formatter={(value: number) => [`${value}`, "Poziom"]}
                    labelFormatter={(label: string) => `Czas: ${label}`}
                  />

                  {/* Reference lines */}
                  {marker.good_limit !== null && (
                    <ReferenceLine
                      y={marker.good_limit}
                      stroke="#00cc00"
                      strokeDasharray="3 3"
                      label={{
                        value: "Dobry",
                        position: "right",
                        fill: "#00cc00",
                      }}
                    />
                  )}
                  {marker.moderate_limit !== null && (
                    <ReferenceLine
                      y={marker.moderate_limit}
                      stroke="#cccc00"
                      strokeDasharray="3 3"
                      label={{
                        value: "Umiarkowany",
                        position: "right",
                        fill: "#cccc00",
                      }}
                    />
                  )}
                  {marker.unhealthy_sensitive_limit !== null && (
                    <ReferenceLine
                      y={marker.unhealthy_sensitive_limit}
                      stroke="#ff9900"
                      strokeDasharray="3 3"
                      label={{
                        value: "Wrażliwi",
                        position: "right",
                        fill: "#ff9900",
                      }}
                    />
                  )}
                  {marker.unhealthy_limit !== null && (
                    <ReferenceLine
                      y={marker.unhealthy_limit}
                      stroke="#ff3300"
                      strokeDasharray="3 3"
                      label={{
                        value: "Niezdrowy",
                        position: "right",
                        fill: "#ff3300",
                      }}
                    />
                  )}
                  {marker.hazardous_limit !== null && (
                    <ReferenceLine
                      y={marker.hazardous_limit}
                      stroke="#990000"
                      strokeDasharray="3 3"
                      label={{
                        value: "Niebezpieczny",
                        position: "right",
                        fill: "#990000",
                      }}
                    />
                  )}

                  {lastPoint &&
                    marker.hazardous_limit !== null &&
                    lastPoint.value > marker.hazardous_limit && (
                      <ReferenceDot
                        x={lastPoint.timestamp}
                        y={lastPoint.value}
                        r={6}
                        fill="#990000"
                        stroke="#990000"
                        label={{
                          value: "↑",
                          position: "top",
                          fill: "#990000",
                        }}
                      />
                    )}

                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#14532d"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {availableDates.length > 0 && (
                <div className="date-slider-container">
                  <div className="date-info">
                    <label htmlFor="date-slider">Wybierz datę:</label>
                    {(() => {
                      const raw = availableDates[selectedDateIndex];
                      const formatted = new Date(raw).toLocaleDateString("pl-PL", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        timeZone: 'UTC'
                      });
                      return <span className="selected-date"> {formatted}</span>;
                    })()}
                  </div>

                  <input
                      type="range"
                      id="date-slider"
                      min={0}
                      max={availableDates.length - 1}
                      step={1}
                      value={selectedDateIndex}
                      onChange={(e) => {
                        const idx = Number(e.target.value);
                        setSelectedDateIndex(idx);
                        fetchDailyData(availableDates[idx]);
                      }}
                      className="max-w-sm"
                  />

                  {dailyData && (
                      <div className="daily-stats">
                        <span><strong>Minimum:</strong> {dailyData.min_value}</span>
                        <span>
                        <strong>Średnia:</strong>{" "}{dailyData.avg_value.toFixed(1)}</span>
                        <span><strong>Maksimum:</strong> {dailyData.max_value}</span>
                      </div>
                )}

              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SensorModal;
