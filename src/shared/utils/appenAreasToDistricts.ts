import { Area } from '../models/area';
import { District } from '../models/district';
import { DistrictWithAreas } from '../models/district-with-areas';

export function appendAreasToDistricts(areas: Area[], districts: District[]): DistrictWithAreas[] {
  return districts.map((district) => ({
    ...district,
    items: areas.filter((area) => area.district === district.value),
  }));
}
