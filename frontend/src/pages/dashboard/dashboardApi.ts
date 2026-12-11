import { baseApi } from "../../app/api/baseApi";
// import type { PRIORITIES, STATUSES } from "../tickets/ticketApi";
import type { PRIORITIES, STATUSES } from "../../features/tickets/ticketApi"


export interface DateRange {
  from?: string;
  to?: string;
}

export interface RecentTicket {
  _id: string;
  ticketNumber: string;
  subject: string;
  status: (typeof STATUSES)[number];
  priority: (typeof PRIORITIES)[number];
  department: { name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface Statistics {
  total: number;
  byStatus: Record<(typeof STATUSES)[number], number>;
  recentTickets: RecentTicket[];
  recentlyUpdated: RecentTicket[];
}

export interface Analytics {
  byPriority: Record<(typeof PRIORITIES)[number], number>;
  byCategory: Record<string, number>;
  byDepartment: { name: string | null; count: number }[];
  avgResolutionHours: number | null;
  resolvedCount: number;
  agentWorkload: { _id: string; name: string | null; active: number; resolved: number }[];
}

export const dashboardApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getStatistics: build.query<{ success: boolean; data: Statistics }, DateRange | void>({
      query: (range) => ({ url: "/dashboard/statistics", params: range ?? undefined }),
      providesTags: [{ type: "Ticket", id: "LIST" }],
    }),
    getAnalytics: build.query<{ success: boolean; data: Analytics }, DateRange | void>({
      query: (range) => ({ url: "/dashboard/analytics", params: range ?? undefined }),
      providesTags: [{ type: "Ticket", id: "LIST" }],
    }),
  }),
});

export const { useGetStatisticsQuery, useGetAnalyticsQuery } = dashboardApi;