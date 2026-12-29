import {addTitledPage, clearErrorPages, mapErrorPage, mappedTarget, publishSite, STATUSES, useSite} from '../utils/site';
import {clickAction, message, openSettings, pageTitle, pickPage, save, shouldBeAccessible, shouldHaveNoPage, stubSave} from '../utils/settingsPage';

describe('The error pages settings screen', () => {
    const siteKey = 'ssepsettings';

    useSite(siteKey);

    beforeEach(() => {
        cy.login();
        clearErrorPages(siteKey);
    });

    it('lists each status with no page when no status is mapped', () => {
        openSettings(siteKey);
        cy.contains('h1', /^Error Pages Management$/).should('be.visible');
        cy.get('[data-ssep-status]').should(rows => {
            expect([...rows].map(row => row.getAttribute('data-ssep-status'))).to.deep.equal(STATUSES);
        });
        STATUSES.forEach(shouldHaveNoPage);
    });

    it('has no accessibility violation', () => {
        addTitledPage(siteKey, 'accessible', 'Accessible page').then(uuid => {
            mapErrorPage(siteKey, '404', uuid);
            openSettings(siteKey);
            shouldBeAccessible();
        });
    });

    it('shows the title of the page mapped to a status', () => {
        addTitledPage(siteKey, 'not-found', 'Page not found').then(uuid => {
            mapErrorPage(siteKey, '404', uuid);
            openSettings(siteKey);
            pageTitle('404').should('have.text', 'Page not found');
            // The other statuses stay empty
            shouldHaveNoPage('500');
        });
    });

    it('saves and publishes the page chosen in the page picker', () => {
        addTitledPage(siteKey, 'server-error', 'Server error').then(uuid => {
            openSettings(siteKey);
            pickPage('500', 'Server error');
            pageTitle('500').should('have.text', 'Server error');
            // Nothing is stored before the administrator saves
            mappedTarget(siteKey, '500').should('equal', null);
            save();
            message('success').should('exist');
            mappedTarget(siteKey, '500').should('equal', uuid);
            mappedTarget(siteKey, '500', 'LIVE').should('equal', uuid);
            openSettings(siteKey);
            pageTitle('500').should('have.text', 'Server error');
        });
    });

    it('removes the mapping of a status that the administrator clears, in live too', () => {
        addTitledPage(siteKey, 'forbidden', 'Forbidden').then(uuid => {
            mapErrorPage(siteKey, '403', uuid);
            publishSite(siteKey);
            mappedTarget(siteKey, '403', 'LIVE').should('equal', uuid);
            openSettings(siteKey);
            pageTitle('403').should('have.text', 'Forbidden');
            clickAction('403', 'clear');
            shouldHaveNoPage('403');
            // The focus moves to the other button of the row, with an outline that is visible on white
            cy.focused().should('have.attr', 'id', 'ssep-select-403').and('have.css', 'outline-color', 'rgb(0, 119, 204)');
            save();
            message('success').should('exist');
            mappedTarget(siteKey, '403').should('equal', null);
            mappedTarget(siteKey, '403', 'LIVE').should('equal', null);
        });
    });

    it('restores the stored pages when the administrator cancels', () => {
        addTitledPage(siteKey, 'unauthorized', 'Unauthorized').then(uuid => {
            mapErrorPage(siteKey, '401', uuid);
            openSettings(siteKey);
            clickAction('401', 'clear');
            shouldHaveNoPage('401');
            cy.get('[data-ssep-action="cancel"]').click();
            pageTitle('401').should('have.text', 'Unauthorized');
            mappedTarget(siteKey, '401').should('equal', uuid);
        });
    });

    it('tells the administrator that a save failed and keeps the change on the screen', () => {
        addTitledPage(siteKey, 'bad-request', 'Bad request').then(uuid => {
            mapErrorPage(siteKey, '400', uuid);
            openSettings(siteKey);
            clickAction('400', 'clear');
            stubSave({data: null, errors: [{message: 'The error pages cannot be saved'}]});
            save();
            cy.wait('@save');
            message('error').should('contain.text', 'not saved');
            message('success').should('not.exist');
            shouldHaveNoPage('400');
            mappedTarget(siteKey, '400').should('equal', uuid);
        });
    });

    it('tells the administrator that the change is saved but not published', () => {
        openSettings(siteKey);
        stubSave({
            data: {
                siteErrorPages: {
                    save: {
                        published: false,
                        pages: STATUSES.map(status => ({status, pageId: null, title: null, path: null, missing: false, __typename: 'SiteErrorPage'})),
                        __typename: 'SiteErrorPagesSaveResult'
                    },
                    __typename: 'SiteErrorPagesMutation'
                }
            }
        });
        save();
        cy.wait('@save');
        message('error').should('contain.text', 'not published');
        message('success').should('not.exist');
    });
});
