import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import LockIcon from '@mui/icons-material/Lock';
import { Link, useLocation } from "react-router-dom";
import { getPage } from '../Services/PageService';
import { useLanguage } from '../Services/Language';

const drawerWidth = 240;

interface SideBarProps {
  isMobile: boolean;
  mobileOpen: boolean;
  onClose: () => void;
}

export default function SideBar({isMobile, mobileOpen, onClose}: SideBarProps) {
  const { t } = useLanguage();
  const drawerVariant = isMobile ? "temporary" : "permanent";
  const location = useLocation();

  return (
    <Drawer
      variant={drawerVariant}
      aria-label={t("navigationMenu")}
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box' },
      }}
      open={mobileOpen}
      onClose={onClose}
    >
      <Toolbar />
      <Box sx={{ overflow: 'auto' }}>
        <List>
          {['About', 'Hobbies', 'Work', 'Dashboard'].map((text) =>
            (
              <ListItem key={text} disablePadding
                secondaryAction={
                  text === 'Dashboard'
                    ? (
                      <Tooltip title={t("protectedLoginRequired")}>
                        <LockIcon fontSize="small" color="disabled" aria-label={t("protectedLoginRequired")} />
                      </Tooltip>
                    )
                    : null
                }
              >
                <ListItemButton
                  component={Link}
                  to={getPage(text).link}
                  onClick={isMobile ? onClose : undefined}
                  aria-current={location.pathname === getPage(text).link ? 'page' : undefined}
                >
                  <ListItemIcon>
                    {getPage(text).icon}
                  </ListItemIcon>
                  <ListItemText primary={t(getPage(text).title)} />
                </ListItemButton>
              </ListItem>
            ))}
        </List>
        <Divider />
      </Box>
    </Drawer>
  )
}