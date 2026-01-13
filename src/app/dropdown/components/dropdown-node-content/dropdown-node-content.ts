import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'dropdown-node-content',
  standalone: true,
  templateUrl: './dropdown-node-content.html',
  styleUrl: './dropdown-node-content.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownNodeContent {
  label = input.required<string>();
  isSelected = input<boolean>(false);
  isGroup = input<boolean>(false);
  isDisabled = input<boolean>(false);
  isExpanded = input<boolean>(false);
  isFocused = input<boolean>(false);

  arrowIcon = computed(() => {
    if (!this.isGroup()) {
      return '';
    }
    return this.isExpanded() ? '▲' : '▼';
  });
}
