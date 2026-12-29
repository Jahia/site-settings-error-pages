import {settingsUrl} from './site';

const PICKER = '[data-sel-role="picker-dialog"]';
const SAVE_OPERATION = 'saveSiteErrorPages';

/** Opens the settings page of the site and waits until it shows the stored mappings. */
export const openSettings = (siteKey: string): void => {
    cy.visit(settingsUrl(siteKey));
    cy.get('[data-ssep-status]').should('have.length', 5);
};

export const statusRow = (status: string): Cypress.Chainable<JQuery<HTMLElement>> =>
    cy.get(`[data-ssep-status="${status}"]`);

/** The element that prints the title of the page mapped to `status`. It is absent without a mapping. */
export const pageTitle = (status: string): Cypress.Chainable<JQuery<HTMLElement>> =>
    cy.get(`[data-ssep-status="${status}"] [data-ssep-role="page-title"]`);

export const shouldHaveNoPage = (status: string): void => {
    statusRow(status).find('[data-ssep-role="no-page"]').should('exist');
    pageTitle(status).should('not.exist');
};

export const clickAction = (status: string, action: 'select' | 'clear'): void => {
    statusRow(status).find(`[data-ssep-action="${action}"]`).scrollIntoView();
    statusRow(status).find(`[data-ssep-action="${action}"]`).click();
};

/** Chooses the page titled `title` for `status` in the page picker of Jahia. */
export const pickPage = (status: string, title: string): void => {
    clickAction(status, 'select');
    cy.get(PICKER).should('be.visible');
    cy.get(PICKER).find('input[role="searchbox"]').should('be.visible').type(title);
    cy.get(PICKER).find('[data-cm-role="table-content-list"]').contains('tr', title).click();
    cy.get('[data-sel-picker-dialog-action="done"]').should('be.enabled').click();
    cy.get(PICKER).should('not.exist');
};

export const save = (): void => {
    cy.get('[data-ssep-action="save"]').should('be.enabled').click();
};

/** The message of the last action, as the page shows it under the header. */
export const message = (kind: 'success' | 'error' | 'info'): Cypress.Chainable<JQuery<HTMLElement>> =>
    cy.get(`[data-ssep-message="${kind}"]`);

/** Answers the next save with `result` instead of sending it to Jahia. */
export const stubSave = (result: Record<string, unknown>): void => {
    cy.intercept('POST', '**/modules/graphql*', request => {
        if (!JSON.stringify(request.body).includes(SAVE_OPERATION)) {
            return;
        }

        // Jahia's client can send several operations in one request
        request.reply(Array.isArray(request.body) ? request.body.map(() => result) : result);
    }).as('save');
};

/** Checks the settings against WCAG 2.2 AAA and logs the elements that fail. */
export const shouldBeAccessible = (): void => {
    cy.injectAxe();
    cy.checkA11y('[data-ssep-role="settings"]', {
        runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag22aa']}
    }, violations => {
        violations.forEach(({id, nodes}) => cy.log(`${id}: ${nodes.map(node => node.html).join(' ')}`));
    });
};
