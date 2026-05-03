import { TicketState } from './ticket.types';

export interface DashboardMetrics {
  closedByMonth: { month: string; count: number }[];
  distributionByState: { state: TicketState; count: number }[];
  avgVelocity: number;
  activeAssignments: { userId: number; userName: string; count: number }[];
  calculatedAt: string;
}
