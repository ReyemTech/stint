import { describe, expect, it } from "vitest";
import { projectBillableDefault } from "~/lib/projectBillable";
import type { Project } from "~/types";

const p = (id: string, billable_default: number): Project => ({
  id,
  name: id,
  color: null,
  client_id: null,
  client_name: null,
  archived: 0,
  billable_default,
});

describe("projectBillableDefault", () => {
  const projects = [p("bill", 1), p("free", 0)];

  it("returns the project's billable default", () => {
    expect(projectBillableDefault(projects, "bill")).toBe(true);
    expect(projectBillableDefault(projects, "free")).toBe(false);
  });

  it("is false with no project or an unknown project", () => {
    expect(projectBillableDefault(projects, null)).toBe(false);
    expect(projectBillableDefault(projects, undefined)).toBe(false);
    expect(projectBillableDefault(projects, "missing")).toBe(false);
  });
});
