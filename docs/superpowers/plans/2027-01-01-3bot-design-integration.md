# 3BOT approved design integration

Goal: reproduce the supplied responsive design using existing generated pages, not replace them with the single-file prototype. Preserve routes, catalog metadata, app data, security policies, asset links and service worker, plus the protected `/player` download redirect. No production publish until owner reviews the integrated preview.

1. Add failing tests for the orbital hero, licensed local fonts, app APK action, independently scoped Player card, release updater metadata and existing service-worker paths.
2. Add approved visual assets with safe local SVG orbit background (no executable SVG), font licenses, and Player artwork from the supplied files. Use external CSS and scripts, not prototype inline styles or JS.
3. Update generated layout, orbit, cards, filters, Android directory and detail pages while retaining the established data source and separate routes. Keep theme, gallery, search, category and feature filters accessible. Use the fixed `/player` redirect and code 7931597, not a web-only file-player demo.
4. Reuse the vetted GitHub release updater on home, about, detail and Android cards. Preserve approved fallback data with existing safe URL and withdrawal checks. Update service-worker allowlist/digest explicitly; never cache API responses.
5. Run every existing and new automated test plus build, compare live catalog and route preservation; render and test desktop/mobile light/dark previews. Deliver a review package/branch; do not merge or deploy production until approval.
