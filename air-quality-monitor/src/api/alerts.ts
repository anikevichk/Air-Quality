import axios from "axios";
import { API_BASE_URL } from "./config";

export const fetchAlertsByCity = async (city: string) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/alerts/by-city`, {
            params: { city }
        });
        return response.data;
    } catch (error) {
        console.error("Error fetching alerts by city:", error);
        throw error;
    }
};
