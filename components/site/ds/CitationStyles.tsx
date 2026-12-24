import { CopyCitation, type CopyCitationCopy } from "@/components/site/ds/CopyCitation";

export interface CitationStyleEntry {
  id: string;
  label: string;
  text: string;
}

export interface CitationStylesProps {
  name: string;
  legend: string;
  styles: readonly CitationStyleEntry[];
  copy: CopyCitationCopy;
  headingId?: string;
  heading?: string;
}

export function CitationStyles({ name, legend, styles, copy, headingId, heading }: CitationStylesProps) {
  if (styles.length === 0) return null;
  return (
    <div className="ds-citer" data-citer="">
      <div className="ds-row ds-between ds-g16 ds-citer-head">
        {heading ? (
          <h2 id={headingId} className="ds-h3">
            {heading}
          </h2>
        ) : null}
        <CopyCitation copy={copy} />
      </div>
      <fieldset className="ds-citer-set">
        <legend className="ds-sr">{legend}</legend>
        {styles.map((style, index) => (
          <input
            key={style.id}
            type="radio"
            className="ds-sr"
            name={name}
            id={`${name}-${style.id}`}
            value={style.id}
            aria-label={style.label}
            defaultChecked={index === 0}
          />
        ))}
        <div className="ds-tabs" aria-hidden="true">
          {styles.map((style) => (
            <label key={style.id} htmlFor={`${name}-${style.id}`} className="ds-tab">
              {style.label}
            </label>
          ))}
        </div>
        {styles.map((style) => (
          <pre key={style.id} className="ds-cite" data-cite={style.id}>
            {style.text}
          </pre>
        ))}
      </fieldset>
    </div>
  );
}
