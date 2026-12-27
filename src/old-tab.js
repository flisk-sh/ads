// A tab that was opened as one account must not change anything of another that was switched to later (flisk-sh/connectors ADR 0133,
// rule 3). Every form of a signed-in page carries the GitHub id it was drawn for; another id is refused. A form without an id is from
// before this check.
export const isOldTab = (url, user) => Boolean(user) && url.searchParams.has('as') && url.searchParams.get('as') !== String(user.id);
export const forAccount = (page, id) => page.replace(/(<form\b[^>]*? method="post" action="\/[^"?#]*)(?=["#])/g, `$1?as=${id}`);
