/**
 * The newsletter page.
 *
 * `notices` mirrors the sign-up notices in lib/newsletter/states.ts, which stay the English source:
 * the page lays these over that notice only in Hindi and Bengali. `signup` is the heading and blurb
 * the page hands to NewsletterSignup.
 */
export const en = {
  meta: {
    title: "The Centre's newsletter",
    description:
      "A few times a year: what the Centre has recorded, published and restored. Sign up with your email address — it is used for nothing else, and every message carries a one-click link to stop them."
  },
  hero: {
    eyebrow: "Keep in touch",
    title: "The Centre's newsletter",
    description:
      "A few times a year, an account of what the Centre has recorded, published and restored — the crafts documented, the field records opened, the work of the artisans it is written with. No more than that, and nothing else.",
    breadcrumb: "The newsletter"
  },
  signup: {
    heading: "Sign up",
    blurb:
      "Enter the address it should go to. You will be sent one message with a link to confirm, and nothing else until you open it."
  },
  promises: {
    heading: "What you are agreeing to",
    twoSteps: {
      title: "It takes two steps, on purpose",
      body:
        "Signing up records nothing but a pending entry and sends one message to the address you gave. " +
        "That message carries a link, valid for {hours} hours, and until somebody opens " +
        "it no newsletter is ever sent. It means nobody can subscribe you by typing your address into this " +
        "form, and it means the Centre never writes to an address that has not asked for it."
    },
    leaving: {
      title: "Leaving takes one click, for ever",
      body:
        "Every message carries a link that stops them immediately. It needs no account and no password, it " +
        "does not expire, and it still works if you find the message in an archive years later. What is " +
        "kept afterwards is a note that you asked to stop — and nothing else — so that a later import " +
        "cannot put you back on the list by accident."
    },
    address: {
      title: "The address is used for this and nothing else",
      body:
        "It is not passed to anybody, not sold, and not used to write to you about anything other than the " +
        "newsletter. Alongside it the Centre keeps the exact wording you agreed to, so that what you " +
        "consented to can be answered years later with the sentence you actually read rather than with " +
        "whatever the wording has become."
    }
  },
  trouble: {
    heading: "If something is not working",
    arrival:
      "If the confirmation message does not arrive, look in whichever folder your email app files bulk mail in, and check the address for a typo. Signing up a second time is safe: it never creates a second subscription, and it sends a fresh link.",
    stopBefore:
      "If you are trying to STOP the newsletter and the link in your copy will not work, the link at the foot of any newer message will do the same job — or",
    stopLink: "write to the Centre",
    stopAfter: "and the address will be removed by hand. Nobody should have to ask twice."
  },
  page: {
    title: "A few letters a year.",
    deck: "What the Centre has recorded, published and restored. Nothing else.",
    formTitle: "One email to confirm. Then a few letters a year.",
    howEyebrow: "How it works",
    howTitle: "Three promises",
    promises: {
      confirm: {
        title: "Confirm once",
        text: "One email with a link, valid for {hours} hours. Nothing is sent until you open it, so nobody can sign you up."
      },
      few: {
        title: "A few letters a year",
        text: "Crafts documented, field records opened, the work of the artisans the archive is written with."
      },
      leave: {
        title: "Leave in one click",
        text: "Every letter carries a link that stops them. No account, no password, and it never expires."
      }
    }
  },
  states: {
    confirmed: {
      title: "You are on the list.",
      deck: "The next letter will reach this address. Every one has a one-click unsubscribe."
    },
    unsubscribed: {
      title: "Unsubscribed.",
      deck: "No more letters will go to this address. Nobody will ask why."
    },
    home: "Back to the Centre",
    again: "Sign up again",
    changedMind: "Changed your mind? Sign up again",
    contact: "Write to the Centre"
  },
  notices: {
    sent: {
      title: "Nearly there — one more click",
      body:
        "If that address can receive mail, a message is on its way to it with a link to confirm. Nothing " +
        "will be sent to you until you open that link, and the link works for three days. If nothing " +
        "arrives within a few minutes, look in the folder your email app files bulk mail in."
    },
    invalid: {
      title: "That address could not be read",
      body:
        "Nothing has been saved. Check for a missing @ or a typo in the part after it, and try again — the " +
        "form below is ready."
    },
    consent: {
      title: "The consent box was not ticked",
      body:
        "Nothing has been saved. The Centre only sends its newsletter to somebody who has explicitly asked " +
        "for it, so the box below has to be ticked before an address can be recorded."
    },
    stale: {
      title: "This page was open before the wording changed",
      body:
        "Nothing has been saved. What you agreed to and what would have been recorded are not the same " +
        "thing, and recording the wrong one would be worse than asking again. Reload this page and sign up " +
        "once more; it takes a moment."
    },
    busy: {
      title: "This form is paused for a few minutes",
      body:
        "It has been used several times from your connection in the last few minutes. Nothing has been " +
        "lost — and if you have already signed up, the confirmation email is on its way and you do not " +
        "need to send this again."
    }
  }
};
