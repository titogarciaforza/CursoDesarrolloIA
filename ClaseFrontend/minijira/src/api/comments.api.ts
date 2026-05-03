import axiosInstance from './axiosInstance';
import { Comment, CreateCommentPayload } from '../types/comment.types';

export const commentsApi = {
  list: (ticketId: number) =>
    axiosInstance.get<Comment[]>(`/tickets/${ticketId}/comments`).then((r) => r.data),

  create: (ticketId: number, payload: CreateCommentPayload) =>
    axiosInstance.post<Comment>(`/tickets/${ticketId}/comments`, payload).then((r) => r.data),
};
