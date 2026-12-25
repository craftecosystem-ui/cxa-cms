/**
 * The contact page, its enquiry form, its map block and the public contact API's answers.
 *
 * `form` and `map` are the default `strings` of the two client blocks, so they import this file and
 * nothing else. `api` is read by app/api/public/contact/route.ts in the locale the form posts; its
 * English wording is the route's own, and an English request still answers through `parseJson`.
 * `map.controls` is maplibre's own interface wording, the same in English as the library's default.
 */
export const en = {
  meta: {
    title: "Contact",
    description: "Where the Centre is, who to write to about what, and a form that reaches the right inbox."
  },
  hero: {
    eyebrow: "Contact",
    title: "Get in touch",
    breadcrumb: "Contact"
  },
  page: {
    title: "Write to the Centre.",
    deck: "Replies usually come by email within three working days."
  },
  enquiry: {
    heading: "Send an enquiry",
    body:
      "Anything the list below does not cover. Messages reach the general enquiries inbox and are " +
      "usually answered by email within three working days."
  },
  location: {
    mapAlt: "Map of India marking {place}",
    heading: "Where to find us",
    body: "The Centre's postal address, and the pin it corresponds to."
  },
  noForm: {
    title: "Write to the Centre",
    description: "Write to the address or the inbox below that fits your question."
  },
  inboxes: {
    title: "Who to write to",
    description:
      "Each inbox is read by the people it names. Sending an enquiry to the right one is the fastest way to an answer.",
    generalTitle: "General enquiries",
    generalNote: "Anything without an inbox of its own.",
    noAddress:
      "No address has been published for this department yet. Use the general enquiries inbox and ask for it by name.",
    empty:
      "No email address, telephone number or department contact has been published yet. The postal address below is the only route through at the moment."
  },
  elsewhere: {
    title: "Elsewhere",
    description: "The Centre's own accounts. Anything published there is published here first.",
    opensInNewTab: "(opens in a new tab)"
  },
  form: {
    required: "(required)",
    optional: "(optional)",
    emailPlaceholder: "you@example.org",
    messagePlaceholder: "Say what you need, and roughly when.",
    fallbackTitle: "Get in touch",
    sentTitle: "Your message has been sent",
    sentBody:
      "Thank you. Your message has reached the Centre and someone will reply by email, usually within three working days.",
    sentInbox: "It has gone to the {inbox} inbox. Nothing else is needed from you.",
    inboxes: {
      general: "general enquiries",
      admissions: "admissions",
      collaboration: "collaboration",
      media: "press and media"
    },
    name: "Your name",
    email: "Email address",
    emailHelp: "Where the reply will go.",
    organisation: "Organisation",
    phone: "Telephone",
    phoneHelp: "Only if you would rather be telephoned than emailed.",
    subject: "Subject",
    message: "Message",
    messageHelp: "Say what you need and roughly when you need it.",
    honeypot: "Leave this field empty",
    sending: "Sending…",
    submit: "Send message",
    privacy: "Your details are used to answer this enquiry and nothing else.",
    detailsTitle: "Contact details",
    errors: {
      nameRequired: "Tell us who you are.",
      emailRequired: "We need an email address to reply to.",
      emailShape: "Enter a complete email address, such as name@example.ac.in.",
      messageRequired: "Write your message before sending it.",
      messageTooLong: "Keep the message to {max} characters or fewer."
    }
  },
  map: {
    failed: "The map could not be loaded. The address and links below still work.",
    attribution: "Map data",
    pointFallback: "This location",
    headingFallback: "Find us",
    canvasLabel: "Map showing {place}",
    canvasLabelFallback: "Map showing this location",
    noAddress: "No address is listed.",
    noPosition: "No map position has been set for this address yet.",
    directions: "Get directions",
    openStreetMap: "Open in OpenStreetMap",
    opensInNewTab: "(opens in a new tab)",
    controls: {
      title: "Map",
      zoomIn: "Zoom in",
      zoomOut: "Zoom out",
      gestureWindows: "Use Ctrl + scroll to zoom the map",
      gestureMac: "Use ⌘ + scroll to zoom the map",
      gestureMobile: "Use two fingers to move the map"
    }
  },
  api: {
    tooLong: "Keep this to {max} characters or fewer.",
    nameRequired: "Enter your name so we know who is writing.",
    nameTooLong: "Keep the name to 120 characters or fewer.",
    emailRequired: "Enter your email address — it is the only way we can reply.",
    emailInvalid: "That does not look like an email address. Check for a missing @ or a typo in the domain.",
    messageTooShort:
      "Tell us a little more — a sentence or two is enough to route your message to the right person.",
    messageTooLong: "Keep the message to 5,000 characters or fewer. Attach detail by email once we reply.",
    moreProblems: {
      one: "(and {count} other problem)",
      other: "(and {count} other problems)"
    },
    rateLimited:
      "This form has been submitted {limit} times from your connection in the last few minutes, so it is " +
      "paused. Try again in {wait} — nothing you have already sent has been lost.",
    formOff:
      "The contact form is switched off on this site at the moment. The contact page lists the " +
      "Centre's postal address, email address and telephone number, all of which still reach us.",
    received:
      "Thank you — your message has reached the Centre. Somebody will read it and reply to the address you gave."
  }
};
