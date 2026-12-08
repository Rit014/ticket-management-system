import { baseApi } from "../../app/api/baseApi";

export interface Department {
  _id: string;
  name: string;
  description: string;
  status: "active" | "inactive";
}

export const departmentApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listDepartments: build.query<{ success: boolean; data: Department[] }, void>({
      query: () => "/departments",
    }),
  }),
});

export const { useListDepartmentsQuery } = departmentApi;