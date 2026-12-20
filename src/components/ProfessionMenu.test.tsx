import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ProfessionMenu } from './ProfessionMenu';

it('opens Shopkeeper as a submenu and chooses a shop without an intermediate selection', () => {
  const onChange = vi.fn();
  render(<ProfessionMenu profession="Student" subcategory="" onChange={onChange} />);
  const trigger = screen.getByRole('button', { name: /^Profession or type of shop/ });
  fireEvent.click(trigger);
  expect(screen.queryByRole('menu', { name: 'Types of shop' })).toBeNull();
  fireEvent.click(screen.getByRole('menuitem', { name: 'Shopkeeper' }));
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('menuitemradio', { name: 'Beauty parlour' }));
  expect(onChange).toHaveBeenCalledWith({ profession: 'Shopkeeper', subcategory: 'Beauty parlour' });
  expect(screen.queryByRole('menu')).toBeNull();
  expect(trigger).toHaveFocus();
});

it('supports arrow navigation, typeahead, and Escape one level at a time', () => {
  render(<ProfessionMenu profession="Student" subcategory="" onChange={vi.fn()} />);
  const trigger = screen.getByRole('button', { name: /^Profession or type of shop/ });
  fireEvent.keyDown(trigger, { key: 'ArrowDown' });
  const student = screen.getByRole('menuitemradio', { name: 'Student' });
  expect(student).toHaveFocus();
  fireEvent.keyDown(student, { key: 'End' });
  expect(screen.getByRole('menuitemradio', { name: 'Other' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
  fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
  const shop = screen.getByRole('menuitem', { name: 'Shopkeeper' });
  expect(shop).toHaveFocus();
  fireEvent.keyDown(shop, { key: 'ArrowRight' });
  expect(screen.getByRole('menuitemradio', { name: 'Wood related' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: 'b' });
  expect(screen.getByRole('menuitemradio', { name: 'Battery and solar panel related Items' })).toHaveFocus();
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  expect(screen.queryByRole('menu', { name: 'Types of shop' })).toBeNull();
  expect(shop).toHaveFocus();
  fireEvent.keyDown(shop, { key: 'Escape' });
  expect(screen.queryByRole('menu')).toBeNull();
  expect(trigger).toHaveFocus();
});

it('dismisses on an outside click, and disabled fields cannot open', () => {
  const { rerender } = render(<ProfessionMenu profession="Student" subcategory="" onChange={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: /^Profession or type of shop/ }));
  fireEvent.pointerDown(document.body);
  expect(screen.queryByRole('menu')).toBeNull();
  rerender(<ProfessionMenu profession="Student" subcategory="" disabled onChange={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: /^Profession or type of shop/ }));
  expect(screen.queryByRole('menu')).toBeNull();
});
