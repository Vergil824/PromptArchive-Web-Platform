import type { TextareaHTMLAttributes } from 'react';
import { useEffect, useRef } from 'react';

export function AutoResizeTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const adjust = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };

  useEffect(() => {
    adjust();
    // The dependency array includes props.value to re-adjust when value changes
  }, [props.value]);

  return (
    <textarea
      {...props}
      ref={ref}
      rows={3} // Start with 1 row, let JavaScript adjust
      style={{ ...(props.style || {}), overflow: 'hidden', resize: 'none' }}
      onChange={(e) => {
        if (props.onChange) {
          props.onChange(e);
        }
        adjust();
      }}
    />
  );
}
