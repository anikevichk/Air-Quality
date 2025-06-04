import axios from "axios";

const API_BASE_URL = "http://localhost:3001";

export const fetchTeamInfo = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/team`);
        return response.data;
    } catch (error) {
        console.error("Помилка при отриманні інформації про команду:", error);
        throw error;
    }
};
