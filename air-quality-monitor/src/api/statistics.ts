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

export const fetchPollutants = () =>
    axios.get<Pollutant[]>(`${API}/pollutants`).then(r => r.data);

export const fetchTopCities = (pollutant: string) =>
    axios
        .get<TopCity[]>(`${API}/statistics`, { params: { pollutant } })
        .then(r => r.data);
