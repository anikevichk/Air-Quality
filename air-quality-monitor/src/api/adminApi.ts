import axios from "axios";

const API_BASE_URL = "http://localhost:3001/admin";

export const fetchSensors = async () => {
  const response = await axios.get(`${API_BASE_URL}/sensors`);
  return response.data;
};

export const toggleSensorStatus = async (sensorId: number, newStatus: string) => {
  await axios.patch(`${API_BASE_URL}/sensors/${sensorId}`, { status: newStatus });
};

export const addPollutant = async (pollutant: {
  code: string;
  full_name: string;
  description: string;
}) => {
  await axios.post(`${API_BASE_URL}/pollutants`, pollutant);
};

export const deletePollutant = async (pollutantCode: string) => {
  await axios.delete(`${API_BASE_URL}/pollutants/${pollutantCode}`);
};

export const fetchSensorsWithSearch = async (info: string) => {
  const response = await axios.get(`${API_BASE_URL}/sensors`, {
    params: { info }
  });
  return response.data;
};
