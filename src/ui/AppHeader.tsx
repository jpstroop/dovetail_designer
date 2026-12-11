import type { JSX } from "react";
import type { DesignStorage } from "dtaw-common";
import { DesignStatus } from "dtaw-common";
import { ThemeSwitch } from "dtaw-common";
import { Toolbar } from "dtaw-common";
import type { Design } from "../core/design/design";
import { DesignName } from "./designs/DesignName";
import { Help } from "./help/Help";

/**
 * The designer's header: its title with the open design's name and save status once storage is
 * ready, the file actions, help and the switch for the site's theme.
 */
export function AppHeader({
  storage,
  onNew,
}: {
  readonly storage: DesignStorage<Design>;
  readonly onNew: () => void;
}): JSX.Element {
  return (
    <header className="dtaw-header">
      <div className="dtaw-header-title">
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
      <div className="dtaw-header-actions">
        <Toolbar storage={storage} onNew={onNew} />
        <Help />
        <ThemeSwitch />
      </div>
    </header>
  );
}
