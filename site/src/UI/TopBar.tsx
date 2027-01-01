import * as React from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import MenuIcon from '@mui/icons-material/Menu';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import { Language, useLanguage } from '../Services/Language';

interface TopBarProps {
  onClick: () => void;
}

export default function TopBar({onClick}:TopBarProps) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar variant="dense">
          <IconButton onClick={onClick} edge="start" color="inherit" aria-label={t("menu")} sx={{ mr: 2 }}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" color="inherit" component="div">
            HalDave's
          </Typography>
          <Select
            value={language}
            onChange={event => setLanguage(event.target.value as Language)}
            inputProps={{ "aria-label": t("language") }}
            size="small"
            variant="standard"
            sx={{ ml: "auto", color: "inherit", minWidth: 105, "& .MuiSelect-icon": { color: "inherit" } }}
          >
            <MenuItem value="en">English</MenuItem>
            <MenuItem value="ca">Català</MenuItem>
            <MenuItem value="es">Español</MenuItem>
          </Select>
        </Toolbar>
      </AppBar>
    </Box>
  );
}