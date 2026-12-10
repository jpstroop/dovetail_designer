import { act } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { useMemo } from "react";
import { useState } from "react";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import type { Design } from "../../../src/core/design/design";
import { newDesign } from "../../../src/core/design/design";
import { designName } from "../../../src/core/design/designName";
import { serializeCollection } from "../../../src/core/document/collection";
import { serializeDocument } from "../../../src/core/document/writeDocument";
import type { StatusMessage } from "../../../src/ui/state/designer";
import { START } from "../../../src/ui/state/designer";
import type { DesignStore } from "../../../src/ui/state/designStore";
import { StoreError } from "../../../src/ui/state/designStore";
import { localDesignStore } from "../../../src/ui/state/localDesignStore";
import { OPEN_DESIGN_KEY } from "../../../src/ui/state/openDesign";
import { useSavedDesigns } from "../../../src/ui/state/savedDesigns";
import { WRONG_FILE } from "../../../src/ui/state/savedDesigns";
import { fixedClock } from "./memoryStorage";
import type { MemoryStorage } from "./memoryStorage";
import { memoryStorage } from "./memoryStorage";

const small = newDesign(100, "mm");
const large = newDesign(200, "mm");

function setUp(store?: DesignStore) {
  const storage = memoryStorage();
  const opens = memoryStorage();
  const used = store ?? localDesignStore(storage, fixedClock());
  return { storage, opens, store: used };
}

function harness(store: DesignStore, opens: MemoryStorage) {
  const reports: Array<StatusMessage> = [];
  const hook = renderHook(() => {
    const [design, setDesign] = useState<Design>(START);
    const json = useMemo(() => serializeDocument(design), [design]);
    const saved = useSavedDesigns({
      store,
      storage: opens,
      design,
      json,
      setDesign,
      report: (message) => reports.push(message),
    });
    return { saved, design, setDesign };
  });
  return { ...hook, reports };
}

async function ready(store: DesignStore, opens: MemoryStorage) {
  const made = harness(store, opens);
  await waitFor(() => {
    expect(made.result.current.saved.ready).toBe(true);
  });
  return made;
}

function flush(): void {
  act(() => {
    window.dispatchEvent(new Event("pagehide"));
  });
}

describe("useSavedDesigns", () => {
  it("calls for the start dialog when nothing is saved, saving the sample once it changes", async () => {
    const { store, opens } = setUp();
    const { result, reports } = await ready(store, opens);
    expect(result.current.saved.starts).toBe(1);
    expect(result.current.saved.openId).toBeUndefined();
    expect(result.current.design).toBe(START);
    flush();
    expect(await store.list()).toEqual([]);
    act(() => {
      result.current.setDesign(small);
    });
    flush();
    await waitFor(() => {
      expect(result.current.saved.openId).toBe("id-1");
    });
    expect(opens.items.get(OPEN_DESIGN_KEY)).toBe("id-1");
    expect((await store.list()).map(({ name }) => name)).toEqual([designName(small)]);
    expect(reports.at(-1)).toEqual({
      text: `Saved as “${designName(small)}”. Click the name to rename it.`,
      error: false,
    });
  });

  it("opens the design last open, or else the most recently changed", async () => {
    const { store, opens } = setUp();
    const one = await store.save({ name: "Small", text: serializeDocument(small) });
    await store.save({ name: "Large", text: serializeDocument(large) });
    opens.items.set(OPEN_DESIGN_KEY, one.id);
    const first = await ready(store, opens);
    expect(first.result.current.design).toEqual(small);
    expect(first.result.current.saved.openId).toBe(one.id);
    expect(first.result.current.saved.starts).toBe(0);
    first.unmount();
    opens.items.set(OPEN_DESIGN_KEY, "gone");
    const second = await ready(store, opens);
    expect(second.result.current.design).toEqual(large);
  });

  it("reports a saved design it can't read and offers the start dialog", async () => {
    const { store, opens } = setUp();
    await store.save({ name: "Bad", text: "{}" });
    const { result, reports } = await ready(store, opens);
    expect(reports[0]?.text).toMatch(/^Could not open “Bad”: format: /);
    expect(reports[0]?.error).toBe(true);
    expect(result.current.saved.starts).toBe(1);
    expect(result.current.design).toBe(START);
  });

  it("shows storage it can't use as a problem and offers the start dialog", async () => {
    const { storage, store, opens } = setUp();
    storage.refuse("SecurityError");
    const { result } = await ready(store, opens);
    expect(result.current.saved.problem).toMatch(/blocks storage/);
    expect(result.current.saved.starts).toBe(1);
  });

  it("creates a design and opens it, or shows it unsaved when storage is full", async () => {
    const { storage, store, opens } = setUp();
    const { result } = await ready(store, opens);
    await act(() => result.current.saved.create(small, "Small"));
    expect(result.current.design).toEqual(small);
    expect(result.current.saved.openId).toBe("id-1");
    storage.refuse("QuotaExceededError");
    await act(() => result.current.saved.create(large, "Large"));
    expect(result.current.design).toEqual(large);
    expect(result.current.saved.openId).toBeUndefined();
    expect(result.current.saved.problem).toMatch(/storage is full/);
    storage.refuse(undefined);
    await act(() => result.current.saved.create(small, "Again"));
    expect(result.current.saved.problem).toBeUndefined();
  });

  it("saves the open design's waiting change, then saves what is shown as a new design", async () => {
    const { store, opens } = setUp();
    const box = await store.save({ name: "Box", text: serializeDocument(small) });
    const { result } = await ready(store, opens);
    act(() => {
      result.current.setDesign(large);
    });
    expect(await act(() => result.current.saved.saveAsNew())).toBe("Box (2)");
    expect(result.current.saved.name).toBe("Box (2)");
    expect(result.current.saved.openId).not.toBe(box.id);
    expect(result.current.design).toEqual(large);
    expect(opens.items.get(OPEN_DESIGN_KEY)).toBe(result.current.saved.openId);
    await expect(store.load(box.id)).resolves.toBe(serializeDocument(large));
    const copy = result.current.saved.openId ?? "";
    await expect(store.load(copy)).resolves.toBe(serializeDocument(large));
    expect(await act(() => result.current.saved.saveAsNew())).toBe("Box (3)");
    act(() => {
      result.current.setDesign(small);
    });
    flush();
    await waitFor(async () => {
      expect((await store.list())[0]?.name).toBe("Box (3)");
    });
    await expect(store.load(result.current.saved.openId ?? "")).resolves.toBe(
      serializeDocument(small),
    );
    await expect(store.load(copy)).resolves.toBe(serializeDocument(large));
    await expect(store.load(box.id)).resolves.toBe(serializeDocument(large));
  });

  it("saves the sample as new under its default name, or shows why it can't", async () => {
    const { storage, store, opens } = setUp();
    const { result } = await ready(store, opens);
    storage.refuse("QuotaExceededError");
    expect(await act(() => result.current.saved.saveAsNew())).toBeUndefined();
    expect(result.current.saved.openId).toBeUndefined();
    expect(result.current.saved.problem).toMatch(/storage is full/);
    storage.refuse(undefined);
    expect(await act(() => result.current.saved.saveAsNew())).toBe(designName(START));
    expect(result.current.saved.name).toBe(designName(START));
    expect(result.current.saved.problem).toBeUndefined();
    expect((await store.list()).map(({ name }) => name)).toEqual([designName(START)]);
  });

  it("shows a problem remembering the open design", async () => {
    const { store, opens } = setUp();
    const { result } = await ready(store, opens);
    opens.refuse("SecurityError");
    await act(() => result.current.saved.create(small, "Small"));
    expect(result.current.saved.problem).toMatch(/blocks storage/);
    act(() => {
      result.current.setDesign(large);
    });
    flush();
    await waitFor(() => {
      expect(result.current.saved.problem).toBeUndefined();
    });
  });

  it("remembers a sample saved for the first time, or shows why it can't", async () => {
    const { store, opens } = setUp();
    const { result } = await ready(store, opens);
    opens.refuse("SecurityError");
    act(() => {
      result.current.setDesign(small);
    });
    flush();
    await waitFor(() => {
      expect(result.current.saved.openId).toBe("id-1");
    });
    expect(result.current.saved.problem).toMatch(/blocks storage/);
  });

  it("opens a design file as a new saved design named after the file", async () => {
    const { store, opens } = setUp();
    const { result, reports } = await ready(store, opens);
    const text = serializeDocument(small);
    expect(await act(() => result.current.saved.openFile(text, "box.JSON"))).toEqual({
      opened: true,
      message: undefined,
    });
    expect(reports.at(-1)).toEqual({ text: "Opened box.JSON.", error: false });
    expect(result.current.design).toEqual(small);
    await act(() => result.current.saved.openFile(serializeDocument(large), "box.json"));
    expect(result.current.saved.name).toBe("box (2)");
    await act(() => result.current.saved.openFile(text, "box.json"));
    expect(result.current.saved.name).toBe("box");
    expect((await store.list()).map(({ name }) => name).sort()).toEqual(["box", "box (2)"]);
  });

  it("says why it can't open a file", async () => {
    const { storage, store, opens } = setUp();
    const { result } = await ready(store, opens);
    const bad = await act(() =>
      result.current.saved.openFile('{"format":"dovetail-design"}', "bad.json"),
    );
    expect(bad.opened).toBe(false);
    expect(bad.message?.error).toBe(true);
    expect(bad.message?.text).toMatch(/^Could not open bad\.json: version: /);
    const wrong = await act(() => result.current.saved.openFile("{}", "other.json"));
    expect(wrong.message).toEqual({ text: WRONG_FILE, error: true });
    expect(WRONG_FILE).toBe("That file isn’t a dovetail design or backup.");
    const broken = await act(() =>
      result.current.saved.openFile('{"format":"dovetail-designs","version":1}', "b.json"),
    );
    expect(broken.message?.text).toMatch(/^Could not open b\.json: designs: required$/);
    storage.refuse("SecurityError");
    const refused = await act(() =>
      result.current.saved.openFile(serializeCollection([]), "backup.json"),
    );
    expect(refused).toEqual({ opened: false, message: undefined });
    expect(result.current.saved.problem).toMatch(/blocks storage/);
  });

  it("imports a backup, opening the newest design when none is open", async () => {
    const { store, opens } = setUp();
    const { result } = await ready(store, opens);
    const backup = serializeCollection([
      { name: "Old", saved: "2020-01-01T00:00:00.000Z", document: small },
      { name: "New", saved: "2021-01-01T00:00:00.000Z", document: large },
    ]);
    const outcome = await act(() => result.current.saved.openFile(backup, "backup.json"));
    expect(outcome).toEqual({
      opened: false,
      message: { text: "Added 2 designs: “Old” and “New”.", error: false },
    });
    expect(result.current.saved.name).toBe("New");
    expect(result.current.design).toEqual(large);
    await act(() => result.current.saved.openFile(backup, "backup.json"));
    expect(result.current.saved.name).toBe("New");
  });

  it("numbers names already taken when creating or renaming", async () => {
    const { store, opens } = setUp();
    const { result } = await ready(store, opens);
    await act(() => result.current.saved.create(small, "Box"));
    await act(() => result.current.saved.create(large, "Box"));
    expect(result.current.saved.name).toBe("Box (2)");
    const id = result.current.saved.openId ?? "";
    await act(() => result.current.saved.rename(id, "Box"));
    expect(result.current.saved.name).toBe("Box (2)");
    await act(() => result.current.saved.renameOpen("Chest"));
    expect(result.current.saved.name).toBe("Chest");
    await act(() => result.current.saved.remove(id));
    await act(() => result.current.saved.remove(result.current.saved.openId ?? ""));
    expect(result.current.saved.openId).toBeUndefined();
    await act(() => result.current.saved.renameOpen("Lid"));
    expect(await store.list()).toEqual([]);
  });

  it("opens, renames and deletes saved designs", async () => {
    const { store, opens } = setUp();
    const one = await store.save({ name: "Small", text: serializeDocument(small) });
    const two = await store.save({ name: "Large", text: serializeDocument(large) });
    const { result } = await ready(store, opens);
    expect(result.current.saved.openId).toBe(two.id);
    await act(() => result.current.saved.open(one));
    expect(result.current.design).toEqual(small);
    await act(() => result.current.saved.rename(one.id, "Box"));
    act(() => {
      result.current.setDesign(newDesign(120, "mm"));
    });
    flush();
    await waitFor(async () => {
      expect((await store.list())[0]?.name).toBe("Box");
    });
    await act(() => result.current.saved.remove(two.id));
    expect(result.current.saved.openId).toBe(one.id);
    await act(() => result.current.saved.remove(one.id));
    expect(result.current.design).toBe(START);
    expect(result.current.saved.openId).toBeUndefined();
    expect(result.current.saved.starts).toBe(1);
  });

  it("opens the most recent design left when the open one is deleted", async () => {
    const { store, opens } = setUp();
    await store.save({ name: "Small", text: serializeDocument(small) });
    const two = await store.save({ name: "Large", text: serializeDocument(large) });
    const { result } = await ready(store, opens);
    await act(() => result.current.saved.remove(two.id));
    expect(result.current.design).toEqual(small);
    expect(result.current.saved.starts).toBe(0);
  });

  it("runs other work on the store, letting any other error through", async () => {
    const { store, opens } = setUp();
    const { result } = await ready(store, opens);
    await expect(
      result.current.saved.run(() => Promise.reject(new StoreError("nope")), false),
    ).resolves.toBeUndefined();
    await waitFor(() => {
      expect(result.current.saved.problem).toBe("nope");
    });
    await expect(
      result.current.saved.run(() => Promise.reject(new TypeError("a bug")), false),
    ).rejects.toThrow(/a bug/);
  });

  it("saves a waiting change when it goes away", async () => {
    const { store, opens } = setUp();
    const { result, unmount } = await ready(store, opens);
    act(() => {
      result.current.setDesign(small);
    });
    unmount();
    await waitFor(async () => {
      expect(await store.list()).toHaveLength(1);
    });
  });

  it("names the open design and says whether its latest change is saved", async () => {
    const { store, opens } = setUp();
    const one = await store.save({ name: "Small", text: serializeDocument(small) });
    const two = await store.save({ name: "Large", text: serializeDocument(large) });
    const { result } = await ready(store, opens);
    expect(result.current.saved.name).toBe("Large");
    expect(result.current.saved.saving).toBe("saved");
    await act(() => result.current.saved.rename(one.id, "Box"));
    expect(result.current.saved.name).toBe("Large");
    await act(() => result.current.saved.rename(two.id, "Chest"));
    expect(result.current.saved.name).toBe("Chest");
    act(() => {
      result.current.setDesign(newDesign(120, "mm"));
    });
    expect(result.current.saved.saving).toBe("saving");
    flush();
    await waitFor(() => {
      expect(result.current.saved.saving).toBe("saved");
    });
    await act(() => result.current.saved.remove(two.id));
    expect(result.current.saved.name).toBe("Box");
    await act(() => result.current.saved.remove(one.id));
    expect(result.current.saved.name).toBeUndefined();
  });

  it("names a sample once it is first saved", async () => {
    const { store, opens } = setUp();
    const { result } = await ready(store, opens);
    expect(result.current.saved.name).toBeUndefined();
    act(() => {
      result.current.setDesign(small);
    });
    flush();
    await waitFor(() => {
      expect(result.current.saved.name).toBe(designName(small));
    });
  });
});
