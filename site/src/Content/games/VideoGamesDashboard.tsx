import React, { useState } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CurrentGameCard from '../../UI/CurrentGameCard/CurrentGameCard';
import GameSearchAutocomplete from '../../UI/GameSearchAutocomplete/GameSearchAutocomplete';
import FeedbackSnackbar from '../../UI/FeedbackSnackbar/FeedbackSnackbar';
import GameCard from '../../UI/GameCard/GameCard';
import GridDensityToggle from '../../UI/GridDensityToggle/GridDensityToggle';
import CompletionDialog from '../../UI/CompletionDialog/CompletionDialog';
import { GameSearchResult, GameStatus } from '../../Types/types';
import useGridDensity from '../../Services/hooks/useGridDensity';
import { useGameSearch } from '../../Services/hooks/games/useGameSearch';
import { useAddCurrentGame } from '../../Services/hooks/games/useAddCurrentGame';
import { useAddGame } from '../../Services/hooks/games/useAddGame';
import { useCurrentGame } from '../../Services/hooks/games/useCurrentGame';
import { useGames } from '../../Services/hooks/games/useGames';
import { useLanguage } from '../../Services/Language';

const VideoGamesDashboard = () => {
  const { t } = useLanguage();
  const [gameInput, setGameInput] = useState('');
  const [tbpInput, setTbpInput] = useState('');
  const [status, setStatus] = useState<GameStatus>('Pending');
  const [completedGame, setCompletedGame] = useState<GameSearchResult | null>(null);
  const { data: gameResults, isLoading: isSearchingGames } = useGameSearch(gameInput);
  const { data: tbpResults, isLoading: isTbpSearching } = useGameSearch(tbpInput);
  const { addCurrentGame, isLoading: isSavingGame, error: saveGameError, success: gameSuccess } = useAddCurrentGame();
  const { addGame, isLoading: isTbpSaving, error: tbpError, success: tbpSuccess } = useAddGame();
  const { currentGame, isLoading: isLoadingCurrentGame } = useCurrentGame();
  const { games, isLoading: isLoadingGames } = useGames();
  const { density, setDensity } = useGridDensity();

  return (
    <>
      <Typography variant="h5" sx={{ mb: 2 }}>{t("currentlyPlaying")}</Typography>
      {isLoadingCurrentGame ? (
        <CircularProgress />
      ) : currentGame ? (
        <CurrentGameCard item={currentGame} />
      ) : (
        <GameSearchAutocomplete
          inputValue={gameInput}
          options={gameResults}
          isLoading={isSearchingGames || isSavingGame}
          onInputChange={setGameInput}
          onSelect={addCurrentGame}
        />
      )}

      <Divider sx={{ my: 4 }} />

      <Typography variant="h5" sx={{ mb: 2 }}>{t("addAGame")}</Typography>
      <TextField
        select
        label={t("status")}
        value={status}
        onChange={(event) => setStatus(event.target.value as GameStatus)}
        sx={{ mb: 2, minWidth: 180 }}
      >
        <MenuItem value="Playing">{t("playing")}</MenuItem>
        <MenuItem value="Completed">{t("completed")}</MenuItem>
        <MenuItem value="OnHold">{t("onHold")}</MenuItem>
        <MenuItem value="Pending">{t("pending")}</MenuItem>
      </TextField>
      <GameSearchAutocomplete
        inputValue={tbpInput}
        options={tbpResults}
        isLoading={isTbpSearching || isTbpSaving}
        onInputChange={setTbpInput}
        onSelect={(game) => status === 'Completed' ? setCompletedGame(game) : addGame(game, status)}
      />
      <CompletionDialog
        open={completedGame !== null}
        onClose={() => setCompletedGame(null)}
        isLoading={isTbpSaving}
        onConfirm={(rating, opinion) => {
          if (completedGame) addGame(completedGame, 'Completed', rating, opinion);
          setCompletedGame(null);
        }}
      />

      <Divider sx={{ my: 4 }} />
      {isLoadingGames ? (
        <CircularProgress />
      ) : (
        <>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1, px: 6 }}>
            <GridDensityToggle density={density} onChange={setDensity} />
          </Box>
          <Grid container columnSpacing={1} direction="row" sx={{ paddingRight: 6, paddingLeft: 6 }}>
            {games.map((item) => (
              <GameCard key={item.id} item={item} showActions density={density} />
            ))}
          </Grid>
        </>
      )}

      <FeedbackSnackbar open={gameSuccess} message={t("gameSavedAsCurrentlyPlaying")} severity="success" />
      <FeedbackSnackbar open={Boolean(saveGameError)} message={saveGameError ? t(saveGameError) : ''} severity="error" autoHideDuration={4000} />
      <FeedbackSnackbar open={tbpSuccess} message={t("gameAddedToTheList")} severity="success" />
      <FeedbackSnackbar open={Boolean(tbpError)} message={tbpError ? t(tbpError) : ''} severity="error" autoHideDuration={4000} />
    </>
  );
};

export default VideoGamesDashboard;
