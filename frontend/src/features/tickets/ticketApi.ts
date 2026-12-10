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

export interface TicketComment {
  _id: string;
  message: string;
  visibility: "public" | "internal";
  author: { _id: string; fullName: string; role: "admin" | "agent" | "customer" } | null;
  createdAt: string;
}

export interface HistoryItem {
  _id: string;
  action: string;
  from: string | null;
  to: string | null;
  reason: string;
  actor: { _id: string; fullName: string; role: string } | null;
  createdAt: string;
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

type One = { success: boolean; data: Ticket };

export const ticketApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listTickets: build.query<TicketList, TicketQuery>({
      query: (params) => ({ url: "/tickets", params }),
      providesTags: [{ type: "Ticket", id: "LIST" }],
    }),
    getTicket: build.query<One, string>({
      query: (id) => `/tickets/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Ticket", id }],
    }),
    createTicket: build.mutation<One, CreateTicketBody>({
      query: (body) => ({ url: "/tickets", method: "POST", body }),
      invalidatesTags: [{ type: "Ticket", id: "LIST" }],
    }),

    getHistory: build.query<{ success: boolean; data: HistoryItem[] }, string>({
      query: (id) => `/tickets/${id}/history`,
      providesTags: (_r, _e, id) => [{ type: "Ticket", id: `${id}-history` }],
    }),
    changeStatus: build.mutation<One, { id: string; status: string; reason?: string }>({
      query: ({ id, ...body }) => ({ url: `/tickets/${id}/status`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Ticket", id },
        { type: "Ticket", id: `${id}-history` },
        { type: "Ticket", id: "LIST" },
      ],
    }),
    assignTicket: build.mutation<One, { id: string; assignedTo: string; reason?: string }>({
      query: ({ id, ...body }) => ({ url: `/tickets/${id}/assign`, method: "PATCH", body }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: "Ticket", id },
        { type: "Ticket", id: `${id}-history` },
        { type: "Ticket", id: "LIST" },
      ],
    }),
    archiveTicket: build.mutation<{ success: boolean }, string>({
      query: (id) => ({ url: `/tickets/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Ticket", id: "LIST" }],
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
  useGetHistoryQuery,
  useChangeStatusMutation,
  useAssignTicketMutation,
  useArchiveTicketMutation,
  useListCommentsQuery,
  useAddCommentMutation,
} = ticketApi;