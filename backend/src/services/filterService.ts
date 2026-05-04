import type { CreateFilterInput, UpdateFilterInput } from '../schemas/filterSchemas';

export const filterService = {
  async listByUser(_userId: string) {
    // TODO: query saved_filters where userId = _userId
    throw new Error('Not implemented');
  },

  async create(_input: CreateFilterInput, _userId: string) {
    // TODO: generate UUID, serialize filterConfig to JSON, insert, return filter
    throw new Error('Not implemented');
  },

  async update(_id: string, _input: UpdateFilterInput, _userId: string) {
    // TODO: verify ownership (403 if not owner), update name/filterConfig
    throw new Error('Not implemented');
  },

  async delete(_id: string, _userId: string) {
    // TODO: verify ownership (403 if not owner), delete row
    throw new Error('Not implemented');
  },
};
