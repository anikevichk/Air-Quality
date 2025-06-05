"use client"

import { GoogleMap, Marker } from "@react-google-maps/api"
import { useMemo } from "react"

const containerStyle = {
    width: "100%",
    height: "100%",
    borderRadius: "8px",
}

const center = { lat: 52.2297, lng: 21.0122 }

const GMap = () => {
    const mapCenter = useMemo(() => center, [])

    return (
        <div className="w-full h-full p-2">
            <div className="w-full h-full rounded-lg overflow-hidden border border-gray-200 shadow-sm">
                <GoogleMap
                    mapContainerStyle={containerStyle}
                    center={mapCenter}
                    zoom={6}
                    options={{
                        disableDefaultUI: false,
                        zoomControl: true,
                        streetViewControl: false,
                        mapTypeControl: true,
                        fullscreenControl: false,
                    }}
                >
                    <Marker position={mapCenter} />
                </GoogleMap>
            </div>
        </div>
    )
}

export default GMap
