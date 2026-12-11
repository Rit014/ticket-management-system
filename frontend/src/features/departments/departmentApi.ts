import { baseApi } from "../../app/api/baseApi";

export interface Department {
  _id: string;
  name: string;
  description: string;
  status: "active" | "inactive";
}

type One = { success: boolean; data: Department };

export const departmentApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listDepartments: build.query<{ success: boolean; data: Department[] }, void>({
      query: () => "/departments",
      providesTags: ["Department"],
    }),
    createDepartment: build.mutation<One, { name: string; description?: string }>({
      query: (body) => ({ url: "/departments", method: "POST", body }),
      invalidatesTags: ["Department"],
    }),
    updateDepartment: build.mutation<
      One,
      { id: string; name?: string; description?: string; status?: "active" | "inactive" }
    >({
      query: ({ id, ...body }) => ({ url: `/departments/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Department"],
    }),
  }),
});

export const {
  useListDepartmentsQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
} = departmentApi;