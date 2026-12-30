# Domain discovery

Research and recommendations for a custom domain for the Godspeed Racing cycling club website. Registry and DNS checks below were made on 2026-12-30; confirm current availability and pricing with a registrar before purchasing.

## Recommendation

Best balance of team identity, locality, and length: **godspeedracingky.com**.

Other good candidates:

1. **ridegodspeed.com** — short and memorable, with room for the club to grow beyond the word “racing.”
2. **godspeedcollective.com** — fits the community-oriented “Godspeed Collective” wording used for rides.
3. **godspeedlouisville.com** — identifies the city and is shorter than `godspeedracinglouisville.com`.
4. **godspeedracing.org** or **godspeedracing.net** — retain the exact team name if `.com` is unavailable.
5. **godspeedcycling.club** — clearly cycling-related, though `.club` may be less familiar to visitors.

The user’s proposed `godspeedracinglouisville.com` was also not found in the registry RDAP check, but `godspeedlouisville.com` is shorter.

## Availability caveat

Registry RDAP checks returned no registration record for the candidates above and for `godspeedracingclub.com`, `godspeedcyclingclub.com`, `ridewithgodspeed.com`, `godspeedcollective.net`, `ridegodspeed.org`, and `ridegodspeed.bike`. This is a preliminary indication only—not a guarantee that a registrar will sell the name at standard price. Names can be reserved, recently registered, or offered at a premium.

Other checked names that were registered included `godspeedcycling.com`, `godspeedky.com`, `godspeedclub.com`, `godspeed.club`, `godspeed.bike`, and `godspeedcycling.org`.

## Requested domains

### godspeedracing.com

- Registered 1998-08-25; listed expiration 2027-08-24.
- Registrar: Register.com / Network Solutions.
- RDAP status included `client transfer prohibited`; public RDAP does not identify the registrant.
- Google DNS returned `208.91.197.39`. That address alone does not establish whether the domain is parked or serving an active site.
- The Internet Archive availability lookup returned a successful snapshot dated 2025-07-11. This confirms a page was archived, not that it was the club’s page or that the site is currently active.

Sources: [Verisign RDAP](https://rdap.verisign.com/com/v1/domain/godspeedracing.com), [Google DNS](https://dns.google/resolve?name=godspeedracing.com&type=A), [Wayback availability](https://archive.org/wayback/available?url=godspeedracing.com&timestamp=2026).

### godspeed.racing

- Registered 2021-03-11; listed expiration 2027-03-11.
- Registrar: GoDaddy Online Services Cayman Islands Ltd.; last changed 2026-08-10.
- Nameservers: `ns1.dns-parking.com` and `ns2.dns-parking.com`.
- Google DNS returned NXDOMAIN for an A-record lookup. The registrant is not identified in the public record.
- The Internet Archive availability lookup returned a successful snapshot dated 2025-07-10. This confirms an archived page existed, not who operated it or whether the site is currently active.

Sources: [`.racing` RDAP](https://rdap.nic.racing/domain/godspeed.racing), [Google DNS](https://dns.google/resolve?name=godspeed.racing&type=A), [Wayback availability](https://archive.org/wayback/available?url=godspeed.racing&timestamp=2026).

## Acquisition notes

Both requested domains have future listed expiration dates. Do not treat those dates as a predicted release date: owners can renew, and expired domains can remain unavailable through registrar and registry processes. To pursue either name, use the registrar’s domain-contact or brokerage service. If negotiating directly, use a reputable escrow service and do not send payment before the transfer process is clear.

## SEO and launch notes

A custom domain is valuable for branding and a stable, memorable address; it does not automatically improve search rankings. Once a domain is selected and registered, configure it in Vercel, choose one canonical host (with or without `www`), and then set canonical URLs, sitemap and robots references, and absolute social-preview URLs to that domain.
