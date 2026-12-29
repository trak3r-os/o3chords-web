# Optional GA4 on GitHub Pages

The empty measurementId in counts.js disables the integration. Search Console verification alone supplies no GA4 measurement ID. No backend, paid plan, DNS change or API secret is needed.

## Configure only the dedicated o3Chords property

1. Sign in to [Analytics](https://analytics.google.com/) with the Google identity used for Search Console. In the property selector check for a dedicated o3Chords property. Verify its web stream URL is https://o3chords.com and that no other site or linked tag destination uses it. Never reuse another project's stream or property.
2. If missing, an Analytics account editor can use Admin → Create → Property in the authorized account. Choose standard GA4, name it o3Chords, select reporting time zone and currency, complete the business details and choose web traffic. If only the first-time Start measuring screen appears, ask the administrator for access to an existing Analytics account or a dedicated stream. Do not proceed with account creation without authorization.
3. Admin → Data collection and modification → Data streams → Add stream → Web. Choose HTTPS, enter o3chords.com and name it o3Chords. Turn off enhanced measurement, including history page views. Create the stream. For an existing stream check the same settings. Leave Google signals, user-provided data collection and ads links off. Disable granular location/device collection and ads personalization for all regions. Use the shortest available event retention. Do not install another tag.
4. Open that web stream and copy its public **Measurement ID** beginning with G-. Only that string is needed. Set measurementId in counts.js by reviewed change after checking the privacy notice. No numeric property ID, password or secret. Local and preview origins stay disabled.
5. After deployment, verify Network with a fresh profile. Before Allow and after Decline there should be no analytics traffic. After Allow check one page_view, sanitized location and referrer, then the relevant demo event in Realtime. Verify withdrawal removes the frame and GA cookies. An in-flight request cannot be recalled.

## Reports

Use Traffic acquisition → Session source / medium for referrals such as synthtopia.com and sessions, Pages and screens for paths, Demographic details for country and Events for demo_o3chords, demo_zero_os, demo_rpi_audio and demo_together. Respectively these measure active pads or phrases, running synth audio, panel controls or tours, and the joint demo startup. Each is emitted at most once per document. Counts cover consenting traffic from activation onward. Unlisted domains and missing referrers can appear as direct. Browser restrictions, blockers and reporting thresholds can reduce coverage.

The hidden same-origin frame loads only after opt-in and receives fixed page metadata. Withdrawal disables the tag and destroys the frame. The site has no custom identity, audio or MIDI fields. GA uses pseudonymous cookie IDs after consent.

## Checks

With the local server from the root README run `python tools/counts/test.py` and `python tools/test_agents.py`. The first replaces the origin check and ID in memory and intercepts Google requests with a mock. It verifies browser requests and queued commands, not real GA delivery.

[Google setup](https://support.google.com/analytics/answer/9304153) · [Tag configuration](https://developers.google.com/analytics/devguides/collection/ga4/reference/config) · [Basic consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode)
