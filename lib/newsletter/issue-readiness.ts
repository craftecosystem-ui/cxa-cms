import { isEmptyRichText, parseRichText } from "@/lib/richtext";

export interface IssueSendProblem {
  field: "subject" | "body";
  message: string;
}

export function issueSendProblem(issue: { subject: string; body: unknown }): IssueSendProblem | null {
  if (issue.subject.trim().length === 0) {
    return { field: "subject", message: "Give the issue a subject line before sending it." };
  }
  const doc = parseRichText(issue.body);
  if (!doc || isEmptyRichText(doc)) {
    return { field: "body", message: "The issue has no body yet. Write something before sending it." };
  }
  return null;
}

export const ISSUE_ON_HOLD_PREFIX = "On hold, so it will not go out.";

export const SCHEDULED_EDIT_NEEDS_PUBLISHING =
  "This issue is scheduled, so changing it needs publishing access. An editor can change it or take it off the schedule.";
