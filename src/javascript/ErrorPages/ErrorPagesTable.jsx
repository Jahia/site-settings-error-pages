import React from 'react';
import PropTypes from 'prop-types';
import {useTranslation} from 'react-i18next';
import {Button} from '@jahia/moonstone';
import styles from './ErrorPages.module.scss';

const selectButtonId = status => `ssep-select-${status}`;

const PageName = ({page}) => {
    const {t} = useTranslation('site-settings-error-pages');
    if (!page.pageId) {
        return <span data-ssep-role="no-page" className={styles.ssep_noPage}>{t('label.noPage')}</span>;
    }

    if (page.missing) {
        return <span data-ssep-role="missing-page" className={styles.ssep_missing}>{t('label.missing')}</span>;
    }

    return (
        <>
            <span data-ssep-role="page-title" className={styles.ssep_pageTitle}>{page.title}</span>
            <span className={styles.ssep_path}>{page.path}</span>
        </>
    );
};

const pagePropType = PropTypes.shape({
    status: PropTypes.string.isRequired,
    pageId: PropTypes.string,
    title: PropTypes.string,
    path: PropTypes.string,
    missing: PropTypes.bool
});

PageName.propTypes = {
    page: pagePropType.isRequired
};

export const ErrorPagesTable = ({pages, isDisabled, onSelect, onRemove}) => {
    const {t} = useTranslation('site-settings-error-pages');

    const handleRemove = page => {
        // The button that has the focus goes away with the page
        document.getElementById(selectButtonId(page.status))?.focus();
        onRemove(page);
    };

    return (
        <table className={styles.ssep_table}>
            <caption className={styles.ssep_srOnly}>{t('label.caption')}</caption>
            <thead>
                <tr>
                    <th scope="col">{t('label.status')}</th>
                    <th scope="col">{t('label.page')}</th>
                    <th scope="col">{t('label.actions')}</th>
                </tr>
            </thead>
            <tbody>
                {pages.map(page => {
                    const {status} = page;
                    const action = page.pageId ? 'modify' : 'select';
                    return (
                        <tr key={status} data-ssep-status={status}>
                            <th scope="row">
                                <span className={styles.ssep_status}>{status}</span>
                                <span className={styles.ssep_statusName}>{t(`statuses.${status}`)}</span>
                            </th>
                            <td><PageName page={page}/></td>
                            <td>
                                <div className={styles.ssep_actions}>
                                    <Button
                                        id={selectButtonId(status)}
                                        data-ssep-action="select"
                                        size="big"
                                        variant="outlined"
                                        label={t(`label.${action}`)}
                                        aria-label={t(`label.${action}For`, {status})}
                                        isDisabled={isDisabled}
                                        onClick={() => onSelect(page)}
                                    />
                                    {page.pageId && (
                                        <Button
                                            data-ssep-action="clear"
                                            size="big"
                                            variant="ghost"
                                            color="danger"
                                            label={t('label.remove')}
                                            aria-label={t('label.removeFor', {status})}
                                            isDisabled={isDisabled}
                                            onClick={() => handleRemove(page)}
                                        />
                                    )}
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
};

ErrorPagesTable.propTypes = {
    pages: PropTypes.arrayOf(pagePropType).isRequired,
    isDisabled: PropTypes.bool.isRequired,
    onSelect: PropTypes.func.isRequired,
    onRemove: PropTypes.func.isRequired
};
