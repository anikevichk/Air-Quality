import axios from 'axios';
import {
  fetchPollutants,
  fetchTopCities,
  fetchExceedanceHeatmap,
  Pollutant,
  TopCity,
  ExceedanceHeatmapPoint,
} from '../statistics';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('statistics API logic', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('fetchPollutants', () => {
    it('powinien pobrać listę Pollutantów', async () => {
      const fake: Pollutant[] = [
        { code: 'PM2.5', name: 'PM2.5' },
        { code: 'NO2', name: 'Dwutlenek azotu' },
      ];
      mockedAxios.get.mockResolvedValue({ data: fake });

      const result = await fetchPollutants();
      expect(mockedAxios.get).toHaveBeenCalledWith('http://localhost:3001/pollutants');
      expect(result).toEqual(fake);
    });
  });

  describe('fetchTopCities', () => {
    it('powinien pobrać TopCity dla podanego pollutanta', async () => {
      const pollutant = 'O3';
      const fake: TopCity[] = [
        { city: 'Kraków', average: 45 },
        { city: 'Warszawa', average: 38 },
      ];
      mockedAxios.get.mockResolvedValue({ data: fake });

      const result = await fetchTopCities(pollutant);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://localhost:3001/statistics',
        { params: { pollutant } }
      );
      expect(result).toEqual(fake);
    });
  });

  describe('fetchExceedanceHeatmap', () => {
    it('powinien pobrać ExceedanceHeatmapPoint[] z domyślnym days=7', async () => {
      const pollutant = 'PM2.5';
      const fake: ExceedanceHeatmapPoint[] = [
        { lon: 19, lat: 50, days_exceeded: 2, total_days: 7, pct_exceeded: 28.6 },
      ];
      mockedAxios.get.mockResolvedValue({ data: fake });

      const result = await fetchExceedanceHeatmap(pollutant);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://localhost:3001/statistics/exceedance-heatmap',
        { params: { pollutant, days: 7 } }
      );
      expect(result).toEqual(fake);
    });

    it('has to get ExceedanceHeatmapPoint[] with override days', async () => {
      const pollutant = 'NO2';
      const days = 3;
      const fake: ExceedanceHeatmapPoint[] = [
        { lon: 18, lat: 49, days_exceeded: 1, total_days: 3, pct_exceeded: 33.3 },
      ];
      mockedAxios.get.mockResolvedValue({ data: fake });

      const result = await fetchExceedanceHeatmap(pollutant, days);
      expect(mockedAxios.get).toHaveBeenCalledWith(
        'http://localhost:3001/statistics/exceedance-heatmap',
        { params: { pollutant, days } }
      );
      expect(result).toEqual(fake);
    });
  });
});