import axios from "axios";

const API_BASE_URL = "http://localhost:3001"; // Заміни на свій бекенд

export const fetchAirQuality = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/air-quality`);
        return response.data;
    } catch (error) {
        console.error("Помилка при отриманні якості повітря:", error);
        throw error;
    }
};
