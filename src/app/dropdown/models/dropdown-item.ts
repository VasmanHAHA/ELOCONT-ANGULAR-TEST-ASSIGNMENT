export interface DropdownItem {
  /** Текст, отображаемый в списке */
  label: string;
  /** Уникальный идентификатор элемента */
  value: string;
  /** Состояние доступности элемента */
  isDisabled?: boolean;
  /** Состояние раскрытия (для групп) */
  isExpanded?: boolean;
  /** Состояние выбора */
  isSelected?: boolean;
  /** Вложенные элементы (делают элемент группой) */
  items?: DropdownItem[];
  /** Дополнительные пользовательские свойства */
  [key: string]: any;
}
