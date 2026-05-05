export interface Comment {
  id:         string;
  ticketId:   string;
  author:     string;
  authorName: string;
  content:    string;
  mentions:   string[];
  createdAt:  string;
}

export interface CreateCommentPayload {
  content: string;
}
