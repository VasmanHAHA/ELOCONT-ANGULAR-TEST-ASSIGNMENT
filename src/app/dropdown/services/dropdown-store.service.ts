import { computed, Injectable, signal } from '@angular/core';
import { DropdownItem } from '../models/dropdown-item';

export const SEARCH_KEY = 'SEARCH_INPUT';

@Injectable()
export class DropdownStore<T extends DropdownItem = DropdownItem> {
  public readonly rawItems = signal<T[]>([]);
  
  public readonly items = signal<T[]>([]);
  public readonly multiple = signal(false);
  public readonly placeholder = signal('Выберите элемент');
  public readonly isOpen = signal(false);
  public readonly searchQuery = signal('');
  public readonly focusedKey = signal<string | null>(null);

  public readonly isSearchFocused = computed(() => this.focusedKey() === SEARCH_KEY);
  public readonly selectedItems = computed(() => this.findSelected(this.items()));

  public readonly label = computed(() => {
    const selected = this.selectedItems();
    if (selected.length === 0) return this.placeholder();
    if (this.multiple()) {
      return selected.length === 1
        ? selected[0].label
        : `Выбрано несколько элементов (${selected.length})`;
    }
    return selected[0].label;
  });

  public isFocused(node: T): boolean {
    return this.focusedKey() === this.getItemKey(node);
  }

  public getItemKey(node: T | null): string | null {
    return node ? node.value : null;
  }

  private findSelected(nodes: T[]): T[] {
    return nodes.flatMap((node) => {
      if (node.isSelected && !node.items) {
        return [node];
      }
      if (node.items) {
        return this.findSelected(node.items as T[]);
      }
      return [];
    });
  }
}