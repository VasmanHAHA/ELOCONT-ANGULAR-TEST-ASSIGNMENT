import { DropdownItem } from "../../app/dropdown/models/dropdown-item";

export interface Area extends DropdownItem {
  value: string;
  district: string;
}