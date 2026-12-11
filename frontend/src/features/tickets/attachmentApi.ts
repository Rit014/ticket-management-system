import { baseApi } from "../../app/api/baseApi";

export interface Attachment {
  _id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  uploadedBy?: { fullName: string } | null;
}

export const attachmentApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listAttachments: build.query<Attachment[], string>({
      query: (ticketId) => `/tickets/${ticketId}/attachments`,
      transformResponse: (r: { data: Attachment[] }) => r.data,
      providesTags: ["Attachment"],
    }),
    uploadAttachment: build.mutation<unknown, { ticketId: string; file: File }>({
      query: ({ ticketId, file }) => {
        const body = new FormData();
        body.append("file", file);
        return { url: `/tickets/${ticketId}/attachments`, method: "POST", body };
      },
      invalidatesTags: ["Attachment"],
    }),
    downloadAttachment: build.mutation<
      null,
      { ticketId: string; attachmentId: string; fileName: string }
    >({
      queryFn: async (arg, _api, _extra, baseQuery) => {
        const res = await baseQuery({
          url: `/tickets/${arg.ticketId}/attachments/${arg.attachmentId}/download`,
          responseHandler: (r) => r.blob(),
        });
        if (res.error) return { error: res.error };
        const url = URL.createObjectURL(res.data as Blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = arg.fileName;
        a.click();
        URL.revokeObjectURL(url);
        return { data: null };
      },
    }),
  }),
});

export const {
  useListAttachmentsQuery,
  useUploadAttachmentMutation,
  useDownloadAttachmentMutation,
} = attachmentApi;