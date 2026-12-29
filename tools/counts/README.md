# Optional GA4 on GitHub Pages

Only https://o3chords.com can start measurement. The dedicated o3Chords property (571888832) uses the o3Chords Web stream (16645843554), measurement ID `G-WYL4QTXFE0`. Keep enhanced measurement, Google signals, user-provided data, granular location/device collection and personalized advertising off. No GTM container or second tag is required.

## Production verification after deployment

1. Open https://o3chords.com/ in a fresh browser profile with Network recording. Before Allow and after Decline, reload and check for zero requests to gtag/js and Analytics collect endpoints. Check that no _ga cookies appear.
2. Accept explicitly. Check one gtag/js load and one page_view per document. Verify the collect destination tid is G-WYL4QTXFE0 and that the page and referral fields contain no query strings or fragments.
3. Use each demo twice on its page and confirm one matching demo event per document in Network. In Analytics select o3Chords → Reports → Realtime and verify the page and event names. This live check will contribute to production counts.
4. Decline again. Confirm the analytics frame and cookies disappear and no further measurement occurs on interaction or reload. Previously sent events cannot be recalled.

## Reports

Use Traffic acquisition → Session source / medium for referrals such as synthtopia.com and sessions, Pages and screens for paths, Demographic details for country and Events for demo_o3chords, demo_zero_os, demo_rpi_audio, demo_together, demo_o3_303, demo_o3_voc03er and demo_scratchtj. Respectively these measure active pads or phrases, running synth audio, panel controls or tours, the joint demo startup, the two Tracker instruments switched on, and the deck switched on. Each is emitted at most once per document. Counts cover consenting traffic from activation onward. Unlisted domains and missing referrers can appear as direct. Browser restrictions, blockers and reporting thresholds can reduce coverage.

The hidden same-origin frame loads only after opt-in and receives fixed page metadata. Withdrawal disables the tag and destroys the frame. The site has no custom identity, audio or MIDI fields. GA uses pseudonymous cookie IDs after consent.

## Checks

With the local server from the root README run `python tools/counts/test.py` and `python tools/test_agents.py`. The first replaces the origin check and ID in memory and intercepts Google requests with a mock. It verifies browser requests and queued commands, not real GA delivery.

[Google setup](https://support.google.com/analytics/answer/9304153) · [Tag configuration](https://developers.google.com/analytics/devguides/collection/ga4/reference/config) · [Basic consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode)
