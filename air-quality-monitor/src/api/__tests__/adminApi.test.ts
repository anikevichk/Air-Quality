import axios from 'axios';
import {
  fetchSensors,
  toggleSensorStatus,
  addPollutant,
  deletePollutant,
  fetchSensorsWithSearch,
} from '../adminApi';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('adminApi', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('fetchSensors – GET /admin/sensors', async () => {
    const fake = [{ id: 1 }, { id: 2 }];
    mockedAxios.get.mockResolvedValue({ data: fake });
    const res = await fetchSensors();
    expect(mockedAxios.get).toHaveBeenCalledWith('http://localhost:3001/admin/sensors');
    expect(res).toEqual(fake);
  });

  it('toggleSensorStatus – PATCH /admin/sensors/:id', async () => {
    mockedAxios.patch.mockResolvedValue({});
    await toggleSensorStatus(5, 'active');
    expect(mockedAxios.patch).toHaveBeenCalledWith(
      'http://localhost:3001/admin/sensors/5',
      { status: 'active' }
    );
  });

  it('addPollutant – POST /admin/pollutants', async () => {
    const payload = { code: 'X', full_name: 'X Full' };
    mockedAxios.post.mockResolvedValue({});
    await addPollutant(payload as any);
    expect(mockedAxios.post).toHaveBeenCalledWith(
      'http://localhost:3001/admin/pollutants',
      payload
    );
  });

  it('deletePollutant – DELETE /admin/pollutants/:code', async () => {
    mockedAxios.delete.mockResolvedValue({});
    await deletePollutant('Y');
    expect(mockedAxios.delete).toHaveBeenCalledWith(
      'http://localhost:3001/admin/pollutants/Y'
    );
  });

  it('fetchSensorsWithSearch – GET /admin/sensors?info=…', async () => {
    const fake = [{ id: 3 }];
    mockedAxios.get.mockResolvedValue({ data: fake });
    const res = await fetchSensorsWithSearch('query');
    expect(mockedAxios.get).toHaveBeenCalledWith(
      'http://localhost:3001/admin/sensors',
      { params: { info: 'query' } }
    );
    expect(res).toEqual(fake);
  });
});
