import "@/components/site/ds/design-system.css";

import Link from "next/link";

import { MediaFrame } from "@/components/site/ds/MediaFrame";
import { localizeHref, type Locale } from "@/lib/i18n/locales";
import { englishFallback, getMessages } from "@/lib/i18n/messages";
import { voiceOf } from "@/lib/i18n/voice";
import type { ProjectCardData } from "@/lib/projects/card";
import { truncateWords } from "@/lib/utils";

const LINE_LIMIT = 140;

export interface ProjectCardProps {
  project: ProjectCardData;
  locale: Locale;
  headingLevel?: 2 | 3;
}

export function ProjectCard({ project, locale, headingLevel = 3 }: ProjectCardProps) {
  const stages = getMessages().projects.stages;
  const voice = voiceOf(locale, project.english);
  const areaVoice = voiceOf(locale, project.area?.english ?? false);
  const titleId = `project-card-${project.slug}`;
  const Heading = headingLevel === 2 ? "h2" : "h3";

  return (
    <Link className="ds-card ds-project" href={localizeHref(`/projects/${project.slug}`, locale)} aria-labelledby={titleId}>
      <MediaFrame
        media={project.cover}
        picture={project.picture}
        ratio="a1610"
        sizes="(min-width: 1024px) 400px, (min-width: 701px) 50vw, 100vw"
      />
      <div className="ds-pad ds-stack ds-g12">
        <div className="ds-row ds-g8 ds-wrapr">
          <span className="ds-badge is-dot" lang={englishFallback(locale, `projects.stages.${project.state}`)}>
            {stages[project.state]}
          </span>
          {project.area ? (
            <span className="ds-badge is-line" {...areaVoice}>
              {project.area.title}
            </span>
          ) : null}
        </div>
        <Heading id={titleId} className="ds-h3" {...voice}>
          {project.title}
        </Heading>
        {project.line ? (
          <p className="ds-p ds-muted" {...voice}>
            {truncateWords(project.line, LINE_LIMIT)}
          </p>
        ) : null}
        {project.startYear !== null || project.lead ? (
          <p className="ds-meta">
            {project.startYear !== null ? <span>{project.startYear}</span> : null}
            {project.startYear !== null && project.lead ? <span aria-hidden="true"> · </span> : null}
            {project.lead ? <span>{project.lead}</span> : null}
          </p>
        ) : null}
      </div>
    </Link>
  );
}
