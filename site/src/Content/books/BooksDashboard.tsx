import React, { useState } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CurrentReadCard from '../../UI/CurrentReadCard/CurrentReadCard';
import BookSearchAutocomplete from '../../UI/BookSearchAutocomplete/BookSearchAutocomplete';
import FeedbackSnackbar from '../../UI/FeedbackSnackbar/FeedbackSnackbar';
import BookCard from '../../UI/BookCard/BookCard';
import GridDensityToggle from '../../UI/GridDensityToggle/GridDensityToggle';
import CompletionDialog from '../../UI/CompletionDialog/CompletionDialog';
import { BookSearchResult, BookStatus } from '../../Types/types';
import useGridDensity from '../../Services/hooks/useGridDensity';
import { useBookSearch } from '../../Services/hooks/books/useBookSearch';
import { useAddCurrentRead } from '../../Services/hooks/books/useAddCurrentRead';
import { useAddBook } from '../../Services/hooks/books/useAddBook';
import { useCurrentRead } from '../../Services/hooks/books/useCurrentRead';
import { useBooks } from '../../Services/hooks/books/useBooks';
import { useLanguage } from '../../Services/Language';

const BooksDashboard = () => {
  const { t } = useLanguage();
  const [inputValue, setInputValue] = useState('');
  const [tbrInput, setTbrInput] = useState('');
  const [status, setStatus] = useState<BookStatus>('Pending');
  const [completedBook, setCompletedBook] = useState<BookSearchResult | null>(null);
  const { data: bookResults, isLoading: isSearching } = useBookSearch(inputValue);
  const { data: tbrResults, isLoading: isTbrSearching } = useBookSearch(tbrInput);
  const { addCurrentRead, isLoading: isSaving, error: saveError, success } = useAddCurrentRead();
  const { addBook, isLoading: isTbrSaving, error: tbrError, success: tbrSuccess } = useAddBook();
  const { currentRead, isLoading: isLoadingCurrent } = useCurrentRead();
  const { books, isLoading: isLoadingBooks } = useBooks();
  const { density, setDensity } = useGridDensity();

  return (
    <>
      <Typography variant="h5" sx={{ mb: 2 }}>{t("currentlyReading")}</Typography>
      {isLoadingCurrent ? (
        <CircularProgress />
      ) : currentRead ? (
        <CurrentReadCard item={currentRead} />
      ) : (
        <BookSearchAutocomplete
          inputValue={inputValue}
          options={bookResults}
          isLoading={isSearching || isSaving}
          onInputChange={setInputValue}
          onSelect={addCurrentRead}
        />
      )}

      <Divider sx={{ my: 4 }} />

      <Typography variant="h5" sx={{ mb: 2 }}>{t("addABook")}</Typography>
      <TextField
        select
        label={t("status")}
        value={status}
        onChange={(event) => setStatus(event.target.value as BookStatus)}
        sx={{ mb: 2, minWidth: 180 }}
      >
        <MenuItem value="Reading">{t("reading")}</MenuItem>
        <MenuItem value="Completed">{t("completed")}</MenuItem>
        <MenuItem value="OnHold">{t("onHold")}</MenuItem>
        <MenuItem value="Pending">{t("pending")}</MenuItem>
      </TextField>
      <BookSearchAutocomplete
        inputValue={tbrInput}
        options={tbrResults}
        isLoading={isTbrSearching || isTbrSaving}
        onInputChange={setTbrInput}
        onSelect={(book) => status === 'Completed' ? setCompletedBook(book) : addBook(book, status)}
      />
      <CompletionDialog
        open={completedBook !== null}
        onClose={() => setCompletedBook(null)}
        isLoading={isTbrSaving}
        onConfirm={(rating, opinion) => {
          if (completedBook) addBook(completedBook, 'Completed', rating, opinion);
          setCompletedBook(null);
        }}
      />

      <Divider sx={{ my: 4 }} />
      {isLoadingBooks ? (
        <CircularProgress />
      ) : (
        <>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1, px: 6 }}>
            <GridDensityToggle density={density} onChange={setDensity} />
          </Box>
          <Grid container columnSpacing={1} direction="row" sx={{ paddingRight: 6, paddingLeft: 6 }}>
            {books.map((item) => (
              <BookCard key={item.id} item={item} showActions density={density} />
            ))}
          </Grid>
        </>
      )}

      <FeedbackSnackbar open={success} message={t("bookSavedAsCurrentRead")} severity="success" />
      <FeedbackSnackbar open={!!saveError} message={saveError ? t(saveError) : ''} severity="error" autoHideDuration={4000} />
      <FeedbackSnackbar open={tbrSuccess} message={t("bookAddedToTheList")} severity="success" />
      <FeedbackSnackbar open={!!tbrError} message={tbrError ? t(tbrError) : ''} severity="error" autoHideDuration={4000} />
    </>
  );
};

export default BooksDashboard;
