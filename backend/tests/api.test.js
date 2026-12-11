import "dotenv/config";
import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import jwt from "jsonwebtoken";

process.env.JWT_ACCESS_SECRET ||= "test_secret";
const { default: app } = await import("../src/app.js");

const tokenFor = (role) =>
  jwt.sign({ sub: "64b000000000000000000001", role }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: "5m",
  });
const as = (role) => ({ Authorization: `Bearer ${tokenFor(role)}` });

test("health check works", async () => {
  const res = await request(app).get("/api/v1/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});

test("tickets: no token is rejected", async () => {
  const res = await request(app).get("/api/v1/tickets");
  assert.equal(res.status, 401);
});

test("tickets: invalid token is rejected", async () => {
  const res = await request(app).get("/api/v1/tickets").set("Authorization", "Bearer not-a-real-token");
  assert.equal(res.status, 401);
});

test("users list: customer is forbidden", async () => {
  const res = await request(app).get("/api/v1/users").set(as("customer"));
  assert.equal(res.status, 403);
});

test("users list: agent is forbidden", async () => {
  const res = await request(app).get("/api/v1/users").set(as("agent"));
  assert.equal(res.status, 403);
});

test("assign ticket: customer is forbidden", async () => {
  const res = await request(app)
    .patch("/api/v1/tickets/64b000000000000000000002/assign")
    .set(as("customer"))
    .send({ assignedTo: "64b000000000000000000003" });
  assert.equal(res.status, 403);
});

test("assign ticket: agent is forbidden", async () => {
  const res = await request(app)
    .patch("/api/v1/tickets/64b000000000000000000002/assign")
    .set(as("agent"))
    .send({ assignedTo: "64b000000000000000000003" });
  assert.equal(res.status, 403);
});

test("archive ticket: customer is forbidden", async () => {
  const res = await request(app)
    .delete("/api/v1/tickets/64b000000000000000000002")
    .set(as("customer"));
  assert.equal(res.status, 403);
});

test("dashboard export: customer is forbidden", async () => {
  const res = await request(app).get("/api/v1/dashboard/export").set(as("customer"));
  assert.equal(res.status, 403);
});

test("dashboard analytics: customer is forbidden", async () => {
  const res = await request(app).get("/api/v1/dashboard/analytics").set(as("customer"));
  assert.equal(res.status, 403);
});