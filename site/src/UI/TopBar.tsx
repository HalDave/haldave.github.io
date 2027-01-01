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
import useScreenSize from '../Services/ScreenSize';

const languages: Record<Language, { name: string; shortName: string }> = {
  en: { name: 'English', shortName: 'EN' },
  ca: { name: 'Català', shortName: 'CA' },
  es: { name: 'Español', shortName: 'ES' },
};

function LanguageFlag({ language }: { language: Language }) {
  return (
    <svg
      viewBox="0 0 60 30"
      width="26"
      height="16"
      aria-hidden="true"
      focusable="false"
      style={{ display: 'block', flexShrink: 0, borderRadius: 2 }}
    >
      {language === 'en' ? (
        <>
          <rect width="60" height="30" fill="#012169" />
          <path d="M0 0L60 30M60 0L0 30" stroke="#fff" strokeWidth="6" />
          <path d="M0 0L60 30M60 0L0 30" stroke="#c8102e" strokeWidth="2" />
          <path d="M30 0V30M0 15H60" stroke="#fff" strokeWidth="10" />
          <path d="M30 0V30M0 15H60" stroke="#c8102e" strokeWidth="6" />
        </>
      ) : language === 'ca' ? (
        <>
          <rect width="60" height="30" fill="#fcdd09" />
          <path d="M0 5H60M0 11.7H60M0 18.3H60M0 25H60" stroke="#da121a" strokeWidth="3.3" />
        </>
      ) : (
        <>
          <rect width="60" height="30" fill="#aa151b" />
          <rect y="7.5" width="60" height="15" fill="#f1bf00" />
        </>
      )}
    </svg>
  );
}

interface TopBarProps {
  onClick: () => void;
}

export default function TopBar({onClick}:TopBarProps) {
  const { language, setLanguage, t } = useLanguage();
  const { isMobile } = useScreenSize();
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
            inputProps={{ "aria-label": `${t("language")}: ${languages[language].name}` }}
            size="small"
            variant="standard"
            renderValue={(value) => (
              <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <LanguageFlag language={value as Language} />
                {!isMobile && <span>{languages[value as Language].shortName}</span>}
              </Box>
            )}
            sx={{ ml: "auto", color: "inherit", minWidth: isMobile ? 58 : 82, "& .MuiSelect-icon": { color: "inherit" } }}
          >
            {(Object.keys(languages) as Language[]).map((value) => (
              <MenuItem value={value} key={value}>
                <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <LanguageFlag language={value} />
                  <span lang={value}>{languages[value].name}</span>
                </Box>
              </MenuItem>
            ))}
          </Select>
        </Toolbar>
      </AppBar>
    </Box>
  );
}