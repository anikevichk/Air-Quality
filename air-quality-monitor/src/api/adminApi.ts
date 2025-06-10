import axios from "axios";
import { API_BASE_URL } from "./config";

const ADMIN_API_BASE_URL = `${API_BASE_URL}/admin`;

export const fetchSensors = async () => {
    const response = await axios.get(`${ADMIN_API_BASE_URL}/sensors`);
    return response.data;
};

export const toggleSensorStatus = async (sensorId: number, newStatus: string): Promise<void> => {
    await axios.patch(`${ADMIN_API_BASE_URL}/sensors/${sensorId}`, { status: newStatus });
};

export const addPollutant = async (pollutant: {
    code: string;
    full_name: string;
    description: string;
}): Promise<void> => {
    await axios.post(`${ADMIN_API_BASE_URL}/pollutants`, pollutant);
};

export const deletePollutant = async (pollutantCode: string): Promise<void> => {
    await axios.delete(`${ADMIN_API_BASE_URL}/pollutants/${pollutantCode}`);
};

export const fetchSensorsWithSearch = async (info: string) => {
    const response = await axios.get(`${ADMIN_API_BASE_URL}/sensors`, {
        params: { info }
    });
    return response.data;
};
