import React from 'react';
import {act, fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {useMutation, useQuery} from '@apollo/client';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {ErrorPages} from './ErrorPages';

const STATUSES = ['400', '401', '403', '404', '500'];
const empty = status => ({status, pageId: null, title: null, path: null, missing: false});
const lost = {status: '404', pageId: 'lost-id', title: 'Lost', path: '/sites/acme/home/lost', missing: false};
const pagesWith = page => STATUSES.map(status => (status === page?.status ? page : empty(status)));

const mockPages = pages => useQuery.mockReturnValue({data: {siteErrorPages: {pages}}, refetch: vi.fn()});
const mockSave = implementation => {
    const save = vi.fn(implementation);
    useMutation.mockReturnValue([save, {loading: false}]);
    return save;
};

const saved = (pages, published = true) => ({data: {siteErrorPages: {save: {published, pages}}}});
const row = status => document.querySelector(`[data-ssep-status="${status}"]`);
const click = name => fireEvent.click(screen.getByRole('button', {name}));

describe('ErrorPages', () => {
    let openPicker;

    beforeEach(() => {
        openPicker = vi.fn();
        window.CE_API = {openPicker};
        mockSave(async () => saved(pagesWith()));
        mockPages(pagesWith(lost));
    });

    it('lists each status with its page', () => {
        render(<ErrorPages siteKey="acme"/>);
        expect([...document.querySelectorAll('[data-ssep-status]')].map(tr => tr.dataset.ssepStatus)).toEqual(STATUSES);
        expect(within(row('404')).getByText('Lost')).toBeInTheDocument();
        expect(within(row('500')).getByText('No page')).toBeInTheDocument();
        expect(within(row('500')).queryByRole('button', {name: /^Remove/})).toBeNull();
    });

    it('asks for the pages of the site in the language of the administration', () => {
        render(<ErrorPages siteKey="acme"/>);
        expect(useQuery.mock.calls[0][1].variables).toEqual({siteKey: 'acme', language: 'fr'});
    });

    it('opens the page picker on the current page and saves only the chosen page', async () => {
        const save = mockSave(async () => saved(pagesWith({...lost, pageId: 'new-id', title: 'New'})));
        render(<ErrorPages siteKey="acme"/>);
        click('Edit the page of the error 404');
        const options = openPicker.mock.calls[0][0];
        expect(options).toMatchObject({type: 'page', value: 'lost-id', site: 'acme', lang: 'fr', isMultiple: false});

        act(() => options.setValue([{uuid: 'new-id', displayName: 'New', path: '/sites/acme/home/new'}]));
        expect(within(row('404')).getByText('New')).toBeInTheDocument();
        click('Save');

        expect(await screen.findByRole('status')).toHaveTextContent('saved and published');
        expect(save.mock.calls[0][0].variables.changes).toEqual([{status: '404', pageId: 'new-id'}]);
    });

    it('refuses a page of another site', () => {
        render(<ErrorPages siteKey="acme"/>);
        click('Select a page for the error 500');
        act(() => openPicker.mock.calls[0][0].setValue([{uuid: 'x', displayName: 'X', path: '/sites/acme-two/home'}]));
        expect(screen.getByRole('alert')).toHaveTextContent('Choose a page of this site');
        expect(within(row('500')).getByText('No page')).toBeInTheDocument();
    });

    it('says when the page picker is not available', () => {
        delete window.CE_API;
        render(<ErrorPages siteKey="acme"/>);
        click('Select a page for the error 500');
        expect(screen.getByRole('alert')).toHaveTextContent('page picker is not available');
    });

    it('removes a page, keeps the focus in the row, and sends the removal', async () => {
        const save = mockSave(async () => saved(pagesWith()));
        render(<ErrorPages siteKey="acme"/>);
        click('Remove the page of the error 404');
        expect(within(row('404')).getByText('No page')).toBeInTheDocument();
        expect(screen.getByRole('button', {name: 'Select a page for the error 404'})).toHaveFocus();
        click('Save');
        await waitFor(() => expect(save.mock.calls[0][0].variables.changes).toEqual([{status: '404', pageId: null}]));
        expect(await screen.findByRole('status')).toHaveTextContent('saved and published');
    });

    it('restores the stored pages on Cancel', () => {
        render(<ErrorPages siteKey="acme"/>);
        click('Remove the page of the error 404');
        click('Cancel');
        expect(within(row('404')).getByText('Lost')).toBeInTheDocument();
    });

    it('shows a failed save and keeps the change', async () => {
        mockSave(() => Promise.reject(new Error('refused')));
        render(<ErrorPages siteKey="acme"/>);
        click('Remove the page of the error 404');
        click('Save');
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('are not saved'));
        expect(within(row('404')).getByText('No page')).toBeInTheDocument();
    });

    it('shows a change that is saved but not published', async () => {
        mockSave(async () => saved(pagesWith(), false));
        render(<ErrorPages siteKey="acme"/>);
        click('Save');
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('saved but not published'));
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('shows a page that no longer exists, and opens the picker without it', () => {
        mockPages(pagesWith({...empty('404'), pageId: 'gone', missing: true}));
        render(<ErrorPages siteKey="acme"/>);
        expect(within(row('404')).getByText('The page no longer exists')).toBeInTheDocument();
        click('Edit the page of the error 404');
        expect(openPicker.mock.calls[0][0].value).toBeUndefined();
    });

    it('prints a title with markup as text', () => {
        const title = '"><img src=x onerror="alert(1)">';
        mockPages(pagesWith({...lost, title}));
        render(<ErrorPages siteKey="acme"/>);
        expect(within(row('404')).getByText(title)).toBeInTheDocument();
        expect(document.querySelector('img')).toBeNull();
    });

    it('offers a retry when the pages cannot be loaded', () => {
        const refetch = vi.fn();
        useQuery.mockReturnValue({error: new Error('down'), refetch});
        render(<ErrorPages siteKey="acme"/>);
        expect(screen.getByRole('alert')).toHaveTextContent('cannot be loaded');
        click('Retry');
        expect(refetch).toHaveBeenCalled();
    });

    it('says that the pages are loading', () => {
        useQuery.mockReturnValue({loading: true});
        render(<ErrorPages siteKey="acme"/>);
        expect(screen.getByRole('status')).toHaveTextContent('Loading');
    });
});
