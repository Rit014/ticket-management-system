const str = { type: "string" };
const obj = (properties, required = []) => ({ type: "object", properties, required });
const body = (schema) => ({ required: true, content: { "application/json": { schema } } });
const secured = [{ bearerAuth: [] }];
const idParam = { name: "id", in: "path", required: true, schema: str };
const page = [
  { name: "page", in: "query", schema: { type: "integer", default: 1 } },
  { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
];
const errors = {
  400: { description: "Validation failed" },
  401: { description: "Not authenticated" },
  403: { description: "Forbidden" },
  404: { description: "Not found" },
};
const res = (description = "Success", extra = {}) => ({ 200: { description }, ...extra });

const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Smart Ticket Management System API",
    version: "1.0.0",
    description:
      "Role-based support ticketing API. Log in via /auth/login, copy the accessToken, click Authorize and paste it.",
  },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
  },
  tags: [
    { name: "Auth" }, { name: "Tickets" }, { name: "Departments" },
    { name: "Users" }, { name: "Dashboard" }, { name: "Notifications" },
  ],
  paths: {
    /* ------------------------------ AUTH ------------------------------ */
    "/auth/register": {
      post: {
        tags: ["Auth"], summary: "Register (sends email OTP and mobile OTP)",
        requestBody: body(obj({
          fullName: str, email: str, mobile: { type: "string", example: "+919876543210" },
          password: str, confirmPassword: str,
        }, ["fullName", "email", "mobile", "password", "confirmPassword"])),
        responses: { 201: { description: "Registered, OTPs sent" }, ...errors },
      },
    },
    "/auth/verify-email-otp": {
      post: {
        tags: ["Auth"], summary: "Verify email OTP",
        requestBody: body(obj({ email: str, otp: str }, ["email", "otp"])),
        responses: res("Email verified", errors),
      },
    },
    "/auth/verify-mobile-otp": {
      post: {
        tags: ["Auth"], summary: "Verify mobile OTP",
        requestBody: body(obj({ mobile: str, otp: str }, ["mobile", "otp"])),
        responses: res("Mobile verified", errors),
      },
    },
    "/auth/resend-otp": {
      post: {
        tags: ["Auth"], summary: "Resend OTP (cooldown and max resends apply)",
        requestBody: body(obj({ email: str, mobile: str, channel: { type: "string", enum: ["email", "mobile"] } })),
        responses: res("OTP resent", { 429: { description: "Too many requests" }, ...errors }),
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"], summary: "Login with email or mobile + password",
        requestBody: body(obj({ identifier: { type: "string", description: "Email or mobile" }, password: str }, ["password"])),
        responses: res("Returns accessToken and sets the refresh-token cookie", errors),
      },
    },
    "/auth/refresh-token": {
      post: { tags: ["Auth"], summary: "Get a new access token (uses refresh cookie)", responses: res("New access token", errors) },
    },
    "/auth/logout": {
      post: { tags: ["Auth"], summary: "Logout and revoke the session", responses: res("Logged out") },
    },
    "/auth/forgot-password": {
      post: {
        tags: ["Auth"], summary: "Start password recovery",
        requestBody: body(obj({ email: str }, ["email"])),
        responses: res("Reset OTP sent if the account exists", errors),
      },
    },
    "/auth/reset-password": {
      post: {
        tags: ["Auth"], summary: "Complete password recovery",
        requestBody: body(obj({ email: str, otp: str, password: str, confirmPassword: str })),
        responses: res("Password updated", errors),
      },
    },

    /* ----------------------------- TICKETS ---------------------------- */
    "/tickets": {
      post: {
        tags: ["Tickets"], summary: "Create a ticket", security: secured,
        requestBody: body(obj({
          subject: str, description: str,
          category: { type: "string", enum: ["Technical", "Billing", "Account", "General"] },
          department: { type: "string", description: "Department id" },
          priority: { type: "string", enum: ["Low", "Medium", "High", "Critical"] },
        }, ["subject", "description", "category", "department"])),
        responses: { 201: { description: "Ticket created" }, ...errors },
      },
      get: {
        tags: ["Tickets"], summary: "List tickets (filtered by role)", security: secured,
        parameters: [
          ...page,
          { name: "status", in: "query", schema: { type: "string", enum: ["Open", "In Progress", "Pending", "Resolved", "Closed"] } },
          { name: "priority", in: "query", schema: { type: "string", enum: ["Low", "Medium", "High", "Critical"] } },
          { name: "department", in: "query", schema: str },
          { name: "search", in: "query", schema: str },
        ],
        responses: res("Paginated tickets", errors),
      },
    },
    "/tickets/{id}": {
      get: { tags: ["Tickets"], summary: "Get ticket details", security: secured, parameters: [idParam], responses: res("Ticket", errors) },
      patch: {
        tags: ["Tickets"], summary: "Update permitted ticket fields", security: secured, parameters: [idParam],
        requestBody: body(obj({ subject: str, description: str, category: str, department: str, priority: str })),
        responses: res("Updated ticket", errors),
      },
      delete: { tags: ["Tickets"], summary: "Archive ticket (admin, soft delete)", security: secured, parameters: [idParam], responses: res("Archived", errors) },
    },
    "/tickets/{id}/status": {
      patch: {
        tags: ["Tickets"], summary: "Change status (validated transition, recorded in history)", security: secured, parameters: [idParam],
        requestBody: body(obj({
          status: { type: "string", enum: ["Open", "In Progress", "Pending", "Resolved", "Closed"] }, reason: str,
        }, ["status"])),
        responses: res("Updated ticket", errors),
      },
    },
    "/tickets/{id}/assign": {
      patch: {
        tags: ["Tickets"], summary: "Assign or reassign to an agent (admin)", security: secured, parameters: [idParam],
        requestBody: body(obj({ assignedTo: { type: "string", description: "Agent user id" }, reason: str }, ["assignedTo"])),
        responses: res("Updated ticket", errors),
      },
    },
    "/tickets/{id}/history": {
      get: { tags: ["Tickets"], summary: "Status and assignment history", security: secured, parameters: [idParam], responses: res("History records", errors) },
    },
    "/tickets/{id}/comments": {
      get: { tags: ["Tickets"], summary: "List comments (customers do not see internal notes)", security: secured, parameters: [idParam], responses: res("Comments", errors) },
      post: {
        tags: ["Tickets"], summary: "Add a comment or internal note", security: secured, parameters: [idParam],
        requestBody: body(obj({ message: str, visibility: { type: "string", enum: ["public", "internal"] } }, ["message"])),
        responses: { 201: { description: "Comment added" }, ...errors },
      },
    },

    /* --------------------------- DEPARTMENTS -------------------------- */
    "/departments": {
      get: { tags: ["Departments"], summary: "List departments", security: secured, responses: res("Departments", errors) },
      post: {
        tags: ["Departments"], summary: "Create department (admin)", security: secured,
        requestBody: body(obj({ name: str, description: str }, ["name"])),
        responses: { 201: { description: "Department created" }, ...errors },
      },
    },

    /* ------------------------------ USERS ----------------------------- */
    "/users": {
      get: {
        tags: ["Users"], summary: "List users (admin)", security: secured,
        parameters: [
          ...page,
          { name: "role", in: "query", schema: { type: "string", enum: ["admin", "agent", "customer"] } },
          { name: "status", in: "query", schema: { type: "string", enum: ["pending", "active", "blocked"] } },
          { name: "q", in: "query", schema: str, description: "Search name, email or mobile" },
        ],
        responses: res("Paginated users", errors),
      },
    },
    "/users/agents": {
      get: { tags: ["Users"], summary: "List active agents (admin)", security: secured, responses: res("Agents", errors) },
    },
    "/users/{id}": {
      patch: {
        tags: ["Users"], summary: "Change a user's role or status (admin)", security: secured, parameters: [idParam],
        requestBody: body(obj({
          role: { type: "string", enum: ["admin", "agent", "customer"] },
          status: { type: "string", enum: ["pending", "active", "blocked"] },
        })),
        responses: res("Updated user", errors),
      },
    },

    /* ---------------------------- DASHBOARD --------------------------- */
    "/dashboard/statistics": {
      get: {
        tags: ["Dashboard"], summary: "Summary counts and recent tickets (scoped by role)", security: secured,
        parameters: [
          { name: "from", in: "query", schema: { type: "string", format: "date" } },
          { name: "to", in: "query", schema: { type: "string", format: "date" } },
        ],
        responses: res("Statistics", errors),
      },
    },
    "/dashboard/analytics": {
      get: {
        tags: ["Dashboard"], summary: "Breakdowns, resolution time, agent workload (admin, agent)", security: secured,
        parameters: [
          { name: "from", in: "query", schema: { type: "string", format: "date" } },
          { name: "to", in: "query", schema: { type: "string", format: "date" } },
        ],
        responses: res("Analytics", errors),
      },
    },
    "/dashboard/export": {
      get: {
        tags: ["Dashboard"], summary: "Export tickets as CSV (admin, agent)", security: secured,
        parameters: [
          { name: "from", in: "query", schema: { type: "string", format: "date" } },
          { name: "to", in: "query", schema: { type: "string", format: "date" } },
        ],
        responses: res("CSV file", errors),
      },
    },

    /* -------------------------- NOTIFICATIONS ------------------------- */
    "/notifications": {
      get: {
        tags: ["Notifications"], summary: "List my notifications", security: secured,
        parameters: [...page, { name: "unread", in: "query", schema: { type: "boolean" } }],
        responses: res("Notifications and unreadCount", errors),
      },
    },
    "/notifications/read-all": {
      patch: { tags: ["Notifications"], summary: "Mark all as read", security: secured, responses: res("Done", errors) },
    },
    "/notifications/{id}/read": {
      patch: { tags: ["Notifications"], summary: "Mark one as read", security: secured, parameters: [idParam], responses: res("Updated", errors) },
    },
  },
};

export default swaggerSpec;