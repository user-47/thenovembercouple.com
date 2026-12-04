import { Img, Link, Section, Text } from "@react-email/components";
import type { Block, Inline } from "@/lib/newsletter";
import { Button, H1, Layout, P, colors, serif } from "./Layout";

export function ConfirmEmail({ siteUrl, confirmUrl, kind }: { siteUrl: string; confirmUrl: string; kind: "trip" | "newsletter" }) {
  return (
    <Layout preview="Confirm your email" siteUrl={siteUrl}>
      <H1>One quick click</H1>
      <P>
        {kind === "trip"
          ? "Confirm your email to save your trip and switch on your ticket-release reminders. We'll email you the day before and an hour before each one opens."
          : "Confirm your email and we'll send you our occasional emails: new trip planners, booking dates and places worth the detour."}
      </P>
      <Button href={confirmUrl}>Confirm my email</Button>
      <P>If you didn&rsquo;t ask for this, you can safely ignore this email.</P>
    </Layout>
  );
}

export function TripSavedEmail({
  siteUrl,
  tripUrl,
  destinationName,
  rows,
  unsubscribeUrl,
}: {
  siteUrl: string;
  tripUrl: string;
  destinationName: string;
  rows: { name: string; when: string }[];
  unsubscribeUrl: string;
}) {
  return (
    <Layout preview={`Your ${destinationName} trip is saved`} siteUrl={siteUrl} unsubscribeUrl={unsubscribeUrl}>
      <H1>Your {destinationName} trip is saved</H1>
      <P>Here&rsquo;s your private link. Open it on any device to see and edit your plan.</P>
      <Button href={tripUrl}>Open my trip</Button>
      {rows.length > 0 && (
        <Section>
          <Text style={{ fontFamily: serif, fontSize: 22, margin: "8px 0", color: colors.ink }}>Your booking dates</Text>
          {rows.map((r) => (
            <Text key={r.name} style={{ fontSize: 14, lineHeight: "22px", margin: "6px 0", color: colors.espresso }}>
              <strong>{r.name}</strong>: {r.when}
            </Text>
          ))}
          <P>We&rsquo;ll remind you before each one.</P>
        </Section>
      )}
    </Layout>
  );
}

export function ReminderEmail({
  siteUrl,
  label,
  activityName,
  whenText,
  visitText,
  howTo,
  bookUrl,
  tripUrl,
  unsubscribeUrl,
}: {
  siteUrl: string;
  label: string;
  activityName: string;
  whenText: string;
  visitText: string;
  howTo?: string;
  bookUrl: string;
  tripUrl: string;
  unsubscribeUrl: string;
}) {
  return (
    <Layout preview={`${label}: ${activityName}`} siteUrl={siteUrl} unsubscribeUrl={unsubscribeUrl}>
      <Text style={{ fontSize: 11, letterSpacing: "4px", textTransform: "uppercase", textAlign: "center", color: colors.bronze, margin: "28px 0 0" }}>
        {label}
      </Text>
      <H1>{activityName}</H1>
      <P>
        <strong>{whenText}</strong>
        <br />
        For your visit on {visitText}.
      </P>
      {howTo && <P>{howTo}</P>}
      <Button href={bookUrl}>Go to booking</Button>
      <P>
        Tip: open the page a few minutes early, be signed in, and have your card ready. <a href={tripUrl} style={{ color: colors.espresso }}>See your full trip</a>.
      </P>
    </Layout>
  );
}

export function InquiryNotification(p: {
  siteUrl: string;
  name: string;
  email: string;
  company: string;
  website?: string;
  budget?: string;
  timeline?: string;
  deliverables: string[];
  message: string;
}) {
  const rows: [string, string | undefined][] = [
    ["Name", p.name],
    ["Email", p.email],
    ["Brand", p.company],
    ["Website", p.website],
    ["Budget", p.budget],
    ["Timeline", p.timeline],
    ["Interested in", p.deliverables.join(", ")],
  ];
  return (
    <Layout preview={`New brand inquiry from ${p.company}`} siteUrl={p.siteUrl}>
      <H1>New brand inquiry</H1>
      {rows
        .filter(([, v]) => v)
        .map(([k, v]) => (
          <Text key={k} style={{ fontSize: 14, margin: "4px 0", color: colors.espresso }}>
            <strong>{k}:</strong> {v}
          </Text>
        ))}
      <P>{p.message}</P>
    </Layout>
  );
}

export function InquiryAutoReply({ siteUrl, name }: { siteUrl: string; name: string }) {
  return (
    <Layout preview="Thanks, we've got your note" siteUrl={siteUrl}>
      <H1>Thank you, {name.split(" ")[0]}</H1>
      <P>
        We&rsquo;ve received your note and will be in touch within a few working days. In the meantime, our media kit and recent work
        are on the site.
      </P>
      <Button href={`${siteUrl}/work-with-us`}>View our media kit</Button>
      <P>Olumide &amp; Tosin, The November Couple</P>
    </Layout>
  );
}

function Inlines({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.t === "bold" ? (
          <strong key={i}>{p.v}</strong>
        ) : p.t === "link" ? (
          <Link key={i} href={p.href} style={{ color: colors.bronze, textDecoration: "underline" }}>
            {p.v}
          </Link>
        ) : (
          <span key={i}>{p.v}</span>
        ),
      )}
    </>
  );
}

/** The newsletter, written in the studio. */
export function NewsletterEmail({
  siteUrl,
  subject,
  preheader,
  blocks,
  image,
  imageAlt,
  button,
  unsubscribeUrl,
  mailingAddress,
}: {
  siteUrl: string;
  subject: string;
  preheader: string;
  blocks: Block[];
  image: string | null;
  imageAlt: string;
  button: { label: string; url: string } | null;
  unsubscribeUrl: string;
  mailingAddress: string;
}) {
  return (
    <Layout
      preview={preheader || subject}
      siteUrl={siteUrl}
      unsubscribeUrl={unsubscribeUrl}
      footnote={
        <>
          You&rsquo;re getting this because you subscribed at thenovembercouple.com.
          {mailingAddress && (
            <>
              <br />
              {mailingAddress}
            </>
          )}
        </>
      }
    >
      <H1>{subject}</H1>
      {image && <Img src={`${siteUrl}${image}`} width="488" alt={imageAlt} style={{ width: "100%", height: "auto", margin: "20px 0 8px", borderRadius: 6 }} />}
      {blocks.map((b, i) =>
        b.t === "h" ? (
          <Text key={i} style={{ fontFamily: serif, fontWeight: 600, fontSize: 22, lineHeight: "28px", margin: "28px 0 4px", color: colors.ink }}>
            <Inlines parts={b.v} />
          </Text>
        ) : b.t === "ul" ? (
          <Section key={i} style={{ margin: "12px 0" }}>
            {b.items.map((item, j) => (
              <Text key={j} style={{ fontSize: 15, lineHeight: "24px", color: colors.espresso, margin: "4px 0", paddingLeft: 18, textIndent: -14 }}>
                <span style={{ color: colors.bronze }}>•</span>&nbsp;&nbsp;
                <Inlines parts={item} />
              </Text>
            ))}
          </Section>
        ) : (
          <P key={i}>
            {b.lines.map((line, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <Inlines parts={line} />
              </span>
            ))}
          </P>
        ),
      )}
      {button && <Button href={button.url}>{button.label}</Button>}
    </Layout>
  );
}
