import "../sensorWindow.css"
import { useEffect, useState } from "react"
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine
} from "recharts"

type SensorMarker = {
    sensor_id: number
    city: string
    street: string
    lat: number
    lng: number
    value: number | null
    safe_limit: number | null
    warning_limit: number | null
    danger_limit: number | null
    pollutant_code: string | null
}

type Measurement = {
    timestamp: string
    value: number
    unit: string
}

type Props = {
    marker: SensorMarker
    onClose: () => void
}

const SensorModal = ({ marker, onClose }: Props) => {
    const [measurements, setMeasurements] = useState<Measurement[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!marker.sensor_id) return
        setLoading(true)

        fetch(`http://localhost:3001/measurements/${marker.sensor_id}`)
            .then((res) => res.json())
            .then((data) => {
                setMeasurements(data)
                setLoading(false)
            })
            .catch((err) => {
                console.error(err)
                setLoading(false)
            })
    }, [marker.sensor_id])

    const chartData = measurements
        .slice()
        .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
        .map((m) => ({
            timestamp: new Date(m.timestamp).toLocaleString("pl-PL", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit"
            }),
            value: m.value
        }))


    return (
        <div className="modal-overlay">
            <div className="modal-content">
                <button className="modal-close" onClick={onClose}>✖</button>

                <h2 style={{ color: "#14532d" }}>
                    {marker.city && `Miasto: ${marker.city}`}
                    {marker.street && marker.city ? `, Ulica: ${marker.street}` : marker.street ? `Ulica: ${marker.street}` : ""}
                </h2>

                <div className="pollutant-row">
                    <span><strong>Zanieczyszczenie:</strong> {marker.pollutant_code ?? "?"}</span>
                    <span style={{ marginLeft: "40px" }}>
                        <strong>Poziom:</strong> {marker.value ?? "brak danych"}
                    </span>
                </div>

                <div className="limits-row">
                    <span className="limit-item">
                        <span className="dot green"></span> Bezpieczny do: {marker.safe_limit}
                    </span>
                    <span className="limit-item">
                        <span className="dot yellow"></span> Umiarkowany: {marker.warning_limit}
                    </span>
                    <span className="limit-item">
                        <span className="dot orange"></span> Ostrzeżenie od: {marker.danger_limit}
                    </span>
                    <span className="limit-item">
                        <span className="dot red"></span> Niebezpieczny powyżej: {marker.danger_limit}
                    </span>
                </div>

                <h3 style={{ marginTop: "24px", color: "#14532d" }}>Ostatnie pomiary:</h3>

                {loading ? (
                    <p>Ładowanie danych...</p>
                ) : measurements.length === 0 ? (
                    <p>Brak danych</p>
                ) : (
                    <div style={{ width: "100%", height: 300 }}>
                        <ResponsiveContainer>
                            <LineChart data={chartData}>
                                <XAxis dataKey="timestamp" angle={-35} textAnchor="end" height={60} />
                                <YAxis />
                                <Tooltip
                                    formatter={(value: number) => [`${value}`, "Poziom"]}
                                    labelFormatter={(label: string) => `Czas: ${label}`}
                                />

                                {marker.safe_limit !== null && (
                                    <ReferenceLine
                                        y={marker.safe_limit}
                                        stroke="#00cc00"
                                        strokeDasharray="3 3"
                                        label={{ value: "Bezpieczny", position: "right", fill: "#00cc00" }}
                                    />
                                )}
                                {marker.warning_limit !== null && (
                                    <ReferenceLine
                                        y={marker.warning_limit}
                                        stroke="#ffcc00"
                                        strokeDasharray="3 3"
                                        label={{ value: "Umiarkowany", position: "right", fill: "#ffcc00" }}
                                    />
                                )}
                                {marker.danger_limit !== null && (
                                    <ReferenceLine
                                        y={marker.danger_limit}
                                        stroke="#ff6600"
                                        strokeDasharray="3 3"
                                        label={{ value: "Ostrzeżenie", position: "right", fill: "#ff6600" }}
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
                )}
            </div>
        </div>
    )
}

export default SensorModal
