import { GoogleMap, Marker, useLoadScript } from "@react-google-maps/api"
import { useEffect, useMemo, useState } from "react"
import SensorModal from "./sensorWindow"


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

const containerStyle = {
    width: "100%",
    height: "100%",
    borderRadius: "8px",
}

const getColor = (marker: SensorMarker) => {
    const { value, safe_limit, warning_limit, danger_limit } = marker

    if (value == null || safe_limit == null || warning_limit == null || danger_limit == null)
        return "#999999"

    if (value <= safe_limit) return "#00cc00"
    if (value <= warning_limit) return "#ffcc00"
    if (value <= danger_limit) return "#ff6600"
    return "#ff0000"
}


const GMap = () => {
    const center = useMemo(() => ({ lat: 52.2297, lng: 21.0122 }), [])
    const [markers, setMarkers] = useState<SensorMarker[]>([])
    const [selectedMarker, setSelectedMarker] = useState<SensorMarker | null>(null)

    const { isLoaded } = useLoadScript({
        googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    })

    useEffect(() => {
        fetch("http://localhost:3001/locations")
            .then((res) => res.json())
            .then((data) => {
                console.log("👉 Получены точки:", data)
                setMarkers(data)
            })
            .catch((err) => console.error("Ошибка загрузки:", err))
    }, [])

    if (!isLoaded) return <div>Загрузка карты...</div>

    return (
        <>
            <GoogleMap mapContainerStyle={containerStyle} center={center} zoom={6}>
                {markers.map((marker) => (
                    <Marker
                        key={marker.sensor_id}
                        position={{ lat: marker.lat, lng: marker.lng }}
                        icon={{
                            path: google.maps.SymbolPath.CIRCLE,
                            scale: 6,
                            fillColor: getColor(marker),
                            fillOpacity: 1,
                            strokeWeight: 0,
                        }}
                        onClick={() => setSelectedMarker(marker)}
                    />
                ))}
            </GoogleMap>

            {selectedMarker && (
                <SensorModal marker={selectedMarker} onClose={() => setSelectedMarker(null)} />
            )}
        </>
    )
}

export default GMap
