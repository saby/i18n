import IModule from 'I18n/interfaces/IModule';

/**
 * Интерфейс глобального окружения wasaby.
 */
export default interface IWasabyGlobal {
    wsConfig: {
        IS_BUILDER: boolean;
    };
    contents: {
        buildnumber: string;
        modules: {
            [key: string]: IModule;
        };
        availableLanguage?: object;
        defaultLanguage?: string;
    };
}
