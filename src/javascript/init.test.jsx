import {registry} from '@jahia/ui-extender';
import i18next from 'i18next';
import {describe, expect, it, vi} from 'vitest';
import init from './init';
import de from './locales/de.json';
import en from './locales/en.json';
import es from './locales/es.json';
import fr from './locales/fr.json';

const keysOf = (node, prefix = '') => Object.entries(node)
    .flatMap(([key, value]) => (typeof value === 'string' ? [prefix + key] : keysOf(value, `${prefix}${key}.`)));

describe('init', () => {
    it('registers the menu entry of the site administration once the texts are loaded', async () => {
        window.jahia = {moonstone: {toIconComponent: name => `icon:${name}`}};
        vi.spyOn(i18next, 'loadNamespaces').mockResolvedValue();
        init();
        await registry.get('callback', 'site-settings-error-pages').callback();

        expect(i18next.loadNamespaces).toHaveBeenCalledWith('site-settings-error-pages');
        const route = registry.get('adminRoute', 'site-settings-error-pages');
        expect(route).toMatchObject({
            icon: 'icon:SiteWeb',
            label: 'site-settings-error-pages:label.sitesettingserrorpages',
            isSelectable: true,
            requireModuleInstalledOnSite: 'site-settings-error-pages'
        });
        expect(route.targets).toEqual([{id: 'administration-sites', priority: 10}]);
        expect(route.render({match: {params: {site: 'acme'}}})).toMatchObject({key: 'acme', props: {siteKey: 'acme'}});
    });

    it.each([['de', de], ['es', es], ['fr', fr]])('has every text in %s', (_, texts) => {
        expect(keysOf(texts)).toEqual(keysOf(en));
    });
});
