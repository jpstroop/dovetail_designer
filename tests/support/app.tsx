import type { BoundFunctions } from "@testing-library/react";
import { cleanup } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import { within } from "@testing-library/react";
import type { queries } from "@testing-library/react";
import { expect } from "vitest";
import { vi } from "vitest";
import { browserPreferences } from "dtaw-common";
import { browserStore } from "dtaw-common";
import { localStorageArea } from "dtaw-common";
import type { DesignRecord } from "dtaw-common";
import type { Design } from "../../src/core/design/design";
import { serializeDocument } from "../../src/core/document/writeDocument";
import { DovetailDesigner } from "../../src/ui/DovetailDesigner";
import { DESIGN_APP } from "../../src/ui/designs/designApp";

/** Unmounts the app and clears what it stored, after each test. */
export async function cleanUpApp(): Promise<void> {
  vi.useRealTimers();
  vi.restoreAllMocks();
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 0));
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
}

/** The design store the app saves to. */
export const store = browserStore(localStorageArea, DESIGN_APP);

/** The start dialog. */
export function startDialog(): HTMLDialogElement {
  const found = document.querySelector("dialog.start");
  if (!(found instanceof HTMLDialogElement)) {
    throw new Error("No start dialog.");
  }
  return found;
}

/** Renders the app and waits for its controls. */
export async function renderApp(): Promise<ReturnType<typeof render>> {
  const rendered = render(<DovetailDesigner />);
  await screen.findByRole("complementary", { name: "Controls" });
  return rendered;
}

/** Saves a design under `name` and makes it the one open on the next visit. */
export async function keep(
  design: Design,
  name = "Kept",
  text = serializeDocument(design),
): Promise<DesignRecord> {
  const record = await store.save({ name, text });
  browserPreferences(localStorageArea, DESIGN_APP).setOpenId(record.id);
  return record;
}

/** Queries within the page header. */
export function header(): BoundFunctions<typeof queries> {
  const found = document.querySelector("header.dtaw-header");
  if (!(found instanceof HTMLElement)) {
    throw new Error("No header.");
  }
  return within(found);
}

/** Clicks a header button by name. */
export function click(name: string): void {
  fireEvent.click(header().getByRole("button", { name }));
}

/** The header's save status. */
export function saveStatus(): HTMLElement {
  const found = document.querySelector(".dtaw-header-title [role=status]");
  if (!(found instanceof HTMLElement)) {
    throw new Error("No save status.");
  }
  return found;
}

/** The message line at the top of the page. */
export function messageLine(): HTMLElement {
  const found = document.querySelector("p.dtaw-message");
  if (!(found instanceof HTMLElement)) {
    throw new Error("No message line.");
  }
  return found;
}

/** Types a value into a text field by name. */
export function type(name: string, value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
}

/** The width field's text. */
export function width(): string {
  return screen.getByRole<HTMLInputElement>("textbox", { name: "Width" }).value;
}

/** Names a design in a naming dialog and submits it with `submit`. */
export async function named(dialog: string, name: string, submit: string): Promise<void> {
  const shown = within(await screen.findByRole("dialog", { name: dialog }));
  fireEvent.change(shown.getByRole("textbox", { name: "Name" }), { target: { value: name } });
  fireEvent.click(shown.getByRole("button", { name: submit }));
}

/** Presses `choice` in a dialog. */
export async function choose(dialog: string, choice: string): Promise<void> {
  const shown = within(await screen.findByRole("dialog", { name: dialog }));
  fireEvent.click(shown.getByRole("button", { name: choice }));
}

/** The names of the saved designs. */
export async function savedNames(): Promise<ReadonlyArray<string>> {
  return (await store.list()).map(({ name }) => name);
}

/** Creates a design in the wizard from the header, in millimeters, under `name`. */
export async function createInWizard(name: string): Promise<HTMLDialogElement> {
  click("New");
  const shown = await screen.findByRole<HTMLDialogElement>("dialog", { name: "New design" });
  expect(shown.open).toBe(true);
  const wizard = within(shown);
  fireEvent.click(wizard.getByRole("button", { name: "Next" }));
  fireEvent.click(wizard.getByRole("radio", { name: "Millimeters" }));
  fireEvent.click(wizard.getByRole("button", { name: "Next" }));
  fireEvent.click(wizard.getByRole("button", { name: "Next" }));
  expect(wizard.getByRole<HTMLInputElement>("textbox", { name: "Name" }).value).toMatch(
    /^Through, \d+ tails$/,
  );
  fireEvent.change(wizard.getByRole("textbox", { name: "Name" }), { target: { value: name } });
  fireEvent.click(wizard.getByRole("button", { name: "Create design" }));
  return shown;
}

/** Answers the prompt for a name that is taken with `choice`. */
export async function answerTaken(choice: string): Promise<void> {
  const prompt = await waitFor(() => {
    const found = document.querySelector("dialog.dtaw-name-dialog");
    if (!(found instanceof HTMLElement)) {
      throw new Error("No name prompt.");
    }
    return found;
  });
  fireEvent.click(within(prompt).getByRole("button", { name: choice }));
}
