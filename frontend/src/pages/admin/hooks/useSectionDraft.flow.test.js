import { act } from "react";
import { createRoot } from "react-dom/client";
import { useSectionDraft } from "./useSectionDraft";

global.IS_REACT_ACT_ENVIRONMENT = true;

/** Sección mínima: el «servidor» responde cuando se llama a resolve(). */
function setup() {
  const api = { calls: [] };
  let root;
  const App = ({ initial }) => {
    Object.assign(api, useSectionDraft({
      initial,
      debounceMs: 1000,
      onSave: (next) => new Promise((resolve, reject) => {
        api.calls.push(next);
        api.reject = reject;
        api.resolve = () => { root.render(<App initial={JSON.parse(JSON.stringify(next))} />); resolve(); };
      }),
    }));
    return null;
  };
  root = createRoot(document.createElement("div"));
  act(() => root.render(<App initial={{ name: "" }} />));
  api.unmount = () => act(() => root.unmount());
  return api;
}

describe("useSectionDraft", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const tick = (ms) => act(async () => { jest.advanceTimersByTime(ms); });

  test("typing during a save survives it and is saved next, without looping", async () => {
    const s = setup();
    act(() => s.setDraft({ name: "Sat" }));
    await tick(1000);
    act(() => s.setDraft({ name: "Saturno" }));
    await act(async () => s.resolve());
    expect(s.draft).toEqual({ name: "Saturno" });
    await tick(1000);
    expect(s.calls).toEqual([{ name: "Sat" }, { name: "Saturno" }]);
    await act(async () => s.resolve());
    await tick(10000);
    expect(s.calls).toHaveLength(2);
    expect(s.isDirty).toBe(false);
  });

  test("a failed save keeps the text and retries on the next edit only", async () => {
    const s = setup();
    act(() => s.setDraft({ name: "a" }));
    await tick(1000);
    await act(async () => s.reject(new Error("x")));
    await tick(10000);
    expect(s.calls).toHaveLength(1);
    expect(s.draft).toEqual({ name: "a" });
    expect(s.status).toBe("error");
    act(() => s.setDraft({ name: "ab" }));
    await tick(1000);
    expect(s.calls).toHaveLength(2);
  });

  test("leaving the section saves what was pending", () => {
    const s = setup();
    act(() => s.setDraft({ name: "pendiente" }));
    s.unmount();
    expect(s.calls).toEqual([{ name: "pendiente" }]);
  });
});
