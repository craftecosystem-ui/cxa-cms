/**
 * What a subscriber is sent and shown about their own subscription: the four transactional messages
 * (lib/newsletter/delivery.ts), the confirm and unsubscribe pages their links land on, and the answers
 * of the confirm and unsubscribe routes. A message is written in the language stored on the subscriber's
 * row; newsletter issues are written in English and stay English.
 *
 * `{site}` is the site's name, which stays in English in every language; `{link}` is the one link a
 * message carries and must appear in every translation of a body that has it. `notices` mirror the
 * confirm and unsubscribe notices in lib/newsletter/states.ts, which stay the English source: a page
 * lays these over that notice only in Hindi and Bengali.
 */
export const en = {
  mail: {
    confirmation: {
      subject: "Confirm your newsletter subscription — {site}",
      body:
        "Somebody — we hope you — asked for the {site} newsletter to be sent to this address.\n\n" +
        "Open this link to confirm it. Nothing will be sent to you until you do:\n\n" +
        "{link}\n\n" +
        "The link works for {hours} hours. After that it stops working and you can simply " +
        "sign up again.\n\n" +
        "If this was not you, do nothing at all. Without that click no newsletter is ever sent to this " +
        "address, and the incomplete record is removed in due course. You do not need to reply."
    },
    alreadySubscribed: {
      subject: "You are already subscribed — {site}",
      body:
        "Somebody just signed this address up for the {site} newsletter, but it is already " +
        "subscribed — so nothing has changed and you will not receive it twice.\n\n" +
        "If you would rather stop receiving it, this link does that immediately and needs no account:\n\n" +
        "{link}\n\n" +
        "If it was not you who signed up, there is nothing to do: no new subscription was created."
    },
    welcome: {
      subject: "Your subscription is confirmed — {site}",
      body:
        "Your subscription to the {site} newsletter is confirmed. This address will receive it " +
        "from the next issue onwards, and nothing else — it is not used for anything else and it is not " +
        "passed to anybody.\n\n" +
        "Every message, including this one, carries a link that stops them:\n\n" +
        "{link}\n\n" +
        "Keep it: it works without signing in to anything, and it does not expire."
    },
    unsubscribeReceipt: {
      subject: "You have been unsubscribed — {site}",
      body:
        "This address has been removed from the {site} newsletter. This is the last message you " +
        "will receive from it.\n\n" +
        "We keep a record that you asked to stop, and nothing else, so that a later import or a form " +
        "filled in by somebody else cannot quietly put you back on the list. If you ever want the " +
        "newsletter again, sign up at {signup}."
    }
  },
  confirmApi: {
    rateLimited:
      "This link has been used {limit} times from your connection in the " +
      "last few minutes, so it is paused. Try again in {phrase} — your subscription is unaffected.",
    badLink:
      "That confirmation link could not be read. Mail programmes sometimes break a long link across two " +
      "lines, so copying the whole address from the message and pasting it into your browser often fixes it. " +
      "If it still will not work, sign up again and a fresh link will be sent — nothing has been lost.",
    expired:
      "That confirmation link has expired, so nothing has been changed. Sign up again and a fresh " +
      "link will be sent — it takes a moment, and links are given a short life on purpose so that " +
      "one sitting in an old forwarded message cannot be used to subscribe somebody else.",
    notFound:
      "There is no sign-up waiting for that address, so there was nothing to confirm. If you would " +
      "like the newsletter, sign up again and a fresh confirmation link will be sent.",
    superseded:
      "That confirmation link is no longer the current one — a newer one has been sent, or this " +
      "address has since been unsubscribed. Nothing has been changed. Open the most recent " +
      "confirmation email, or sign up again to be sent a fresh link.",
    expiredRow:
      "That confirmation link has expired, so nothing has been changed. Sign up again and a fresh " +
      "link will be sent.",
    raced:
      "That confirmation could not be completed because the sign-up changed while it was being " +
      "processed. Nothing has been half-done. Sign up again and a fresh link will be sent.",
    confirmed:
      "Your subscription is confirmed. This address will receive the newsletter from the next issue onwards, " +
      "and every message carries a link that stops them again in one click.",
    alreadyConfirmed:
      "That address is already confirmed, so there was nothing left to do — you are subscribed and no second " +
      "subscription has been created. This is what you should see if you open the confirmation link twice."
  },
  unsubscribeApi: {
    rateLimited:
      "This has been used {limit} times from your connection in the " +
      "last few minutes, so it is paused for {phrase}. If you have already unsubscribed, it worked — " +
      "nothing more will be sent to that address.",
    badLink:
      "That unsubscribe link could not be read — mail programmes sometimes break a long link across " +
      "two lines. Copying the whole address out of the message and pasting it into your browser " +
      "usually fixes it. Failing that, the link at the foot of any newer message will also work, or " +
      "write to the Centre using the contact page and your address will be removed by hand.",
    unsubscribed:
      "That address has been removed from the newsletter. Nothing further will be sent to it. The Centre " +
      "keeps a note that you asked to stop — and nothing else — so that a later import cannot put you back " +
      "on the list by accident.",
    notOnList:
      "That address is not on the newsletter list, so there was nothing to remove — you will not be sent it. " +
      "If messages do keep arriving, they are not coming from this newsletter; forward one to the Centre " +
      "using the contact page and somebody will find out what is sending them."
  },
  confirmPage: {
    meta: {
      title: "Confirm your newsletter subscription",
      description:
        "Confirm that you would like the Centre's newsletter sent to your address. Nothing is sent until you do."
    },
    hero: {
      eyebrow: "The newsletter",
      title: "Confirm your subscription",
      description:
        "One more step, and it exists so that nobody can be signed up by somebody else. Confirming tells the Centre that the person who reads this mailbox is the person who asked."
    },
    breadcrumb: "Confirm",
    noToken: {
      heading: "This page needs the link from your email",
      body:
        "Confirming a subscription needs the one-time link that was sent to the address you signed up " +
        "with — it is what proves the request came from whoever reads that mailbox, so there is nothing " +
        "to confirm here without it. Open the message titled “Confirm your newsletter " +
        "subscription” and use the link inside it.",
      againBefore: "If no message arrived, or it is too old to work,",
      againLink: "sign up again",
      againAfter: "and a fresh link will be sent."
    },
    form: {
      heading: "Confirm this subscription",
      addressBefore: "The Centre will send its newsletter to",
      addressFallback: "the address this link was sent to",
      addressAfter:
        "once you confirm below. Nothing has been sent to that address so far except the message you are " +
        "reading this from, and nothing will be until you press the button.",
      submit: "Yes, send me the newsletter",
      notYou:
        "If you did not ask for this, close this page and do nothing. Without that button no newsletter is " +
        "ever sent to that address, and the incomplete record is removed in due course."
    },
    nextSteps: {
      heading: "What now",
      againBefore: "If you need a fresh confirmation link, or you would like to change the address,",
      againLink: "sign up again",
      againAfter:
        "— it never creates a second subscription. If you would rather not receive the newsletter at all, " +
        "doing nothing is enough: an unconfirmed sign-up is never sent anything else.",
      contactBefore: "If something here is not behaving as this page describes,",
      contactLink: "write to the Centre",
      contactAfter: "and somebody will sort it out by hand."
    },
    notices: {
      confirmed: {
        title: "Your subscription is confirmed",
        body:
          "This address will receive the newsletter from the next issue onwards, and nothing else. Every " +
          "message carries a link that stops them again in one click, without signing in to anything — that " +
          "link does not expire, so it is worth keeping."
      },
      "already-confirmed": {
        title: "That address is already confirmed",
        body:
          "There was nothing left to do, and no second subscription has been created. This is what you " +
          "should see if you open the confirmation link twice, so nothing has gone wrong."
      },
      expired: {
        title: "That confirmation link has expired",
        body:
          "Nothing has been changed. Confirmation links are given a short life on purpose, so that one " +
          "sitting in a forwarded message cannot be used to subscribe somebody else. Sign up again and a " +
          "fresh link will be sent."
      },
      "bad-link": {
        title: "That confirmation link could not be used",
        body:
          "Nothing has been changed. Mail programmes sometimes break a long link across two lines, so " +
          "copying the whole address out of the message and pasting it into your browser often fixes it. It " +
          "will also have stopped working if a newer confirmation email has since been sent, or if this " +
          "address has been unsubscribed. Signing up again sends a fresh link."
      },
      "not-found": {
        title: "There is no sign-up waiting for that address",
        body:
          "So there was nothing to confirm, and nothing has been changed. If you would like the newsletter, " +
          "signing up again will send a fresh confirmation link."
      },
      busy: {
        title: "This link is paused for a few minutes",
        body:
          "It has been used several times from your connection in the last few minutes. Your subscription is " +
          "unaffected — wait a moment and open the link again."
      }
    }
  },
  unsubscribePage: {
    meta: {
      title: "Unsubscribe from the newsletter",
      description: "Stop the Centre's newsletter being sent to your address. One click, no account needed."
    },
    hero: {
      eyebrow: "The newsletter",
      title: "Unsubscribe",
      description:
        "Stopping the newsletter takes one click and needs no account. Nobody will ask you why, and nothing else about you is kept."
    },
    breadcrumb: "Unsubscribe",
    noToken: {
      heading: "This page needs the link from a message",
      body:
        "Every newsletter the Centre sends carries a link at the foot of it that stops them. That link is " +
        "what identifies the address to remove — it means nobody has to sign in, and it also means nobody " +
        "else can unsubscribe you. Open any message from the newsletter and use the link inside it.",
      contactBefore: "If you no longer have a copy,",
      contactLink: "write to the Centre",
      contactAfter:
        "with the address you would like removed and somebody will remove it by hand. You will not be " +
        "asked to explain why."
    },
    form: {
      heading: "Stop the newsletter",
      addressBefore: "Press the button and",
      addressFallback: "the address this link was sent to",
      addressAfter: "will be removed from the newsletter immediately. Nothing further will be sent to it.",
      submit: "Unsubscribe this address",
      kept:
        "What is kept afterwards is a note that this address asked to stop, and nothing else. It is kept on " +
        "purpose: without it, a later import or a form filled in by somebody else could quietly put you back " +
        "on the list."
    },
    otherWays: {
      heading: "Other ways to stop it",
      newer:
        "The link at the foot of any newer message from the newsletter does the same job. Those links do not " +
        "expire, so the newest copy you have will work.",
      contactLink: "Write to the Centre",
      contactAfter:
        "with the address you want removed. Somebody will remove it by hand, and you will not be asked to " +
        "explain why.",
      junk:
        "Marking a message as junk in your own mail programme stops it reaching you, but the Centre never " +
        "finds out — so the address stays on the list. One of the two above is better for both sides."
    },
    notices: {
      unsubscribed: {
        title: "That address has been removed",
        body:
          "Nothing further will be sent to it. The Centre keeps a note that you asked to stop — and nothing " +
          "else — so that a later import cannot put you back on the list by accident. If you ever want the " +
          "newsletter again, you are welcome to sign up."
      },
      "not-found": {
        title: "That address is not on the newsletter list",
        body:
          "There was nothing to remove, and you will not be sent it. If messages do keep arriving, they are " +
          "not coming from this newsletter — forward one to the Centre using the contact page and somebody " +
          "will find out what is sending them."
      },
      "bad-link": {
        title: "That unsubscribe link could not be read",
        body:
          "Nothing has been changed, and you have NOT been unsubscribed. Mail programmes sometimes break a " +
          "long link across two lines, so copying the whole address out of the message and pasting it into " +
          "your browser usually fixes it. The link at the foot of any newer message will also work — or " +
          "write to the Centre using the contact page and your address will be removed by hand."
      },
      busy: {
        title: "This is paused for a few minutes",
        body:
          "It has been used several times from your connection in the last few minutes. If you have already " +
          "unsubscribed, it worked — nothing more will be sent to that address."
      }
    }
  }
};
