import {gql} from '@apollo/client';

export const GET_ERROR_PAGES = gql`
    query siteErrorPages($siteKey: String!, $language: String) {
        siteErrorPages {
            pages(siteKey: $siteKey, language: $language) {
                status
                pageId
                title
                path
                missing
            }
        }
    }
`;

export const SAVE_ERROR_PAGES = gql`
    mutation saveSiteErrorPages($siteKey: String!, $changes: [InputSiteErrorPage!]!, $language: String) {
        siteErrorPages {
            save(siteKey: $siteKey, changes: $changes, language: $language) {
                published
                pages {
                    status
                    pageId
                    title
                    path
                    missing
                }
            }
        }
    }
`;
