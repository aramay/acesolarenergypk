# Changelog

Work by Umer Masood Studio for Ace Solar Energy.

## Version 1.4 (14 Dec 2026): Ace's Privacy policy, search set-up, Page not found page, dashboard alerts
Pages
- Privacy policy replaced with Ace's own policy in full, with a contents list (Net Billing wording throughout).
- Warranty, terms and conditions expanded to nine sections: estimates, packages and equipment, site surveys, Net Billing approvals, warranties, website content, links, changes and contact.
- New "Page not found" page with links to the home page, the survey, the Net Billing guide and Contact.
- Contact page wording tightened.
Search and sharing
- Every page has its own title and description, a canonical address on acesolarenergypk.com and a preview for WhatsApp and Facebook shares.
- Business details for Google (address, phone, hours, profiles), breadcrumbs and the Net Billing questions are added as structured data.
- Sitemap added. The site stays hidden from search engines until go-live.
Website
- Phone menu: Solar Packages opens as a dropdown on every page; the menu opens flush under the header and the bottom action bar steps aside while it is open.
- Slider dots now match the places each row can actually stop.
- Survey form: city search checked end to end; the error message now says city.
Dashboard
- New enquiries appear on their own (checked every 30 seconds) with a short message, an alert sound that can be muted, and a count in the browser tab title.
- "Save a copy" button in Quick actions downloads the website content as one file.
- Enquiry cards say City instead of Area.
Behind the scenes
- The enquiries endpoint can now return the current list, which the dashboard uses to refresh.

## Version 1.3 (12 Dec 2026): Contact and office pages, Net Billing guide, package definition buttons
Pages
- Contact page: call, WhatsApp, email, opening hours, office map with directions and a link to the free site survey.
- Naval Anchorage office page: address, map, phones, hours, call, WhatsApp and directions, and what the office does.
- Net Billing guide: what Net Billing is, a Daytime and Evening energy diagram, how it works in five steps, the benefits, the four stages of getting connected, who can apply and common questions. Light and dark mode, readable on phones.
- Privacy policy rewritten for website and WhatsApp enquiries, Google Sheet storage, sharing, safety, cookies and your choices.
- Warranty, terms and conditions retitled and laid out with a contents list.
Website
- Packages pop-up: one (i) definition button for each package type (On-Grid, Hybrid, Off-Grid, Captive), beside the package title. The definition stays open after a tap or click and closes on a tap elsewhere, Esc or a change of tab. It floats over the content so the package details never move.
- Wording now says Pakistan wherever it describes where Ace works, instead of naming two cities.
- Footer and mobile menu link the new pages.
Dashboard
- The package definition is edited once per package type ("What this package type is"); the lithium suites no longer carry their own text.

## Version 1.2 (11 Dec 2026): Editable brands, photos and projects in the dashboard, scroll-linked hero card
Dashboard
- Brands: add a brand with an uploaded logo, rename, replace the logo, reorder and remove. New "Brands" permission for staff accounts.
- Photo upload: real file upload (resized to web size and stored with the site) for project photos, brand logos and the Solar Solutions and Off-Grid pictures. New "Photos" screen and "Site photos" permission.
- Projects screen redesigned: each project shows as a card like the website, with Edit and Delete. Edit opens one panel with name, category, system size, location, description and photo; Save publishes, Delete asks first.
Website
- Hero card: values now follow the scroll and the film. Solar output rises through the morning, peaks at midday and falls to zero at dusk; home use rises in the evening; the battery charges by day and powers the home at night; the bill reduction tracks the sun. Chart labels updated to match (7:00 AM, peak at midday 12.6 kW, 5:15 PM).
- Brands strip, Solar Solutions cards and the Off-Grid pop-up read their pictures from the dashboard.
- Footer now reads "Website by Umer Masood Studio." with a link to umermasood.com.
- Private-preview watermark removed.
Behind the scenes
- New upload and image-serving endpoints; the dashboard now saves brands and photos with the same checks as the other content.
- Stylesheet and script versions are stamped from file content so visitors never load stale files.
- Line-ending settings added so history shows only real changes.

## Version 1.1.1 (10 Dec 2026): Fixes and slider controls
- Fixed projects, packages and testimonials showing blank after an update: the page now loads fresh script and style files.
- Slider arrows are centred with dots between them (a dot per slide, tap to jump) and a clear gap so two controls are not touched at once.
- Fixed the previous-arrow icon showing as text.
- Fixed the gap between the header and the mobile menu.

## Version 1.1 (10 Dec 2026): Revision 1 changes from the first meeting
- Menu: Solar Packages is a drop-down with the four packages; Solar Solutions is a plain link. Mobile menu matches.
- "Compare all systems" is now "Open all packages"; the four solution cards open the packages pop-up from a click anywhere on the card.
- Every package has an (i) button with a plain-English description, editable in the dashboard.
- Hero card shows a 15 kW Hybrid system.
- Projects, solution cards and reviews are sliders with arrows, autoplay and looping. Projects can be filtered by All, Industrial, Commercial and Residential (category set per project in the dashboard).
- The backup-power film is now a normal section that plays by itself.
- Numbers block removed; "Why Ace Solar" moved under the credentials row.
- Reviews heading reads "Customer testimonials"; the "Verified client" badge is removed.
- Calculator shows recommended battery size (kWh) and plant size (kWpv).
- Survey form: province buttons and a searchable list of 191 cities across Pakistan.
