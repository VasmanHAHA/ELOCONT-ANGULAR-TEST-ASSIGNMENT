import {
  Component,
  effect,
  inject,
  input,
  output,
  viewChild,
  ElementRef,
  computed,
  untracked,
  signal,
  InputSignal,
  OutputEmitterRef,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { OverlayModule } from '@angular/cdk/overlay';
import { FormsModule } from '@angular/forms';
import { DropdownItem } from './models/dropdown-item';
import { DropdownNode } from './components/dropdown-node/dropdown-node';
import { DropdownStore, SEARCH_KEY } from './services/dropdown-store.service';
import { DropdownProcessor } from './services/dropdown-processor.service';
import { DropdownController } from './services/dropdown-controller.service';

/**
 * Компонент выпадающего списка с поддержкой рекурсивных групп,
 * поиска и навигации с клавиатуры.
 *
 * @template T Тип данных, расширяющий DropdownItem.
 */
@Component({
  selector: 'dropdown',
  standalone: true,
  imports: [CommonModule, OverlayModule, DropdownNode, FormsModule],
  templateUrl: './dropdown.html',
  styleUrl: './dropdown.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DropdownStore, DropdownProcessor, DropdownController],
})
export class Dropdown<T extends DropdownItem = DropdownItem> {
  /**
   * Массив элементов данных для отображения.
   * Элемент должен реализовывать интерфейс DropdownItem (label: string, value: string).
   * @type {InputSignal<T[]>}
   */
  public items: InputSignal<T[]> = input.required<T[]>();

  /**
   * Текст, отображаемый в заголовке при отсутствии выбора.
   * @type {InputSignal<string>}
   * @default 'Выберите элемент'
   */
  public placeholder: InputSignal<string> = input<string>('Выберите элемент');

  /**
   * Режим множественного выбора элементов.
   * @type {InputSignal<boolean>}
   * @default false
   */
  public multipleSelect: InputSignal<boolean> = input<boolean>(false);

  /**
   * Отображение строки поиска внутри выпадающей панели.
   * @type {InputSignal<boolean>}
   * @default false
   */
  public hasSearch: InputSignal<boolean> = input<boolean>(false);

  /**
   * Разрешает закрытие панели при клике мимо выпадающего списка или потере фокуса.
   * @type {InputSignal<boolean>}
   * @default true
   */
  public dismissable: InputSignal<boolean> = input<boolean>(true);

  /**
   * Событие, возникающее при изменении набора выбранных элементов.
   * Возвращает массив T[], одиночный объект T или null.
   * @type {OutputEmitterRef<T | T[] | null>}
   */
  public change: OutputEmitterRef<T | T[] | null> = output<T | T[] | null>();

  protected readonly store = inject(DropdownStore<T>);
  protected readonly controller = inject(DropdownController<T>);
  protected readonly processor = inject(DropdownProcessor);

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  private readonly dropdownElement = viewChild<ElementRef<HTMLDivElement>>('dropdownElement');
  private readonly viewport = viewChild<ElementRef<HTMLDivElement>>('viewport');

  private readonly lastSerializedSelection = signal<string>('');
  private isFirstEmit: boolean = true;

  protected readonly viewContext = {
    label: () => this.store.label(),
    isOpen: () => this.store.isOpen(),
    searchQuery: () => this.store.searchQuery(),
    isSearchFocused: () => this.store.isSearchFocused(),
    filteredItems: computed(() =>
      this.processor.filterTreeByQuery(this.store.items(), this.store.searchQuery())
    ),
    updateSearch: (query: string) => this.controller.updateSearch(query),
  };

  private itemsSyncEffect = effect(() => {
    const incomingItems = this.items();
    untracked(() => this.store.rawItems.set(incomingItems));
    
    const workableCopy = this.processor.createWorkableCopy(incomingItems);
    const itemsWithDisabledCascade = this.processor.getTreeWithDisabledInfo(workableCopy, false);
    const currentItemsInStore = untracked(() => this.store.items());
    const finalizedTree = this.getFinalizedTreeState(itemsWithDisabledCascade, currentItemsInStore);
    this.store.items.set(finalizedTree);
  });

  private settingsSyncEffect = effect(() => {
    this.store.multiple.set(this.multipleSelect());
    this.store.placeholder.set(this.placeholder());
  });

  private uiEffect = effect(() => {
    const isOpen = this.store.isOpen();
    const isSearchFocused = this.store.isSearchFocused();
    const focusedKey = this.store.focusedKey();

    if (!isOpen) {
      return;
    }

    this.manageDomFocus(isSearchFocused);
    this.syncScrollPosition(focusedKey);
  });

  private outputEmitEffect = effect(() => {
    const selected = this.store.selectedItems();

    if (!this.checkIfSelectionChanged(selected)) {
      return;
    }

    if (this.shouldSuppressInitialEmit(selected)) {
      return;
    }

    const outputValue = this.getFormattedOutput(selected);
    untracked(() => this.change.emit(outputValue));
  });

protected onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Tab') {
      if (this.store.isOpen() && this.dismissable()) {
        this.dropdownElement()?.nativeElement.focus();
        this.store.isOpen.set(false);
        this.store.focusedKey.set(null);
      }

      return;
    }

    const controlledKeys = ['ArrowDown', 'ArrowUp', 'Enter', 'Escape', ' '];

    if (!controlledKeys.includes(event.key)) {
      return;
    }

    if (event.key === ' ' && this.store.isOpen() && this.store.isSearchFocused()) {
      return;
    }

    event.preventDefault();

    if (this.store.isOpen()) {
      this.handleOpenedDropdownNavigation(event.key);
    } else {
      this.handleClosedDropdownNavigation(event.key);
    }
  }

  private getFinalizedTreeState(newItems: T[], oldItems: T[]): T[] {
    if (oldItems.length > 0) {
      return this.processor.getTreeWithRestoredStates(oldItems, newItems);
    }

    return newItems;
  }

  private manageDomFocus(isSearchFocused: boolean): void {
    if (isSearchFocused) {
      setTimeout(() => {
        this.searchInput()?.nativeElement.focus();
      });
    } else {
      this.dropdownElement()?.nativeElement.focus();
    }
  }

  private syncScrollPosition(focusedKey: string | null): void {
    if (!focusedKey || focusedKey === SEARCH_KEY) {
      return;
    }

    setTimeout(() => {
      const container = this.viewport()?.nativeElement;
      const focusedElement = container?.querySelector('.focused');
      focusedElement?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  private checkIfSelectionChanged(selected: T[]): boolean {
    const serialized = selected.map((item) => item.value).join('|');
    const hasChanged = serialized !== this.lastSerializedSelection();

    if (hasChanged) {
      this.lastSerializedSelection.set(serialized);
    }

    return hasChanged;
  }

  private shouldSuppressInitialEmit(selected: T[]): boolean {
    if (this.isFirstEmit) {
      this.isFirstEmit = false;

      if (selected.length === 0) {
        return true;
      }
    }

    return false;
  }

  private getFormattedOutput(selected: T[]): T | T[] | null {
    const rawItems = this.store.rawItems();
    const originalSelection = selected
      .map(item => this.processor.findOriginalByValue(rawItems, item.value))
      .filter((i): i is T => !!i);

    if (this.multipleSelect()) {
      return originalSelection;
    }

    return originalSelection[0] || null;
  }

  private handleOpenedDropdownNavigation(key: string): void {
    switch (key) {
      case 'ArrowDown':
        this.controller.moveFocus('down', this.hasSearch());
        break;
      case 'ArrowUp':
        this.controller.moveFocus('up', this.hasSearch());
        break;
      case 'Enter':
      case ' ':
        this.executeEnterKeyAction();
        break;
      case 'Escape':
        this.store.isOpen.set(false);
        break;
    }
  }

  private handleClosedDropdownNavigation(key: string): void {
    const activationKeys = ['Enter', 'ArrowDown', 'ArrowUp', ' '];

    if (activationKeys.includes(key)) {
      this.controller.toggle(this.hasSearch());
    }
  }

  private executeEnterKeyAction(): void {
    const currentFocusedKey = this.store.focusedKey();
    const visibleList = this.controller.visibleItems();
    const focusedItem = visibleList.find(
      (item) => this.store.getItemKey(item) === currentFocusedKey
    );

    this.controller.selectFocused();

    const isLeafNode = Boolean(focusedItem && !focusedItem.items);
    const shouldClose = !this.multipleSelect() && isLeafNode;

    if (shouldClose) {
      this.store.isOpen.set(false);
    }
  }
}