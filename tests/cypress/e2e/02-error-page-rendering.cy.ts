import {addTitledPage, clearErrorPages, liveUrl, mapErrorPage, publishSite, useSite} from '../utils/site';

const CUSTOM_TEXT = 'This is the custom page for a missing page';

/** Requests a page that does not exist in live, as a visitor who is not logged in. */
const requestMissingPage = (siteKey: string): Cypress.Chainable<Cypress.Response<string>> => {
    cy.clearCookies();
    return cy.request({url: liveUrl(`/sites/${siteKey}/home/does-not-exist`), failOnStatusCode: false});
};

describe('The error pages in live', () => {
    const siteKey = 'sseplive';

    useSite(siteKey);

    before(() => {
        cy.login();
        addTitledPage(siteKey, 'custom-not-found', 'Custom not found', CUSTOM_TEXT).then(uuid => {
            mapErrorPage(siteKey, '404', uuid);
            publishSite(siteKey);
        });
    });

    it('renders the page mapped to 404 for a missing page, with the 404 status', () => {
        requestMissingPage(siteKey).then(response => {
            expect(response.status).to.equal(404);
            expect(response.headers['content-type']).to.contain('text/html');
            expect(response.body).to.contain(CUSTOM_TEXT);
        });
    });

    it('renders the default error page again once the mapping is removed', () => {
        cy.login();
        clearErrorPages(siteKey);
        publishSite(siteKey);
        requestMissingPage(siteKey).then(response => {
            expect(response.status).to.equal(404);
            expect(response.body).not.to.contain(CUSTOM_TEXT);
        });
    });
});
