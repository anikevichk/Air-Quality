import axios from 'axios';

const API = 'http://localhost:3001';

export interface TopCity {
    city: string;
    average: number;
}

export interface Pollutant {
    code: string;
    name: string;
}

// Одна точка для heatmap превышений
export interface ExceedanceHeatmapPoint {
    lon: number;
    lat: number;
    days_exceeded: number;
    total_days: number;
    pct_exceeded: number;
}

export const fetchPollutants = () =>
    axios.get<Pollutant[]>(`${API}/pollutants`).then(r => r.data);

export const fetchTopCities = (pollutant: string) =>
    axios
        .get<TopCity[]>(`${API}/statistics`, { params: { pollutant } })
        .then(res => res.data);

export const fetchExceedanceHeatmap = (
    pollutant: string,
    days: number = 7
): Promise<ExceedanceHeatmapPoint[]> =>
    axios
        .get<ExceedanceHeatmapPoint[]>(
            `${API}/statistics/exceedance-heatmap`,
            { params: { pollutant, days } }
        )
        .then(res => res.data);
