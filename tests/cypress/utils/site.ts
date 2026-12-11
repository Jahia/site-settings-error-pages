import {addNode, addPage, createSite, deleteNode, deleteSite, enableModule, getNodeByPath, publishAndWaitJobEnding} from '@jahia/cypress';

export const MODULE_ID = 'site-settings-error-pages';
const TEMPLATE_SET = 'bootstrap5-templates-starter';
const PAGE_TEMPLATE = 'starter';

/** The statuses that the settings screen lists, in its order. */
export const STATUSES = ['400', '401', '403', '404', '500'];

/** The node under the site that holds one jnt:errorPage child for each mapped status. */
export const SETTINGS_NODE = 'settings-error-pages';

/**
 * The settings screen. Jahia opens it in an iframe of the site administration, from the
 * route that register.js adds. The view is a template of the site node, not of jnt:customErrorPages.
 */
export const settingsUrl = (siteKey: string, language = 'en'): string =>
    `/cms/editframe/default/${language}/sites/${siteKey}.manage-error-page-template.html`;

export const liveUrl = (path: string, language = 'en'): string => `/cms/render/live/${language}${path}.html`;

/**
 * Creates an empty site on the Bootstrap 5 starter template set, with this module enabled.
 * The settings screen refuses a site on templates-system: it is not accessible in edit mode.
 */
export const setupSite = (siteKey: string): void => {
    cy.login();
    // Recover from a run that stopped before its after() hook
    deleteSite(siteKey);
    createSite(siteKey, {templateSet: TEMPLATE_SET, serverName: 'localhost', locale: 'en'});
    enableModule(MODULE_ID, siteKey);
};

/** Creates the site before the tests of the current describe block and deletes it after them. */
export const useSite = (siteKey: string): void => {
    before(() => setupSite(siteKey));
    after(() => {
        cy.login();
        deleteSite(siteKey);
    });
};

/** Yields the identifier of the node at `path`, in the default workspace. */
export const uuidOf = (path: string): Cypress.Chainable<string> =>
    getNodeByPath(path).its('data.jcr.nodeByPath.uuid');

/**
 * Adds a page under home with the title `title`. When `text` is set, the `pagecontent` area of
 * the page holds a jnt:text with that text. Yields the identifier of the page.
 */
export const addTitledPage = (siteKey: string, name: string, title: string, text?: string): Cypress.Chainable<string> => {
    const children = text ? [{
        name: 'pagecontent',
        primaryNodeType: 'jnt:contentList',
        children: [{name: 'message', primaryNodeType: 'jnt:text', properties: [{name: 'text', value: text, language: 'en'}]}]
    }] : [];
    // A retried test adds the same page again
    deleteNode(`/sites/${siteKey}/home/${name}`);
    addPage({parentPathOrId: `/sites/${siteKey}/home`, name, template: PAGE_TEMPLATE, title, language: 'en', children})
        .should((result: Error | {errors?: unknown[]}) => {
            // The cy.apollo command yields the error instead of failing
            const errors = result instanceof Error ? result.message : JSON.stringify(result.errors);
            expect(errors, `errors of the page ${name}`).to.equal(undefined);
        });
    return uuidOf(`/sites/${siteKey}/home/${name}`);
};

/**
 * Maps `status` to the page `pageUuid` the way the module stores it: a jnt:errorPage named after
 * the status, under the settings node of the site, with a weak reference to the page.
 */
export const mapErrorPage = (siteKey: string, status: string, pageUuid: string): void => {
    const settingsPath = `/sites/${siteKey}/${SETTINGS_NODE}`;
    getNodeByPath(settingsPath).then((result: {data?: {jcr?: {nodeByPath?: unknown}}}) => {
        if (!result?.data?.jcr?.nodeByPath) {
            addNode({parentPathOrId: `/sites/${siteKey}`, name: SETTINGS_NODE, primaryNodeType: 'jnt:settingsErrorPages'});
        }
    });
    deleteNode(`${settingsPath}/${status}`);
    addNode({
        parentPathOrId: settingsPath,
        name: status,
        primaryNodeType: 'jnt:errorPage',
        properties: [{name: 'target', value: pageUuid, type: 'WEAKREFERENCE'}]
    });
};

/** Removes every mapping of the site. */
export const clearErrorPages = (siteKey: string): void => {
    deleteNode(`/sites/${siteKey}/${SETTINGS_NODE}`);
};

/** Publishes the whole site, with its pages and its settings node, and waits for the job. */
export const publishSite = (siteKey: string): void => {
    publishAndWaitJobEnding(`/sites/${siteKey}`, ['en']);
};

/** Yields the target of the mapping of `status` in `workspace`, or null when there is none. */
export const mappedTarget = (siteKey: string, status: string, workspace: 'EDIT' | 'LIVE' = 'EDIT'): Cypress.Chainable<string | null> =>
    getNodeByPath(`/sites/${siteKey}/${SETTINGS_NODE}/${status}`, ['target'], 'en', [], workspace)
        .then((result: {data?: {jcr?: {nodeByPath?: {properties?: {value: string}[]}}}}) => {
            const node = result?.data?.jcr?.nodeByPath;
            return node?.properties?.[0]?.value ?? null;
        });
