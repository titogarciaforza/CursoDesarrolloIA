import type { CreateTicketInput, UpdateTicketInput, TransitionStateInput } from '../schemas/ticketSchemas';

export const ticketService = {
  async list(_filters: { state?: string; priority?: string; label?: string; search?: string }) {
    // TODO: query active (archivedAt IS NULL) tickets with optional filters
    throw new Error('Not implemented');
  },

  async findById(_id: string) {
    // TODO: find ticket or throw 404
    throw new Error('Not implemented');
  },

  async create(_input: CreateTicketInput, _creatorId: string) {
    // TODO: generate UUID, insert ticket, return full ticket
    throw new Error('Not implemented');
  },

  async update(_id: string, _input: UpdateTicketInput, _requesterId: string, _requesterRole: string) {
    // TODO: check ownership/admin, verify version (409 on mismatch), update, return ticket
    throw new Error('Not implemented');
  },

  async transition(_id: string, _input: TransitionStateInput, _requesterId: string, _requesterRole: string) {
    // TODO: check ownership/admin, validate via stateMachine (422 on invalid), update state
    throw new Error('Not implemented');
  },

  async archive(_id: string) {
    // TODO: set archivedAt = Date.now()
    throw new Error('Not implemented');
  },

  async restore(_id: string) {
    // TODO: set archivedAt = null
    throw new Error('Not implemented');
  },

  async listArchived() {
    // TODO: query tickets where archivedAt IS NOT NULL
    throw new Error('Not implemented');
  },
};
