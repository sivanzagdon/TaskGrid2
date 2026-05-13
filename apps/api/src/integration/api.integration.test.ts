import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import request from "supertest";
import { createApp } from "../app.js";
import { pool } from "../db/pool.js";

const app = createApp();

const managerEmail = "manager@ops.local";
const technicianEmail = "tech@ops.local";
const demoPassword = "Password123!";

describe("API integration (Postgres + seed data)", async () => {
  let dbAvailable = false;

  before(async () => {
    try {
      await pool.query("SELECT 1");
      dbAvailable = true;
    } catch {
      dbAvailable = false;
    }
  });

  it("logs in and returns the session user from GET /auth/me", async (t) => {
    if (!dbAvailable) {
      t.skip();
      return;
    }

    const agent = request.agent(app);
    const loginRes = await agent
      .post("/auth/login")
      .send({ email: managerEmail, password: demoPassword })
      .expect(200);

    assert.equal(loginRes.body.user.email, managerEmail);

    const meRes = await agent.get("/auth/me").expect(200);
    assert.equal(meRes.body.user.email, managerEmail);
  });

  it("returns dashboard summary counts for an authenticated user", async (t) => {
    if (!dbAvailable) {
      t.skip();
      return;
    }

    const agent = request.agent(app);
    await agent.post("/auth/login").send({ email: managerEmail, password: demoPassword }).expect(200);

    const summaryRes = await agent.get("/dashboard/summary").expect(200);
    const summary = summaryRes.body.summary;

    assert.equal(typeof summary.total, "number");
    assert.equal(typeof summary.open, "number");
    assert.equal(typeof summary.inProgress, "number");
    assert.equal(typeof summary.resolved, "number");
    assert.equal(typeof summary.urgent, "number");
    assert.equal(typeof summary.unassigned, "number");
  });

  it("creates a service request as manager", async (t) => {
    if (!dbAvailable) {
      t.skip();
      return;
    }

    const agent = request.agent(app);
    await agent.post("/auth/login").send({ email: managerEmail, password: demoPassword }).expect(200);

    const customer = await pool.query<{ id: string }>("SELECT id FROM customers LIMIT 1");
    const department = await pool.query<{ id: string }>("SELECT id FROM departments LIMIT 1");
    assert.ok(customer.rows[0]);
    assert.ok(department.rows[0]);

    const createRes = await agent
      .post("/service-requests")
      .send({
        title: "Integration API create flow",
        description: "Long enough description for validation rules on create.",
        customerId: customer.rows[0]!.id,
        departmentId: department.rows[0]!.id,
        assignedTechnicianId: null,
        priority: "Medium"
      })
      .expect(201);

    assert.ok(createRes.body.request?.id);
    assert.equal(createRes.body.request.title, "Integration API create flow");
  });

  it("rejects service request creation for technicians", async (t) => {
    if (!dbAvailable) {
      t.skip();
      return;
    }

    const agent = request.agent(app);
    await agent.post("/auth/login").send({ email: technicianEmail, password: demoPassword }).expect(200);

    const customer = await pool.query<{ id: string }>("SELECT id FROM customers LIMIT 1");
    const department = await pool.query<{ id: string }>("SELECT id FROM departments LIMIT 1");

    await agent
      .post("/service-requests")
      .send({
        title: "Should not be created",
        description: "Technicians cannot create new service requests.",
        customerId: customer.rows[0]!.id,
        departmentId: department.rows[0]!.id,
        priority: "Low"
      })
      .expect(403);
  });

  it("allows a technician to patch status and rejects other fields", async (t) => {
    if (!dbAvailable) {
      t.skip();
      return;
    }

    const assigned = await pool.query<{ id: string }>(
      `
        SELECT sr.id
        FROM service_requests sr
        INNER JOIN users u ON sr.assigned_technician_id = u.id
        WHERE u.email = $1
        LIMIT 1
      `,
      [technicianEmail]
    );
    assert.ok(assigned.rows[0]);

    const agent = request.agent(app);
    await agent.post("/auth/login").send({ email: technicianEmail, password: demoPassword }).expect(200);

    await agent
      .patch(`/service-requests/${assigned.rows[0]!.id}`)
      .send({ status: "In Progress" })
      .expect(200);

    await agent
      .patch(`/service-requests/${assigned.rows[0]!.id}`)
      .send({ title: "Not allowed for technician" })
      .expect(403);
  });
});
