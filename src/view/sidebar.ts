import {
  Location,
  ViewType,
  viewTypeDisplayNames,
  SortKey,
  sortKeys,
  sortKeyDisplayNames,
  entities,
} from "../model";
import { ViewModel } from "../view-model";

import { Attribute, h, t } from "./render";

export class Sidebar extends HTMLElement {
  static define(): void {
    customElements.define("qc-sidebar", this);
  }

  viewModel: ViewModel;

  viewType: ViewType | null = null;
  sortKey: SortKey | null = null;

  sortKeyButtonGroup: HTMLElement;
  sortKeyButton: { [key in SortKey]: HTMLElement };

  viewTypeButton: Record<"explore" | "charts", HTMLElement>;

  constructor(viewModel: ViewModel) {
    super();

    this.viewModel = viewModel;

    const importButton = h(
      "button",
      [new Attribute("type", "button")],
      [t("Import ratings")]
    );
    const fileInput = h(
      "input",
      [
        new Attribute("type", "file"),
        new Attribute("hidden", ""),
        new Attribute("accept", ".json"),
      ],
      []
    );

    const exportButton = h(
      "a",
      [
        new Attribute("href", "#"),
        new Attribute("target", "_blank"),
        new Attribute("download", "exclude.json"),
      ],
      [t("Export ratings")]
    );

    const viewLink = (viewType: "explore" | "charts") =>
      h(
        "a",
        [new Attribute("href", Location.makeDynamicHref({}, viewType))],
        [t(viewTypeDisplayNames[viewType])]
      );
    this.viewTypeButton = { explore: viewLink("explore"), charts: viewLink("charts") };
    if (viewModel.model.imgsArray.length === 0) {
      this.viewTypeButton.explore.removeAttribute("href");
      this.viewTypeButton.explore.setAttribute("aria-disabled", "true");
    }

    const sortKeyButton: { [key in SortKey]?: HTMLElement } = {};
    for (const sortKey of sortKeys) {
      sortKeyButton[sortKey] = h(
        "a",
        [
          new Attribute("href", Location.makeDynamicHref({}, "explore", sortKey)),
        ],
        [t(sortKey === "type" ? "Report type" : sortKeyDisplayNames[sortKey])]
      );
    }
    this.sortKeyButton = sortKeyButton as { [key in SortKey]: HTMLElement };
    this.sortKeyButtonGroup = h(
      "div",
      [
        new Attribute("class", "report-sort"),
        new Attribute("role", "group"),
        new Attribute("aria-labelledby", "report-sort-label"),
      ],
      [
        h("span", [new Attribute("id", "report-sort-label")], [t("Group by")]),
        ...Object.values(this.sortKeyButton),
      ]
    );

    this.appendChild(h("nav", [new Attribute("aria-label", "QC views")],
      Object.values(this.viewTypeButton)));
    this.appendChild(this.sortKeyButtonGroup);
    if (viewModel.model.imgsArray.length === 0) {
      this.appendChild(h("span", [], [t("No reviewable reports were loaded.")]));
    }
    this.appendChild(h("div", [new Attribute("class", "rating-actions")],
      [importButton, fileInput, exportButton]));

    importButton.addEventListener("click", (e) => {
      e.preventDefault();
      fileInput.click();
    });
    fileInput.addEventListener("change", () => {
      const [ file ] = fileInput.files;
      const reader = new FileReader();

      reader.addEventListener("load", () => {
        const database = viewModel.model.database;

        const objs = JSON.parse(reader.result as string);
        for (const obj of objs) {
          const { rating } = obj;
          delete obj["rating"];

          if (rating === "none") {
            continue;
          }

          const imgs = database.findAll(obj);
          for (const img of imgs) {
            viewModel.ratingsViewModel.set(img.hash, rating);
          }
        }
      });

      reader.readAsText(file);
    });

    exportButton.addEventListener("click", () => {
      const objs = new Array();
      for (const [hash, ratingProperty] of viewModel.model.ratingPropertiesByHash) {
        const img = viewModel.model.imgsByHash[hash];
        const obj = {};
        for (const k of entities) {
          if (k === "suffix") {
            // remove computed
            continue;
          }
          if (img[k]) {
            obj[k] = img[k];
          }
        }
        obj["rating"] = ratingProperty.get();
        objs.push(obj);
      }
      const json = JSON.stringify(objs, null, 2);
      exportButton.setAttribute("href", "data:attachment/text," + encodeURI(json));
    });
  }

  onLocationChange(loc: Location): void {
    this.viewType = loc.viewType;
    this.hidden = loc.viewType === "zoom";
    this.sortKeyButtonGroup.hidden = loc.viewType !== "explore";
    for (const [type, link] of Object.entries(this.viewTypeButton)) {
      if (type === loc.viewType) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }
    if (loc.hash && (loc.viewType === "explore" || loc.viewType === "zoom")) {
      const explore = new Location("explore");
      explore.hash = loc.hash;
      explore.sortKey = loc.sortKey;
      this.viewTypeButton.explore.setAttribute("href", explore.toFragmentIdentifier());
      for (const sortKey of sortKeys) {
        explore.sortKey = sortKey;
        this.sortKeyButton[sortKey].setAttribute("href", explore.toFragmentIdentifier());
      }
    }
    this.sortKey = loc.sortKey;
    for (const [key, link] of Object.entries(this.sortKeyButton)) {
      link.classList.toggle("active", key === this.sortKey);
      if (key === this.sortKey) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }
}
Sidebar.define();
