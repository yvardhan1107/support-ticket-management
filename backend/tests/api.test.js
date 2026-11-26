import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import User from "../src/models/user.model.js";
import Ticket from "../src/models/ticket.model.js";
import Activity from "../src/models/activity.model.js";
import Notification from "../src/models/notification.model.js";

process.env.JWT_SECRET = "test_jwt_secret_for_jest_suite_123456";
process.env.JWT_EXPIRES_IN = "1d";

let mongoServer;
let userAToken;
let userBToken;
let adminToken;
let userAId;
let adminId;
let ticketId;
let openTicketId;

const waitForEvents = () => new Promise((resolve) => setTimeout(resolve, 100));

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  const admin = await User.create({
    name: "Support Admin",
    email: "admin@test.com",
    password: "Password123!",
    role: "admin",
  });
  adminId = admin._id;
  adminToken = jwt.sign({ id: admin._id, role: admin.role }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
});

afterAll(async () => {
  await mongoose.connection.close();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("Support Ticket Management System API", () => {
  test("GET /api/health returns 200", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  describe("Authentication & RBAC", () => {
    test("Rejects public registration attempting to set admin role", async () => {
      const res = await request(app).post("/api/v1/auth/register").send({
        name: "Hacker",
        email: "hacker@test.com",
        password: "Password123!",
        role: "admin",
      });
      expect(res.status).toBe(400);
    });

    test("Registers User A and User B as standard users", async () => {
      const resA = await request(app).post("/api/v1/auth/register").send({
        name: "User A",
        email: "usera@test.com",
        password: "Password123!",
      });
      expect(resA.status).toBe(201);
      expect(resA.body.data.user.role).toBe("user");
      userAToken = resA.body.data.token;
      userAId = resA.body.data.user._id;

      const resB = await request(app).post("/api/v1/auth/register").send({
        name: "User B",
        email: "userb@test.com",
        password: "Password123!",
      });
      expect(resB.status).toBe(201);
      userBToken = resB.body.data.token;
    });

    test("Rejects duplicate email registration with 409", async () => {
      const res = await request(app).post("/api/v1/auth/register").send({
        name: "User A Dup",
        email: "usera@test.com",
        password: "Password123!",
      });
      expect(res.status).toBe(409);
    });

    test("Logs in with valid credentials and rejects invalid credentials", async () => {
      const badRes = await request(app).post("/api/v1/auth/login").send({
        email: "usera@test.com",
        password: "WrongPassword",
      });
      expect(badRes.status).toBe(401);

      const goodRes = await request(app).post("/api/v1/auth/login").send({
        email: "usera@test.com",
        password: "Password123!",
      });
      expect(goodRes.status).toBe(200);
      expect(goodRes.body.data.token).toBeDefined();
    });

    test("GET /api/v1/auth/me requires valid JWT", async () => {
      const noAuth = await request(app).get("/api/v1/auth/me");
      expect(noAuth.status).toBe(401);

      const expiredToken = jwt.sign(
        { id: userAId, role: "user" },
        process.env.JWT_SECRET,
        { expiresIn: -10 }
      );
      const expRes = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${expiredToken}`);
      expect(expRes.status).toBe(401);

      const okRes = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${userAToken}`);
      expect(okRes.status).toBe(200);
      expect(okRes.body.data.user.email).toBe("usera@test.com");
    });
  });

  describe("Ticket CRUD, Ownership & Event-Driven Workflows", () => {
    test("User A creates a ticket and triggers TICKET_CREATED activity + admin notification", async () => {
      const res = await request(app)
        .post("/api/v1/tickets")
        .set("Authorization", `Bearer ${userAToken}`)
        .send({
          title: "Unable to login to dashboard",
          description: "I reset my password twice and still get an error.",
          category: "technical",
          priority: "high",
        });

      expect(res.status).toBe(201);
      ticketId = res.body.data.ticket._id;
      expect(res.body.data.ticket.status).toBe("open");
      expect(res.body.data.ticket.ticketCode).toMatch(/^TK-/);

      await waitForEvents();

      const activities = await Activity.find({ ticketId });
      expect(activities.some((a) => a.eventType === "TICKET_CREATED")).toBe(true);

      const adminNotifs = await Notification.find({ recipient: adminId, ticketId });
      expect(adminNotifs.length).toBeGreaterThanOrEqual(1);
    });

    test("User B cannot view, edit, delete, or view activity of User A's ticket", async () => {
      const getRes = await request(app)
        .get(`/api/v1/tickets/${ticketId}`)
        .set("Authorization", `Bearer ${userBToken}`);
      expect(getRes.status).toBe(403);

      const patchRes = await request(app)
        .patch(`/api/v1/tickets/${ticketId}`)
        .set("Authorization", `Bearer ${userBToken}`)
        .send({ title: "Hijacked title attempt" });
      expect(patchRes.status).toBe(403);

      const delRes = await request(app)
        .delete(`/api/v1/tickets/${ticketId}`)
        .set("Authorization", `Bearer ${userBToken}`);
      expect(delRes.status).toBe(403);

      const actRes = await request(app)
        .get(`/api/v1/tickets/${ticketId}/activity`)
        .set("Authorization", `Bearer ${userBToken}`);
      expect(actRes.status).toBe(403);
    });

    test("User A can edit own open ticket", async () => {
      const res = await request(app)
        .patch(`/api/v1/tickets/${ticketId}`)
        .set("Authorization", `Bearer ${userAToken}`)
        .send({ title: "Unable to login after password reset" });

      expect(res.status).toBe(200);
      expect(res.body.data.ticket.title).toBe("Unable to login after password reset");

      await waitForEvents();
      const activities = await Activity.find({ ticketId, eventType: "TICKET_UPDATED" });
      expect(activities.length).toBe(1);
    });

    test("User A can add a comment on own ticket", async () => {
      const res = await request(app)
        .post(`/api/v1/tickets/${ticketId}/comments`)
        .set("Authorization", `Bearer ${userAToken}`)
        .send({ message: "I cleared my browser cache too." });

      expect(res.status).toBe(201);
      expect(res.body.data.comment.message).toBe("I cleared my browser cache too.");
    });
  });

  describe("Admin Management, Status/Priority & Notifications", () => {
    test("Normal user cannot access admin endpoints", async () => {
      const res = await request(app)
        .get("/api/v1/admin/tickets")
        .set("Authorization", `Bearer ${userAToken}`);
      expect(res.status).toBe(403);

      const statsRes = await request(app)
        .get("/api/v1/admin/dashboard/stats")
        .set("Authorization", `Bearer ${userAToken}`);
      expect(statsRes.status).toBe(403);
    });

    test("Admin can filter tickets and update status & priority", async () => {
      const listRes = await request(app)
        .get("/api/v1/admin/tickets?status=open&priority=high")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.tickets.length).toBe(1);

      const statusRes = await request(app)
        .patch(`/api/v1/admin/tickets/${ticketId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "in_progress" });
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.ticket.status).toBe("in_progress");

      const prioRes = await request(app)
        .patch(`/api/v1/admin/tickets/${ticketId}/priority`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ priority: "urgent" });
      expect(prioRes.status).toBe(200);
      expect(prioRes.body.data.ticket.priority).toBe("urgent");
    });

    test("Admin resolves ticket: sets resolvedAt, emits events, avoids duplicate notification", async () => {
      const res = await request(app)
        .patch(`/api/v1/admin/tickets/${ticketId}/status`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ status: "resolved" });

      expect(res.status).toBe(200);
      expect(res.body.data.ticket.resolvedAt).not.toBeNull();

      await waitForEvents();

      const resolvedNotifs = await Notification.find({
        recipient: userAId,
        ticketId,
        type: "TICKET_RESOLVED",
      });
      expect(resolvedNotifs.length).toBe(1);

      // Should NOT have a duplicate STATUS_CHANGED notification for resolved
      const dupStatusNotifs = await Notification.find({
        recipient: userAId,
        ticketId,
        type: "STATUS_CHANGED",
        message: /resolved/,
      });
      expect(dupStatusNotifs.length).toBe(0);
    });

    test("User A cannot edit or delete a resolved ticket", async () => {
      const editRes = await request(app)
        .patch(`/api/v1/tickets/${ticketId}`)
        .set("Authorization", `Bearer ${userAToken}`)
        .send({ title: "Trying to edit resolved ticket" });
      expect(editRes.status).toBe(400);

      const delRes = await request(app)
        .delete(`/api/v1/tickets/${ticketId}`)
        .set("Authorization", `Bearer ${userAToken}`);
      expect(delRes.status).toBe(400);
    });

    test("User A can soft-delete an open ticket", async () => {
      const createRes = await request(app)
        .post("/api/v1/tickets")
        .set("Authorization", `Bearer ${userAToken}`)
        .send({
          title: "Accidental duplicate ticket",
          description: "Please ignore this accidental ticket.",
          category: "general",
          priority: "low",
        });
      openTicketId = createRes.body.data.ticket._id;

      const delRes = await request(app)
        .delete(`/api/v1/tickets/${openTicketId}`)
        .set("Authorization", `Bearer ${userAToken}`);
      expect(delRes.status).toBe(200);

      const inDb = await Ticket.findById(openTicketId);
      expect(inDb.isDeleted).toBe(true);
    });

    test("Admin dashboard stats returns aggregated counts and weeklyActivity", async () => {
      const res = await request(app)
        .get("/api/v1/admin/dashboard/stats")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.totalTickets).toBe(1);
      expect(res.body.data.byStatus.resolved).toBe(1);
      expect(res.body.data.weeklyActivity).toHaveLength(7);
    });

    test("User A can read and mark notifications as read", async () => {
      const listRes = await request(app)
        .get("/api/v1/notifications")
        .set("Authorization", `Bearer ${userAToken}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.data.unreadCount).toBeGreaterThan(0);

      const firstId = listRes.body.data.notifications[0]._id;
      const readOne = await request(app)
        .patch(`/api/v1/notifications/${firstId}/read`)
        .set("Authorization", `Bearer ${userAToken}`);
      expect(readOne.status).toBe(200);
      expect(readOne.body.data.notification.isRead).toBe(true);

      const readAll = await request(app)
        .patch("/api/v1/notifications/read-all")
        .set("Authorization", `Bearer ${userAToken}`);
      expect(readAll.status).toBe(200);
      expect(readAll.body.data.unreadCount).toBe(0);
    });
  });
});
