import axios from "axios";

const API_BASE_URL = "http://localhost:3001";

interface PollutantThreshold {
    pollutant_id: number;
    good_limit: number;
    moderate_limit: number;
    unhealthy_sensitive_limit: number;
    unhealthy_limit: number;
    hazardous_limit: number;
    code?: string; // Додамо для зручності
}

const fetchPollutantThresholds = async (pollutantCode: string): Promise<PollutantThreshold | null> => {
    try {
        const response = await axios.get(`${API_BASE_URL}/pollutants/thresholds`, {
            params: { code: pollutantCode }
        });
        return response.data;
    } catch (error) {
        console.error("Error fetching thresholds:", error);
        return null;
    }
};

export const fetchAllThresholds = async (): Promise<Record<string, PollutantThreshold>> => {
    try {
        const response = await axios.get(`${API_BASE_URL}/pollutants/all-thresholds`);
        console.log("pol",response.data);
        return response.data;
    } catch (error) {
        console.error("Error fetching all thresholds:", error);
        return {};
    }
};