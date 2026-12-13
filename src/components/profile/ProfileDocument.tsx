import Link from "next/link";
import { KineticText } from "@/components/ui";
import { site } from "@/data/site";
import { ExperienceEntries } from "./ExperienceEntries";
import { RecordBlock } from "./RecordBlock";
import { WebCV } from "./WebCV";

const capabilities = [
  {
    title: "PROGRAMMING",
    description:
      "Languages used for scientific scripting, systems work and technical documentation.",
    items: ["Python", "C++", "Dart", "MATLAB", "LaTeX"],
  },
  {
    title: "SCIENTIFIC MODELLING",
    description:
      "Model construction, parameter estimation and process simulation for electrochemical and chemical systems.",
    items: ["PyBaMM", "PyBOP", "DWSIM", "NumPy", "Matplotlib"],
  },
  {
    title: "ML & DATA",
    description:
      "Fine-tuning, retrieval and local inference tooling for applied language-model workflows.",
    items: ["Hugging Face PEFT", "QLoRA", "ChromaDB", "llama.cpp"],
  },
  {
    title: "DEVELOPMENT & SYSTEMS",
    description:
      "Services, interfaces and environments that keep research work reproducible.",
    items: ["FastAPI", "Next.js", "Linux", "Docker", "Git"],
  },
];

const interests = [
  "Battery ageing",
  "Electrochemical-thermal modelling",
  "Transport phenomena",
  "Computational simulation",
];

const relatedWork = [
  {
    index: "01",
    href: "/research/parallm-pybamm",
    title: "Parallm / PyBaMM",
    note: "Battery ageing and electrochemical modelling.",
  },
  {
    index: "02",
    href: "/research/cheme-llm",
    title: "cheme / LLM",
    note: "Chemical engineering knowledge systems.",
  },
  {
    index: "03",
    href: "/research/battery-thermal",
    title: "Battery Thermal Field",
    note: "Electrochemical-thermal simulation.",
  },
];

/** Quiet, information-led operator record. */
export function ProfileDocument() {
  return (
    <div className="field-page field-page--profile">
      <header
        className="field-page__masthead"
        data-reticle-target="OPERATOR RECORD / IDENTITY"
      >
        <div>
          <KineticText
            as="p"
            className="field-mono field-page__eyebrow"
            text="Record / 03 — Identity & Training"
            mode="letter"
            reveal
          />
          <h1 className="field-display field-page__title">
            <KineticText as="span" className="field-page__title-line" text="Operator" reveal delay={120} />
            <KineticText as="span" className="field-page__title-line" text="Record" reveal delay={200} />
          </h1>
        </div>
        <dl className="field-page__meta">
          <div className="field-page__meta-row">
            <dt className="field-mono">SYSTEM</dt>
            <dd>{site.system}</dd>
          </div>
          <div className="field-page__meta-row">
            <dt className="field-mono">DISCIPLINE</dt>
            <dd>Chem. Eng. / Modelling</dd>
          </div>
          <div className="field-page__meta-row">
            <dt className="field-mono">STATUS</dt>
            <dd>Open to collaboration</dd>
          </div>
        </dl>
      </header>

      <RecordBlock index="01" heading="IDENTITY" headingId="profile-identity">
        <p className="field-record__name">{site.owner}</p>
        <p className="field-pull">{site.introduction}</p>
        <p className="field-record__text">
          Work spans process engineering, electrochemical modelling and applied
          machine learning.
        </p>
        <div className="field-inline-links">
          <Link className="field-inline-link" href="/contact">
            OPEN CHANNEL
          </Link>
          <Link className="field-inline-link" href="/research">
            RESEARCH INDEX
          </Link>
        </div>
      </RecordBlock>

      <RecordBlock index="02" heading="EDUCATION" headingId="profile-education">
        <p className="field-record__name">B.Tech Chemical Engineering</p>
        <p className="field-record__text">NIT Warangal · 2024–2028</p>
        <p className="field-mono">CGPA 8.37</p>
      </RecordBlock>

      <RecordBlock
        index="03"
        heading="RESEARCH EXPERIENCE"
        headingId="profile-experience"
      >
        <ExperienceEntries />
      </RecordBlock>

      <RecordBlock
        index="04"
        heading="TECHNICAL CAPABILITIES"
        headingId="profile-capabilities"
      >
        <div className="field-cap-grid">
          {capabilities.map((group) => (
            <section className="field-cap-group" key={group.title}>
              <h3 className="field-cap-group__title">{group.title}</h3>
              <p className="field-cap-group__description">{group.description}</p>
              <ul className="field-cap-list">
                {group.items.map((item) => (
                  <li className="field-tag" key={item}>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </RecordBlock>

      <RecordBlock
        index="05"
        heading="RESEARCH INTERESTS"
        headingId="profile-interests"
      >
        <ul className="field-interest-list">
          {interests.map((interest) => (
            <li className="field-interest" key={interest}>
              {interest}
            </li>
          ))}
        </ul>
      </RecordBlock>

      <RecordBlock
        index="06"
        heading="CERTIFICATION"
        headingId="profile-certification"
      >
        <p className="field-record__text">
          Anthropic Academy — AI Fluency, 2026.
        </p>
      </RecordBlock>

      <RecordBlock
        index="07"
        heading="RELATED WORK"
        headingId="profile-related"
      >
        <div className="field-work-grid">
          {relatedWork.map((work) => (
            <Link className="field-work-item" href={work.href} key={work.href}>
              <span className="field-mono field-work-item__index">{work.index}</span>
              <span className="field-work-item__title">{work.title}</span>
              <span className="field-work-item__note">{work.note}</span>
            </Link>
          ))}
        </div>
      </RecordBlock>

      <WebCV />
    </div>
  );
}
