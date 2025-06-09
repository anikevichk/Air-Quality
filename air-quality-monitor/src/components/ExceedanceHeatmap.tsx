import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.heat';
import {
    fetchExceedanceHeatmap,
    fetchPollutants,
} from '../api/statistics';
import type {
    ExceedanceHeatmapPoint,
    Pollutant,
} from '../api/statistics';

interface Props {
    days?: number;
}

const HeatLayer: React.FC<{ points: [number, number, number][] }> = ({ points }) => {
    const map = useMap();

    useEffect(() => {
        const heat = (L as any).heatLayer(points, {
            radius: 25,
            blur: 15,
            maxZoom: 17,
            max: 1.0,
            minOpacity: 0.05,
            gradient: {
                0.5: 'rgba(170,1,1,0.5)',
                1.0: 'rgba(170,1,1,0.5)',
            },
        });
        heat.addTo(map);
        return () => {
            map.removeLayer(heat);
        };
    }, [map, points]);

    return null;
};

const ExceedanceHeatmap: React.FC<Props> = ({ days = 7 }) => {
    const [options, setOptions] = useState<Pollutant[]>([]);
    const [selected, setSelected] = useState<string>('');
    const [data, setData] = useState<ExceedanceHeatmapPoint[]>([]);

    useEffect(() => {
        fetchPollutants().then(list => {
            setOptions(list);
            if (list.length > 0) {
                setSelected(list[0].code);
            }
        });
    }, []);

    useEffect(() => {
        if (!selected) return;
        fetchExceedanceHeatmap(selected, days).then(setData);
    }, [selected, days]);

    const points = data.map(p => [p.lat, p.lon, p.pct_exceeded / 100]) as [number, number, number][];
    const center: [number, number] = [52.0, 19.0];

    return (
        <div>
            <div className="mb-6 flex items-center space-x-4">
                <label htmlFor="pollutant" className="font-medium text-gray-700">
                    Parametr:
                </label>
                <select
                    id="pollutant"
                    value={selected}
                    onChange={e => setSelected(e.target.value)}
                    className="border border-gray-300 rounded-lg p-2 focus:outline-none focus:ring-2 focus:ring-green-800"
                >
                    {options.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                            {opt.name} ({opt.code})
                        </option>
                    ))}
                </select>
            </div>

            <MapContainer
                center={center}
                zoom={6}
                style={{ height: '600px', width: '50%', margin: '0 auto' }}
            >
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution="&copy; OpenStreetMap contributors"
                />
                <HeatLayer points={points} />
            </MapContainer>
        </div>
    );
};

export default ExceedanceHeatmap;
