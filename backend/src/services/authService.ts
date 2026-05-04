import type { RegisterInput, LoginInput } from '../schemas/authSchemas';

export const authService = {
  async register(_input: RegisterInput) {
    // TODO: check email uniqueness, hash password, insert user, return public user
    throw new Error('Not implemented');
  },

  async login(_input: LoginInput) {
    // TODO: find user, compare hash, sign JWT (24h), return { token, user }
    throw new Error('Not implemented');
  },
};
