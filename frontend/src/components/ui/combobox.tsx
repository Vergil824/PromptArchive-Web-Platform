import * as React from "react"
import { cn } from "@/lib/utils"
import { ChevronDown } from "lucide-react"

export interface ComboboxOption {
  value: string
  label: string
}

interface ComboboxProps {
  options: ComboboxOption[]
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
}

export function Combobox({
  options,
  value,
  onValueChange,
  placeholder = "Select option...",
  className,
  disabled = false,
}: ComboboxProps) {
  const datalistId = React.useId()

  // Determine selected option by current value (id)
  const selectedOption = React.useMemo(
    () => options.find((option) => option.value === value),
    [options, value]
  )

  // Show label when known, otherwise echo raw value (or empty)
  const [displayValue, setDisplayValue] = React.useState<string>(
    selectedOption ? selectedOption.label : (value || "")
  )

  React.useEffect(() => {
    if (selectedOption) {
      setDisplayValue(selectedOption.label)
    } else {
      setDisplayValue(value || "")
    }
  }, [selectedOption, value])

  const commitIfMatched = (raw: string) => {
    const matched = options.find(
      (o) => o.label === raw || o.value === raw
    )
    if (matched) {
      onValueChange?.(matched.value)
      setDisplayValue(matched.label)
      return true
    }
    return false
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputVal = e.target.value
    setDisplayValue(inputVal)
  }

  const handleBlur = () => {
    if (displayValue.trim() === "") {
      // Empty → clear selection
      if (value) {
        // revert to current selection label if exists
        if (selectedOption) setDisplayValue(selectedOption.label)
      }
      return
    }
    if (!commitIfMatched(displayValue)) {
      // Not matched → revert to current selection label or clear
      if (selectedOption) setDisplayValue(selectedOption.label)
      else setDisplayValue("")
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (!commitIfMatched(displayValue)) {
        if (selectedOption) setDisplayValue(selectedOption.label)
        else setDisplayValue("")
      }
    }
  }

  return (
    <div className="relative">
      <input
        list={datalistId}
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        className={cn(
          // Match SelectTrigger styles exactly
          "combobox-input flex h-9 w-full items-center justify-between rounded-md bg-[#f3f3f5] px-3 py-2 pr-8 text-sm placeholder:text-[#717182] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer appearance-none",
          className
        )}
      />
      <ChevronDown className="h-4 w-4 opacity-50 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <datalist id={datalistId}>
        {options.map((o) => (
          <option key={o.value} value={o.label} />
        ))}
      </datalist>
    </div>
  )
}

