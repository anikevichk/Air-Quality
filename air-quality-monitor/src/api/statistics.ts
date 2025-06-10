import axios from "axios";
import { API_BASE_URL } from "./config";

export interface TopCity {
    city: string;
    average: number;
}

export interface Pollutant {
    code: string;
    name: string;
}

export interface ExceedanceHeatmapPoint {
    lon: number;
    lat: number;
    days_exceeded: number;
    total_days: number;
    pct_exceeded: number;
}

export const fetchPollutants = async (): Promise<Pollutant[]> => {
    const response = await axios.get(`${API_BASE_URL}/pollutants`);
    return response.data;
};

export const fetchTopCities = async (pollutant: string): Promise<TopCity[]> => {
    const response = await axios.get(`${API_BASE_URL}/statistics`, {
        params: { pollutant }
    });
    return response.data;
};

export const fetchExceedanceHeatmap = async (
    pollutant: string,
    days: number = 7
): Promise<ExceedanceHeatmapPoint[]> => {
    const response = await axios.get(`${API_BASE_URL}/statistics/exceedance-heatmap`, {
        params: { pollutant, days }
    });
    return response.data;
};
