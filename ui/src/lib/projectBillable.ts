import type { Project } from "~/types";

/// Billable state a new entry should inherit from its project. Mirrors
/// Solidtime's own UI: picking a project flips the billable toggle to the
/// project's `is_billable` (cached locally as `billable_default`). No
/// project, or a project not (yet) in the local cache, means non-billable.
export function projectBillableDefault(
  projects: readonly Project[],
  projectId: string | null | undefined,
): boolean {
  if (!projectId) return false;
  const p = projects.find((x) => x.id === projectId);
  return p ? p.billable_default !== 0 : false;
}
