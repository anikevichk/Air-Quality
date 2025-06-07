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
    good_limit: number | null
    moderate_limit: number | null
    unhealthy_sensitive_limit: number | null
    unhealthy_limit: number | null
    hazardous_limit: number | null
    pollutant_code: string | null
}

const containerStyle = {
    width: "100%",
    height: "100%",
    borderRadius: "8px",
}

const getColor = (marker: SensorMarker) => {
    const { value, good_limit, moderate_limit, unhealthy_sensitive_limit, unhealthy_limit, hazardous_limit } = marker

    if (
        value == null ||
        good_limit == null ||
        moderate_limit == null ||
        unhealthy_sensitive_limit == null ||
        unhealthy_limit == null ||
        hazardous_limit == null
    )
        return "#999999"

    if (value <= good_limit) return "#00cc00"
    if (value <= moderate_limit) return "#cccc00"
    if (value <= unhealthy_sensitive_limit) return "#ff9900"
    if (value <= unhealthy_limit) return "#ff3300"
    if (value <= hazardous_limit) return "#cc0000"
    return "#990000"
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
