/* global globalThis */
import React, {useEffect, useState} from 'react';
import PropTypes from 'prop-types';
import {useMutation, useQuery} from '@apollo/client';
import {useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {Button, Header, LayoutContent, Paper} from '@jahia/moonstone';
import {ErrorPagesTable} from './ErrorPagesTable';
import {Message} from './Message';
import {GET_ERROR_PAGES, SAVE_ERROR_PAGES} from './ErrorPages.gql';
import {getChanges, isPageOfSite, replacePage, toEmptyErrorPage, toErrorPage} from './errorPages.utils';
import styles from './ErrorPages.module.scss';

const useDocumentTitle = title => {
    useEffect(() => {
        const previous = document.title;
        document.title = title;
        return () => {
            document.title = previous;
        };
    }, [title]);
};

export const ErrorPages = ({siteKey}) => {
    const {t} = useTranslation('site-settings-error-pages');
    const language = useSelector(state => state.language);
    const {data, error, refetch} = useQuery(GET_ERROR_PAGES, {variables: {siteKey, language}, fetchPolicy: 'network-only'});
    const [savePages, {loading: isSaving}] = useMutation(SAVE_ERROR_PAGES);
    // The pages that Jahia stores, and the pages on the screen: they differ until the administrator saves
    const [stored, setStored] = useState(null);
    const [pages, setPages] = useState(null);
    const [message, setMessage] = useState(null);

    const title = t('label.sitesettingserrorpages');
    useDocumentTitle(`${title} | ${siteKey}`);

    const loaded = data?.siteErrorPages?.pages;
    useEffect(() => {
        if (loaded) {
            setStored(loaded);
            setPages(loaded);
        }
    }, [loaded]);

    const handleSelect = page => {
        if (!globalThis.CE_API?.openPicker) {
            setMessage({kind: 'error', text: t('errors.picker')});
            return;
        }

        globalThis.CE_API.openPicker({
            type: 'page',
            value: page.missing ? undefined : page.pageId,
            site: siteKey,
            lang: language,
            isMultiple: false,
            setValue: ([node]) => {
                if (!isPageOfSite(node, siteKey)) {
                    setMessage({kind: 'error', text: t('errors.foreignPage')});
                    return;
                }

                const selected = toErrorPage(page.status, node);
                setPages(current => replacePage(current, selected));
                setMessage({kind: 'info', text: t('messages.selected', {status: page.status, title: selected.title})});
            }
        });
    };

    const handleRemove = page => {
        setPages(current => replacePage(current, toEmptyErrorPage(page.status)));
        setMessage({kind: 'info', text: t('messages.removed', {status: page.status})});
    };

    const handleCancel = () => {
        setPages(stored);
        setMessage({kind: 'info', text: t('messages.cancelled')});
    };

    const handleSave = async () => {
        // Empty the live regions, so that a second identical result is announced again
        setMessage(null);
        try {
            const result = await savePages({variables: {siteKey, language, changes: getChanges(stored, pages)}});
            const saved = result.data.siteErrorPages.save;
            setStored(saved.pages);
            setPages(saved.pages);
            setMessage(saved.published ?
                {kind: 'success', text: t('messages.saved')} :
                {kind: 'error', text: t('errors.notPublished')});
        } catch {
            setMessage({kind: 'error', text: t('errors.save')});
        }
    };

    if (!pages) {
        return (
            <LayoutContent hasPadding className={styles.ssep_layout} header={<Header title={title}/>}>
                {error ? (
                    <Paper className={styles.ssep_card}>
                        <p role="alert" className={styles.ssep_missing}>{t('errors.load')}</p>
                        <Button size="big" label={t('label.retry')} onClick={() => refetch()}/>
                    </Paper>
                ) : <p><output>{t('label.loading')}</output></p>}
            </LayoutContent>
        );
    }

    return (
        <LayoutContent
            hasPadding
            className={styles.ssep_layout}
            header={(
                <Header
                    title={title}
                    mainActions={(
                        <>
                            <Button data-ssep-action="cancel" size="big" variant="ghost" label={t('label.cancel')} isDisabled={isSaving} onClick={handleCancel}/>
                            <Button data-ssep-action="save" size="big" label={t(isSaving ? 'label.saving' : 'label.save')} isDisabled={isSaving} onClick={handleSave}/>
                        </>
                    )}
                />
            )}
        >
            <Message message={message}/>
            <Paper className={styles.ssep_card}>
                <div data-ssep-role="settings">
                    <p className={styles.ssep_description}>{t('label.description')}</p>
                    <ErrorPagesTable pages={pages} isDisabled={isSaving} onSelect={handleSelect} onRemove={handleRemove}/>
                </div>
            </Paper>
        </LayoutContent>
    );
};

ErrorPages.propTypes = {
    siteKey: PropTypes.string.isRequired
};
