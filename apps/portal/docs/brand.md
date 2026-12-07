# CASWJ Portal brand reference

Source: Section 19 of docs/portal-handoff.md, built from the CASWJ Brand Guidelines (PDF labeled v1.0, file named v1.1 DRAFT), CASWJ Print, and the wjarts.org Redesign Mockups (October 27, 2026). Machine-readable values live in docs/tokens.css and get copied into the app.

## Colors

| Token | Hex | Use |
| --- | --- | --- |
| navy | #001836 | Primary text, headings, sidebar, primary buttons (17.7:1 on white) |
| paper | #FFFFFF | Page background; text on navy |
| muted | #4A5A70 | Secondary text, captions, unselected chip borders (7.0:1 on white) |
| ink-soft | #2B3B52 | Supporting text on panel backgrounds |
| mist | #EDF1F6 | Shaded info areas; open menu button background |
| panel | #F4F6F9 | Card backgrounds |
| rule | #D6DDE7 | Dividers, card borders, icon button borders |
| teal-deep | #0E6E73 | Underlined links in body text (6.0:1 on white) |
| gold | #D4AC59 | Accents; text only on navy |
| pink | #FF5E9F | Accents and hover highlights; never text on white |
| teal | #4EBFAE | Accents and hover highlights; never text on white |
| orange, lime | #FF9A4D, #C6E05A | Gradient stops only |

Balance: about 55% white, 25% navy, 10% gold, 5% pink, 5% teal.

## Type

- Headings, labels, buttons: Helvetica Neue, fallback Arial Bold, Arimo on the web. Tracking about -2%, leading 110%.
- Body: Avenir Next, fallback Source Sans 3 or Nunito Sans. Leading 145 to 160%.
- ALL CAPS only for short labels, +12% letter spacing.
- Headlines are navy on light, white on navy. Never pink, teal, or gold.
- Open: web font licenses for Avenir Next and Helvetica Neue are unverified. Until confirmed, use Arimo and Nunito Sans (Nunito Sans matches the redesign mockups; replaced Source Sans 3 on 2026-11-04).

## Portal layout (from the wjarts.org redesign mockups: Portal home, Finance, Forms)

- 6px gradient band across the top of every signed-in page; public pages keep it above the footer.
- Navy sidebar (logo, portal name, links, then "Signed in as", Sign out, and Back to wjarts.org at the bottom).
- Content on the panel background (#F4F6F9) in white cards: 1px rule border, 12px corners, 24px padding.
- Breadcrumb above the page title, 14px muted: Portal / People / name.
- Page title 40px, section titles 20px. Links deep teal, navy on hover.
- Tables: uppercase muted 13px headings over a 2px navy rule, 1px rule between rows.
- Body font fallback Nunito Sans (as in the mockups) until Avenir Next is licensed.
- Kept from the portal's own styles instead of the mockup: buttons (CASWJ button styles below), status labels, messages, and the phone top bar.

## Buttons

| Button | Look | Size |
| --- | --- | --- |
| Primary | Navy fill, white text, 3px gold (#D4AC59) bottom edge. The one main action on a screen | 44px tall, 6px corners, 0 32px padding |
| Secondary (outline) | White fill, 2px navy border, navy text. Supporting and lower-priority actions | 44px tall, 6px corners, 0 30px padding |
| Gold | Gold fill, navy text (never white). Used on navy backgrounds, where a navy button disappears | Same as primary |
| Large call to action | Primary or secondary, 16px text | 48 to 52px tall, 12px corners |
| Filter chip | Pill. Selected: navy fill, white text. Unselected: white, 1px muted border, semibold | 44px tall |
| Menu button | No background; mist when open | 44px tall, 8px corners |
| Icon button | White, 1px rule border, accessible text label | 44 by 44px |

Hover (approved 2026-11-04, mouse only): primary turns a lighter navy (#2B3B52) with a soft shadow, gold edge kept; outline fills light blue-grey (mist); gold turns a lighter gold (#E2C17C). Text contrast stays above 10:1. Press: "sink, then spring", 95% in 80ms and back in 300ms (docs/ui-ux-principles.md, M1). No motion for people who turn it off in their device settings.

Button text: Helvetica Neue (fallback Arimo), bold, 16px, 0.5px letter spacing. Every clickable element is at least 44px tall. Source: the CASWJ Mailchimp button styles (Dillon, 2026-11-04). The pink and teal accent pills from that sheet are for seasonal emails only, not the portal.

## Sidebar

Navy sidebar, 280 to 300px wide. White semibold links, 44px tall, 10px corners. Current page: 12% white overlay, bold, `aria-current="page"`. Header shows the white wordmark; when collapsed, the flame badge replaces it. Never both.

## Logo

- Files: caswj_text_[color]_transparent[_tight].svg and caswj_flame_badge_1000.png. Official files only. Never retype, recolor, stretch, rotate, or add effects.
- Standard wordmark unless pixel alignment requires tight. Clear space 1x cap height.
- Minimums: wordmark 120px wide, badge 24px.
- Favicon: flame badge at 16, 32, 48px plus Apple touch icon.
- Copied 2026-11-05 (Task 10): public/brand holds caswj_text_white_transparent.svg (sidebar on navy), caswj_text_blue_transparent.svg (navy #001836, public header on white), and caswj_flame_badge_100.png and _500.png (favicon and Apple touch icon, also as app/icon.png and app/apple-icon.png), byte for byte from the CASWJ Marketing Resources drive. Shown at 160 px wide through components/Wordmark.tsx. Still open: exact 16, 32, 48 px favicon files.

## Gradient band

Thin, used sparingly. See `--caswj-gradient-band` in docs/tokens.css.

## Voice

Warm, plainspoken, specific. "Cultural Arts Society of West Jordan" on first reference, CASWJ after. "You" for the reader, "we" for the organization. No em dashes, no decorative exclamation points.

## Footer

Privacy Policy and Terms of Use links (text not yet supplied). Address: 7879 S 1530 W, Suite 600, West Jordan, UT 84088.

## Not yet defined (propose before wide use)

Hover, focus, disabled, error, and success states; form fields; tables; dark theme. Any state that carries meaning must differ in lightness, not color alone, and keep text at 4.5:1.

## Annual report and monthly check-in screens (approved 2026-11-10)

The approved design is docs/annual-report-design-proposal.html (revision 7). Use it for the annual report, the monthly check-in, and board scoring. Score ranges: pink 0 to 4, gold 5 to 7, teal 8 to 10. Pink and teal stay accents on white and may be text only on navy. Icons: Lucide (open source).
