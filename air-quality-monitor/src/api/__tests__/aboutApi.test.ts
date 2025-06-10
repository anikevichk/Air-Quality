import axios from 'axios';
import { fetchTeamInfo } from '../aboutApi';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('aboutApi', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('fetchTeamInfo – returns data from /team', async () => {
    const fake = { name: 'Team A', members: 5 };
    mockedAxios.get.mockResolvedValue({ data: fake });

    const result = await fetchTeamInfo();
    expect(mockedAxios.get).toHaveBeenCalledWith('http://localhost:3001/team');
    expect(result).toEqual(fake);
  });

  it('fetchTeamInfo – throws error', async () => {
    const err = new Error('fail');
    mockedAxios.get.mockRejectedValue(err);
    await expect(fetchTeamInfo()).rejects.toBe(err);
  });
});
