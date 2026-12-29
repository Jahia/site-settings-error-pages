import gql from 'graphql-tag';
import {createUser, deleteUser, grantRoles} from '@jahia/cypress';
import {addTitledPage, clearErrorPages, mappedTarget, settingsUrl, useSite} from '../utils/site';
import {message, openSettings, pageTitle, pickPage, save} from '../utils/settingsPage';

const SAVE = gql`
    mutation ($siteKey: String!, $changes: [InputSiteErrorPage!]!) {
        siteErrorPages {
            save(siteKey: $siteKey, changes: $changes) {
                published
            }
        }
    }
`;

type ApiResult = {message?: string; graphQLErrors?: {message: string}[]; errors?: {message: string}[]};

/** Saves through the API as the current API user and yields the messages of the errors. */
const saveThroughApi = (siteKey: string, status: string, pageId: string): Cypress.Chainable<string> =>
    cy.apollo({mutation: SAVE, variables: {siteKey, changes: [{status, pageId}]}, errorPolicy: 'all'})
        .then((result: ApiResult) => (result.graphQLErrors ?? result.errors ?? []).map(error => error.message).join(' | '));

describe('The permissions of the error pages settings', () => {
    const siteKey = 'sseppermissions';
    const otherSiteKey = 'ssepother';
    const siteAdmin = 'ssep-perm-siteadmin';
    const editor = 'ssep-perm-editor';
    const secret = `ssep-${Cypress._.random(1e8, 1e9)}`;

    useSite(siteKey);
    useSite(otherSiteKey);

    before(() => {
        cy.apolloClient();
        cy.login();
        // Recover from a run that stopped before its after() hook: the password changes with each run
        [siteAdmin, editor].forEach(user => {
            deleteUser(user);
            createUser(user, secret);
        });
        grantRoles(`/sites/${siteKey}`, ['site-administrator'], siteAdmin, 'USER');
        grantRoles(`/sites/${siteKey}`, ['editor-in-chief'], editor, 'USER');
    });

    after(() => {
        cy.apolloClient();
        cy.login();
        deleteUser(siteAdmin);
        deleteUser(editor);
    });

    beforeEach(() => {
        cy.apolloClient();
        cy.login();
        clearErrorPages(siteKey);
    });

    it('lets a site administrator who is not root choose, save and publish an error page', () => {
        addTitledPage(siteKey, 'by-site-admin', 'Chosen by the site administrator').then(uuid => {
            cy.login(siteAdmin, secret);
            openSettings(siteKey);
            pickPage('404', 'Chosen by the site administrator');
            pageTitle('404').should('have.text', 'Chosen by the site administrator');
            save();
            message('success').should('exist');
            mappedTarget(siteKey, '404').should('equal', uuid);
            mappedTarget(siteKey, '404', 'LIVE').should('equal', uuid);
        });
    });

    it('refuses a user who does not administer the site', () => {
        addTitledPage(siteKey, 'by-editor', 'Chosen by an editor').then(uuid => {
            cy.apolloClient({username: editor, password: secret});
            saveThroughApi(siteKey, '404', uuid).should('contain', 'Permission denied');
            cy.apolloClient();
            mappedTarget(siteKey, '404').should('equal', null);

            cy.login(editor, secret);
            cy.visit(settingsUrl(siteKey), {failOnStatusCode: false});
            cy.get('body').should('be.visible');
            cy.get('[data-ssep-status]').should('not.exist');
        });
    });

    it('refuses a site administrator on a site that they do not administer', () => {
        addTitledPage(otherSiteKey, 'other', 'Page of the other site').then(uuid => {
            cy.apolloClient({username: siteAdmin, password: secret});
            saveThroughApi(otherSiteKey, '404', uuid).should('contain', 'Permission denied');
            cy.apolloClient();
            mappedTarget(otherSiteKey, '404').should('equal', null);
        });
    });

    it('refuses an unknown status and a page of another site', () => {
        addTitledPage(otherSiteKey, 'foreign', 'Foreign page').then(uuid => {
            saveThroughApi(siteKey, '404', uuid).should('contain', 'not a page of the site');
            saveThroughApi(siteKey, '418', uuid).should('contain', 'Unknown status');
            mappedTarget(siteKey, '404').should('equal', null);
        });
    });
});
