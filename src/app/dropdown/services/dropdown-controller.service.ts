import { inject, Injectable, computed } from '@angular/core';
import { DropdownStore, SEARCH_KEY } from './dropdown-store.service';
import { DropdownProcessor } from './dropdown-processor.service';
import { DropdownItem } from '../models/dropdown-item';

@Injectable()
export class DropdownController<T extends DropdownItem = DropdownItem> {
  private store = inject(DropdownStore<T>);
  private processor = inject(DropdownProcessor);

  public visibleItems = computed(() => {
    const filteredTree = this.processor.filterTreeByQuery(this.store.items(), this.store.searchQuery());
    return this.flattenVisibleItems(filteredTree);
  });

  public toggle(hasSearch: boolean): void {
    const isOpening = !this.store.isOpen();
    this.store.isOpen.set(isOpening);

    if (isOpening) {
      this.initializeStateOnOpen(hasSearch);
    } else {
      this.store.focusedKey.set(null);
    }
  }

  public updateSearch(query: string): void {
    this.store.searchQuery.set(query);
    this.store.items.update((items) => 
      query.trim() ? this.processor.getTreeWithExpandedSearch(items, query) : items
    );
  }

  public select(item: T): void {
    if (item.isDisabled || item.items) {
      return;
    }

    this.store.items.update((currentItems) =>
      this.processor.getTreeWithToggledSelection(currentItems, item.value, this.store.multiple())
    );

    if (!this.store.multiple()) {
      this.store.isOpen.set(false);
      this.store.focusedKey.set(null);
    }
  }

  public toggleExpand(item: T): void {
    this.store.items.update((currentItems) =>
      this.processor.getTreeWithToggledExpansion(currentItems, item.value)
    );
  }

  public selectFocused(): void {
    if (this.store.isSearchFocused()) {
      return;
    }

    const currentKey = this.store.focusedKey();
    const focusedItem = this.visibleItems().find((i) => this.store.getItemKey(i) === currentKey);

    if (focusedItem) {
      if (focusedItem.items) {
        this.toggleExpand(focusedItem);
      } else {
        this.select(focusedItem);
      }
    }
  }

  public moveFocus(direction: 'up' | 'down', hasSearch: boolean): void {
    const list = this.visibleItems();
    const currentKey = this.store.focusedKey();
    const currentIndex = list.findIndex((item) => this.store.getItemKey(item) === currentKey);
    const isAtSearch = currentKey === SEARCH_KEY;

    if (direction === 'down') {
      this.handleNavigationDown(currentIndex, isAtSearch, hasSearch, list);
    } else {
      this.handleNavigationUp(currentIndex, isAtSearch, hasSearch, list);
    }
  }

  private handleNavigationDown(index: number, atSearch: boolean, hasSearch: boolean, list: T[]): void {
    if (atSearch) {
      this.jumpToFirstVisibleItem(list, hasSearch);
    } else if (index === list.length - 1) {
      this.jumpToSearchOrStart(list, hasSearch, true);
    } else {
      this.setNextFocusableItem(index + 1, 'down', list, hasSearch);
    }
  }

  private handleNavigationUp(index: number, atSearch: boolean, hasSearch: boolean, list: T[]): void {
    if (atSearch) {
      this.jumpToLastVisibleItem(list);
    } else if (index === 0) {
      this.jumpToSearchOrEnd(list, hasSearch, false);
    } else {
      this.setNextFocusableItem(index - 1, 'up', list, hasSearch);
    }
  }

  private jumpToFirstVisibleItem(list: T[], hasSearch: boolean): void {
    if (list.length > 0) {
      this.setNextFocusableItem(0, 'down', list, hasSearch);
    }
  }

  private jumpToLastVisibleItem(list: T[]): void {
    if (list.length > 0) {
      this.setNextFocusableItem(list.length - 1, 'up', list, false);
    }
  }

  private jumpToSearchOrStart(list: T[], hasSearch: boolean, fromDown: boolean): void {
    if (hasSearch) {
      this.store.focusedKey.set(SEARCH_KEY);
    } else {
      const target = fromDown ? list[0] : list[list.length - 1];
      this.store.focusedKey.set(this.store.getItemKey(target));
    }
  }

  private jumpToSearchOrEnd(list: T[], hasSearch: boolean, fromTop: boolean): void {
    if (hasSearch) {
      this.store.focusedKey.set(SEARCH_KEY);
    } else {
      const target = fromTop ? list[0] : list[list.length - 1];
      this.store.focusedKey.set(this.store.getItemKey(target));
    }
  }

  private setNextFocusableItem(index: number, direction: 'up' | 'down', list: T[], hasSearch: boolean): void {
    const item = list[index];
    if (!item) {
      return;
    }
    const isAvailable = !item.isDisabled || Boolean(item.items);
    if (isAvailable) {
      this.store.focusedKey.set(this.store.getItemKey(item));
    } else {
      const nextIndex = direction === 'down' ? index + 1 : index - 1;
      if (nextIndex < 0 || nextIndex >= list.length) {
        this.jumpToSearchOrStart(list, hasSearch, direction === 'down');
      } else {
        this.setNextFocusableItem(nextIndex, direction, list, hasSearch);
      }
    }
  }

  private initializeStateOnOpen(hasSearch: boolean): void {
    this.store.searchQuery.set('');
    if (hasSearch) {
      this.store.focusedKey.set(SEARCH_KEY);
    } else {
      const first = this.visibleItems().find((item) => !item.isDisabled || item.items);
      this.store.focusedKey.set(this.store.getItemKey(first || null));
    }
  }

  private flattenVisibleItems(items: T[]): T[] {
    return items.flatMap((item) => {
      if (!item.items || !item.isExpanded) {
        return [item];
      }
      return [item, ...this.flattenVisibleItems(item.items as T[])];
    });
  }
}