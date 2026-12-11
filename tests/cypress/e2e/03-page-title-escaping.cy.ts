import {createUser, deleteUser, getNodeByPath, grantRoles, setNodeProperty} from '@jahia/cypress';
import {addTitledPage, clearErrorPages, mapErrorPage, settingsUrl, useSite} from '../utils/site';

// SEC-409: whoever can rename a page chooses the title that the settings screen shows to a site
// administrator. The screen must show that title as text and never parse it as markup.
describe('Page titles on the error pages settings screen', () => {
    const siteKey = 'ssepescape';
    const author = 'ssep-author';
    const siteAdmin = 'ssep-siteadmin';
    const secret = `Ssep-${Cypress._.random(1e9)}-pw`;
    const payload = '"><img src=x onerror="window.sec409Fired=true">';

    useSite(siteKey);

    before(() => {
        cy.login();
        createUser(author, secret);
        createUser(siteAdmin, secret);
        grantRoles(`/sites/${siteKey}`, ['editor'], author, 'USER');
        grantRoles(`/sites/${siteKey}`, ['site-administrator'], siteAdmin, 'USER');
    });

    after(() => {
        cy.apolloClient();
        cy.login();
        deleteUser(author);
        deleteUser(siteAdmin);
    });

    beforeEach(() => {
        cy.apolloClient();
        cy.login();
        clearErrorPages(siteKey);
    });

    it('shows the title that an author gave a mapped page as text, to a site administrator', () => {
        addTitledPage(siteKey, 'renamed', 'Not found yet').then(uuid => {
            mapErrorPage(siteKey, '404', uuid);

            // The author renames the page. The API helpers act as the author until the next switch.
            cy.apolloClient({username: author, password: secret});
            setNodeProperty(uuid, 'jcr:title', payload, 'en').should((result: Error | {errors?: unknown[]}) => {
                const errors = result instanceof Error ? result.message : JSON.stringify(result.errors);
                expect(errors, 'errors of the author\'s rename').to.equal(undefined);
            });

            // Read back as root: the author's write is stored, so the screen below reads it.
            cy.apolloClient();
            getNodeByPath(`/sites/${siteKey}/home/renamed`, ['jcr:title'], 'en').then((result: {data?: {jcr?: {nodeByPath?: {properties?: {value: string}[]}}}}) => {
                expect(result?.data?.jcr?.nodeByPath?.properties?.[0]?.value, 'stored title').to.equal(payload);
            });

            cy.login(siteAdmin, secret);
            cy.visit(settingsUrl(siteKey));
            cy.get('#input_404').should('have.value', uuid);
            // The whole title is printed, and none of it became an element.
            cy.get('#label_404').should('have.text', payload);
            cy.get('#label_404').children().should('have.length', 0);
            cy.get('form[name="jahiaAdmin"] img').should('not.exist');
            cy.window().then(win => {
                expect((win as unknown as {sec409Fired?: boolean}).sec409Fired, 'handler of the title').to.equal(undefined);
            });
        });
    });
});
