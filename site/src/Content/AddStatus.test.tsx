import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import BooksDashboard from './books/BooksDashboard';
import VideoGamesDashboard from './games/VideoGamesDashboard';
import { LanguageProvider } from '../Services/Language';

const mockAddBook = jest.fn();
const mockAddGame = jest.fn();
const mockBook = { title: 'Book', googleBooksId: 'book', author: 'Author', isbn: null, thumbnail: null, openLibraryId: null };
const mockGame = { title: 'Game', gameId: 'game', developer: 'Developer', thumbnail: null };

jest.mock('../Services/hooks/useGridDensity', () => () => ({ density: 'comfortable', setDensity: jest.fn() }));
jest.mock('../Services/hooks/books/useBookSearch', () => ({ useBookSearch: () => ({ data: [], isLoading: false }) }));
jest.mock('../Services/hooks/games/useGameSearch', () => ({ useGameSearch: () => ({ data: [], isLoading: false }) }));
jest.mock('../Services/hooks/books/useAddCurrentRead', () => ({ useAddCurrentRead: () => ({ addCurrentRead: jest.fn() }) }));
jest.mock('../Services/hooks/games/useAddCurrentGame', () => ({ useAddCurrentGame: () => ({ addCurrentGame: jest.fn() }) }));
jest.mock('../Services/hooks/books/useAddBook', () => ({ useAddBook: () => ({ addBook: mockAddBook }) }));
jest.mock('../Services/hooks/games/useAddGame', () => ({ useAddGame: () => ({ addGame: mockAddGame }) }));
jest.mock('../Services/hooks/books/useCurrentRead', () => ({ useCurrentRead: () => ({ currentRead: { id: 'existing' } }) }));
jest.mock('../Services/hooks/games/useCurrentGame', () => ({ useCurrentGame: () => ({ currentGame: { id: 'existing' } }) }));
jest.mock('../Services/hooks/books/useBooks', () => ({ useBooks: () => ({ books: [] }) }));
jest.mock('../Services/hooks/games/useGames', () => ({ useGames: () => ({ games: [] }) }));
jest.mock('../UI/CurrentReadCard/CurrentReadCard', () => () => <div>Current book</div>);
jest.mock('../UI/CurrentGameCard/CurrentGameCard', () => () => <div>Current game</div>);
jest.mock('../UI/BookSearchAutocomplete/BookSearchAutocomplete', () => ({ onSelect }: any) => (
  <button onClick={() => onSelect(mockBook)}>Select book</button>
));
jest.mock('../UI/GameSearchAutocomplete/GameSearchAutocomplete', () => ({ onSelect }: any) => (
  <button onClick={() => onSelect(mockGame)}>Select game</button>
));
jest.mock('../UI/CompletionDialog/CompletionDialog', () => ({ open, onConfirm }: any) =>
  open ? <button onClick={() => onConfirm(8, 'Great')}>Confirm completion</button> : null
);

beforeEach(() => {
  mockAddBook.mockClear();
  mockAddGame.mockClear();
});

test.each([
  ['book', BooksDashboard, mockAddBook, mockBook, 'Reading'],
  ['game', VideoGamesDashboard, mockAddGame, mockGame, 'Playing'],
])('%s can be added with any status even when a current item exists', (kind, Dashboard, add, item, active) => {
  render(<Dashboard />);
  const statusSelect = screen.getByLabelText('Status');
  fireEvent.click(screen.getByText(`Select ${kind}`));
  expect(add).toHaveBeenLastCalledWith(item, 'Pending');

  for (const [label, value] of [['On Hold', 'OnHold'], [active, active]]) {
    fireEvent.mouseDown(statusSelect);
    fireEvent.click(screen.getByRole('option', { name: label }));
    fireEvent.click(screen.getByText(`Select ${kind}`));
    expect(add).toHaveBeenLastCalledWith(item, value);
  }

  fireEvent.mouseDown(statusSelect);
  fireEvent.click(screen.getByRole('option', { name: 'Completed' }));
  fireEvent.click(screen.getByText(`Select ${kind}`));
  fireEvent.click(screen.getByText('Confirm completion'));
  expect(add).toHaveBeenLastCalledWith(item, 'Completed', 8, 'Great');
});

test('translated status labels retain the API status values', () => {
  document.cookie = 'language=ca; Path=/';
  render(<LanguageProvider><BooksDashboard /></LanguageProvider>);
  fireEvent.mouseDown(screen.getByLabelText('Estat'));
  fireEvent.click(screen.getByRole('option', { name: 'En pausa' }));
  fireEvent.click(screen.getByText('Select book'));
  expect(mockAddBook).toHaveBeenLastCalledWith(mockBook, 'OnHold');
  document.cookie = 'language=; Max-Age=0; Path=/';
});
