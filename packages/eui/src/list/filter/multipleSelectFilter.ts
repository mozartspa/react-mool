import { useTranslate } from "@react-mool/core"
import { t } from "../../i18n"
import { SelectProps } from "../../select"

type MultipleSelectFilterProps = Pick<SelectProps, "selectAll" | "selectOnly">

/**
 * "Select all" and the "select only this item" button of the options, on by default
 * in the multiple select filters. `false` turns them off.
 */
export function useMultipleSelectFilterProps(
  props: MultipleSelectFilterProps
): MultipleSelectFilterProps {
  const translate = useTranslate()
  return {
    selectAll: props.selectAll ?? translate(t.eui.filter.select_all),
    selectOnly: props.selectOnly ?? translate(t.eui.filter.select_only),
  }
}
