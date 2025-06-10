const client = {
  query: jest.fn(),
  release: jest.fn(),
};
module.exports = {
  Pool: class {
    constructor() {
    }
    connect() {
      return Promise.resolve(client);
    }
  },
};
