import { baseApi } from "../../app/api/baseApi";

export interface AppNotification {
  _id: string;
  type: "ticket_created" | "status_changed" | "ticket_assigned" | "comment_added";
  title: string;
  message: string;
  ticket: { _id: string; ticketNumber: string; subject: string } | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationList {
  success: boolean;
  data: AppNotification[];
  unreadCount: number;
  pagination: { page: number; limit: number; total: number; pages: number };
}

export const notificationApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listNotifications: build.query<
      NotificationList,
      { page?: number; limit?: number; unread?: boolean }
    >({
      query: ({ unread, ...rest }) => ({
        url: "/notifications",
        params: { ...rest, ...(unread ? { unread: "true" } : {}) },
      }),
      providesTags: ["Notification"],
    }),
    markNotificationRead: build.mutation<unknown, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: "PATCH" }),
      invalidatesTags: ["Notification"],
    }),
    markAllNotificationsRead: build.mutation<unknown, void>({
      query: () => ({ url: "/notifications/read-all", method: "PATCH" }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const {
  useListNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} = notificationApi;