import axios from "axios";

const API_BASE_URL = "http://localhost:3001";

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