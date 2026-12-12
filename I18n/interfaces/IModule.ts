import { langCode } from './IAvailableCodes';

/**
 * Интерфейс объектов, содержащие информацию о доступных ресурсах локализации для интрефейсного модуля.
 * @public
 * @author Кудрявцев И.С.
 */
export default interface IModule {
    buildnumber?: string;
    path?: string;
    dict?: langCode[];
    cssDict?: langCode[];
    service?: string;
}
