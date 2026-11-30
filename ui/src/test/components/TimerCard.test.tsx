import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import { createSignal } from "solid-js";
import type { RunningTimer } from "~/types";

const [running, setRunning] = createSignal<RunningTimer | null>(null);
const [elapsedSecs, setElapsedSecs] = createSignal(0);

const storeMock = {
  running,
  elapsedSecs,
  refresh: vi.fn(),
  start: vi.fn().mockResolvedValue(undefined),
  stop: vi.fn().mockResolvedValue(undefined),
};

vi.mock("~/stores/timer", () => ({
  useTimerStore: () => storeMock,
}));

vi.mock("@tauri-apps/api/event", () => ({
  listen: vi.fn().mockResolvedValue(() => {}),
}));

vi.mock("~/api", () => ({
  api: {
    listProjects: vi.fn().mockResolvedValue([
      { id: "p-1", name: "Tet", color: null, client_id: null, client_name: null, archived: 0, billable_default: 0 },
      { id: "p-2", name: "Acme", color: null, client_id: null, client_name: null, archived: 0, billable_default: 1 },
    ]),
    listTasks: vi.fn().mockResolvedValue([
      { solidtime_id: "t-1", project_id: "p-1", name: "Implement", done: false },
    ]),
    setEntryProject: vi.fn().mockResolvedValue(undefined),
    setEntryTask: vi.fn().mockResolvedValue(undefined),
    setEntryBillable: vi.fn().mockResolvedValue(undefined),
  },
}));

import TimerCard from "~/components/TimerCard";
import { api } from "~/api";

const flushMicrotasks = () => new Promise<void>((r) => setTimeout(r, 0));

/// Open the combined picker and click the named row in its listbox.
async function pickInPicker(name: string) {
  fireEvent.click(screen.getByLabelText("Open project or task list"));
  await flushMicrotasks();
  fireEvent.click(within(screen.getByRole("listbox")).getByText(name));
  await flushMicrotasks();
}

/// Build a minimal `RunningTimer` (alias of `EntryView`) for tests that
/// only care about the few fields the UI reads. Defaults the new
/// post-verbs fields (`solidtime_id`, `task_id`, `end_at`, `source`) to
/// nulls / "gui" so callers stay terse.
const runningTimer = (overrides: Partial<RunningTimer>): RunningTimer => ({
  local_uuid: "uuid-1",
  solidtime_id: null,
  description: "",
  project_id: null,
  task_id: null,
  billable: false,
  start_at: new Date().toISOString(),
  end_at: null,
  source: "gui",
  ...overrides,
});

beforeEach(() => {
  setRunning(null);
  setElapsedSecs(0);
  storeMock.start.mockClear();
  storeMock.stop.mockClear();
  storeMock.refresh.mockClear();
  vi.mocked(api.setEntryProject).mockClear();
  vi.mocked(api.setEntryTask).mockClear();
  vi.mocked(api.setEntryBillable).mockClear();
  vi.mocked(api.listTasks).mockClear();
});

describe("<TimerCard> — start form (no timer running)", () => {
  it("renders the description input, the combined project/task picker, and a Start button", () => {
    const { getByPlaceholderText, getByText, getByLabelText } = render(() => (
      <TimerCard />
    ));
    expect(getByPlaceholderText("What are you working on?")).toBeDefined();
    expect(getByLabelText("Open project or task list")).toBeDefined();
    expect(getByText("Start")).toBeDefined();
  });

  it("Start is disabled until the description is non-empty", async () => {
    const { getByPlaceholderText, getByRole } = render(() => <TimerCard />);
    await flushMicrotasks();
    const startBtn = getByRole("button", { name: /Start/ }) as HTMLButtonElement;
    expect(startBtn.disabled).toBe(true);

    const input = getByPlaceholderText("What are you working on?") as HTMLInputElement;
    input.value = "design review";
    fireEvent.input(input);
    expect(startBtn.disabled).toBe(false);
  });

  it("submitting the form calls timer.start with the description + project + task + billable", async () => {
    const { getByPlaceholderText, getByRole, container } = render(() => <TimerCard />);
    await flushMicrotasks();

    const input = getByPlaceholderText("What are you working on?") as HTMLInputElement;
    input.value = "design review";
    fireEvent.input(input);
    const billableToggle = getByRole("switch");
    fireEvent.click(billableToggle);
    // Form submit (via Start button).
    const form = container.querySelector("form")!;
    fireEvent.submit(form);
    await flushMicrotasks();
    expect(storeMock.start).toHaveBeenCalledWith(
      "design review",
      undefined,
      undefined,
      true,
      undefined,
    );
  });

  it("loads all tasks (cross-project) on mount for the combined picker", async () => {
    render(() => <TimerCard />);
    await flushMicrotasks();
    // The combined ProjectTaskPicker fetches all tasks upfront (passing
    // null to scope to "everything") so the dropdown can render tasks
    // grouped under their parent projects without per-expansion fetches.
    expect(api.listTasks).toHaveBeenCalledWith(null);
  });

  it("does not call start when the description is blank", async () => {
    const { container } = render(() => <TimerCard />);
    await flushMicrotasks();
    const form = container.querySelector("form")!;
    fireEvent.submit(form);
    await flushMicrotasks();
    expect(storeMock.start).not.toHaveBeenCalled();
  });
});

describe("<TimerCard> — running timer panel", () => {
  it("shows the elapsed duration + description and a Stop button", () => {
    setRunning(
      runningTimer({
        description: "morning standup",
        start_at: new Date(Date.now() - 60_000).toISOString(),
      }),
    );
    setElapsedSecs(60);
    const { getByText } = render(() => <TimerCard />);
    expect(getByText("morning standup")).toBeDefined();
    expect(getByText("00:01:00")).toBeDefined();
    expect(getByText("Stop")).toBeDefined();
  });

  it("clicking Stop invokes timer.stop()", async () => {
    setRunning(runningTimer({ description: "x" }));
    const { getByText } = render(() => <TimerCard />);
    fireEvent.click(getByText("Stop"));
    await flushMicrotasks();
    expect(storeMock.stop).toHaveBeenCalledTimes(1);
  });

  it("running panel shows the combined project/task picker for live changes", async () => {
    setRunning(runningTimer({ description: "x" }));
    const { getByLabelText } = render(() => <TimerCard />);
    await flushMicrotasks();
    expect(getByLabelText("Open project or task list")).toBeDefined();
  });
});

describe("<TimerCard> — billable follows the project default", () => {
  it("picking a billable project turns the toggle on; a non-billable one turns it off", async () => {
    const { getByRole } = render(() => <TimerCard />);
    await flushMicrotasks();
    const toggle = getByRole("switch");
    expect(toggle.getAttribute("aria-checked")).toBe("false");

    await pickInPicker("Acme");
    expect(toggle.getAttribute("aria-checked")).toBe("true");

    await pickInPicker("Tet");
    expect(toggle.getAttribute("aria-checked")).toBe("false");

    await pickInPicker("No project");
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  });

  it("starts the timer with the project's billable default", async () => {
    const { getByPlaceholderText, container } = render(() => <TimerCard />);
    await flushMicrotasks();
    const input = getByPlaceholderText("What are you working on?") as HTMLInputElement;
    input.value = "client work";
    fireEvent.input(input);
    await pickInPicker("Acme");
    fireEvent.submit(container.querySelector("form")!);
    await flushMicrotasks();
    expect(storeMock.start).toHaveBeenCalledWith(
      "client work",
      "p-2",
      undefined,
      true,
      undefined,
    );
  });

  it("a manual override survives picking a task in the same project", async () => {
    vi.mocked(api.listTasks).mockResolvedValue([
      { solidtime_id: "t-2", project_id: "p-2", name: "Support", done: false },
    ]);
    const { getByRole } = render(() => <TimerCard />);
    await flushMicrotasks();
    await pickInPicker("Acme");
    const toggle = getByRole("switch");
    fireEvent.click(toggle); // user overrides → off
    expect(toggle.getAttribute("aria-checked")).toBe("false");

    fireEvent.click(screen.getByLabelText("Open project or task list"));
    await flushMicrotasks();
    const listbox = screen.getByRole("listbox");
    fireEvent.click(within(listbox).getAllByLabelText("Expand")[0]);
    await flushMicrotasks();
    fireEvent.click(within(screen.getByRole("listbox")).getByText("Support"));
    await flushMicrotasks();
    expect(toggle.getAttribute("aria-checked")).toBe("false");
  });

  it("changing the running entry's project updates its billable flag", async () => {
    setRunning(runningTimer({ description: "x", project_id: "p-1", billable: false }));
    render(() => <TimerCard />);
    await flushMicrotasks();
    await pickInPicker("Acme");
    expect(api.setEntryProject).toHaveBeenCalledWith("uuid-1", "p-2");
    expect(api.setEntryBillable).toHaveBeenCalledWith("uuid-1", true);
  });

  it("leaves billable alone when the running entry's new project matches it", async () => {
    setRunning(runningTimer({ description: "x", project_id: null, billable: false }));
    render(() => <TimerCard />);
    await flushMicrotasks();
    await pickInPicker("Tet");
    expect(api.setEntryProject).toHaveBeenCalledWith("uuid-1", "p-1");
    expect(api.setEntryBillable).not.toHaveBeenCalled();
  });
});
