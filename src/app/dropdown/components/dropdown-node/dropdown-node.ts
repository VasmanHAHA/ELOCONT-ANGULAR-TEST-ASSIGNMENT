import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DropdownItem } from '../../models/dropdown-item';
import { DropdownStore } from '../../services/dropdown-store.service';
import { DropdownController } from '../../services/dropdown-controller.service';
import { DropdownNodeContent } from '../dropdown-node-content/dropdown-node-content';

@Component({
  selector: 'dropdown-node',
  standalone: true,
  imports: [CommonModule, DropdownNodeContent],
  templateUrl: './dropdown-node.html',
  styleUrl: './dropdown-node.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownNode {
  item = input.required<DropdownItem>();

  protected store = inject(DropdownStore);
  protected controller = inject(DropdownController);

  public readonly isGroup = computed(() => !!this.item().items?.length);

  onHandleClick() {
    const it = this.item();
    if (this.isGroup()) {
      this.controller.toggleExpand(it);
    } else if (!it.isDisabled) {
      this.controller.select(it);
    }
  }
}
