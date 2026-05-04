export const userService = {
  async list() {
    // TODO: query all users, omit passwordHash
    throw new Error('Not implemented');
  },

  async findById(_id: string) {
    // TODO: find user or throw 404, omit passwordHash
    throw new Error('Not implemented');
  },

  async deactivate(_id: string) {
    // TODO: set deactivatedAt = Date.now()
    throw new Error('Not implemented');
  },

  async activate(_id: string) {
    // TODO: set deactivatedAt = null
    throw new Error('Not implemented');
  },
};
