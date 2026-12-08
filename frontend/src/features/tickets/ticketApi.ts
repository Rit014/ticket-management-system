import { baseApi } from "../../app/api/baseApi";

export const CATEGORIES = ["Technical", "Billing", "Account", "General"] as const;
export const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;
export const STATUSES = ["Open", "In Progress", "Pending", "Resolved", "Closed"] as const;

interface PersonRef {
  _id: string;
  fullName: string;
  email: string;
}

export interface Ticket {
  _id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  category: string;
  department: { _id: string; name: string } | null;
  priority: (typeof PRIORITIES)[number];
  status: (typeof STATUSES)[number];
  createdBy: PersonRef | null;
  assignedTo: PersonRef | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  priority?: string;
  department?: string;
}

export interface TicketList {
  success: boolean;
  data: Ticket[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface CreateTicketBody {
  subject: string;
  description: string;
  category: string;
  department: string;
  priority: string;
}

export interface TicketComment {
  _id: string;
  message: string;
  visibility: "public" | "internal";
  author: { _id: string; fullName: string; role: "admin" | "agent" | "customer" } | null;
  createdAt: string;
}

export const ticketApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listTickets: build.query<TicketList, TicketQuery>({
      query: (params) => ({ url: "/tickets", params }),
    }),
    getTicket: build.query<{ success: boolean; data: Ticket }, string>({
      query: (id) => `/tickets/${id}`,
    }),
    createTicket: build.mutation<{ success: boolean; data: Ticket }, CreateTicketBody>({
      query: (body) => ({ url: "/tickets", method: "POST", body }),
    }),
    listComments: build.query<{ success: boolean; data: TicketComment[] }, string>({
      query: (id) => `/tickets/${id}/comments`,
    }),
    addComment: build.mutation<
      { success: boolean; data: TicketComment },
      { id: string; message: string; visibility: string }
    >({
      query: ({ id, ...body }) => ({ url: `/tickets/${id}/comments`, method: "POST", body }),
    }),
  }),
});

export const {
  useListTicketsQuery,
  useGetTicketQuery,
  useCreateTicketMutation,
  useListCommentsQuery,
  useAddCommentMutation,
} = ticketApi;