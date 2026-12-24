"use client";

import { useId, type ReactNode } from "react";

import { cn } from "@/lib/utils";
import {
  NEWSLETTER_TEMPLATES,
  TEMPLATE_CATALOGUE,
  TEMPLATE_LIMITS,
  type AnnouncementData,
  type DesignedTemplate,
  type DispatchData,
  type FieldNotesData,
  type InvitationData,
  type NewsletterTemplateName,
  type ResearchData,
  type SpotlightData,
  type TemplateDataMap
} from "@/lib/newsletter/template-data";
import { DateField } from "@/components/ui/DateField";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { EntityPicker } from "@/components/studio/fields/EntityPicker";
import { LinkDestinationField } from "@/components/studio/fields/LinkField";
import { RepeaterField } from "@/components/studio/fields/RepeaterField";

/**
 * The design an issue is sent in, and the fields that design asks for.
 *
 * Stories, events, papers, crafts and pictures are CHOSEN from the records the CMS already holds, never
 * retyped: the email reads each one when it is sent, so a corrected headline or a recropped photograph
 * goes out as it is now. The pickers offer drafts too, because an issue is often written before the
 * story it leads with is published, and the footnote says what happens to them.
 */

type ErrorFor = (path: string) => string | null;

const LIVE_NOTE = "Drafts can be chosen, but only published records go out in the email.";

export function TemplateChoice({
  value,
  onChange,
  disabled
}: {
  value: NewsletterTemplateName;
  onChange: (next: NewsletterTemplateName) => void;
  disabled: boolean;
}) {
  const uid = useId();
  const name = `${uid}template`;
  return (
    <div role="radiogroup" aria-labelledby={`${name}label`} className="space-y-2">
      <span id={`${name}label`} className="field-label">
        Design
      </span>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {NEWSLETTER_TEMPLATES.map((template) => (
          <TemplateOption
            key={template}
            name={name}
            checked={value === template}
            disabled={disabled}
            onChoose={() => onChange(template)}
            label={TEMPLATE_CATALOGUE[template].label}
            description={TEMPLATE_CATALOGUE[template].description}
          />
        ))}
      </div>
    </div>
  );
}

function TemplateOption({
  name,
  checked,
  disabled,
  onChoose,
  label,
  description
}: {
  name: string;
  checked: boolean;
  disabled: boolean;
  onChoose: () => void;
  label: string;
  description: string;
}) {
  const uid = useId();
  const inputId = `${uid}radio`;
  const descriptionId = `${uid}description`;
  return (
    <div className={cn("rounded-md border px-3 py-2 transition", checked ? "border-purple-300 bg-purple-50" : "border-line-200 bg-card")}>
      <label htmlFor={inputId} className={cn("flex min-h-9 items-center gap-3", disabled ? "cursor-default" : "cursor-pointer")}>
        <input
          id={inputId}
          type="radio"
          name={name}
          checked={checked}
          disabled={disabled}
          onChange={onChoose}
          aria-describedby={descriptionId}
          className="h-4 w-4 shrink-0 accent-purple-700 focus-visible:ring-4 focus-visible:ring-purple-600/15"
        />
        <span className={cn("text-sm text-ink-900", checked ? "font-medium" : "")}>{label}</span>
      </label>
      <p id={descriptionId} className="ml-7 text-xs leading-relaxed text-ink-500">
        {description}
      </p>
    </div>
  );
}

export interface TemplateFieldsProps<T extends DesignedTemplate> {
  template: T;
  data: TemplateDataMap[T];
  onChange: (next: TemplateDataMap[T]) => void;
  errorFor: ErrorFor;
  editable: boolean;
}

export function TemplateFields<T extends DesignedTemplate>({ template, data, onChange, errorFor, editable }: TemplateFieldsProps<T>) {
  const change = onChange as (next: unknown) => void;
  let fields: ReactNode;
  switch (template) {
    case "DISPATCH":
      fields = <DispatchFields data={data as DispatchData} onChange={change} errorFor={errorFor} />;
      break;
    case "FIELD_NOTES":
      fields = <FieldNotesFields data={data as FieldNotesData} onChange={change} errorFor={errorFor} />;
      break;
    case "SPOTLIGHT":
      fields = <SpotlightFields data={data as SpotlightData} onChange={change} errorFor={errorFor} />;
      break;
    case "INVITATION":
      fields = <InvitationFields data={data as InvitationData} onChange={change} errorFor={errorFor} />;
      break;
    case "RESEARCH":
      fields = <ResearchFields data={data as ResearchData} onChange={change} errorFor={errorFor} />;
      break;
    case "ANNOUNCEMENT":
      fields = <AnnouncementFields data={data as AnnouncementData} onChange={change} errorFor={errorFor} />;
      break;
  }
  return (
    <fieldset disabled={!editable} className="m-0 min-w-0 space-y-5 border-0 p-0">
      {fields}
    </fieldset>
  );
}

interface FormProps<D> {
  data: D;
  onChange: (next: D) => void;
  errorFor: ErrorFor;
}

function one(id: string): string[] {
  return id ? [id] : [];
}

function TextLine({
  label,
  help,
  value,
  onChange,
  max,
  error,
  placeholder
}: {
  label: string;
  help?: string;
  value: string;
  onChange: (next: string) => void;
  max: number;
  error?: string | null;
  placeholder?: string;
}) {
  return (
    <Field label={label} help={help} error={error} maxLength={max} value={value}>
      <Input value={value} onChange={(event) => onChange(event.target.value)} maxLength={max} placeholder={placeholder} />
    </Field>
  );
}

function TextBlock({
  label,
  help,
  value,
  onChange,
  max,
  error,
  rows = 3
}: {
  label: string;
  help?: string;
  value: string;
  onChange: (next: string) => void;
  max: number;
  error?: string | null;
  rows?: number;
}) {
  return (
    <Field label={label} help={help} error={error} maxLength={max} value={value}>
      <Textarea rows={rows} value={value} onChange={(event) => onChange(event.target.value)} maxLength={max} />
    </Field>
  );
}

function Masthead<D extends { issueNumber: string; dateline: string }>({ data, onChange, errorFor }: FormProps<D>) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextLine label="Issue number" help="Printed as No. 12 at the top right." value={data.issueNumber} onChange={(issueNumber) => onChange({ ...data, issueNumber })} max={12} error={errorFor("issueNumber")} />
      <TextLine label="Dateline" help="Under the number, for example January 2027." value={data.dateline} onChange={(dateline) => onChange({ ...data, dateline })} max={40} error={errorFor("dateline")} />
    </div>
  );
}

function Stats<D extends { stats: { value: string; label: string }[] }>({ data, onChange, errorFor, help }: FormProps<D> & { help: string }) {
  return (
    <RepeaterField
      label="Figures"
      help={help}
      items={data.stats}
      onChange={(stats) => onChange({ ...data, stats })}
      max={TEMPLATE_LIMITS.stats}
      createItem={() => ({ value: "", label: "" })}
      summary={(item) => [item.value, item.label].filter(Boolean).join(" ")}
      isEmpty={(item) => !item.value && !item.label}
      itemNoun="figure"
      error={errorFor("stats")}
      renderItem={({ item, index, update }) => (
        <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
          <TextLine label="Number" value={item.value} onChange={(value) => update({ ...item, value })} max={16} error={errorFor(`stats.${index}.value`)} placeholder="1,240" />
          <TextLine label="What it counts" value={item.label} onChange={(label) => update({ ...item, label })} max={48} error={errorFor(`stats.${index}.label`)} placeholder="new records" />
        </div>
      )}
    />
  );
}

function DispatchFields({ data, onChange, errorFor }: FormProps<DispatchData>) {
  return (
    <>
      <Masthead data={data} onChange={onChange} errorFor={errorFor} />
      <EntityPicker kind="media" label="Photographs" help="Up to three. The first is drawn large on the left, the other two stacked beside it." ids={data.pictureIds} onChange={(pictureIds) => onChange({ ...data, pictureIds })} max={TEMPLATE_LIMITS.pictures} reorderable upload uploadMediaKind="IMAGE" error={errorFor("pictureIds")} />
      <EntityPicker kind="news" label="Lead story" help="Its category, subtitle and summary appear under the issue's title, with a button to the story." ids={one(data.leadId)} onChange={(ids) => onChange({ ...data, leadId: ids[0] ?? "" })} max={1} error={errorFor("leadId")} footnote={LIVE_NOTE} />
      <TextLine label="Button wording" value={data.leadButton} onChange={(leadButton) => onChange({ ...data, leadButton })} max={40} placeholder="Read the story" error={errorFor("leadButton")} />
      <Stats data={data} onChange={onChange} errorFor={errorFor} help="Up to three, drawn as tiles under the lead story. Leave empty to leave the row out." />
      <EntityPicker kind="news" label="In this issue" help="Up to four more stories, each with its cover, category and summary." ids={data.storyIds} onChange={(storyIds) => onChange({ ...data, storyIds })} max={TEMPLATE_LIMITS.stories} reorderable error={errorFor("storyIds")} footnote={LIVE_NOTE} />
      <EntityPicker kind="event" label="Coming up" help="Up to four events, each with a date tile, a link to register or read more, and Add to calendar." ids={data.eventIds} onChange={(eventIds) => onChange({ ...data, eventIds })} max={TEMPLATE_LIMITS.events} reorderable error={errorFor("eventIds")} footnote={`${LIVE_NOTE} An event that has already happened is left out.`} />
      <EntityPicker kind="craft" label="Explore by craft family" help="Up to four crafts, each drawn with its cover and linked to its page in the Craft Explorer." ids={data.craftIds} onChange={(craftIds) => onChange({ ...data, craftIds })} max={TEMPLATE_LIMITS.crafts} reorderable error={errorFor("craftIds")} footnote={LIVE_NOTE} />
    </>
  );
}

function FieldNotesFields({ data, onChange, errorFor }: FormProps<FieldNotesData>) {
  return (
    <>
      <Masthead data={data} onChange={onChange} errorFor={errorFor} />
      <EntityPicker kind="news" label="The story" help="Its author, reading time and subtitle are printed with the essay, and Continue reading opens it." ids={one(data.storyId)} onChange={(ids) => onChange({ ...data, storyId: ids[0] ?? "" })} max={1} error={errorFor("storyId")} footnote={LIVE_NOTE} />
      <EntityPicker kind="media" label="Photograph at the top" help="Leave empty to use the story's cover. Its caption and credit from the media library are printed under it." ids={one(data.heroId)} onChange={(ids) => onChange({ ...data, heroId: ids[0] ?? "" })} max={1} upload uploadMediaKind="IMAGE" error={errorFor("heroId")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextLine label="Line above the headline" value={data.eyebrow} onChange={(eyebrow) => onChange({ ...data, eyebrow })} max={60} placeholder="The story's category" error={errorFor("eyebrow")} />
        <TextLine label="The author's role" value={data.authorRole} onChange={(authorRole) => onChange({ ...data, authorRole })} max={80} placeholder="Field researcher" error={errorFor("authorRole")} />
      </div>
      <TextBlock label="Pull quote" help="Set large on the dark panel after the essay. Leave empty to leave it out." value={data.quote} onChange={(quote) => onChange({ ...data, quote })} max={320} error={errorFor("quote")} />
      <TextLine label="Who said it" value={data.quoteBy} onChange={(quoteBy) => onChange({ ...data, quoteBy })} max={120} placeholder="Name, craft, village" error={errorFor("quoteBy")} />
      <EntityPicker kind="media" label="A pair of pictures" help="Two side by side after the quote, or one at full width." ids={data.pairIds} onChange={(pairIds) => onChange({ ...data, pairIds })} max={TEMPLATE_LIMITS.pair} reorderable upload uploadMediaKind="IMAGE" error={errorFor("pairIds")} />
      <TextLine label="Caption for the pair" value={data.pairCaption} onChange={(pairCaption) => onChange({ ...data, pairCaption })} max={200} error={errorFor("pairCaption")} />
      <TextBlock label="Closing paragraphs" help="After the pictures. Separate paragraphs with a blank line." value={data.closing} onChange={(closing) => onChange({ ...data, closing })} max={1500} rows={5} error={errorFor("closing")} />
      <EntityPicker kind="news" label="Also from the field" help="Up to three more stories, listed at the end." ids={data.moreIds} onChange={(moreIds) => onChange({ ...data, moreIds })} max={TEMPLATE_LIMITS.more} reorderable error={errorFor("moreIds")} footnote={LIVE_NOTE} />
    </>
  );
}

function SpotlightFields({ data, onChange, errorFor }: FormProps<SpotlightData>) {
  return (
    <>
      <Masthead data={data} onChange={onChange} errorFor={errorFor} />
      <EntityPicker kind="media" label="Photographs" help="Up to three. The first is drawn large on the left, the other two stacked beside it." ids={data.pictureIds} onChange={(pictureIds) => onChange({ ...data, pictureIds })} max={TEMPLATE_LIMITS.pictures} reorderable upload uploadMediaKind="IMAGE" error={errorFor("pictureIds")} />
      <TextLine label="Line above the name" value={data.eyebrow} onChange={(eyebrow) => onChange({ ...data, eyebrow })} max={60} placeholder="This month's craft" error={errorFor("eyebrow")} />
      <TextBlock label="Under the name" help="One sentence on what the craft is." value={data.dek} onChange={(dek) => onChange({ ...data, dek })} max={240} rows={2} error={errorFor("dek")} />
      <RepeaterField
        label="Facts"
        help="Up to three, in a row under the name: where, what and how."
        items={data.facts}
        onChange={(facts) => onChange({ ...data, facts })}
        max={TEMPLATE_LIMITS.facts}
        createItem={() => ({ label: "", value: "" })}
        summary={(item) => [item.label, item.value].filter(Boolean).join(": ")}
        isEmpty={(item) => !item.label && !item.value}
        itemNoun="fact"
        error={errorFor("facts")}
        renderItem={({ item, index, update }) => (
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <TextLine label="Label" value={item.label} onChange={(label) => update({ ...item, label })} max={30} placeholder="Region" error={errorFor(`facts.${index}.label`)} />
            <TextLine label="Fact" value={item.value} onChange={(value) => update({ ...item, value })} max={90} error={errorFor(`facts.${index}.value`)} />
          </div>
        )}
      />
      <Stats data={data} onChange={onChange} errorFor={errorFor} help="Up to three, drawn as dark tiles after the text." />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextLine label="Button wording" value={data.buttonLabel} onChange={(buttonLabel) => onChange({ ...data, buttonLabel })} max={60} placeholder="Explore the archive" error={errorFor("buttonLabel")} />
        <LinkDestinationField label="Where the button goes" value={data.buttonHref} onChange={(buttonHref) => onChange({ ...data, buttonHref })} error={errorFor("buttonHref")} help="Leave empty to leave the button out." />
      </div>
      <EntityPicker kind="media" label="From the archive" help="Up to three pictures in a strip. Each picture's caption from the media library is printed under it." ids={data.archiveIds} onChange={(archiveIds) => onChange({ ...data, archiveIds })} max={TEMPLATE_LIMITS.archive} reorderable upload uploadMediaKind="IMAGE" error={errorFor("archiveIds")} />
      <EntityPicker kind="craft" label="Related crafts" help="Two crafts, each with its cover and summary." ids={data.relatedIds} onChange={(relatedIds) => onChange({ ...data, relatedIds })} max={TEMPLATE_LIMITS.related} reorderable error={errorFor("relatedIds")} footnote={LIVE_NOTE} />
    </>
  );
}

function InvitationFields({ data, onChange, errorFor }: FormProps<InvitationData>) {
  return (
    <>
      <EntityPicker kind="event" label="The event" help="The date, time, place, speakers and programme are all read from the event." ids={one(data.eventId)} onChange={(ids) => onChange({ ...data, eventId: ids[0] ?? "" })} max={1} error={errorFor("eventId")} footnote={LIVE_NOTE} />
      <EntityPicker kind="media" label="Banner" help="Leave empty to use the event's cover." ids={one(data.bannerId)} onChange={(ids) => onChange({ ...data, bannerId: ids[0] ?? "" })} max={1} upload uploadMediaKind="IMAGE" error={errorFor("bannerId")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextLine label="Line above the date" value={data.eyebrow} onChange={(eyebrow) => onChange({ ...data, eyebrow })} max={40} placeholder="You are invited" error={errorFor("eyebrow")} />
        <TextLine label="Language" value={data.language} onChange={(language) => onChange({ ...data, language })} max={80} placeholder="English and Hindi" error={errorFor("language")} />
      </div>
      <TextLine label="Button wording" help="Used while registration is open. Otherwise the button opens the event's page." value={data.buttonLabel} onChange={(buttonLabel) => onChange({ ...data, buttonLabel })} max={40} placeholder="Register to attend" error={errorFor("buttonLabel")} />
      <TextBlock label="Note under the button" value={data.note} onChange={(note) => onChange({ ...data, note })} max={200} rows={2} error={errorFor("note")} />
    </>
  );
}

function ResearchFields({ data, onChange, errorFor }: FormProps<ResearchData>) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextLine label="Period" help="Top right, for example Winter or Q1." value={data.period} onChange={(period) => onChange({ ...data, period })} max={20} error={errorFor("period")} />
        <TextLine label="Year" value={data.year} onChange={(year) => onChange({ ...data, year })} max={10} error={errorFor("year")} />
      </div>
      <TextBlock label="Introduction" value={data.intro} onChange={(intro) => onChange({ ...data, intro })} max={300} rows={2} error={errorFor("intro")} />
      <RepeaterField
        label="Papers"
        help="Numbered in this order. The kind, title, authors and DOI are read from the publication."
        items={data.papers}
        onChange={(papers) => onChange({ ...data, papers })}
        max={TEMPLATE_LIMITS.papers}
        createItem={() => ({ id: "", finding: "" })}
        summary={(item, index) => (item.id ? `Paper ${index + 1}` : "")}
        isEmpty={(item) => !item.id && !item.finding}
        itemNoun="paper"
        error={errorFor("papers")}
        renderItem={({ item, index, update }) => (
          <div className="space-y-3">
            <EntityPicker kind="publication" label="Publication" ids={one(item.id)} onChange={(ids) => update({ ...item, id: ids[0] ?? "" })} max={1} error={errorFor(`papers.${index}.id`)} footnote={LIVE_NOTE} />
            <TextBlock label="What it found, in one line" value={item.finding} onChange={(finding) => update({ ...item, finding })} max={300} rows={2} error={errorFor(`papers.${index}.finding`)} />
          </div>
        )}
      />
      <TextLine label="Open data: heading" help="Leave empty to leave the panel out." value={data.dataTitle} onChange={(dataTitle) => onChange({ ...data, dataTitle })} max={120} error={errorFor("dataTitle")} />
      <TextBlock label="Open data: text" value={data.dataText} onChange={(dataText) => onChange({ ...data, dataText })} max={400} rows={2} error={errorFor("dataText")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextLine label="Open data: button wording" value={data.dataButton} onChange={(dataButton) => onChange({ ...data, dataButton })} max={40} placeholder="Explore the data" error={errorFor("dataButton")} />
        <LinkDestinationField label="Where the button goes" value={data.dataHref} onChange={(dataHref) => onChange({ ...data, dataHref })} error={errorFor("dataHref")} />
      </div>
      <RepeaterField
        label="Talks and posters"
        items={data.talks}
        onChange={(talks) => onChange({ ...data, talks })}
        max={TEMPLATE_LIMITS.talks}
        createItem={() => ({ date: "", text: "" })}
        summary={(item) => item.text}
        isEmpty={(item) => !item.date && !item.text}
        itemNoun="talk"
        error={errorFor("talks")}
        renderItem={({ item, index, update }) => (
          <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
            <TextLine label="When" value={item.date} onChange={(date) => update({ ...item, date })} max={20} placeholder="12 Feb" error={errorFor(`talks.${index}.date`)} />
            <TextLine label="What and where" value={item.text} onChange={(text) => update({ ...item, text })} max={200} error={errorFor(`talks.${index}.text`)} />
          </div>
        )}
      />
      <RepeaterField
        label="In the lab"
        items={data.lab}
        onChange={(lab) => onChange({ ...data, lab })}
        max={TEMPLATE_LIMITS.lab}
        createItem={() => ""}
        summary={(item) => item}
        isEmpty={(item) => !item}
        itemNoun="line"
        error={errorFor("lab")}
        renderItem={({ item, index, update }) => <TextLine label="News" value={item} onChange={update} max={200} error={errorFor(`lab.${index}`)} />}
      />
    </>
  );
}

function AnnouncementFields({ data, onChange, errorFor }: FormProps<AnnouncementData>) {
  return (
    <>
      <TextLine label="Line above the headline" value={data.eyebrow} onChange={(eyebrow) => onChange({ ...data, eyebrow })} max={60} placeholder="Announcement · Applications open" error={errorFor("eyebrow")} />
      <div className="grid gap-4 sm:grid-cols-3">
        <DateField label="Opens" value={data.opensOn} onChange={(opensOn) => onChange({ ...data, opensOn })} error={errorFor("opensOn")} />
        <DateField label="Closes" help="Printed as Apply by in the gold band." value={data.closesOn} onChange={(closesOn) => onChange({ ...data, closesOn })} error={errorFor("closesOn")} />
        <DateField label="Results" value={data.resultsOn} onChange={(resultsOn) => onChange({ ...data, resultsOn })} error={errorFor("resultsOn")} />
      </div>
      <EntityPicker kind="media" label="Pictures" help="Two side by side under the band, or one at full width." ids={data.pictureIds} onChange={(pictureIds) => onChange({ ...data, pictureIds })} max={TEMPLATE_LIMITS.pair} reorderable upload uploadMediaKind="IMAGE" error={errorFor("pictureIds")} />
      <TextBlock label="Opening sentence" help="Set large: who is invited to apply, and for what." value={data.lead} onChange={(lead) => onChange({ ...data, lead })} max={320} rows={2} error={errorFor("lead")} />
      <RepeaterField
        label="Who can apply"
        items={data.checklist}
        onChange={(checklist) => onChange({ ...data, checklist })}
        max={TEMPLATE_LIMITS.checklist}
        createItem={() => ""}
        summary={(item) => item}
        isEmpty={(item) => !item}
        itemNoun="condition"
        error={errorFor("checklist")}
        renderItem={({ item, index, update }) => <TextLine label="Condition" value={item} onChange={update} max={200} error={errorFor(`checklist.${index}`)} />}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextLine label="Button wording" value={data.applyLabel} onChange={(applyLabel) => onChange({ ...data, applyLabel })} max={40} placeholder="Apply now" error={errorFor("applyLabel")} />
        <LinkDestinationField label="Where the button goes" value={data.applyHref} onChange={(applyHref) => onChange({ ...data, applyHref })} error={errorFor("applyHref")} help="Leave empty to send people to the full call." />
      </div>
      <EntityPicker kind="news" label="The full call" help="The story with every detail. Read the full call links to it." ids={one(data.callId)} onChange={(ids) => onChange({ ...data, callId: ids[0] ?? "" })} max={1} error={errorFor("callId")} footnote={LIVE_NOTE} />
      <TextLine label="After the contact address" help="The Centre's address from the contact settings is printed first." value={data.questions} onChange={(questions) => onChange({ ...data, questions })} max={200} placeholder="We answer within three working days." error={errorFor("questions")} />
    </>
  );
}
