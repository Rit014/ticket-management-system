import { baseApi } from "../../app/api/baseApi";

export interface Agent {
  _id: string;
  fullName: string;
  email: string;
}

export const userApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listAgents: build.query<{ success: boolean; data: Agent[] }, void>({
      query: () => "/users/agents",
    }),
  }),
});

export const { useListAgentsQuery } = userApi;