/// Mirrors `stint_core::verbs::EntryView` — the canonical wire shape every
/// transport returns for a single entry. `sync_state` is intentionally
/// absent here (it's a local-only detail and not exposed by the verbs
/// facade); use the richer `Entry` type below for list-style commands that
/// re-fetch the sync flag.
export type EntryView = {
  local_uuid: string;
  solidtime_id: string | null;
  description: string;
  project_id: string | null;
  task_id: string | null;
  billable: boolean;
  start_at: string;
  end_at: string | null;
  source: string;
};

/// Alias kept for the timer store, which only needs the running-entry
/// subset of fields. Same shape as `EntryView` (no sync_state).
export type RunningTimer = EntryView;

export type Entry = {
  local_uuid: string;
  solidtime_id: string | null;
  description: string;
  project_id: string | null;
  task_id: string | null;
  start_at: string;
  end_at: string | null;
  billable: boolean;
  sync_state: "synced" | "dirty" | "pending_create" | "pending_delete";
  source: string;
};

export type Project = {
  id: string;
  name: string;
  color: string | null;
  client_id: string | null;
  client_name: string | null;
  archived: number;
  /// Solidtime's project `is_billable`, cached as 0/1. New entries against
  /// this project default their billable flag to it.
  billable_default: number;
};

/// Mirrors `stint_core::verbs::TaskView`. `solidtime_id` is the UUID that
/// `start`/`update_entry` expect as `task_id`; `project_id` is the parent
/// project's `solidtime_id` (so the picker can filter without an extra
/// round trip).
export type Task = {
  solidtime_id: string;
  project_id: string;
  name: string;
  done: boolean;
};

export type OrgChoice = {
  id: string;
  member_id: string;
  name: string;
};

export type ConfigEntry = {
  key: string;
  value: string | null;
  is_secret: boolean;
  present: boolean;
};

export type AppError = {
  kind: string;
  message: string;
};

export type ProviderKind = "google";

export type CalendarAccount = {
  id: string;
  provider: ProviderKind;
  display_name: string;
  identifier: string;
  caldav_url: string | null;
  enabled: boolean;
  created_at: string;
};

export type CalendarRow = {
  id: string;
  account_id: string;
  name: string;
  color: string | null;
  included: boolean;
  default_project_id: string | null;
};

export type CalendarEventDecision = "ignored" | "logged_manual" | "logged_auto";

export type CalendarEventWithDecision = {
  id: string;
  account_id: string;
  calendar_id: string;
  title: string;
  start_at: string;
  end_at: string;
  is_all_day: boolean;
  attendee_status: "accepted" | "declined" | "tentative" | null;
  recurring_root: string | null;
  fetched_at: string;
  decision: CalendarEventDecision | null;
  linked_local_uuid: string | null;
};

export type CalendarOAuthStatus = {
  signed_in: boolean;
  scope: string | null;
};

export type SyncError = {
  queue_id: number;
  local_uuid: string | null;
  op: string;
  attempts: number;
  last_error: string | null;
  next_try_at: string;
  /// True when this row was permanently parked (e.g. by an unrecoverable
  /// 4xx). False for transient failures that will retry on their own.
  abandoned: boolean;
  description: string | null;
  start_at: string | null;
  end_at: string | null;
};

export type OverlapCandidate = {
  id: string;
  description: string;
  start: string;
  /// `null` means the remote entry is still running.
  end: string | null;
};
