import {addTitledPage, clearErrorPages, mapErrorPage, mappedTarget, settingsUrl, STATUSES, useSite} from '../utils/site';

const SAVE = 'form[name="jahiaAdmin"] button[name="_eventId_submit"]';

describe('The error pages settings screen', () => {
    const siteKey = 'ssepsettings';

    useSite(siteKey);

    beforeEach(() => {
        cy.login();
        clearErrorPages(siteKey);
    });

    it('lists each status with no page when no status is mapped', () => {
        cy.visit(settingsUrl(siteKey));
        cy.get('form[name="jahiaAdmin"] tbody tr').should('have.length', STATUSES.length);
        cy.get('form[name="jahiaAdmin"] tbody tr > td:first-child').should(cells => {
            expect([...cells].map(cell => cell.textContent.trim())).to.deep.equal(STATUSES);
        });
        STATUSES.forEach(status => {
            cy.get(`#input_${status}`).should('have.value', '');
            cy.get(`#label_${status}`).should('have.text', '');
        });
    });

    it('shows the title of the page mapped to a status', () => {
        addTitledPage(siteKey, 'not-found', 'Page not found').then(uuid => {
            mapErrorPage(siteKey, '404', uuid);
            cy.visit(settingsUrl(siteKey));
            cy.get('#input_404').should('have.value', uuid);
            cy.get('#label_404').should('have.text', 'Page not found');
            // The other statuses stay empty
            cy.get('#input_500').should('have.value', '');
            cy.get('#label_500').should('have.text', '');
        });
    });

    it('saves and publishes the page chosen for a status', () => {
        addTitledPage(siteKey, 'server-error', 'Server error').then(uuid => {
            cy.visit(settingsUrl(siteKey));
            // The page picker writes the identifier of the chosen page into the hidden field of the status
            cy.get('#input_500').invoke('val', uuid);
            cy.get(SAVE).click();
            cy.get('#label_500').should('have.text', 'Server error');
            mappedTarget(siteKey, '500').should('equal', uuid);
            mappedTarget(siteKey, '500', 'LIVE').should('equal', uuid);
        });
    });

    it('removes the mapping of a status that the administrator clears', () => {
        addTitledPage(siteKey, 'forbidden', 'Forbidden').then(uuid => {
            mapErrorPage(siteKey, '403', uuid);
            cy.visit(settingsUrl(siteKey));
            cy.get('#label_403').should('have.text', 'Forbidden');
            cy.get('#input_403').closest('tr').find('a.btn-danger').click();
            cy.get('#input_403').should('have.value', '');
            cy.get(SAVE).click();
            cy.get('#label_403').should('have.text', '');
            mappedTarget(siteKey, '403').should('equal', null);
        });
    });
});
