import { Status } from "@/components/ui";
import { site } from "@/data/site";

/** Quiet signal panel: one clear email channel, verified external records. */
export function ChannelPanel() {
  return (
    <div className="field-page field-page--contact">
      <header
        className="field-page__masthead"
        data-reticle-target="OPEN CHANNEL / TRANSMISSION"
      >
        <div>
          <p className="field-mono field-page__eyebrow">CHANNEL / 04 — SIGNAL</p>
          <h1 className="field-display field-page__title">
            OPEN
            <br />
            CHANNEL
          </h1>
        </div>
        <dl className="field-page__meta">
          <div className="field-page__meta-row">
            <dt className="field-mono">SYSTEM</dt>
            <dd>{site.system}</dd>
          </div>
          <div className="field-page__meta-row">
            <dt className="field-mono">MEDIUM</dt>
            <dd>Direct correspondence</dd>
          </div>
          <div className="field-page__meta-row">
            <dt className="field-mono">OPERATOR</dt>
            <dd>{site.owner}</dd>
          </div>
        </dl>
      </header>

      <section className="field-channel" aria-labelledby="channel-statement">
        <div>
          <h2 className="field-channel__lede" id="channel-statement">
            For research conversations, engineering projects and collaboration.
          </h2>

          <div className="field-channel__signal" aria-hidden="true" />

          <ol className="field-transmission" aria-label="Transmission structure">
            <li className="field-transmission__node">01 / INQUIRY</li>
            <li className="field-transmission__link" aria-hidden="true" />
            <li className="field-transmission__node">02 / CHANNEL</li>
            <li className="field-transmission__link" aria-hidden="true" />
            <li className="field-transmission__node">03 / RESPONSE</li>
          </ol>

          <div className="field-channel__actions">
            <div>
              <p className="field-mono field-channel__address-label">
                PRIMARY / EMAIL
              </p>
              <a
                className="field-channel__address"
                href={`mailto:${site.email}`}
                data-reticle-target="CHANNEL / DIRECT EMAIL"
              >
                {site.email}
              </a>
            </div>

            <div>
              <p className="field-mono field-channel__address-label">
                SECONDARY / EXTERNAL RECORDS
              </p>
              <ul className="field-channel__secondary">
                <li>
                  <a
                    className="field-channel__secondary-item"
                    href={site.github}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>GITHUB</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </li>
                <li>
                  <a
                    className="field-channel__secondary-item"
                    href={site.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>LINKEDIN</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <dl className="field-channel__meta">
          <div className="field-channel__meta-row">
            <dt className="field-mono">STATUS</dt>
            <dd>
              <Status tone="active">CHANNEL OPEN</Status>
            </dd>
          </div>
          <div className="field-channel__meta-row">
            <dt className="field-mono">FORM</dt>
            <dd>Direct link only</dd>
          </div>
          <div className="field-channel__meta-row">
            <dt className="field-mono">INDEX</dt>
            <dd>04 / SIGNAL</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
