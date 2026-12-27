import { createRef } from 'react';
import { expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '.';

test('Enter, Space and a click each activate it once', async () => {
  const onClick = vi.fn();
  render(<Button onClick={onClick}>Pay now</Button>);
  await userEvent.tab();
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Pay now' }));
  await userEvent.keyboard('{Enter}');
  await userEvent.keyboard(' ');
  await userEvent.click(screen.getByRole('button'));
  expect(onClick).toHaveBeenCalledTimes(3);
});

test('disabled: it does nothing and leaves the tab order', async () => {
  const onClick = vi.fn();
  render(<Button disabled onClick={onClick}>Pay now</Button>);
  await userEvent.click(screen.getByRole('button'));
  await userEvent.tab();
  expect(onClick).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(document.body);
});

test('it does not submit a form unless asked to', async () => {
  const onSubmit = vi.fn((e: { preventDefault(): void }) => e.preventDefault());
  render(<form onSubmit={onSubmit}><Button>Cancel</Button><Button type="submit">Send</Button></form>);
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(onSubmit).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

test('it passes on a ref, a class name and the options the stylesheet reads', () => {
  const ref = createRef<HTMLButtonElement>();
  render(<Button ref={ref} className="mine">Pay now</Button>);
  expect(ref.current?.className).toBe('ds-button mine');
  expect(ref.current?.dataset).toMatchObject({ variant: 'primary', size: 'md' });
});
