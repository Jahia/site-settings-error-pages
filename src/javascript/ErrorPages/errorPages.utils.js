/** The page of `status` once the administrator chose `node` in the page picker. */
export const toErrorPage = (status, node) => ({
    status,
    pageId: node.uuid,
    title: node.displayName || node.name,
    path: node.path,
    missing: false
});

export const toEmptyErrorPage = status => ({status, pageId: null, title: null, path: null, missing: false});

export const replacePage = (pages, page) => pages.map(current => (current.status === page.status ? page : current));

/** The changes to send: only the statuses whose page differs from the stored one. */
export const getChanges = (stored, pages) => pages
    .filter(page => page.pageId !== stored.find(({status}) => status === page.status)?.pageId)
    .map(({status, pageId}) => ({status, pageId}));

export const isPageOfSite = (node, siteKey) => node.path.startsWith(`/sites/${siteKey}/`);
