import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import EditorialPage from "@/app/editorial/page";
import { FieldProvider } from "@/components/field-provider";
import { PrintControl } from "@/components/profile/PrintControl";
import { projects } from "@/data/projects";
import { capabilities, experience } from "@/data/profile";
import { documentedThermalDatasets } from "@/data/thermal";

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8");

function renderEditorial() {
  return render(
    <FieldProvider>
      <EditorialPage />
    </FieldProvider>,
  );
}

function expectedStatusFragment(project: (typeof projects)[number]): string {
  const caveat = [...project.results]
    .reverse()
    .find((result) => result.caveat)?.caveat;
  return (
    caveat ?? project.limitations[project.limitations.length - 1] ?? ""
  );
}

describe("THE EDITORIAL case-study anatomy", () => {
  it("renders the Problem standfirst, split disclosures, stages and a data-derived closing status per article", () => {
    const { container } = renderEditorial();
    const text = container.textContent ?? "";

    for (const project of projects) {
      const article = container.querySelector(`article#${project.slug}`);
      expect(article, project.slug).not.toBeNull();

      // Problem standfirst is visible overview[0].
      expect(text).toContain(project.overview[0]);

      // Two labelled disclosures, each qualified with the project title.
      expect(article?.querySelectorAll("details")).toHaveLength(2);
      const summaries = [...(article?.querySelectorAll("summary") ?? [])];
      expect(summaries[0]?.textContent).toContain("Approach");
      expect(summaries[0]?.textContent).toContain(project.title);
      expect(summaries[1]?.textContent).toContain("Limitations & provenance");
      expect(summaries[1]?.textContent).toContain(project.title);

      // Limitations + provenance live in the second disclosure.
      for (const line of project.limitations) {
        expect(article?.textContent).toContain(line);
      }
      expect(article?.textContent).toContain(project.dataProvenance.note);

      // Numbered stages: label, purpose and implementation all render.
      const stages = [...(article?.querySelectorAll("ol li") ?? [])];
      expect(stages).toHaveLength(project.stages.length);
      for (const stage of project.stages) {
        expect(text).toContain(stage.label);
        expect(text).toContain(stage.purpose);
        if (stage.implementation) expect(text).toContain(stage.implementation);
      }
      for (const line of project.methodology) {
        expect(article?.textContent).toContain(line);
      }

      // Closing status derived from existing data only (see helper).
      expect(article?.textContent).toContain(
        `Status — ${project.dataProvenance.status}. ${expectedStatusFragment(project)}`,
      );
    }
  });

  it("keeps the heading hierarchy: article h3, visible results h4 kicker, experience/capability h4s, Correspondence h2", () => {
    renderEditorial();

    for (const project of projects) {
      expect(
        screen.getByRole("heading", { level: 3, name: project.title }),
      ).toBeTruthy();
    }

    const kickers = screen.getAllByRole("heading", {
      level: 4,
      name: /Documented results/,
    });
    expect(kickers).toHaveLength(projects.length);
    // The sr-only qualifier names the project inside each kicker.
    projects.forEach((project, index) => {
      expect(kickers[index]?.textContent).toContain(project.title);
    });

    for (const entry of experience) {
      expect(
        screen.getByRole("heading", { level: 4, name: entry.organisation }),
      ).toBeTruthy();
      for (const point of entry.points) {
        expect(document.body.textContent).toContain(point);
      }
      expect(document.body.textContent).toContain(entry.tags.join(" · "));
    }

    for (const group of capabilities) {
      expect(
        screen.getByRole("heading", { level: 4, name: group.title }),
      ).toBeTruthy();
      expect(document.body.textContent).toContain(group.description);
      expect(document.body.textContent).toContain(group.items.join(", "));
    }

    expect(
      screen.getByRole("heading", { level: 2, name: "Correspondence" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "The work" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: /Record & training/ }),
    ).toBeTruthy();
  });

  it("puts summary before figure/plate before results, details and links in DOM order", () => {
    const { container } = renderEditorial();

    for (const project of projects) {
      const article = container.querySelector(
        `article#${project.slug}`,
      ) as HTMLElement;
      expect(article).not.toBeNull();

      const summary = [...article.querySelectorAll("p")].find((p) =>
        p.textContent?.includes(project.summary),
      );
      const figureOrPlate = article.querySelector("figure, [role='group']");
      const resultsHeading = [...article.querySelectorAll("h4")].find((h) =>
        h.textContent?.includes("Documented results"),
      );
      const firstDetails = article.querySelector("details");
      const inspectorLink = within(article).getByRole("link", {
        name: new RegExp(`Open the inspector.*${project.title}`),
      });

      expect(summary).toBeTruthy();
      expect(figureOrPlate).toBeTruthy();
      expect(resultsHeading).toBeTruthy();
      expect(firstDetails).toBeTruthy();

      const following = (a: Node, b: Node) =>
        Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      expect(following(summary as Node, figureOrPlate as Node)).toBe(true);
      expect(following(figureOrPlate as Node, resultsHeading as Node)).toBe(true);
      expect(following(resultsHeading as Node, firstDetails as Node)).toBe(true);
      expect(following(firstDetails as Node, inspectorLink)).toBe(true);
    }
  });

  it("expands the contents nav to the three pieces plus Record and Correspondence", () => {
    const { container } = renderEditorial();
    const nav = container.querySelector('nav[aria-label="Editorial contents"]');
    expect(nav).not.toBeNull();
    const hrefs = [...(nav?.querySelectorAll("a") ?? [])].map((a) =>
      a.getAttribute("href"),
    );
    expect(hrefs).toEqual([
      ...projects.map((project) => `#${project.slug}`),
      "#ed-record",
      "#ed-contact",
    ]);
    // Every TOC target exists.
    for (const href of hrefs) {
      expect(container.querySelector(href as string)).not.toBeNull();
    }
  });

  it("demotes decorative plates to role=group and keeps one Fig. 03 data figure without duplicated provenance", () => {
    const { container } = renderEditorial();

    const plates = container.querySelectorAll("[role='group']");
    expect(plates).toHaveLength(2);
    plates.forEach((plate, index) => {
      expect(plate.getAttribute("aria-label")).toMatch(
        new RegExp(`Plate ${projects[index]?.index}`),
      );
      expect(plate.querySelector("figcaption")).toBeNull();
    });

    const figures = container.querySelectorAll("figure");
    expect(figures).toHaveLength(1);
    const caption = figures[0]?.querySelector("figcaption")?.textContent ?? "";
    expect(caption).toContain("Fig. 03");
    const diffusivity = documentedThermalDatasets.find(
      (dataset) => dataset.id === "diffusivity",
    );
    expect(caption).not.toContain(diffusivity?.provenance ?? "");

    // The chart data table stays in the DOM beside the figure.
    expect(container.querySelector("figure table")).not.toBeNull();
    expect(container.textContent).toContain("Thermal diffusivity");
  });

  it("removes the duplicated education sentence from Biography and the deduped tools block", () => {
    const { container } = renderEditorial();
    const biographyHeading = screen.getByRole("heading", {
      level: 3,
      name: "Biography",
    });
    const block = biographyHeading.parentElement;
    expect(block?.textContent).not.toContain("B.Tech Chemical Engineering");
    expect(screen.queryByText("Tools in the three projects")).toBeNull();

    // PrintControl is placed in the colophon.
    const footer = container.querySelector("footer");
    expect(
      within(footer as HTMLElement).getByRole("button", {
        name: "Print / Save as PDF",
      }),
    ).toBeTruthy();
  });
});

describe("THE EDITORIAL print and hierarchy CSS", () => {
  const css = read("src/app/editorial/editorial.module.css");
  const globals = read("src/app/globals.css");
  const printBlock = css.slice(css.indexOf("@media print"));
  const globalsPrint = globals.slice(globals.lastIndexOf("@media print"));

  it("binds the thermal dataset by id and caps the masthead/section/article type", () => {
    const page = read("src/app/editorial/page.tsx");
    expect(page).toContain('dataset.id === "diffusivity"');
    expect(page).not.toContain("documentedThermalDatasets[0]");
    expect(css).toContain("clamp(2.25rem, 6vw, 3.5rem)");
    expect(css).toContain("clamp(2rem, 4vw, 2.75rem)");
    expect(css).toContain("clamp(1.75rem, 3.5vw, 2.25rem)");
    expect(css).not.toContain("0.625rem");
  });

  it("forces ink-on-white, opens closed details, hides contents and the JS chart, and expands URLs in print", () => {
    expect(printBlock).toContain(".page *");
    expect(printBlock).toContain("background: transparent !important");
    expect(printBlock).toContain("color: #000 !important");
    expect(printBlock).toContain("box-shadow: none !important");
    expect(printBlock).toContain(".details > :not(summary)");
    expect(printBlock).toContain("break-inside: avoid");
    expect(printBlock).toContain("break-after: avoid");
    expect(printBlock).toContain(".contents");
    expect(printBlock).toContain("display: none !important");
    expect(printBlock).toContain('[role="img"]');
    expect(printBlock).toContain('a[href^="http"]::after');
    expect(printBlock).toContain("attr(href)");
    expect(printBlock).toContain("32pt");
    expect(printBlock).toContain("font-weight: 400 !important");
    expect(printBlock).toContain("orphans: 3");
    expect(printBlock).toContain("widows: 3");
    expect(printBlock).toContain("break-before: page");
    expect(printBlock).toContain(".shell");
    expect(printBlock).toContain("width: auto");
  });

  it("adds the swarm and transition overlays to the globals print hide-list", () => {
    expect(globalsPrint).toContain(".field-swarm");
    expect(globalsPrint).toContain(".field-exp-transition");
  });

  it("restructures mobile grid areas and hides the eyebrow end below 480px", () => {
    expect(css).toContain('grid-template-areas:');
    expect(css).toContain('"intro"');
    expect(css).toContain('"figure"');
    expect(css).toContain('"body"');
    expect(css).toContain("@media (max-width: 480px)");
    expect(css).toContain(".eyebrowEnd");
    expect(css).toContain("flex-wrap: wrap");
  });
});

describe("PrintControl", () => {
  it("defaults to Print / Save as PDF without the web-CV suffix and honours a custom label", () => {
    window.print = vi.fn();
    const { rerender } = render(<PrintControl />);
    const button = screen.getByRole("button", { name: "Print / Save as PDF" });
    expect(button.textContent).toBe("Print / Save as PDF");
    expect(button.getAttribute("aria-label")).not.toContain("(web CV)");
    button.click();
    expect(window.print).toHaveBeenCalledTimes(1);

    rerender(<PrintControl label="Print the Editorial / Save as PDF" />);
    expect(
      screen.getByRole("button", {
        name: "Print the Editorial / Save as PDF",
      }),
    ).toBeTruthy();
  });
});
