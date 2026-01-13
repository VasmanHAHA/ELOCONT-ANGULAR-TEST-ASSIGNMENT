import { Injectable } from '@angular/core';
import { DropdownItem } from '../models/dropdown-item';

@Injectable()
export class DropdownProcessor {
  public createWorkableCopy<T extends DropdownItem>(items: T[]): T[] {
    return items.map(
      (item) =>
        ({
          label: item.label,
          value: item.value,
          isDisabled: item.isDisabled,
          isExpanded: item.isExpanded,
          isSelected: item.isSelected,
          items: item.items ? this.createWorkableCopy(item.items as T[]) : undefined,
        } as T)
    );
  }

  public findOriginalByValue<T extends DropdownItem>(items: T[], value: string): T | undefined {
    for (const item of items) {
      if (item.value === value) {
        return item;
      }
      if (item.items) {
        const found = this.findOriginalByValue(item.items as T[], value);
        if (found) {
          return found;
        }
      }
    }
    return undefined;
  }

  public getTreeWithDisabledInfo<T extends DropdownItem>(
    items: T[],
    isParentDisabled: boolean
  ): T[] {
    return items.map((item) => {
      const isDisabled = isParentDisabled || Boolean(item.isDisabled);

      return {
        ...item,
        isDisabled,
        items: item.items ? this.getTreeWithDisabledInfo(item.items, isDisabled) : undefined,
      };
    });
  }

  public getTreeWithRestoredStates<T extends DropdownItem>(oldItems: T[], newItems: T[]): T[] {
    return newItems.map((newItem) => {
      const oldItem = this.findMatchingItem(oldItems, newItem);

      return {
        ...newItem,
        isSelected: this.resolveSelection(oldItem, newItem),
        isExpanded: oldItem?.isExpanded ?? newItem.isExpanded,
        items: newItem.items
          ? this.getTreeWithRestoredStates(oldItem?.items ?? [], newItem.items)
          : undefined,
      };
    });
  }

  public getTreeWithToggledSelection<T extends DropdownItem>(
    items: T[],
    targetValue: string,
    isMultiple: boolean
  ): T[] {
    return items.map((item) => {
      const isTarget = item.value === targetValue;
      let isSelected = Boolean(item.isSelected);

      if (isTarget) {
        isSelected = isMultiple ? !item.isSelected : true;
      } else if (!isMultiple && !item.items) {
        isSelected = false;
      }

      return {
        ...item,
        isSelected,
        items: item.items
          ? this.getTreeWithToggledSelection(item.items, targetValue, isMultiple)
          : undefined,
      };
    });
  }

  public getTreeWithToggledExpansion<T extends DropdownItem>(items: T[], targetValue: string): T[] {
    return items.map((item) => {
      const isTarget = item.value === targetValue;
      const isExpanded = isTarget ? !item.isExpanded : item.isExpanded;

      return {
        ...item,
        isExpanded,
        items: item.items? this.getTreeWithToggledExpansion(item.items, targetValue): undefined,
      };
    });
  }

  public filterTreeByQuery<T extends DropdownItem>(items: T[], query: string): T[] {
    const cleanQuery = query.trim().toLowerCase();

    if (!cleanQuery) {
      return items;
    }

    return items
      .map((item) => this.processNodeFiltering(item, cleanQuery))
      .filter((item): item is T => item !== null);
  }

  public getTreeWithExpandedSearch<T extends DropdownItem>(items: T[], query: string): T[] {
    const cleanQuery = query.trim().toLowerCase();

    if (!cleanQuery) {
      return items;
    }

    return items.map((item) => ({
      ...item,
      isExpanded: this.checkMatchInBranch(item, cleanQuery),
      items: item.items ? this.getTreeWithExpandedSearch(item.items, query) : undefined,
    }));
  }

  private isGroup(item: DropdownItem): boolean {
    return Boolean(item.items?.length);
  }

  private isSameItem(a: DropdownItem, b: DropdownItem): boolean {
    return a === b || (a.label === b.label && a.value === b.value);
  }

  private findMatchingItem<T extends DropdownItem>(list: T[], target: T): T | undefined {
    return list.find((item) => this.isSameItem(item, target));
  }

  private resolveSelection(oldItem: DropdownItem | undefined, newItem: DropdownItem): boolean {
    if (!oldItem) {
      return Boolean(newItem.isSelected);
    }

    if (newItem.isDisabled) {
      return false;
    }

    return Boolean(oldItem.isSelected);
  }

  private processNodeFiltering<T extends DropdownItem>(item: T, query: string): T | null {
    if (this.isGroup(item) && item.items) {
      const filteredChildren = this.filterTreeByQuery(item.items, query);

      if (filteredChildren.length > 0) {
        return { ...item, items: filteredChildren, isExpanded: item.isExpanded };
      }

      return null;
    }

    if (item.label.toLowerCase().includes(query)) {
      return item;
    }

    return null;
  }

  private checkMatchInBranch(node: DropdownItem, query: string): boolean {
    const isSelfMatch = node.label.toLowerCase().includes(query);

    if (isSelfMatch) {
      return true;
    }

    return Boolean(node.items?.some((child) => this.checkMatchInBranch(child, query)));
  }
}
