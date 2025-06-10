import axios from "axios";
import { API_BASE_URL } from "./config";

export const fetchAirQuality = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/air-quality`);
        return response.data;
    } catch (error) {
        console.error("Error fetching air quality:", error);
        throw error;
    }
};
