import axios from 'axios';
import { fetchAirQuality } from '../homeApi';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('homeApi', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('fetchAirQuality – GET /air-quality', async () => {
    const fake = { pm25: 12 };
    mockedAxios.get.mockResolvedValue({ data: fake });
    const res = await fetchAirQuality();
    expect(mockedAxios.get).toHaveBeenCalledWith('http://localhost:3001/air-quality');
    expect(res).toEqual(fake);
  });

  it('fetchAirQuality – throws error', async () => {
    const err = new Error('fail');
    mockedAxios.get.mockRejectedValue(err);
    await expect(fetchAirQuality()).rejects.toBe(err);
  });
});
