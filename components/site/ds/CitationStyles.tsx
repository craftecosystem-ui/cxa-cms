import "@/components/site/ds/design-system.css";

import { ChevronDown } from "lucide-react";

import { CopyCitation, type CopyCitationCopy } from "@/components/site/ds/CopyCitation";

export interface CitationStyleEntry {
  id: string;
  label: string;
  text: string;
  code?: boolean;
}

export interface CitationStylesProps {
  id: string;
  styleLabel: string;
  styles: readonly CitationStyleEntry[];
  copy: CopyCitationCopy;
  note?: string;
}

export function CitationStyles({ id, styleLabel, styles, copy, note }: CitationStylesProps) {
  if (styles.length === 0) return null;
  const selectId = `${id}-style`;
  return (
    <div className="ds-citer ds-stack ds-g24" data-citer="">
      <div className="ds-cite-bar">
        <div className="ds-field ds-cite-style">
          <label className="ds-label" htmlFor={selectId}>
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
              <pre className="ds-cite is-code" data-cite={style.id}>
                {style.text}
              </pre>
            ) : (
              <p className="ds-cite" data-cite={style.id}>
                {style.text}
              </p>
            )}
          </div>
        ))}
      </div>
      {note ? <p className="ds-help">{note}</p> : null}
    </div>
  );
}
