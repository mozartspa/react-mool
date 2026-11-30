import {
  EuiFilterButton,
  EuiFilterGroup,
  EuiIcon,
  EuiInputPopover,
  EuiPopover,
  EuiPopoverProps,
  EuiPopoverTitle,
  EuiSelectable,
  EuiSelectableOption,
  EuiSelectableOptionsListProps,
  EuiSelectableProps,
  EuiText,
  useEuiI18n,
  useEuiTheme,
} from "@elastic/eui"
import { ReactNode, SyntheticEvent, useMemo, useRef, useState } from "react"
import { SelectOptionList } from "./SelectOptionList"
import { useUpdateEffect } from "rooks"

const DEFAULT_EMPTY_VALUE = () => undefined

const SELECT_ALL_KEY = "$$$__SELECT_ALL__&&&"

export type SelectOption<T = any> = {
  value: T
  label: string
  searchableLabel?: string
  disabled?: boolean
  inputDisplay?: ReactNode
  dropdownDisplay?: ReactNode
  append?: ReactNode
  prepend?: ReactNode
  isGroupLabel?: boolean
}

export type SelectProps<T = any> = {
  id?: string
  options: SelectOption<T>[]
  label?: ReactNode
  placeholder?: string
  searchable?: boolean
  popoverMode?: "attached" | "detached"
  popoverProps?: Partial<EuiPopoverProps> & {
    anchorPosition?: "downLeft" | "downRight" | "downCenter"
  }
  emptyValue?: () => T | null | undefined
  hasDividers?: boolean
  fullWidth?: boolean
  style?: React.CSSProperties
  className?: string
  searchListProps?: Partial<EuiSelectableOptionsListProps>
  onBlur?: () => void
  isDisabled?: boolean
  isLoading?: boolean
  isClearable?: boolean
  renderSearchOption?: (opt: SelectOption<T>, searchValue: string) => ReactNode
  /** Label of the "select all" option, first in the list. Multiple only. */
  selectAll?: string | false
  /**
   * Label of the button, in each option, selecting only that option. The button
   * shows on the hovered or focused option. Multiple only.
   */
  selectOnly?: string | false
  onSelectAll?: (isSelectAllChecked: boolean) => void
  getIsSelectedAll?: (
    selectedOptions: SelectOption<T>[],
    allOptions: SelectOption<T>[]
  ) => boolean
  updateValueOnOptionsChange?: boolean
} & (
  | {
      multiple?: false
      value?: T
      onChange?: (value: T | undefined) => void
    }
  | {
      multiple: true
      value?: T[]
      onChange?: (values: T[]) => void
    }
)

function defaultGetIsSelectedAll(
  selectedOptions: SelectOption[],
  allOptions: SelectOption[]
) {
  // Don't consider options with isGroupLabel true
  return (
    selectedOptions.filter((o) => !o.isGroupLabel).length ===
    allOptions.filter((o) => !o.isGroupLabel).length
  )
}

export const Select = <T extends any>(props: SelectProps<T>) => {
  const {
    id,
    options,
    label,
    placeholder,
    searchable,
    popoverMode = props.searchable ? "detached" : "attached",
    popoverProps,
    multiple,
    value,
    emptyValue = DEFAULT_EMPTY_VALUE,
    hasDividers,
    fullWidth,
    style,
    className,
    searchListProps,
    renderSearchOption,
    onChange,
    onBlur,
    isDisabled,
    isLoading,
    isClearable = false,
    selectAll,
    selectOnly,
    onSelectAll,
    getIsSelectedAll = defaultGetIsSelectedAll,
    updateValueOnOptionsChange = false,
  } = props

  const [isPopoverOpen, setPopoverOpen] = useState(false)

  const hasSelectAll = multiple && selectAll ? true : false

  // Latest `onChange`, so that the options do not change with it
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  // `append` of the option, with the "select only" button if enabled
  const optionAppend = useMemo(() => {
    if (!multiple || !selectOnly) {
      return (o: SelectOption<T>) => o.append
    }
    return (o: SelectOption<T>) => {
      if (o.isGroupLabel || o.disabled) {
        return o.append
      }
      return (
        <>
          {o.append}
          <SelectOnlyButton
            label={selectOnly}
            onClick={() => (onChangeRef.current as any)?.([o.value])}
          />
        </>
      )
    }
  }, [multiple, selectOnly])

  const togglePopover = () => setPopoverOpen((val) => !val)

  const closePopover = () => {
    setPopoverOpen(false)
    onBlur?.()
  }

  // options keys
  const selectOptionKeys = useMemo(() => {
    return options.map((o) => JSON.stringify(o.value))
  }, [options])

  // selected options
  const selectedOptions = useMemo(() => {
    if (multiple) {
      return options.filter(
        (o) => Array.isArray(value) && value.includes && value.includes(o.value)
      )
    } else {
      return options.find((o) => value === o.value)
    }
  }, [options, value, multiple])

  // select option list options
  const selectOptionsListOptions = useMemo(() => {
    const opts = options.map((o) => ({ ...o, append: optionAppend(o) }))
    if (hasSelectAll && selectAll) {
      const selectAllOption: SelectOption = {
        label: selectAll,
        value: SELECT_ALL_KEY,
      }
      return [selectAllOption, ...opts]
    } else {
      return opts
    }
  }, [options, hasSelectAll, selectAll, optionAppend])

  const isSelectedAll = useMemo(() => {
    if (hasSelectAll) {
      if (Array.isArray(selectedOptions)) {
        return getIsSelectedAll(selectedOptions, options)
      }
    }
    return false
  }, [hasSelectAll, selectedOptions, options, getIsSelectedAll])

  // options for EuiSelectable
  const selectableOptions = useMemo(() => {
    const opts = options.map((o, index) => {
      const isChecked = Array.isArray(value) ? value.includes(o.value) : value === o.value
      const opt: EuiSelectableOption = {
        key: selectOptionKeys[index],
        label: o.label,
        searchableLabel: o.searchableLabel,
        disabled: o.disabled,
        checked: isChecked ? "on" : undefined,
        append: optionAppend(o),
        prepend: o.prepend,
        isGroupLabel: o.isGroupLabel,
        data: {
          __original: o,
        },
      }
      return opt
    })

    if (hasSelectAll && selectAll) {
      opts.splice(0, 0, {
        key: SELECT_ALL_KEY,
        label: selectAll,
        checked: isSelectedAll ? "on" : undefined,
      })
    }

    return opts
  }, [
    options,
    value,
    selectOptionKeys,
    hasSelectAll,
    selectAll,
    isSelectedAll,
    optionAppend,
  ])

  const onChangeSafe = (
    valueOrValues: T | (T | null | undefined)[] | null | undefined
  ) => {
    // Cast to any because TS cannot understand that if not `multiple` then `onChange` should accept a single item
    onChange?.(valueOrValues as any)
  }

  const defaultOnSelectAll = (isSelectedAllChecked: boolean) => {
    onChangeSafe(isSelectedAllChecked ? options.map((o) => o.value) : [])
  }

  const handleSelectAll = onSelectAll ?? defaultOnSelectAll

  // selected option values
  const selectedOptionValues = useMemo(() => {
    let values: T[] = []
    if (Array.isArray(selectedOptions)) {
      values = selectedOptions.map((o) => o.value)
    } else if (selectedOptions != null) {
      values = [selectedOptions.value]
    } else {
      values = []
    }

    if (hasSelectAll && isSelectedAll) {
      values.push(SELECT_ALL_KEY as T)
    }

    return values
  }, [selectedOptions, hasSelectAll, isSelectedAll])

  // Update value on options change if the currently selected value(s) is not present in the new options list
  useUpdateEffect(() => {
    if (!updateValueOnOptionsChange || isLoading) {
      return
    }

    const shouldUpdateValueOnOptionsChange = () => {
      if (multiple) {
        return (
          Array.isArray(value) && value.some((v) => !options.some((o) => o.value === v))
        )
      } else {
        return value != null && !options.some((o) => o.value === value)
      }
    }

    if (shouldUpdateValueOnOptionsChange()) {
      if (multiple) {
        const newValue = Array.isArray(value)
          ? value.filter((v) => options.some((o) => o.value === v))
          : []
        onChangeSafe(newValue)
      } else {
        const newValue = options.some((o) => o.value === value) ? value : emptyValue()
        onChangeSafe(newValue)
      }
    }
  }, [options, updateValueOnOptionsChange, isLoading])

  const keyToOptionValue = (key: string) => {
    const index = selectOptionKeys.indexOf(key)
    const value = index !== -1 ? options[index].value : emptyValue()
    return value
  }

  const handleSelectableChange = (nextOptions: EuiSelectableOption[]) => {
    if (props.multiple) {
      const wasSelectedAllChecked =
        !isSelectedAll &&
        nextOptions.find((o) => o.key === SELECT_ALL_KEY)?.checked === "on"

      const wasSelectedAllUnchecked =
        isSelectedAll &&
        nextOptions.find((o) => o.key === SELECT_ALL_KEY)?.checked !== "on"

      if (wasSelectedAllChecked) {
        return handleSelectAll(true)
      } else if (wasSelectedAllUnchecked) {
        return handleSelectAll(false)
      } else {
        const newValue = nextOptions
          .filter((o) => o.checked === "on" && o.key !== SELECT_ALL_KEY)
          .map((o) => keyToOptionValue(o.key!))
        onChangeSafe(newValue)
      }
    } else {
      const selectedKey = nextOptions.find((o) => o.checked === "on")?.key
      const newValue = selectedKey != null ? keyToOptionValue(selectedKey) : emptyValue()
      onChangeSafe(newValue)
      closePopover()
    }
  }

  const handleOptionChange = (option: SelectOption, selected: boolean) => {
    if (multiple) {
      let newValue = Array.isArray(value) ? [...value] : []

      const wasSelectedAllChecked = option.value === SELECT_ALL_KEY && selected
      const wasSelectedAllUnchecked = option.value === SELECT_ALL_KEY && !selected

      if (wasSelectedAllChecked) {
        return handleSelectAll(true)
      } else if (wasSelectedAllUnchecked) {
        return handleSelectAll(false)
      } else if (selected) {
        newValue = [...newValue, option.value]
      } else {
        newValue = newValue.filter((o) => o !== option.value)
      }
      onChangeSafe(newValue)
    } else {
      onChangeSafe(selected ? option.value : emptyValue())
      closePopover()
    }
  }

  const hasValue = Array.isArray(selectedOptions)
    ? selectedOptions.length > 0
    : selectedOptions != null
  const showClearButton = isClearable && hasValue && !isDisabled && !isLoading

  const handleClear = () => {
    onChangeSafe(multiple ? [] : emptyValue())
    onBlur?.()
  }

  function renderSelectedOption(option: SelectOption) {
    const { label, inputDisplay } = option
    return inputDisplay || label
  }

  function renderButton() {
    const button = renderFilterButton()
    if (!isClearable) {
      return button
    }
    // Always wrap when clearable, so that the button is not remounted when the value changes
    return (
      <div className={showClearButton ? "muiSelect--clearable" : undefined}>
        {button}
        {showClearButton && <SelectClearButton onClick={handleClear} />}
      </div>
    )
  }

  function renderFilterButton() {
    if (Array.isArray(selectedOptions)) {
      const isActive = selectedOptions.length > 0
      return (
        <EuiFilterGroup fullWidth>
          <EuiFilterButton
            id={id}
            iconType="arrowDown"
            hasActiveFilters={isActive}
            numActiveFilters={selectedOptions.length}
            numFilters={isActive ? options.length : 0}
            isSelected={isPopoverOpen}
            onClick={togglePopover}
            isDisabled={isDisabled}
            isLoading={isLoading}
          >
            {label}
          </EuiFilterButton>
        </EuiFilterGroup>
      )
    } else {
      return (
        <EuiFilterGroup fullWidth>
          <EuiFilterButton
            id={id}
            iconType="arrowDown"
            hasActiveFilters={false}
            onClick={togglePopover}
            isDisabled={isDisabled}
            isLoading={isLoading}
          >
            {selectedOptions ? (
              renderSelectedOption(selectedOptions)
            ) : (
              <EuiText color="subdued" size="s">
                {placeholder}
              </EuiText>
            )}
          </EuiFilterButton>
        </EuiFilterGroup>
      )
    }
  }

  function renderContent() {
    if (searchable) {
      const renderOption: EuiSelectableProps["renderOption"] = renderSearchOption
        ? (opt, searchValue) => {
            const oOpt = opt.data?.__original ?? (opt as any).__original
            return oOpt ? renderSearchOption(oOpt, searchValue) : opt.label
          }
        : undefined

      return (
        <EuiSelectable
          options={selectableOptions}
          searchable={searchable}
          singleSelection={!multiple}
          onChange={handleSelectableChange}
          listProps={{ onFocusBadge: false, ...searchListProps }}
          renderOption={renderOption}
        >
          {(list, search) => (
            <>
              <EuiPopoverTitle paddingSize="s">{search}</EuiPopoverTitle>
              {list}
            </>
          )}
        </EuiSelectable>
      )
    } else {
      return (
        <SelectOptionList
          options={selectOptionsListOptions}
          selectedValues={selectedOptionValues}
          onOptionChange={handleOptionChange}
          hasDividers={hasDividers}
        />
      )
    }
  }

  if (popoverMode === "attached") {
    return (
      <EuiInputPopover
        input={renderButton()}
        isOpen={isPopoverOpen}
        closePopover={closePopover}
        panelPaddingSize="none"
        fullWidth={fullWidth}
        style={style}
        className={className}
        repositionOnScroll={true}
        anchorPosition="downRight"
        {...popoverProps}
      >
        {renderContent()}
      </EuiInputPopover>
    )
  } else {
    return (
      <EuiPopover
        button={renderButton()}
        isOpen={isPopoverOpen}
        closePopover={closePopover}
        panelPaddingSize="none"
        display={fullWidth ? "block" : "inlineBlock"}
        style={style}
        className={className}
        repositionOnScroll={true}
        anchorPosition="downRight"
        {...popoverProps}
      >
        {renderContent()}
      </EuiPopover>
    )
  }
}

// A span, not a button: in SelectOptionList the option is itself a button
const SelectOnlyButton = ({ label, onClick }: { label: string; onClick: () => void }) => {
  return (
    <span
      className="muiSelect__selectOnly"
      role="button"
      title={label}
      aria-label={label}
      onClick={(ev: SyntheticEvent) => {
        // Do not toggle the option
        ev.stopPropagation()
        ev.preventDefault()
        onClick()
      }}
    >
      <EuiIcon type="pin" size="s" />
    </span>
  )
}

// Replicates EuiFormControlLayoutClearButton (used by EuiComboBox), which is not exported by EUI
const SelectClearButton = ({ onClick }: { onClick: () => void }) => {
  const { euiTheme, colorMode } = useEuiTheme()
  const ariaLabel = useEuiI18n("euiFormControlLayoutClearButton.label", "Clear input")

  return (
    <button
      type="button"
      className="muiSelect__clearButton"
      aria-label={ariaLabel}
      onClick={onClick}
      style={{
        backgroundColor:
          colorMode === "DARK" ? euiTheme.colors.darkShade : euiTheme.colors.mediumShade,
      }}
    >
      <EuiIcon
        type="cross"
        size="m"
        style={{
          transform: "scale(0.5)",
          fill: euiTheme.colors.emptyShade,
          stroke: euiTheme.colors.emptyShade,
          strokeWidth: euiTheme.size.xxs,
        }}
      />
    </button>
  )
}
