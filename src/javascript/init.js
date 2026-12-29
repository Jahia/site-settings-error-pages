import {registry} from '@jahia/ui-extender';
import i18next from 'i18next';
import register from './ErrorPages/register';

export default function init() {
    registry.add('callback', 'site-settings-error-pages', {
        targets: ['jahiaApp-init:50'],
        callback: async () => {
            await i18next.loadNamespaces('site-settings-error-pages');
            register();
        }
    });
}
