import axios from 'axios';
import {
  fetchSensorsByCity,
  fetchCitiesList,
  fetchSensorData,
} from '../search';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('search API', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('fetchSensorsByCity', () => {
    it('should fetch sensors by city', async () => {
      const fake = [{ id: 1 }, { id: 2 }];
      mockedAxios.get.mockResolvedValue({ data: fake });
      const result = await fetchSensorsByCity('Krakow');
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://localhost:3001/sensors/by-city',
        { params: { city: 'Krakow' } }
      );
      expect(result).toEqual(fake);
    });

    it('should throw if axios.get rejects', async () => {
      const error = new Error('Network error');
      mockedAxios.get.mockRejectedValue(error);
      await expect(fetchSensorsByCity('Paris')).rejects.toBe(error);
    });
  });

  describe('fetchCitiesList', () => {
    it('should fetch list of cities', async () => {
      const fake = ['Krakow', 'Warsaw', 'Gdansk'];
      mockedAxios.get.mockResolvedValue({ data: fake });
      const result = await fetchCitiesList();
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://localhost:3001/sensors/cities'
      );
      expect(result).toEqual(fake);
    });

    it('should throw if axios.get rejects', async () => {
      const error = new Error('Server down');
      mockedAxios.get.mockRejectedValue(error);
      await expect(fetchCitiesList()).rejects.toBe(error);
    });
  });

  describe('fetchSensorData', () => {
    it('should fetch data for a given sensor id', async () => {
      const fake = { value: 42, timestamp: '2025-06-10T00:00:00Z' };
      mockedAxios.get.mockResolvedValue({ data: fake });
      const result = await fetchSensorData(7);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://localhost:3001/sensors/7/data'
      );
      expect(result).toEqual(fake);
    });

    it('should throw if axios.get rejects', async () => {
      const error = new Error('Not found');
      mockedAxios.get.mockRejectedValue(error);
      await expect(fetchSensorData(999)).rejects.toBe(error);
    });
  });
});
