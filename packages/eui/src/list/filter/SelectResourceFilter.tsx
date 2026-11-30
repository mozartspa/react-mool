import { SelectResource, SelectResourceProps } from "../../select/SelectResource"
import {
  EmptyOptionProps,
  resolveSelectToWhere,
  useOptionsWithEmptyOption,
} from "./emptyOption"
import { Filter, FilterComponent, FilterComponentProps } from "./Filter"
import { useMultipleSelectFilterProps } from "./multipleSelectFilter"

export type SelectResourceFilterProps = FilterComponentProps &
  EmptyOptionProps &
  Omit<SelectResourceProps, "value" | "onChange" | "onBlur">

export const SelectResourceFilter: FilterComponent<SelectResourceFilterProps> = (
  props
) => {
  const { emptyOption, ...filterProps } = props
  const { toWhere, ...selectProps } = filterProps
  const prependOptions = useOptionsWithEmptyOption(props.prependOptions, emptyOption)
  const multipleProps = useMultipleSelectFilterProps(props)

  return (
    <Filter {...filterProps}>
      {(field) => (
        <SelectResource
          {...selectProps}
          {...multipleProps}
          prependOptions={prependOptions}
          value={field.value}
          onChange={(value: any) => {
            field.setValue(value)
          }}
          onBlur={() => field.setTouched()}
          updateValueOnOptionsChange={props.updateValueOnOptionsChange ?? true}
        />
      )}
    </Filter>
  )
}

SelectResourceFilter.resolveToWhere = resolveSelectToWhere

SelectResourceFilter.defaultProps = {
  emptyValue: () => undefined,
  popoverMode: "detached",
  isClearable: true,
}
