import {
  ImgTypeStr,
  Location,
  SortKey,
  imgTypeStrDisplayNames,
  ratingDisplayNames,
} from "../../model";
import { ViewModel } from "../../view-model";
import { Attribute, h, t } from "../render";

export class ReportList {
  readonly element: HTMLElement;
  private rows = new Map<string, HTMLAnchorElement>();
  private active: HTMLAnchorElement | undefined;

  constructor(viewModel: ViewModel, sortKey: SortKey) {
    this.element = h("nav", [new Attribute("class", "report-list"),
      new Attribute("aria-label", "Reports")], []);

    const navigator = viewModel.navigatorViewModel;
    const hashes = new Map(
      Object.entries(navigator.leafNodesByHash[sortKey]).map(([hash, item]) => [item, hash])
    );
    const subjectTag = (sub: string) => h("span",
      [new Attribute("class", "report-tag subject")], [t(`Subject ${sub}`)]);
    const typeTag = (type: ImgTypeStr) => h("span",
      [new Attribute("class", "report-tag report-type")], [t(imgTypeStrDisplayNames[type])]);
    for (const item of navigator.items[sortKey]) {
      const title = sortKey === "sub"
        ? subjectTag(item.sub)
        : typeTag(item.type);
      const group = h("section", [new Attribute("class", "report-group")], [h("h2", [], [title])]);
      let previousSubject: string | undefined;
      for (const report of item.childNodes) {
        const hash = hashes.get(report);
        const img = viewModel.model.imgsByHash[hash];
        const label = sortKey === "sub" ? typeTag(img.type) : subjectTag(img.sub);
        const metadata = [
          { kind: "task", name: "Task", value: img.task },
          { kind: "session", name: "Session", value: img.ses },
          { kind: "run", name: "Run", value: img.run },
          { kind: "direction", name: "Direction", value: img.dir },
        ].filter(({ value }) => Boolean(value)).map(({ kind, name, value }) =>
          h("span", [new Attribute("class", `report-tag ${kind}`)], [t(`${name} ${value}`)])
        );

        const loc = new Location("explore");
        loc.sortKey = sortKey;
        loc.hash = hash;

        const status = h("span", [new Attribute("class", "report-rating")], []);
        viewModel.model.ratingPropertiesByHash.get(hash).listen((rating) => {
          status.textContent = rating === "none" ? "Unrated" : ratingDisplayNames[rating];
          status.dataset.rating = rating;
        });
        const link = h("a", [new Attribute("href", loc.toFragmentIdentifier())], [
          h("span", [], [label, metadata.length ? h("small", [], metadata) : undefined]),
          status,
        ]);
        if (sortKey === "type" && previousSubject !== undefined && previousSubject !== img.sub) {
          link.classList.add("subject-start");
        }
        previousSubject = img.sub;
        this.rows.set(hash, link);
        group.appendChild(link);
      }
      this.element.appendChild(group);
    }
  }

  select(hash: string): void {
    const row = this.rows.get(hash);
    if (!row || row === this.active) {
      return;
    }
    this.active?.removeAttribute("aria-current");
    this.active = row;
    row.setAttribute("aria-current", "true");
    if (row.isConnected) {
      row.scrollIntoView({ block: "nearest" });
    }
  }
}
