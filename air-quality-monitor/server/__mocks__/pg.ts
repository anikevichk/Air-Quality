const mClient = {
  query: jest.fn(),
  release: jest.fn(),
};

const mPool = {
  connect: jest.fn().mockResolvedValue(mClient),
  on: jest.fn(),
};

module.exports = {
  Pool: jest.fn(() => mPool),
  __client: mClient,
  __connect: mPool.connect,
};