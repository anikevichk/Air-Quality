import axios from 'axios';
import { fetchAlertsByCity } from '../alerts';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('alerts API', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('fetchAlertsByCity – GET /alerts/by-city?city=…', async () => {
    const fake = [{ id: 1, msg: 'A' }];
    mockedAxios.get.mockResolvedValue({ data: fake });
    const res = await fetchAlertsByCity('Warsaw');
    expect(mockedAxios.get).toHaveBeenCalledWith(
      'http://localhost:3001/alerts/by-city',
      { params: { city: 'Warsaw' } }
    );
    expect(res).toEqual(fake);
  });

  it('fetchAlertsByCity – throws error', async () => {
    const err = new Error('oops');
    mockedAxios.get.mockRejectedValue(err);
    await expect(fetchAlertsByCity('X')).rejects.toBe(err);
  });
});
