import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useLanguage } from '../Services/Language';

const About = () => {
  const { t } = useLanguage();
  return (
    <Box
      component="article"
      sx={{
        maxWidth: '70ch',
        px: 2,
        py: 3,
      }}
    >
      <Typography variant="h1" sx={{ fontSize: '2rem', fontWeight: 700, mb: 3 }}>
        {t("haldaveSSite")}
      </Typography>

      <Typography variant="body1" paragraph>
        {t("about.intro")}
      </Typography>

      <Typography variant="body1" paragraph>
        {t("about.frontend")}
      </Typography>

      <Typography variant="body1" paragraph>
        {t("about.backend")}
      </Typography>

      <Typography variant="body1" paragraph>
        {t("about.deploy")}
      </Typography>
    </Box>
  );
};

export default About;