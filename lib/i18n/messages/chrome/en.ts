/** The site's frame: header, menus, footer, sign-up, announcements, and the person-group names. */
export const en = {
  personKinds: {
    singular: {
      FACULTY: "Faculty",
      SCIENTIST: "Scientist",
      RESEARCHER: "Researcher",
      STUDENT: "Student",
      STAFF: "Staff",
      VISITOR: "Visitor",
      ALUMNUS: "Alumnus",
      DC_HANDICRAFTS: "DC, Handicrafts"
    },
    plural: {
      FACULTY: "Faculty",
      SCIENTIST: "Scientists",
      RESEARCHER: "Researchers",
      STUDENT: "Students",
      STAFF: "Staff",
      VISITOR: "Visitors",
      ALUMNUS: "Alumni",
      DC_HANDICRAFTS: "DC, Handicrafts"
    }
  },
  opensInNewTab: "(opens in a new tab)",
  header: {
    primaryNav: "Primary",
    search: "Search this site",
    openMenu: "Open menu",
    closeMenu: "Close menu"
  },
  navSheet: {
    label: "Navigation",
    close: "Close menu"
  },
  accessibility: {
    trigger: "Accessibility",
    title: "Display and accessibility",
    close: "Close display and accessibility settings",
    theme: "Theme",
    themeHelp: "System follows the light or dark setting of your device.",
    themes: {
      light: "Light",
      dark: "Dark",
      system: "System"
    },
    reducedMotion: {
      label: "Reduced motion",
      description: "Stops decorative animation, parallax and smooth scrolling across the site."
    },
    largerText: {
      label: "Larger text",
      description: "Raises the base text size from 16 to 18 pixels; the whole layout scales with it."
    },
    highContrast: {
      label: "High contrast",
      description: "Strengthens borders, muted text and the keyboard focus ring."
    },
    on: "On",
    off: "Off",
    note: "These settings are kept in this browser only and apply the moment you change them."
  },
  footer: {
    kicker: "IIT Kharagpur · Centre of Excellence",
    resolveLead: "Where heritage meets",
    resolveAccent: "intelligence.",
    newsletterBlurb:
      "A few times a year: what the Centre has recorded, published and restored. No more than that, and nothing else.",
    navLabel: "Footer",
    explore: "Explore",
    contact: "Contact",
    referenceLabel: "Reference",
    reference: {
      "/a-z": "A–Z index",
      "/accessibility": "Accessibility",
      "/credits": "Photography credits",
      "/privacy": "Privacy"
    },
    allRightsReserved: "All rights reserved.",
    builtInHouse: "Built and maintained in-house.",
    newsletterEyebrow: "The newsletter",
    newsletterTitle: "A few letters a year.",
    newsletterNote: "What the Centre has recorded, published and restored. Nothing else.",
    newsletterQuiet: "One email to confirm. One click to leave, in every letter.",
    subscribe: "Subscribe",
    write: "Write to the Centre",
    socialLabel: "The Centre elsewhere",
    partnersHeading: "In partnership with",
    partnerName: "Office of the Development Commissioner (Handicrafts)",
    partnerLine: "Office of the Development Commissioner (Handicrafts), Ministry of Textiles, Government of India",
    copyright: "© {year} {name}, IIT Kharagpur.",
    homeLabel: "{name}, home"
  },
  announcement: {
    region: "Announcement",
    tones: {
      INFO: "Notice",
      SUCCESS: "Good news",
      WARNING: "Please note",
      URGENT: "Urgent"
    },
    fallbackTone: "Notice",
    toneMark: ".",
    readMore: "Read more",
    dismiss: "Dismiss this announcement"
  },
  newsletterSignup: {
    heading: "The Centre's newsletter",
    opaqueFailure:
      "Your sign-up could not be completed. Please try again in a moment — nothing has been saved, so nothing has been half-done.",
    offlineFailure:
      "Your sign-up could not be sent — the connection failed, and nothing has been recorded. Check your connection and try again.",
    doneDefault: "Thank you. Check your inbox for a link to confirm.",
    doneHeading: "Nearly there — one more click",
    doneNote:
      "Nothing will be sent to you until you open that link, and the link works for three days. If it does not arrive, signing up again is safe — it never creates a second subscription.",
    emailLabel: "Email address",
    required: "(required)",
    emailHelp: "Used only for the newsletter. Never sold, and shared only with the services that run and send it.",
    emailPlaceholder: "you@example.org",
    submitting: "Signing up…",
    submit: "Send me the newsletter",
    learnMore: "What the newsletter is, and what you are agreeing to",
    // The one-line form placed after an article, an event, a download and the craft archive, and the
    // newsletter box on the event registration form.
    inline: {
      line: "The Centre's newsletter, a few times a year: what it has recorded, published and restored.",
      formLabel: "Sign up for the Centre's newsletter",
      submit: "Sign up",
      afterCraftArchive: "What the Centre records next, in its newsletter a few times a year.",
      afterDownload: "When the Centre publishes again, its newsletter says so."
    },
    eventBox: {
      label: "Also send me the Centre's newsletter, a few times a year",
      optional: "Optional, and separate from your registration.",
      lead: "The newsletter:",
      confirmed: "Check your inbox for a link to confirm the newsletter.",
      failed: "Your registration is safe, but the newsletter sign-up did not go through.",
      failedLink: "Sign up on the newsletter page"
    }
  },
  newsletterApi: {
    rateLimited:
      "This form has been used {limit} times from your connection in the last few minutes, so it is paused. Try again in {phrase}. If you have already signed up, the confirmation email is on its way and you do not need to send this again.",
    emailMissing: "Enter the email address the newsletter should go to.",
    emailInvalid:
      "That does not look like an email address. Check for a missing @, a typo in the domain, or whether it is longer than {max} characters.",
    consentField: "Tick the box to say you would like these emails.",
    consentMissing:
      "Nothing has been saved, because the box saying you would like these emails was not ticked. The Centre only sends a newsletter to somebody who has explicitly asked for it.",
    stale:
      "This page has been open since before the newsletter wording was last changed, so what you agreed to and what we would have recorded are not the same thing — and recording the wrong one would be worse than asking again. Reload the page and sign up once more; it takes a moment and nothing has been saved.",
    confirmationPromise:
      "Thank you. If that address can receive mail, a message is on its way to it with a link to confirm — nothing will be sent to you until you open it. If nothing arrives within a few minutes, check the folder your email app files bulk mail in."
  }
};
