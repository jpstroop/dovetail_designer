import type { JSX } from "react";
import type { DesignStorage } from "dtaw-common";
import { DesignStatus } from "dtaw-common";
import { RenameField } from "dtaw-common";
import { ThemeSwitch } from "dtaw-common";
import { Toolbar } from "dtaw-common";
import { usePhoneScreen } from "dtaw-common";
import type { Design } from "../core/design/design";
import { DESIGN_APP } from "./designs/designApp";
import { Help } from "./help/Help";

/**
 * The designer's header: its title with the open design's name and save status once storage is
 * ready, the file actions, help and the switch for the site's theme. On a phone's screen the name,
 * which still renames the design, shares one row with Save and Menu, whose sheet holds the other
 * file actions, Help and the theme switch.
 */
export function AppHeader({
  storage,
  onNew,
}: {
  readonly storage: DesignStorage<Design>;
  readonly onNew: () => void;
}): JSX.Element {
  const phone = usePhoneScreen();
  const name = (
    <RenameField
      key={storage.id}
      name={storage.name}
      words={DESIGN_APP.words}
      onRename={(renamed) => {
        void storage.rename(renamed);
      }}
    />
  );
  return (
    <header className="dtaw-header">
      <div className="dtaw-header-title">
        <h1>Dovetail Designer</h1>
        {!phone && storage.ready && <DesignStatus storage={storage} name={name} />}
      </div>
      <div className="dtaw-header-actions">
        <Toolbar storage={storage} onNew={onNew} phoneName={name} phoneMenu={() => <Help />} />
        {!phone && <Help />}
        {!phone && <ThemeSwitch />}
      </div>
    </header>
  );
}
