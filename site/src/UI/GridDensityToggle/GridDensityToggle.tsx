import React from 'react';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import GridViewIcon from '@mui/icons-material/GridView';
import AppsIcon from '@mui/icons-material/Apps';
import { GridDensity } from '../../Types/types';
import { useLanguage } from '../../Services/Language';

interface Props {
  density: GridDensity;
  onChange: (density: GridDensity) => void;
}

const GridDensityToggle = ({ density, onChange }: Props) => {
  const { t } = useLanguage();
  const handleChange = (_e: React.MouseEvent, value: GridDensity | null) => {
    if (value) onChange(value);
  };

  return (
    <ToggleButtonGroup
      value={density}
      exclusive
      onChange={handleChange}
      size="small"
      aria-label={t("cardGridDensity")}
    >
      <ToggleButton value="comfortable" aria-label={t("comfortableView")}>
        <Tooltip title={t("comfortable")}>
          <GridViewIcon fontSize="small" />
        </Tooltip>
      </ToggleButton>
      <ToggleButton value="compact" aria-label={t("compactView")}>
        <Tooltip title={t("compact")}>
          <AppsIcon fontSize="small" />
        </Tooltip>
      </ToggleButton>
    </ToggleButtonGroup>
  );
};

export default GridDensityToggle;
