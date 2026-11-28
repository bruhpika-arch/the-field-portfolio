import { site } from "@/data/site";
import { PrintControl } from "./PrintControl";

/** Condensed, contact-safe CV. No roll number, phone or student email. */
export function WebCV() {
  return (
    <section className="field-cv-print" aria-labelledby="field-cv-title">
      <div className="field-cv-print__head">
        <h2 className="field-cv-print__title" id="field-cv-title">
          WEB CV / PRINT VIEW
        </h2>
        <div className="field-cv-actions">
          <a
            className="field-cv-download"
            href="/cv/harshith-bhardwaz-kenkari-cv.pdf"
            download="Harshith-Bhardwaz-Kenkari-CV.pdf"
          >
            Download PDF
          </a>
          <PrintControl />
        </div>
      </div>

      <div className="field-cv-print__doc">
        <section className="field-cv-section field-cv-section--wide">
          <h3 className="field-cv-section__title">IDENTITY</h3>
          <div className="field-cv-section__body">
            <p>
              <strong>{site.owner}</strong> — Chemical Engineering / Computational
              Modelling / Applied AI
            </p>
            <p>{site.email}</p>
            <p>{site.github} · {site.linkedin}</p>
          </div>
        </section>

        <section className="field-cv-section">
          <h3 className="field-cv-section__title">EDUCATION</h3>
          <div className="field-cv-section__body">
            <p>
              <strong>B.Tech Chemical Engineering</strong>
            </p>
            <p>NIT Warangal · 2024–2028 · CGPA 8.37</p>
          </div>
        </section>

        <section className="field-cv-section">
          <h3 className="field-cv-section__title">RESEARCH EXPERIENCE</h3>
          <div className="field-cv-section__body">
            <p>
              <strong>RINL, Vizag Steel Plant</strong> — Research Intern, CO &amp;
              CCP Department (May 2026–Jun 2026). Coke oven gas cleaning and
              by-product recovery; PFD and control-room analysis across Coke Dry
              Cooling, Coke Sorting and Benzol/Tar Distillation; tar removal case
              study.
            </p>
            <p>
              <strong>MNIT Jaipur</strong> — Research Intern, Space Radiation
              Shielding (Jun 2025–Jul 2025). NASA OLTARIS GCR simulations in three
              environments; aluminium vs water dose reduction; Python/Matplotlib
              visualisation; hydrogen-rich materials favoured for long missions.
            </p>
          </div>
        </section>

        <section className="field-cv-section">
          <h3 className="field-cv-section__title">TECHNICAL CAPABILITIES</h3>
          <div className="field-cv-section__body">
            <p>
              <strong>Programming</strong> — Python, C++, Dart, MATLAB, LaTeX
            </p>
            <p>
              <strong>Scientific Modelling</strong> — PyBaMM, PyBOP, DWSIM, NumPy,
              Matplotlib
            </p>
            <p>
              <strong>ML &amp; Data</strong> — Hugging Face PEFT, QLoRA, ChromaDB,
              llama.cpp
            </p>
            <p>
              <strong>Development &amp; Systems</strong> — FastAPI, Next.js, Linux,
              Docker, Git
            </p>
          </div>
        </section>

        <section className="field-cv-section">
          <h3 className="field-cv-section__title">RESEARCH INTERESTS</h3>
          <div className="field-cv-section__body">
            <p>
              Battery ageing, electrochemical-thermal modelling, transport
              phenomena, computational simulation.
            </p>
            <p>
              <strong>Certification</strong> — Anthropic Academy AI Fluency, 2026
            </p>
          </div>
        </section>
      </div>
    </section>
  );
}
