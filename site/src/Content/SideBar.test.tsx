import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import SideBar from './SideBar';

function Navigation({ isMobile }: { isMobile: boolean }) {
  const [open, setOpen] = useState(true);
  const location = useLocation();

  return (
    <>
      <SideBar isMobile={isMobile} mobileOpen={open} onClose={() => setOpen(false)} />
      <output aria-label="Current path">{location.pathname}</output>
    </>
  );
}

test.each([
  ['About', '/'],
  ['Interests', '/hobbies'],
  ['Work', '/work'],
  ['Dashboard', '/dashboard'],
])('selecting %s closes the mobile menu and navigates', async (label, path) => {
  render(<MemoryRouter><Navigation isMobile /></MemoryRouter>);

  fireEvent.click(screen.getByRole('link', { name: label }));

  expect(screen.getByLabelText('Current path')).toHaveTextContent(path);
  await waitFor(() => {
    expect(screen.queryByRole('link', { name: label })).not.toBeInTheDocument();
  });
});

test('desktop navigation keeps the permanent menu visible', () => {
  render(<MemoryRouter><Navigation isMobile={false} /></MemoryRouter>);

  fireEvent.click(screen.getByRole('link', { name: 'Work' }));

  expect(screen.getByLabelText('Current path')).toHaveTextContent('/work');
  expect(screen.getByRole('link', { name: 'Work' })).toBeVisible();
});
