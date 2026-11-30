---
name: preview-surge
description: Publish a rig page as a one-file public preview on surge.sh, check it opens for a stranger, and later take the lane marker off it (ADR 0003). Use when a plan has a "Preview for review" or "Clean up" step and the lane's host is Surge.
---

# preview-surge

Puts one saved rig page on a public HTTPS link that can be uploaded over later, then cleans it.
Host: surge.sh, on the lane human's own Surge account.

## Before you start

- **Ask the human before every upload and every discard.** Say what goes up, where, who can see
  it (anyone with the link) and how to undo it. A yes covers one upload, not the next.
- Signed in? `npx -y surge whoami`. If not, run `npx -y surge login` in a terminal the human can
  type into: email and password are theirs to enter, never yours.
- Pick one domain per plan and keep it: `rig-digest-<random>.surge.sh`. Never put the lane marker
  in the domain or the file name: the link outlives the marker.

## 1. Save the page (a command, not "save as")

Run rig and save the page to a folder **outside the repo** (ADR 0003: no previews in the repo):

```sh
PORT=8799 pnpm start &                                     # marker from .env
mkdir -p ../preview/site
curl -s -o ../preview/site/<page>.html http://localhost:8799/<route>
```

The page is self-contained (ADR 0001): check it has no `<script>` and no external `src`/`href`.

## 2. Upload

The folder holds only that one file. Upload it to the fixed domain:

```sh
npx -y surge ../preview/site <domain>
```

Surge prints three links: Production (`<domain>`), Latest (`latest--<domain>`) and a
**per-upload** link (`<revision>--<domain>`). The per-upload link keeps that exact upload public
even after a later upload replaces Production. Write the revision number down.

## 3. Check it like a stranger

```sh
curl -s -o /dev/null -w '%{http_code} %{content_type}\n' https://<domain>/<page>.html
curl -s https://<domain>/<page>.html | grep -o '<header>.*</header>'
```

Expect `200 text/html` and the banner you saved. Only then send the link.

## 4. Clean up, after the review is in

The preview issue stays open until the reviewer has looked (see plan-to-issues, "Steps that wait
on someone else"). Then, with the human's yes:

```sh
env -u LANE_MARKER PORT=8798 npx tsx src/server.ts &       # no --env-file: marker unset
curl -s -o ../preview/clean/<page>.html http://localhost:8798/<route>   # banner: "no marker set"
npx -y surge ../preview/clean <domain>                     # over the same link
npx -y surge list <domain>                                 # every revision still stored
npx -y surge discard <old-revision>--<domain>              # each marked upload; can't be undone
```

Then check every link: Production, `latest--`, the new revision (200, no marker) and each
discarded revision (404). A link that still shows the marker is a bug (ADR 0003).

## Undo

`npx -y surge teardown <domain>` removes the whole site.
