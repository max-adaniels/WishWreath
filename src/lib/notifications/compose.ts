import type { Entry } from "./plan";

export type Message = { subject: string; text: string; html: string };

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

type Input = {
  recipientName: string;
  entries: Entry[];
  baseUrl: string;
  unsubscribeUrl: string;
};

function line(e: Entry): string {
  return `${e.buyer} bought “${e.itemTitle}” for ${e.forName}`;
}

/** One email for a single purchase, or a digest for several. Never mentions the recipient's own gifts. */
export function composeMessage({
  recipientName,
  entries,
  baseUrl,
  unsubscribeUrl,
}: Input): Message {
  const greeting = `Hi ${recipientName},`;
  const footerText = `You get these emails because of your Wishwreath notification setting.\nStop them: ${unsubscribeUrl}`;
  const footerHtml = `<p style="color:#5f584e;font-size:13px">You get these emails because of your Wishwreath notification setting. <a href="${escapeHtml(unsubscribeUrl)}">Stop them</a>.</p>`;

  if (entries.length === 1) {
    const e = entries[0];
    const link = `${baseUrl}/circles/${e.circleId}`;
    return {
      subject: `“${e.itemTitle}” has been bought for ${e.forName}`,
      text: `${greeting}\n\n${line(e)} in ${e.circleName}, so you can cross it off.\n\nOpen the Circle: ${link}\n\n${footerText}\n`,
      html: `<p>${escapeHtml(greeting)}</p><p>${escapeHtml(line(e))} in ${escapeHtml(e.circleName)}, so you can cross it off.</p><p><a href="${escapeHtml(link)}">Open the Circle</a></p>${footerHtml}`,
    };
  }

  const circles = new Map<
    string,
    { name: string; id: string; lines: string[] }
  >();
  for (const e of entries) {
    const c = circles.get(e.circleId) ?? {
      name: e.circleName,
      id: e.circleId,
      lines: [],
    };
    c.lines.push(line(e));
    circles.set(e.circleId, c);
  }

  const textBody = [...circles.values()]
    .map(
      (c) =>
        `${c.name}\n${c.lines.map((l) => `  • ${l}`).join("\n")}\n  ${baseUrl}/circles/${c.id}`,
    )
    .join("\n\n");
  const htmlBody = [...circles.values()]
    .map(
      (c) =>
        `<h3 style="margin:16px 0 4px">${escapeHtml(c.name)}</h3><ul>${c.lines
          .map((l) => `<li>${escapeHtml(l)}</li>`)
          .join(
            "",
          )}</ul><p><a href="${escapeHtml(`${baseUrl}/circles/${c.id}`)}">Open the Circle</a></p>`,
    )
    .join("");

  return {
    subject: `${entries.length} gifts have been bought in your Circles`,
    text: `${greeting}\n\nHere is what has been bought, so you can cross it off:\n\n${textBody}\n\n${footerText}\n`,
    html: `<p>${escapeHtml(greeting)}</p><p>Here is what has been bought, so you can cross it off:</p>${htmlBody}${footerHtml}`,
  };
}
