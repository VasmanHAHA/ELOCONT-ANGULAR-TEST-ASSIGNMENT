import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { Dropdown } from './dropdown/dropdown';
import { areas, districts } from '../shared/data';
import { appendAreasToDistricts } from '../shared/utils/appenAreasToDistricts';
import { District } from '../shared/models/district';
import { Area } from '../shared/models/area';
import { DistrictWithAreas } from '../shared/models/district-with-areas';
import { cities } from '../shared/cities-data';
import { DropdownItem } from './dropdown/models/dropdown-item';

type DistrictOrArea = DistrictWithAreas | Area;

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [Dropdown, JsonPipe],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  public readonly rawDistrictsList = signal<District[]>(districts);

  public readonly districts = computed<DropdownItem[]>(() => {
    return this.rawDistrictsList().map((district) => ({
      ...district,
      isSelected: true,
    }));
  });

  public readonly selectedDistricts = signal<District[] | null>(null);
  public readonly selectedAreas = signal<Area[] | null>(null);

  public readonly districtsWithAreas = computed<DropdownItem[]>(() => {
    const districtsWithAreas = appendAreasToDistricts(areas, this.rawDistrictsList());
    const selectedValues = this.getSelectedDistrictValues(this.selectedDistricts());
    return this.applyDistrictsAvailability(districtsWithAreas, selectedValues);
  });

  public selectDistricts(districts: DropdownItem | DropdownItem[] | null): void {
    if (!districts || !Array.isArray(districts) || !districts.length) {
      this.selectedDistricts.set(null);
      return;
    }
    this.selectedDistricts.set(districts);
  }

  public selectAreas(items: DropdownItem | DropdownItem[] | null): void {
    if (!items || !Array.isArray(items) || !items.length) {
      this.selectedAreas.set(null);
      return;
    }
    const areas = items.filter(this.isArea);
    this.selectedAreas.set(areas);
  }

  private getSelectedDistrictValues(selection: District[] | null): string[] | null {
    if (!selection || selection.length === 0) {
      return null;
    }
    return selection.map((item) => item.value);
  }

  private applyDistrictsAvailability(
    districtsWithAreas: DistrictWithAreas[],
    selectedValues: string[] | null
  ): DistrictWithAreas[] {
    const activeDistrictIds = selectedValues ?? [];
    return districtsWithAreas.map((district) => ({
      ...district,
      isDisabled: !activeDistrictIds.includes(district.value),
    }));
  }

  private isArea(item: DropdownItem): item is Area {
    return 'district' in item;
  }

  public cities = signal(cities);

  public selectAriasInCities(event: any) {
    console.log(event);
  }
}
