export interface Comment {
  id: number;
  ticketId: number;
  author: number;
  authorName: string;
  content: string;
  mentions: number[];
  createdAt: string;
}

export interface CreateCommentPayload {
  content: string;
}
