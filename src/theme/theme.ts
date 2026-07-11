import { createTheme } from '@mui/material/styles';

export const getTheme = (mode: 'light' | 'dark') => {
  return createTheme({
    palette: {
      mode,
      primary: {
        main: '#10B981', // Emerald green
        light: '#34D399',
        dark: '#059669',
        contrastText: '#000000',
      },
      secondary: {
        main: '#6366F1', // Indigo accent
        light: '#818CF8',
        dark: '#4F46E5',
        contrastText: '#ffffff',
      },
      background: {
        default: mode === 'dark' ? '#0A0C10' : '#F9FAFB',
        paper: mode === 'dark' ? '#0F1219' : '#FFFFFF',
      },
      text: {
        primary: mode === 'dark' ? '#E2E8F0' : '#111827',
        secondary: mode === 'dark' ? '#94A3B8' : '#4B5563',
      },
      divider: mode === 'dark' ? '#1E293B' : '#E5E7EB',
      warning: {
        main: '#F59E0B',
      },
      error: {
        main: '#EF4444',
      },
      success: {
        main: '#10B981',
      },
    },
    typography: {
      fontFamily: '"Inter", "Helvetica Neue", Arial, sans-serif',
      h1: {
        fontSize: '2.5rem',
        fontWeight: 800,
        letterSpacing: '-0.02em',
      },
      h2: {
        fontSize: '1.875rem',
        fontWeight: 700,
        letterSpacing: '-0.015em',
      },
      h3: {
        fontSize: '1.5rem',
        fontWeight: 600,
        letterSpacing: '-0.01em',
      },
      h4: {
        fontSize: '1.25rem',
        fontWeight: 600,
      },
      h5: {
        fontSize: '1.125rem',
        fontWeight: 655,
      },
      h6: {
        fontSize: '0.950rem',
        fontWeight: 600,
      },
      subtitle1: {
        fontSize: '1rem',
        fontWeight: 500,
      },
      body1: {
        fontSize: '0.875rem',
        lineHeight: 1.57,
      },
      body2: {
        fontSize: '0.75rem',
        lineHeight: 1.43,
      },
      button: {
        textTransform: 'none',
        fontWeight: 600,
        fontSize: '0.875rem',
      },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      MuiCard: {
        styleOverrides: {
          root: {
            boxShadow: mode === 'dark' 
              ? '0 4px 6px -1px rgba(0,0,0,0.5), 0 2px 4px -1px rgba(0,0,0,0.3)' 
              : '0 4px 6px -1px rgba(0,0,0,0.05), 0 2px 4px -1px rgba(0,0,0,0.02)',
            backgroundImage: 'none',
            border: `1px solid ${mode === 'dark' ? '#1E293B' : '#E5E7EB'}`,
            borderRadius: 16,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            boxShadow: 'none',
            '&:hover': {
              boxShadow: 'none',
            },
          },
        },
      },
      MuiAppBar: {
        styleOverrides: {
          root: {
            backgroundColor: mode === 'dark' ? '#0F1219' : '#FFFFFF',
            borderBottom: `1px solid ${mode === 'dark' ? '#1E293B' : '#E5E7EB'}`,
            boxShadow: 'none',
            color: mode === 'dark' ? '#E2E8F0' : '#111827',
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: mode === 'dark' ? '#0F1219' : '#FFFFFF',
            borderRight: `1px solid ${mode === 'dark' ? '#1E293B' : '#E5E7EB'}`,
            boxShadow: 'none',
          },
        },
      },
    },
  });
};
