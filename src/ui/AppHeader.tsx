import type { JSX } from "react";
import type { DesignStorage } from "dtaw-storage";
import { DesignStatus } from "dtaw-storage";
import { Toolbar } from "dtaw-storage";
import type { Design } from "../core/design/design";
import { DesignName } from "./designs/DesignName";
import { Help } from "./help/Help";
import type { Theme } from "./theme/theme";
import { ThemeToggle } from "./theme/ThemeToggle";

/**
 * The designer's header: its title with the open design's name and save status once storage is
 * ready, the file actions, help and the theme.
 */
export function AppHeader({
  storage,
  theme,
  onNew,
  onTheme,
}: {
  readonly storage: DesignStorage<Design>;
  readonly theme: Theme;
  readonly onNew: () => void;
  readonly onTheme: (theme: Theme) => void;
}): JSX.Element {
  return (
    <header className="header">
      <div className="header-title">
        <h1>Dovetail Designer</h1>
        {storage.ready && (
          <DesignStatus
            storage={storage}
            name={
              <DesignName
                key={storage.id}
                name={storage.name}
                onRename={(name) => {
                  void storage.rename(name);
                }}
              />
            }
          />
        )}
      </div>
      <div className="header-actions">
        <Toolbar storage={storage} onNew={onNew} />
        <Help />
        <ThemeToggle theme={theme} onChange={onTheme} />
      </div>
    </header>
  );
}
