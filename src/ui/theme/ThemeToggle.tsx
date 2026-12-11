import type { JSX } from "react";
import type { Theme } from "./theme";
import { Icon } from "../Icon";

function Sun(): JSX.Element {
  return (
    <Icon className="icon" box={16} size={16}>
      <circle cx="8" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6L13 13M3 13l1.4-1.4M11.6 4.4L13 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </Icon>
  );
}

function Moon(): JSX.Element {
  return (
    <Icon className="icon" box={16} size={16}>
      <path
        d="M13.5 10A6 6 0 0 1 6 2.5a6 6 0 1 0 7.5 7.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </Icon>
  );
}

/** An icon button switching between the dark theme and the light one. */
export function ThemeToggle({
  theme,
  onChange,
}: {
  readonly theme: Theme;
  readonly onChange: (theme: Theme) => void;
}): JSX.Element {
  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "light" ? "Light mode" : "Dark mode";
  return (
    <button
      type="button"
      className="button icon-button"
      aria-label={label}
      title={label}
      onClick={() => {
        onChange(next);
      }}
    >
      {next === "light" ? <Sun /> : <Moon />}
    </button>
  );
}
