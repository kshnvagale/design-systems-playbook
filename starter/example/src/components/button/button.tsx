import type { ComponentPropsWithRef } from 'react';

// Fixed by specs/button.bindings.json, like every value in build/web/components/button.css.
type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: 'primary';
  size?: 'md';
};

/**
 * The system's Button on the web. A native <button>, so focus, Enter, Space and the disabled state
 * come from the browser. The look is the generated stylesheet; this file only picks the options.
 */
export function Button({ variant = 'primary', size = 'md', type = 'button', className, ...rest }: ButtonProps) {
  return <button {...rest} type={type} className={['ds-button', className].filter(Boolean).join(' ')} data-variant={variant} data-size={size} />;
}
