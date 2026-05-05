import { TicketState, TicketPriority, TicketTag } from './ticket.types';

export interface FilterConfig {
  states?:     TicketState[];
  priorities?: TicketPriority[];
  tags?:       TicketTag[];
  assignedTo?: string[];
  creator?:    string[];
  dateRange?:  { from: string; to: string };
  searchText?: string;
  archived?:   boolean;
}

export interface SavedFilter {
  id:           string;
  userId:       string;
  name:         string;
  filterConfig: FilterConfig;
  createdAt:    string;
  updatedAt:    string;
}
