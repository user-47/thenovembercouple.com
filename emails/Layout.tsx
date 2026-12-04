import { Body, Container, Head, Hr, Html, Img, Link, Preview, Section, Text } from "@react-email/components";
import { fonts, palette } from "@/lib/design/tokens";
import type { ReactNode } from "react";

export const colors = { linen: palette.ivory, paper: palette.paper, ink: palette.espresso, espresso: palette.espresso, bronze: palette.bronze, stone: palette.stone, rule: palette.rule };
export const serif = `'${fonts.display.name}', 'Helvetica Neue', Arial, sans-serif`;
export const sans = `'${fonts.body.name}', 'Helvetica Neue', Arial, sans-serif`;

export function Layout({
  preview,
  siteUrl,
  children,
  unsubscribeUrl,
  footnote,
}: {
  preview: string;
  siteUrl: string;
  children: ReactNode;
  unsubscribeUrl?: string;
  /** Extra footer lines, e.g. why they're getting it and our mailing address. */
  footnote?: ReactNode;
}) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.linen, margin: 0, padding: "32px 0", fontFamily: sans, color: colors.ink }}>
        <Container style={{ maxWidth: 560, backgroundColor: colors.paper, padding: "40px 36px" }}>
          <Section style={{ textAlign: "center" }}>
            <Img src={`${siteUrl}/brand/tnc-emblem.png`} width="84" height="84" alt="The November Couple" style={{ margin: "0 auto" }} />
          </Section>
          {children}
          <Hr style={{ borderColor: colors.rule, margin: "36px 0 20px" }} />
          <Text style={{ fontSize: 11, color: colors.stone, textAlign: "center", lineHeight: "18px", margin: 0 }}>
            The November Couple · <Link href={siteUrl} style={{ color: colors.stone }}>thenovembercouple.com</Link>
            {unsubscribeUrl && (
              <>
                {" · "}
                <Link href={unsubscribeUrl} style={{ color: colors.stone }}>Unsubscribe</Link>
              </>
            )}
          </Text>
          {footnote && <Text style={{ fontSize: 11, color: colors.stone, textAlign: "center", lineHeight: "18px", margin: "8px 0 0" }}>{footnote}</Text>}
        </Container>
      </Body>
    </Html>
  );
}

export function H1({ children }: { children: ReactNode }) {
  return <Text style={{ fontFamily: serif, fontWeight: 600, letterSpacing: "-0.5px", fontSize: 30, lineHeight: "36px", textAlign: "center", margin: "28px 0 8px", color: colors.ink }}>{children}</Text>;
}

export function P({ children }: { children: ReactNode }) {
  return <Text style={{ fontSize: 15, lineHeight: "24px", color: colors.espresso, margin: "12px 0" }}>{children}</Text>;
}

export function Button({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section style={{ textAlign: "center", margin: "28px 0" }}>
      <Link
        href={href}
        style={{ backgroundColor: colors.ink, color: colors.paper, padding: "14px 28px", fontSize: 12, letterSpacing: "3px", textTransform: "uppercase", textDecoration: "none", display: "inline-block" }}
      >
        {children}
      </Link>
    </Section>
  );
}
