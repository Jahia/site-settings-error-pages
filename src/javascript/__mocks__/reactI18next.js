import en from '../locales/en.json';

// The English texts, so that a test reads what the administrator reads
const t = (key, values = {}) => {
    const text = key.replace(/^.*:/, '').split('.').reduce((node, part) => node?.[part], en);
    if (typeof text !== 'string') {
        throw new Error(`No translation for ${key}`);
    }

    return text.replace(/{{(\w+)}}/g, (_, name) => values[name]);
};

export const useTranslation = () => ({t});
