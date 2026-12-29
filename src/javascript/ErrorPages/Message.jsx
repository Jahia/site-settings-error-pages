import React from 'react';
import PropTypes from 'prop-types';
import styles from './ErrorPages.module.scss';

/**
 * The result of the last action. The two live regions are always in the page, so that a screen reader
 * announces each new text. The visible text is hidden from it, to avoid a second reading.
 */
export const Message = ({message}) => (
    <>
        <div role="status" aria-live="polite" className={styles.ssep_srOnly}>
            {message && message.kind !== 'error' ? message.text : ''}
        </div>
        <div role="alert" aria-live="assertive" className={styles.ssep_srOnly}>
            {message?.kind === 'error' ? message.text : ''}
        </div>
        {message && (
            <div aria-hidden="true" data-ssep-message={message.kind} className={`${styles.ssep_message} ${styles[`ssep_message_${message.kind}`]}`}>
                {message.text}
            </div>
        )}
    </>
);

Message.propTypes = {
    message: PropTypes.shape({
        kind: PropTypes.oneOf(['success', 'error', 'info']).isRequired,
        text: PropTypes.string.isRequired
    })
};
