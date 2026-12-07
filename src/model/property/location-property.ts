import { BaseProperty } from "./base";

import { Location } from "../dataclass";

export class LocationProperty extends BaseProperty<Location> {
  constructor(firstReportHash?: string) {
    const initial = firstReportHash ? new Location("explore") : Location.default();
    if (firstReportHash) {
      initial.sortKey = "sub";
      initial.hash = firstReportHash;
    }
    super("location", initial);
  }

  protected validateString(v: string): boolean {
    return Location.validateFragmentIdentifier(v);
  }
  protected fromString(v: string): Location {
    return Location.fromFragmentIdentifier(v);
  }
  protected toString(loc: Location): string {
    return loc.toFragmentIdentifier();
  }
}
