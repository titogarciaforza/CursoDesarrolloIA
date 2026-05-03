import { TicketState, TicketPriority, TicketTag } from './ticket.types';

export interface FilterConfig {
  states?: TicketState[];
  priorities?: TicketPriority[];
  tags?: TicketTag[];
  assignedTo?: number[];
  creator?: number[];
  dateRange?: { from: string; to: string };
  searchText?: string;
  archived?: boolean;
}

export interface SavedFilter {
  id: number;
  userId: number;
  name: string;
  filterConfig: FilterConfig;
  createdAt: string;
  updatedAt: string;
}
