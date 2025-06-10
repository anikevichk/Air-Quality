import axios from 'axios';
import { fetchAllThresholds } from '../PollutantScale';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('PollutantScale API', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('fetchAllThresholds – success: returns data', async () => {
    const fakeData = {
      PM25: {
        pollutant_id: 1,
        good_limit: 10,
        moderate_limit: 20,
        unhealthy_sensitive_limit: 30,
        unhealthy_limit: 40,
        hazardous_limit: 50,
      },
    };
    mockedAxios.get.mockResolvedValue({ data: fakeData });

    // podglądamy console.log, ale NIE oczekujemy wywołania
    const logSpy = jest.spyOn(console, 'log').mockImplementation();

    const result = await fetchAllThresholds();

    expect(mockedAxios.get).toHaveBeenCalledWith(
      'http://localhost:3001/pollutants/all-thresholds'
    );
    expect(logSpy).not.toHaveBeenCalled();      // nie ma już console.log
    expect(result).toEqual(fakeData);

    logSpy.mockRestore();
  });

  it('fetchAllThresholds – failure: log error i zwraca pusty obiekt', async () => {
    const error = new Error('Network down');
    mockedAxios.get.mockRejectedValue(error);

    const errorSpy = jest.spyOn(console, 'error').mockImplementation();

    const result = await fetchAllThresholds();

    expect(mockedAxios.get).toHaveBeenCalledWith(
      'http://localhost:3001/pollutants/all-thresholds'
    );
    expect(errorSpy).toHaveBeenCalledWith(
      'Error fetching all thresholds:',
      error
    );
    expect(result).toEqual({});

    errorSpy.mockRestore();
  });
});
