import "@/components/site/ds/design-system.css";

import { ChevronDown } from "lucide-react";

import { CopyCitation, type CopyCitationCopy } from "@/components/site/ds/CopyCitation";

export interface CitationStyleEntry {
  id: string;
  label: string;
  text: string;
  code?: boolean;
  italic?: string | null;
}

export interface CitationStylesProps {
  id: string;
  styleLabel: string;
  styles: readonly CitationStyleEntry[];
  copy: CopyCitationCopy;
  note?: string;
  styleLang?: "en";
  noteLang?: "en";
  paneVoice?: { lang?: string; dir?: string; "data-lang-frame"?: string };
}

function CitationText({ text, italic }: { text: string; italic?: string | null }) {
  const at = italic ? text.indexOf(italic) : -1;
  if (!italic || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <i>{italic}</i>
      {text.slice(at + italic.length)}
    </>
  );
}

export function CitationStyles({ id, styleLabel, styles, copy, note, styleLang, noteLang, paneVoice }: CitationStylesProps) {
  if (styles.length === 0) return null;
  const selectId = `${id}-style`;
  return (
    <div className="ds-citer ds-stack ds-g24" data-citer="">
      <div className="ds-cite-bar">
        <div className="ds-field ds-cite-style">
          <label className="ds-label" htmlFor={selectId} lang={styleLang}>
            {styleLabel}
          </label>
          <span className="ds-selw">
            <select className="ds-input" id={selectId} defaultValue={styles[0]?.id} data-cite-select="">
              {styles.map((style) => (
                <option key={style.id} value={style.id}>
                  {style.label}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" className="ds-ic is-sm" />
          </span>
        </div>
        <CopyCitation copy={copy} />
      </div>
      <div className="ds-cite-panes">
        {styles.map((style) => (
          <div key={style.id} className="ds-cite-pane">
            {style.code ? (
              <pre className="ds-cite is-code" data-cite={style.id} {...paneVoice}>
                {style.text}
              </pre>
            ) : (
              <p className="ds-cite" data-cite={style.id} {...paneVoice}>
                <CitationText text={style.text} italic={style.italic} />
              </p>
            )}
          </div>
        ))}
      </div>
      {note ? (
        <p className="ds-help" lang={noteLang}>
          {note}
        </p>
      ) : null}
    </div>
  );
}
