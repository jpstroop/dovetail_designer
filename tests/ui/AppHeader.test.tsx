import { cleanup } from "@testing-library/react";
import { fireEvent } from "@testing-library/react";
import { render } from "@testing-library/react";
import { screen } from "@testing-library/react";
import { waitFor } from "@testing-library/react";
import type { JSX } from "react";
import { useDesignStorage } from "dtaw-storage";
import { afterEach } from "vitest";
import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { vi } from "vitest";
import { AppHeader } from "../../src/ui/AppHeader";
import { DESIGN_APP } from "../../src/ui/designs/designApp";
import type { Theme } from "../../src/ui/theme/theme";

afterEach(async () => {
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 0));
  window.localStorage.clear();
});

function Header({
  onNew,
  onTheme,
}: {
  readonly onNew: () => void;
  readonly onTheme: (theme: Theme) => void;
}): JSX.Element {
  const storage = useDesignStorage({
    app: DESIGN_APP,
    document: DESIGN_APP.defaults,
    setDocument: vi.fn(),
  });
  return <AppHeader storage={storage} theme="dark" onNew={onNew} onTheme={onTheme} />;
}

describe("AppHeader", () => {
  it("titles the designer and names the open design once storage is ready", async () => {
    render(<Header onNew={vi.fn()} onTheme={vi.fn()} />);
    screen.getByRole("heading", { name: "Dovetail Designer" });
    expect(document.querySelector(".header-title [role=status]")).toBeNull();
    expect(await screen.findByRole("status")).not.toBeNull();
    expect(document.querySelector(".header-title [role=status]")).not.toBeNull();
  });

  it("starts a new design, offers help and switches the theme", async () => {
    const onNew = vi.fn();
    const onTheme = vi.fn();
    render(<Header onNew={onNew} onTheme={onTheme} />);
    await screen.findByRole("status");
    fireEvent.click(screen.getByRole("button", { name: "New" }));
    await waitFor(() => {
      expect(onNew).toHaveBeenCalledOnce();
    });
    screen.getByRole("button", { name: "Help" });
    fireEvent.click(screen.getByRole("button", { name: "Light mode" }));
    expect(onTheme).toHaveBeenCalledWith("light");
  });
});
