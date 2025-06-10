import axios from "axios";
import { API_BASE_URL } from "./config";

export const fetchTeamInfo = async () => {
    try {
        const response = await axios.get(`${API_BASE_URL}/team`);
        return response.data;
    } catch (error) {
        console.error("Error fetching information:", error);
        throw error;
    }
};
