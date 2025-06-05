import axios from "axios";

const API_BASE_URL = "http://localhost:3001";

export const fetchSensorsByCity = async (city: string) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/sensors/by-city`, {
            params: { city }
        });
        console.log(response.data[0]);
        return response.data[0];
    } catch (error) {
        console.error("Error fetching sensors by city:", error);
        throw error;
    }
};

export const fetchCitiesList = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/sensors/cities`);
        return response.data;
    } catch (error) {
        console.error("Error fetching cities list:", error);
        throw error;
    }
};

export const fetchSensorData = async (sensorId: number) => {
    try {
        const response = await axios.get(`${API_BASE_URL}/sensors/${sensorId}/data`);
        return response.data;
    } catch (error) {
        console.error("Error fetching sensor data:", error);
        throw error;
    }
};