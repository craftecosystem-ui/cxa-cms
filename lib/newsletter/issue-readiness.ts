import { templateProblem, type NewsletterTemplateName } from "@/lib/newsletter/template-data";
import { isEmptyRichText, parseRichText } from "@/lib/richtext";

export interface IssueSendProblem {
  field: string;
  message: string;
}

export function issueSendProblem(issue: {
  subject: string;
  body: unknown;
  template: NewsletterTemplateName;
  templateData: unknown;
}): IssueSendProblem | null {
  if (issue.subject.trim().length === 0) {
    return { field: "subject", message: "Give the issue a subject line before sending it." };
  }
  const doc = parseRichText(issue.body);
  return templateProblem(issue.template, issue.templateData, doc !== null && !isEmptyRichText(doc));
}

export const ISSUE_ON_HOLD_PREFIX = "On hold, so it will not go out.";

export const SCHEDULED_EDIT_NEEDS_PUBLISHING =
  "This issue is scheduled, so changing it needs publishing access. An editor can change it or take it off the schedule.";
