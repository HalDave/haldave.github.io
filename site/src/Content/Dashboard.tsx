import React, { useState } from 'react';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import BooksDashboard from './books/BooksDashboard';
import VideoGamesDashboard from './games/VideoGamesDashboard';
import DiaryDashboard from './DiaryDashboard';
import { useLanguage } from '../Services/Language';

const Dashboard = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState(0);
  const [diaryOpened, setDiaryOpened] = useState(false);

  return (
    <Box component="article" sx={{ px: 2, py: 3 }}>
      <Typography variant="h1" sx={{ fontSize: '2rem', fontWeight: 700, mb: 3 }}>
        {t("dashboard")}
      </Typography>
      <Tabs value={activeTab} onChange={(_e, val) => { setActiveTab(val); if (val === 2) setDiaryOpened(true); }} sx={{ mb: 3 }}>
        <Tab id="tab-books" aria-controls="tabpanel-books" label={t("books")} />
        <Tab id="tab-videogames" aria-controls="tabpanel-videogames" label={t("videogames")} />
        <Tab id="tab-diary" aria-controls="tabpanel-diary" label={t("diary")} />
      </Tabs>

      <div role="tabpanel" id="tabpanel-books" aria-labelledby="tab-books" hidden={activeTab !== 0}>
        <Box><BooksDashboard /></Box>
      </div>
      <div role="tabpanel" id="tabpanel-videogames" aria-labelledby="tab-videogames" hidden={activeTab !== 1}>
        <Box><VideoGamesDashboard /></Box>
      </div>
      <div role="tabpanel" id="tabpanel-diary" aria-labelledby="tab-diary" hidden={activeTab !== 2}>
        {diaryOpened && <DiaryDashboard />}
      </div>
    </Box>
  );
};

export default Dashboard;