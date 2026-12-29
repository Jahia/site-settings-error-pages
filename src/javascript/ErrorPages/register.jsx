import React from 'react';
import {registry} from '@jahia/ui-extender';
import {ErrorPages} from './ErrorPages';

export default () => {
    registry.add('adminRoute', 'site-settings-error-pages', {
        targets: ['administration-sites:10'],
        icon: window.jahia.moonstone.toIconComponent('SiteWeb'),
        label: 'site-settings-error-pages:label.sitesettingserrorpages',
        isSelectable: true,
        requireModuleInstalledOnSite: 'site-settings-error-pages',
        // The key gives each site its own state when the administrator switches site
        render: ({match}) => <ErrorPages key={match.params.site} siteKey={match.params.site}/>
    });
};
