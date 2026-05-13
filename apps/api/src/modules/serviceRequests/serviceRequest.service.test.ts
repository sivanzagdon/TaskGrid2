import assert from "node:assert/strict";
import test from "node:test";
import type { AuthUser } from "../users/user.types.js";
import {
  canManageRequests,
  getForbiddenTechnicianUpdateField
} from "./serviceRequest.service.js";

const manager: AuthUser = {
  id: "00000000-0000-0000-0000-000000000002",
  name: "Maya Manager",
  email: "manager@ops.local",
  role: "Manager",
  departmentId: null,
  active: true
};

const technician: AuthUser = {
  id: "00000000-0000-0000-0000-000000000003",
  name: "Theo Technician",
  email: "tech@ops.local",
  role: "Technician",
  departmentId: null,
  active: true
};

test("admin and manager roles can manage service requests", () => {
  assert.equal(canManageRequests(manager), true);
  assert.equal(
    canManageRequests({
      ...manager,
      role: "Admin"
    }),
    true
  );
});

test("technicians cannot manage service request assignment or details", () => {
  assert.equal(canManageRequests(technician), false);
  assert.equal(
    getForbiddenTechnicianUpdateField({
      assignedTechnicianId: "00000000-0000-0000-0000-000000000003"
    }),
    "assignedTechnicianId"
  );
  assert.equal(
    getForbiddenTechnicianUpdateField({
      title: "Updated title"
    }),
    "title"
  );
});

test("technicians may update only service request status", () => {
  assert.equal(
    getForbiddenTechnicianUpdateField({
      status: "In Progress"
    }),
    undefined
  );
});
