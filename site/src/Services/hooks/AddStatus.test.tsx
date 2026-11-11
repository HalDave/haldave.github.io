import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from 'react-query';
import { useAddBook } from './books/useAddBook';
import { useAddGame } from './games/useAddGame';

const book = { title: 'Book', googleBooksId: 'book', author: 'Author', isbn: null, thumbnail: null, openLibraryId: null };
const game = { title: 'Game', gameId: 'game', developer: 'Developer', thumbnail: null };

beforeEach(() => {
  jest.spyOn(global, 'fetch').mockResolvedValue({ ok: true } as Response);
});

afterEach(() => jest.restoreAllMocks());

test('book save sends the selected status and completion details', async () => {
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const { result } = renderHook(() => useAddBook(), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await act(async () => result.current.addBook(book, 'Completed', 8, 'Great'));
  expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)).toMatchObject({
    status: 'Completed', rating: 8, opinion: 'Great',
  });
  expect(invalidate).toHaveBeenCalledWith('currentRead');
  expect(invalidate).toHaveBeenCalledWith('Hobbies');
});

test('game save sends the selected status and refreshes the current game and list', async () => {
  const client = new QueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const { result } = renderHook(() => useAddGame(), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await act(async () => result.current.addGame(game, 'OnHold'));
  expect(JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body)).toMatchObject({ status: 'OnHold' });
  expect(invalidate).toHaveBeenCalledWith('currentGame');
  expect(invalidate).toHaveBeenCalledWith('Hobbies');
});
