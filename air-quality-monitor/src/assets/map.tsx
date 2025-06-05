import { GoogleMap, Marker, useLoadScript } from "@react-google-maps/api"
import { useEffect, useMemo, useState } from "react"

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
    if (marker.value == null || marker.safe_limit == null) return "#999999"
    if (marker.value <= marker.safe_limit) return "#00cc00"
    if (marker.value <= marker.warning_limit) return "#ffcc00"
    if (marker.value <= marker.danger_limit) return "#ff6600"
    return "#ff0000"
}

const GMap = () => {
    const center = useMemo(() => ({ lat: 52.2297, lng: 21.0122 }), [])
    const [markers, setMarkers] = useState<SensorMarker[]>([])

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
        <GoogleMap
            mapContainerStyle={containerStyle}
            center={center}
            zoom={6}
        >
            {markers.map((marker) => (
        <Marker
            key={marker.sensor_id}
            position={{ lat: Number(marker.lat), lng: Number(marker.lng) }}
            title={`${marker.city}, ${marker.street} — ${marker.pollutant_code ?? "?"}: ${marker.value ?? "no data"}`}
            icon={{
                path: google.maps.SymbolPath.CIRCLE,
                scale: 6,
                fillColor: getColor(marker),
                fillOpacity: 1,
                strokeWeight: 0,
            }}
        />
))}
        </GoogleMap>
    )
}

export default GMap
