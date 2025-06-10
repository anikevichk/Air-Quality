import axios from 'axios';
import { API_BASE_URL } from "./config";

export const fetchMeasurementsAndAggregates = async (sensorId: number) => {
    const measResponse = await axios.get(`${API_BASE_URL}/measurements/${sensorId}`);
    const meas = measResponse.data;

    const measDates = Array.from(new Set(meas.map((m: any) => m.timestamp.slice(0, 10))));

    const aggResponse = await axios.get(`${API_BASE_URL}/aggregates/${sensorId}`);
    const agg = aggResponse.data;
    const aggDates = agg.map((a: any) => a.date.slice(0, 10));

    const allDates = Array.from(new Set([...aggDates, ...measDates])).sort(
        (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );

    const dates = allDates.slice(1);

    return {
        measurements: meas,
        availableDates: dates,
        selectedDateIndex: dates.length - 1,
    };
};

export interface DailyAggregate {
    sensor_id: number;
    pollutant_id: number;
    date: string;
    avg_value: number | null;
    max_value: number | null;
    min_value: number | null;
}

export const getDailyAggregate = async (sensorId: number, date: string): Promise<DailyAggregate | null> => {
    try {
        const response = await axios.get<DailyAggregate | DailyAggregate[]>(
            `${API_BASE_URL}/aggregates/${sensorId}`,
            {
                params: { date },
            }
        );
        const data = response.data;
        const record = Array.isArray(data) ? data[0] : data;
        return record && record.avg_value != null ? record : null;
    } catch (error) {
        console.error('Error fetching daily aggregate:', error);
        return null;
    }
};
