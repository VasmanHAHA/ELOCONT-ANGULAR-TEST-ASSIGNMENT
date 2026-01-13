import { DropdownItem } from "../../app/dropdown/models/dropdown-item";
import { Area } from "./area";

export interface DistrictWithAreas extends DropdownItem {
  value: string;
  items: Area[];
}
