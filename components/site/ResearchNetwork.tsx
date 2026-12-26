import "@/components/site/ds/design-system.css";
import "@/components/site/ds/drawings/drawings.css";
import "@/components/site/ds/drawings/network.css";

import type { CSSProperties } from "react";
import Image from "next/image";

import { AreaMotif } from "@/components/site/ds/drawings/AreaMotif";
import { SectionHead } from "@/components/site/ds/SectionHead";
import { ResearchNetworkFigure, type NetworkText } from "@/components/site/ResearchNetworkFigure";
import { isRtl } from "@/lib/i18n/locales";
import { englishFallback, getMessages, type MessageKey } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/i18n/request";
import { pct } from "@/lib/media/crop";
import { mediaSrc } from "@/lib/media/url";
import { faceInitials, loadResearchNetwork, type NetworkFace } from "@/lib/research/network";

const FACE_PX = 52;
const HINT_ID = "research-network-hint";
const TITLE_ID = "research-network-title";

function textProps(value: NetworkText | null | undefined) {
  if (!value) return {};
  return { lang: value.lang, dir: value.dir };
}

function Face({ face }: { face: NetworkFace }) {
  const { wide, tall } = face.frames;
  const smallest = Math.min(wide.width, tall.width);
  const boxWidth = Math.ceil(FACE_PX / smallest);
  const media = face.media;
  const boxHeight = media?.width && media.height ? Math.ceil((boxWidth * media.height) / media.width) : boxWidth;
  const src = media ? mediaSrc(media, boxWidth * 2) : null;
  if (!face.media || !src) {
    return (
      <span className="rn-initials" aria-hidden="true">
        {faceInitials(face.name)}
      </span>
    );
  }
  const vars = {
    "--cw-wide": pct(100 / wide.width),
    "--ch-wide": pct(100 / wide.height),
    "--cx-wide": pct(-(wide.x / wide.width) * 100),
    "--cy-wide": pct(-(wide.y / wide.height) * 100),
    "--cw-tall": pct(100 / tall.width),
    "--ch-tall": pct(100 / tall.height),
    "--cx-tall": pct(-(tall.x / tall.width) * 100),
    "--cy-tall": pct(-(tall.y / tall.height) * 100)
  } as CSSProperties;
  return (
    <span className="rn-photo" aria-hidden="true">
      <span className="rn-crop" style={vars}>
        <Image
          src={src}
          alt=""
          width={boxWidth}
          height={boxHeight}
          loading="lazy"
          unoptimized={/\.svg(\?|$)/i.test(src)}
          placeholder={face.media.blurDataUrl ? "blur" : "empty"}
          blurDataURL={face.media.blurDataUrl ?? undefined}
        />
      </span>
    </span>
  );
}

export async function ResearchNetwork() {
  const locale = getRequestLocale();
  const view = await loadResearchNetwork(locale);
  if (!view) return null;

  const text = getMessages().research.network;
  const rtl = isRtl(locale);
  const said = (key: MessageKey, value: string): NetworkText => {
    const lang = englishFallback(locale, key);
    return lang ? { text: value, lang, dir: rtl ? "ltr" : undefined } : { text: value };
  };
  const label = said("research.network.label", text.label);
  const listLabel = said("research.network.listLabel", text.listLabel);
  const intro = view.joined ? said("research.network.introAreas", text.introAreas) : said("research.network.intro", text.intro);
  const hasTeam = view.list.team.length > 0;
  const people = view.figure.nodes.filter((node) => node.kind === "person");
  const projects = view.figure.nodes.filter((node) => node.kind === "project");
  const drawn = {
    faculty: people.some((node) => node.senior),
    scholars: people.some((node) => !node.senior),
    project: projects.some((node) => !node.completed),
    completed: projects.some((node) => node.completed)
  };

  const faces = Object.fromEntries(view.faces.map((face) => [face.key, <Face key={face.key} face={face} />]));
  const medallions = Object.fromEntries(view.motifs.map((motif) => [motif.key, <AreaMotif key={motif.key} kind={motif.kind} />]));

  return (
    <section className="ds-band rn-band" id="research-network" aria-labelledby={TITLE_ID}>
      <div className="ds-wrap">
        <SectionHead
          eyebrow={<span {...textProps(said("research.network.eyebrow", text.eyebrow))}>{text.eyebrow}</span>}
          title={<span {...textProps(said("research.network.title", text.title))}>{text.title}</span>}
          titleId={TITLE_ID}
        >
          <p className="ds-lead ds-measure" {...textProps(intro)}>
            {intro.text}
          </p>
        </SectionHead>

        <ResearchNetworkFigure {...view.figure} label={label} hintId={HINT_ID} faces={faces} medallions={medallions} />

        <ul className="sr-only" aria-label={listLabel.text} lang={listLabel.lang}>
          {view.list.areas.map((area) => (
            <li key={area.href}>
              <a href={area.href} tabIndex={-1} {...textProps(area.title)}>
                {area.title.text}
              </a>
              {text.separator}
              {area.meta}
              <ul>
                {area.projects.map((project) => (
                  <li key={project.href}>
                    <a href={project.href} tabIndex={-1} {...textProps(project.title)}>
                      {project.title.text}
                    </a>
                    {project.completed ? (
                      <>
                        {text.separator}
                        <span {...textProps(project.completed)}>{project.completed.text}</span>
                      </>
                    ) : null}
                    {project.people.length > 0 ? (
                      <ul>
                        {project.people.map((person) => (
                          <li key={person.href}>
                            <a href={person.href} tabIndex={-1}>
                              {person.name}
                            </a>
                            {person.detail ? (
                              <>
                                {text.separator}
                                <span {...textProps(person.detail)}>{person.detail.text}</span>
                              </>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
                {area.people.map((person) => (
                  <li key={person.href}>
                    <a href={person.href} tabIndex={-1}>
                      {person.name}
                    </a>
                    {person.detail ? (
                      <>
                        {text.separator}
                        <span {...textProps(person.detail)}>{person.detail.text}</span>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </li>
          ))}
          {hasTeam ? (
            <li>
              <span {...textProps(view.ringLabel)}>{view.ringLabel.text}</span>
              <ul>
                {view.list.team.map((person) => (
                  <li key={person.href}>
                    <a href={person.href} tabIndex={-1}>
                      {person.name}
                    </a>
                    {person.detail ? (
                      <>
                        {text.separator}
                        <span {...textProps(person.detail)}>{person.detail.text}</span>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            </li>
          ) : null}
        </ul>

        {drawn.faculty || drawn.scholars || drawn.project || drawn.completed ? (
          <div className="rn-key" aria-hidden="true">
            {drawn.faculty ? (
              <span {...textProps(said("research.network.legendFaculty", text.legendFaculty))}>
                <i className="rn-swatch is-senior" />
                {text.legendFaculty}
              </span>
            ) : null}
            {drawn.scholars ? (
              <span {...textProps(said("research.network.legendScholars", text.legendScholars))}>
                <i className="rn-swatch" />
                {text.legendScholars}
              </span>
            ) : null}
            {drawn.project ? (
              <span {...textProps(said("research.network.legendProject", text.legendProject))}>
                <i className="rn-swatch is-bead" />
                {text.legendProject}
              </span>
            ) : null}
            {drawn.completed ? (
              <span {...textProps(said("research.network.legendCompleted", text.legendCompleted))}>
                <i className="rn-swatch is-bead is-done" />
                {text.legendCompleted}
              </span>
            ) : null}
          </div>
        ) : null}
        <p className="rn-hint" id={HINT_ID}>
          <span className="is-pointer">
            <span {...textProps(said("research.network.hintPointer", text.hintPointer))}>{text.hintPointer}</span>{" "}
            <span {...textProps(said("research.network.hintKeys", text.hintKeys))}>{text.hintKeys}</span>
          </span>
          <span className="is-touch" {...textProps(said("research.network.hintTouch", text.hintTouch))}>
            {text.hintTouch}
          </span>
        </p>
        {view.note ? (
          <p className="rn-hint" {...textProps(said("research.network.capped", view.note))}>
            {view.note}
          </p>
        ) : null}
      </div>
    </section>
  );
}
