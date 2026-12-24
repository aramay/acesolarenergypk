# Changelog

Work by Umer Masood Studio for Ace Solar Energy.

## Version 1.10 (25 Dec 2026): Security check on the survey form
- A visible Cloudflare Turnstile check on the survey form; the website refuses enquiries that have not passed it.
- The form waits a little longer for the check to finish before sending.
- Sitemap date updated.

## Version 1.9.1 (24 Dec 2026): Repository matches the live website
- Pages are the live versions: open to search engines, with sitemap, robots file and redirects from the old website addresses.
- Removed the copy protection used before launch and an unused image preparation script.
- Cloudflare configuration, Google Sheet script and README brought up to date.

## Version 1.9 (24 Dec 2026): Owner password change and recovery, simpler Google Sheet connection
Dashboard
- The owner account can change its password on the Team screen; other signed-in owner devices are signed out.
- "Forgot password?" on the sign-in screen: a one-time recovery code, shown when the password is set, resets a forgotten password without email.
- Google Sheets: the sheet's owner connects it once from their own Google account, using a script copied from the Sheets screen and the Web app link pasted back. No Google Cloud setup is needed; this replaces the service-account box.
- "Check connection" confirms the script can open the sheet without writing a row.

## Version 1.8 (23 Dec 2026): Enquiry sources, calculator sizing, Islamabad areas, tighter layout, new office address
Website
- Office address updated everywhere to 5th Floor, Anchor Arcade, Plaza No. 43, Street No. 10, Block C-Ext, Naval Anchorage, Islamabad (home, contact, Naval Anchorage, privacy and terms pages, and the search listing data).
- Calculator: systems are now sized the way Ace's engineers size them. About 80% of the panels' rating must cover the daytime load and charge the battery at the night-time load's rate, rounded up to a whole kW; the monthly bill still sets the minimum. Example: 4 kW day and 2 kW night give an 8 kW system, 13 panels of 645 W.
- Opening section example card: a time line under the solar curve with hour labels; the chosen time moves along it with the dot, and it can be dragged too. Sunrise and sunset markers above the curve. Winter hours now 7 AM to 5 PM.
- Tighter layout: the space between sections is roughly halved on every page, and section headings sit closer to their content.
- Credentials strip: each logo sits beside its title with the description underneath; the NEPRA / DISCO Compliant card now shows the NEPRA emblem; all four logos are trimmed to fill their tiles alike.
- Why Ace Solar cards: the icon sits beside the title (and the "Net Metering pioneers" subtitle), with the description underneath, so the cards are shorter.
- Survey form City: Islamabad is back as the first choice, and Islamabad's sectors and areas (for example G-11, Blue Area, Bani Gala, DHA Phase 2, Naval Anchorage) can be searched and picked.
Dashboard and enquiries
- Every enquiry shows where it came from: "Website", or "Website · via Facebook" (or another platform) when the visitor arrived from a link there.
- The team can add enquiries by hand (phone call, walk-in, referral or other) from the dashboard; name, phone and source are required.
- Coloured source badges and a "Came from" filter in the dashboard; the Google Sheet gets a Source column and an "Added by" column, with website enquiries shown as light-blue rows.
- Google Sheets: Ace can connect a sheet through its own Google service account (uploaded by an admin in the dashboard, stored encrypted, with a step-by-step guide on the Sheets screen). The current sheet keeps its existing connection.

## Version 1.7 (22 Dec 2026): Solutions in one row with BESS, two-tab calculator, hero card, design polish
Website
- Solar Solutions: all five packages now sit in one row on one screen (no slider); three plus two on tablets and stacked on phones. Card text is shorter and the buttons are clearer.
- New package: BESS Energy Storage for factories, hospitals and cold storages, sized per site. It appears in the Solar Packages menu, the mobile menu, the footer on every page, the packages window and the survey form.
- Why Ace Solar cards: "In solar business since 2008" with "Net Metering pioneers" as a red subtitle; turnkey project execution text; after-sales text now reads "Field teams ready to help customers when their system needs it."; "Top tier hardware only".
- Opening section example card: visitors type a system size and choose a system type; the first box shows the average output; Summer and Winter selectors; the timeline follows the season.
- Calculator: two tabs, "Use my own figures" and "Start from a typical home"; 645 W Tier-1 panels; payback wording; "Lock in this size" fills the survey form with the calculated system.
- Survey form: City choices limited to Punjab and Khyber Pakhtunkhwa; Captive shows "(for day use only)"; new survey text about the PEC-registered engineer.
- Credentials strip: PPIB / AEDB Certified, PEC Registered.
- Package wording: Hybrid, Captive and On-Grid texts updated; parts lists corrected; backup section heading updated; "Exclusive Tier-1 Hardware" in the brands section.
- Off-Grid card has a new off-grid site photo; the Ace logo now sits in the same place on every project photo.
- Design: sections are separated by contrasting bands, the gaps between sections are smaller (most of all on phones), no text is cut off, the phone action bar stays a fixed size, and the phone menu joins the header with no gap.
Dashboard and enquiries
- Enquiries keep every calculator figure in its own field, in the dashboard and the Google Sheet.
- BESS added to the enquiry filter, the package editor and the site photos.

## Version 1.6 (19 Dec 2026): Brands, reviews, packages, projects, office hours and enquiry sheet
Website
- Opening section: the top label now reads "Net Metering Specialists" and the line reads "Pakistan's premier solar company."
- "Net Metering pioneers" card reworded to speak about Ace installing Pakistan's first net metering system; the after-sales card now reads "Rapid after-sales support" (no 24/7 promise anywhere).
- Brand logos: 13 brands in full colour, with Yingli Solar added; sharper Trina, JA and Jinko logos; the hover shine is removed.
- "Tier-1 hardware only" card now names the panel and inverter brands, including Yingli and GoodWe.
- Packages: the On-Grid card now speaks about earning credit for every extra unit you export; the Hybrid card now covers saving money and running the home on the battery at night.
- Reviews: three more genuine Google reviews are shown (Amer, Sardar Amjad Mahmood, Usman Sikandar).
- Projects: the last project is now Furnishing Pavilion, Islamabad, with wording for a furnishing business; the system size is unchanged.
- Office hours now read Monday to Saturday, 8:30 AM to 4:30 PM on every page and in the search listing data.
Enquiries
- Enquiries go to Ace's new Google Sheet, with the time shown on a 12-hour clock with AM or PM.
Analytics
- A Google Analytics loader is ready; it stays off until Ace's measurement ID is added and the visitor accepts cookies.
Fixes
- The Warranty, terms and conditions page now fits a phone screen without sideways scrolling.
- Other websites can no longer show these pages inside a frame.

## Version 1.5.1 (17 Dec 2026): Reviews button opens Ace's Google listing
Website
- The "See all reviews on Google" button now opens the ACE Solar Energy Google listing directly.

## Version 1.5 (17 Dec 2026): Cookie choice, warranty terms, new calculator, still hero picture, Google reviews link
Website
- Home page opening section is now a still picture; the example system card changes with the time of day when you drag, tap or use the arrow keys on the dot along the solar line.
- The three credential badges are removed from the top bar.
- The repeated "Authentic solar packages and pricing" section is removed; the Solar Solutions section and the packages dashboard cover it, and links from the inner pages now go to Solar Solutions.
- Footer social links show an icon in each platform's own colours with the name underneath, on every page.
- More line spacing in the "When the grid goes dark" heading.
- Reviews: a "See all reviews on Google" button, and the rating now reads 4.7 to match the Google listing.
Calculator
- Rebuilt: enter your daytime load, night-time load and monthly bill, then press Calculate to see the plant size, number of panels, battery size, yearly savings and payback. The carbon offset is removed. The quotation button passes the size to the survey form.
Privacy and cookies
- A short cookie choice appears once on a visitor's first visit (Accept all, Reject non-essential or Choose) and is remembered on that device. Google Analytics will run only if accepted. The cookies section of the Privacy page describes this.
Pages
- Warranty, terms and conditions now carries Ace's warranty document in ten numbered sections with a contents list and tables: what is covered, equipment warranties, costs, how to make a claim and other terms.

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

## Version 1.1 (10 Dec 2026): Changes from the first meeting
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
