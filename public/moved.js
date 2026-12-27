// The address until 2026-12-27. Ad blockers stop the scripts of any address that starts with "ads." (docs/adr/0014), so a page opens at the new one.
if (location.hostname === 'ads.flisk.si') location.replace(`https://partners.flisk.si/${location.pathname.slice(1)}${location.search}${location.hash}`);
