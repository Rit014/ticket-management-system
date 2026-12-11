import { baseApi } from "../../app/api/baseApi";

export interface Agent {
  _id: string;
  fullName: string;
  email: string;
}

export interface AppUser {
  _id: string;
  fullName: string;
  email: string;
  mobile: string;
  role: "admin" | "agent" | "customer";
  status: "pending" | "active" | "blocked";
  createdAt: string;
}

export interface UsersResponse {
  success: boolean;
  data: AppUser[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface UsersQuery {
  page?: number;
  limit?: number;
  role?: string;
  status?: string;
  q?: string;
}

export const userApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // existing: used by the assign-ticket dropdown
    listAgents: build.query<{ success: boolean; data: Agent[] }, void>({
      query: () => "/users/agents",
      providesTags: ["User"],
    }),

    // new: admin Users page
    getUsers: build.query<UsersResponse, UsersQuery | void>({
      query: (params) => ({ url: "/users", params: params || undefined }),
      providesTags: ["User"],
    }),
    updateUser: build.mutation<
      { success: boolean; data: AppUser },
      { id: string; role?: string; status?: string }
    >({
      query: ({ id, ...body }) => ({ url: `/users/${id}`, method: "PATCH", body }),
      invalidatesTags: ["User"],
    }),
  }),
});

export const { useListAgentsQuery, useGetUsersQuery, useUpdateUserMutation } = userApi;