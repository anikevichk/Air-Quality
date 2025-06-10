import { API_BASE_URL } from "./config";
import axios from 'axios';

export interface SensorMarker {
    sensor_id: number;
    type_id: number;
    location_id: number;
    status: string;
    info: string;
    address: string;
    latitude: number;
    longitude: number;
}

export const getMarkers = async (): Promise<SensorMarker[]> => {
    try {
        const response = await axios.get<SensorMarker[]>(`${API_BASE_URL}/locations`);
        return response.data;
    } catch (error) {
        console.error('Błąd ładowania punktów:', error);
        return [];
    }
};
