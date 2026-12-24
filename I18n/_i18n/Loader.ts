import IContext from '../interfaces/IContext';
import ILoadingsHistory from '../interfaces/ILoadingsHistory';
import IDictionary from '../interfaces/IDictionary';
import IModule from '../interfaces/IModule';
import ILangConfig from '../interfaces/ILangConfig';
import IRegionConfig from '../interfaces/IRegionConfig';
import type { langCode, regionCode } from '../interfaces/IAvailableCodes';

interface ILocalizationResources {
    dictionary: langCode[];
    css: langCode[];
}

interface ILangConfigFile {
    default: ILangConfig;
}

/**
 * Загрузчик ресурсов локализации.
 * @public
 * @author Кудрявцев И.С.
 */
class Loader {
    history: ILoadingsHistory = {
        contexts: {},
        languages: {},
        regions: {},
    };

    constructor(private availableContexts: Record<string, IModule>) {}

    /**
     * Стандартный загрузчик, requirejs.
     * @param url Имя загружаемого ресурса.
     */
    load<T>(url: string): Promise<T> {
        return import(url);
    }

    region(
        code: regionCode,
        load: (url: string) => ReturnType<Loader['region']> = this.load<IRegionConfig>
    ): Promise<IRegionConfig> {
        this.history.regions[code] = `LocalizationConfigs/localization_configs/region/${code}.json`;

        return load(this.history.regions[code]);
    }

    async language(
        code: langCode,
        load: (url: string) => Promise<ILangConfigFile> = this.load<ILangConfigFile>
    ): Promise<ILangConfig> {
        this.history.languages[code] = `I18n/locales/${code}`;

        return (await load(this.history.languages[code])).default;
    }

    async context(contextName: string, requiredLanguages: langCode[]): Promise<IContext> {
        if (this.availableContexts.hasOwnProperty(contextName)) {
            const requireResources = this.getRequiredResources(contextName, requiredLanguages);
            const loadableDictionaries = [];
            const loadableCss = [];
            const context: IContext = {};

            for (const dictionary of requireResources.dictionary) {
                loadableDictionaries.push(this.dictionary(contextName, dictionary));
            }

            for (const css of requireResources.css) {
                loadableCss.push(this.style(contextName, css));
            }

            const [dictionaries] = await Promise.all([
                Promise.all(loadableDictionaries),
                Promise.all(loadableCss),
            ]);

            for (const [code, dictionary] of dictionaries) {
                context[code] = dictionary || {};
            }

            return context;
        } else {
            return {};
        }
    }

    /**
     * Загружает словарь интерфейсного модуля.
     * @param contextName Имя интрефесного модуля.
     * @param lang Язык, для которого надо загрузить ресурс.
     * @param load Функция загрузчик.
     */
    async dictionary(
        contextName: string,
        lang: langCode,
        load: (url: string) => Promise<IDictionary> = this.load<IDictionary>
    ): Promise<[langCode, IDictionary]> {
        const url = `${this.normalizeContextName(contextName)}/lang/${lang}/${lang}.json`;

        this.addContextInHistory(url, contextName, lang, 'dictionary');

        return [lang, await load(url)];
    }

    /**
     * Загружает локализуемые стили интерфейсного модуля.
     * @param contextName Имя интерфейсного модуля.
     * @param languageCode Язык, для которого надо загрузить ресурс.
     * @param load Функция загрузчик.
     */
    style(
        contextName: string,
        languageCode: langCode,
        load: (url: string) => Promise<void> = this.load<void>
    ): Promise<void> {
        const url = `${this.normalizeContextName(
            contextName
        )}/lang/${languageCode}/${languageCode}`;

        this.addContextInHistory(url, contextName, languageCode, 'style');

        return load(`css!${url}`);
    }

    private addContextInHistory(
        value: string,
        contextName: string,
        languageCode: langCode,
        type: 'dictionary' | 'style'
    ): void {
        if (!this.history.contexts[contextName]) {
            this.history.contexts[contextName] = {};
        }

        if (!this.history.contexts[contextName][languageCode]) {
            this.history.contexts[contextName][languageCode] = {};
        }

        this.history.contexts[contextName][languageCode][type] = value;
    }

    private normalizeContextName(contextName: string): string {
        if (contextName === 'WS.Deprecated') {
            return 'Deprecated';
        }

        return contextName;
    }

    private getRequiredResources(
        contextName: string,
        requiredLanguages: langCode[]
    ): ILocalizationResources {
        const context = this.availableContexts[contextName];
        const resources: ILocalizationResources = {
            dictionary: [],
            css: [],
        };

        if (!(context?.dict || context?.cssDict)) {
            return resources;
        }

        const { dict = [], cssDict = [] } = context;

        for (const languageCode of requiredLanguages) {
            if (dict.includes(languageCode)) {
                resources.dictionary.push(languageCode);
            }

            if (cssDict.includes(languageCode)) {
                resources.css.push(languageCode);

                continue;
            }

            //TODO совместимость пока не появился cssDict.
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            //@ts-expect-error
            if (dict.includes(`${languageCode}.css`)) {
                resources.css.push(languageCode);
            }
        }

        return resources;
    }
}

export default Loader;
