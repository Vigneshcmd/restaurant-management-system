import React, { useEffect, useState } from 'react';
import { 
  Box, 
  CssBaseline, 
  ThemeProvider, 
  AppBar, 
  Toolbar, 
  Typography, 
  IconButton, 
  Drawer, 
  List, 
  ListItem, 
  ListItemButton, 
  ListItemIcon, 
  ListItemText, 
  Divider, 
  Container, 
  Grid, 
  Card, 
  CardContent, 
  Stack, 
  Button, 
  Tooltip, 
  Snackbar, 
  Alert, 
  LinearProgress,
  Chip,
  Avatar, 
  useMediaQuery,
  styled
} from '@mui/material';
import { 
  Menu as MenuIcon, 
  LightMode, 
  DarkMode, 
  Assessment, 
  Kitchen, 
  QrCode, 
  ReceiptLong, 
  Inventory, 
  LibraryBooks, 
  PowerSettingsNew, 
  Autorenew, 
  VerifiedUser, 
  Warning, 
  AutoAwesome,
  CheckCircle,
  AccountCircle,
  QueryStats,
  Spa,
  Security as SecurityIcon,
  Dns,
  People,
  RateReview
} from '@mui/icons-material';
import api from './services/api';
import { User, MenuCategory, MenuItem, Ingredient, Order, Payment } from './types';
import { getTheme } from './theme/theme';

// Importing Custom Panels
import AuthModal from './components/AuthModal';
import AIDashboard from './components/AIDashboard';
import KitchenPanel from './components/KitchenPanel';
import InventoryPanel from './components/InventoryPanel';
import BillingPanel from './components/BillingPanel';
import MenuPanel from './components/MenuPanel';
import QRScannerSim from './components/QRScannerSim';
import FoodWasteImpactPanel from './components/FoodWasteImpactPanel';
import AuditLogsPanel from './components/AuditLogsPanel';
import UserManagementPanel from './components/UserManagementPanel';
import CustomerReviewsPanel from './components/CustomerReviewsPanel';

const DRAWER_WIDTH = 260;

export default function App() {
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('saas_theme_mode') as 'light' | 'dark') || 'dark';
  });
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [activeTab, setActiveTab] = useState<string>('ai_forecast');
  const [loadingData, setLoadingData] = useState(true);
  const [lastStateUpdate, setLastStateUpdate] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'warning' | 'info' | 'error' }>({
    open: false,
    message: '',
    severity: 'success'
  });

  const muiTheme = getTheme(themeMode);

  // Auto-saved theme selection
  const handleToggleTheme = () => {
    const next = themeMode === 'light' ? 'dark' : 'light';
    setThemeMode(next);
    localStorage.setItem('saas_theme_mode', next);
    triggerSnackbar(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} mode.`, 'info');
  };

  const triggerSnackbar = (message: string, severity: 'success' | 'warning' | 'info' | 'error' = 'success') => {
    setSnackbar({ open: true, message, severity });
  };

  const fetchPrimaryState = async () => {
    try {
      const tableMatch = window.location.pathname.match(/^\/table\/([^/]+)/);
      const tableFromPath = tableMatch ? tableMatch[1] : null;
      const isCustomer = window.location.pathname === '/dine-in' || 
                         window.location.pathname === '/customer-menu' || 
                         tableFromPath !== null || 
                         window.location.search.includes('table=');

      const params = new URLSearchParams(window.location.search);
      const restaurantId = params.get('restaurant') || params.get('restaurantId') || 'rest-1';

      if (isCustomer) {
        // Public API endpoints (No JWT token needed, completely immune to auth errors)
        const [resCat, resMenu] = await Promise.all([
          api.get(`/public/categories?restaurantId=${restaurantId}`),
          api.get(`/public/menu?restaurantId=${restaurantId}`),
        ]);

        setCategories(Array.isArray(resCat.data) ? resCat.data : []);
        setMenuItems(Array.isArray(resMenu.data) ? resMenu.data : []);
      } else {
        // Authenticated admin / manager / chef / cashier dashboard state
        const token = localStorage.getItem('saas_restaurant_token');
        if (!token) {
          setLoadingData(false);
          return;
        }

        const [resCat, resMenu, resIng, resOrd, resPay] = await Promise.all([
          api.get('/categories'),
          api.get('/menu'),
          api.get('/inventory'),
          api.get('/orders'),
          api.get('/payments'),
        ]);

        setCategories(Array.isArray(resCat.data) ? resCat.data : []);
        setMenuItems(Array.isArray(resMenu.data) ? resMenu.data : []);
        setIngredients(Array.isArray(resIng.data) ? resIng.data : []);
        setOrders(Array.isArray(resOrd.data) ? resOrd.data : []);
        setPayments(Array.isArray(resPay.data) ? resPay.data : []);
      }
      
      setLastStateUpdate(new Date().toLocaleTimeString());
    } catch (err: any) {
      if (err?.response?.status === 401) {
        console.warn('Stale or unauthorized session during database hydration. Clearing credentials.');
        localStorage.removeItem('saas_restaurant_token');
        localStorage.removeItem('saas_restaurant_user');
        setCurrentUser(null);
        triggerSnackbar('Session expired. Please login again.', 'warning');
      } else {
        console.error('Error hydrating master database:', err);
        triggerSnackbar('API Error synchronization fault. Retrying connection...', 'error');
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    const savedUser = localStorage.getItem('saas_restaurant_user');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('saas_restaurant_user');
      }
    }
    fetchPrimaryState();

    // Setup state polling every 10 seconds to keep analytics and orders perfectly synchronized
    const interval = setInterval(() => {
      fetchPrimaryState();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    triggerSnackbar(`Welcome back, ${user.username}! Active credentials: ${user.role}`, 'success');
    fetchPrimaryState();
    if (user.role === 'Chef') {
      setActiveTab('kitchen_board');
    } else if (user.role === 'Cashier') {
      setActiveTab('billing_cashier');
    } else {
      setActiveTab('ai_forecast');
    }
  };

  const handleLogout = () => {
    if (currentUser) {
      api.post('/auth/logout', { userId: currentUser.id }).catch(() => {});
    }
    localStorage.removeItem('saas_restaurant_token');
    localStorage.removeItem('saas_restaurant_user');
    setCurrentUser(null);
    setActiveTab('ai_forecast');
    triggerSnackbar('Session terminated safely.', 'info');
  };

  const lowStockWarnings = Array.isArray(ingredients) ? ingredients.filter(i => i.currentStock < i.minimumThreshold) : [];

  // Executive Metric Widgets calculates
  const totalTodayRevenue = Array.isArray(payments) ? payments.reduce((acc, current) => acc + current.total, 0) : 0;
  const activeOrdersCount = Array.isArray(orders) ? orders.filter(o => ['Placed', 'Preparing', 'Ready'].includes(o.status)).length : 0;
  const estimatedSavingsAmount = orders.length >= 5 ? totalTodayRevenue * 0.124 : 0;
  const estimatedSavingsPct = orders.length >= 5 ? 12.4 : 0;

  const navigationItems = [
    { id: 'ai_forecast', label: 'Dashboard', icon: <AutoAwesome />, roles: ['Admin', 'Manager', 'Chef', 'Cashier'] },
    { id: 'kitchen_board', label: 'Kitchen', icon: <Kitchen />, roles: ['Admin', 'Manager', 'Chef'] },
    { id: 'qr_ordering', label: 'Orders', icon: <QrCode />, roles: ['Admin', 'Manager', 'Cashier', 'Customer'] },
    { id: 'billing_cashier', label: 'Billing', icon: <ReceiptLong />, roles: ['Admin', 'Manager', 'Cashier'] },
    { id: 'warehouse_stock', label: 'Inventory', icon: <Inventory />, roles: ['Admin', 'Manager'] },
    { id: 'menu_curator', label: 'Menu', icon: <LibraryBooks />, roles: ['Admin', 'Manager'] },
    { id: 'food_waste_roi', label: 'Forecast', icon: <Spa />, roles: ['Admin', 'Manager'] },
    { id: 'user_management', label: 'Employees', icon: <People />, roles: ['Admin'] },
    { id: 'customer_reviews', label: 'Reviews', icon: <RateReview />, roles: ['Admin', 'Manager'] },
    { id: 'audit_ledger', label: 'Audit Logs', icon: <SecurityIcon />, roles: ['Admin', 'Manager'] }
  ];

  const hasPermission = (tabId: string) => {
    if (!currentUser) return false;
    if (currentUser.role === 'Admin') return true;

    // Fallback defaults based on role if no custom permissions are set
    const defaultPermissions: Record<string, string[]> = {
      Chef: ['kitchen_board', 'warehouse_stock', 'ai_forecast'],
      Cashier: ['billing_cashier', 'qr_ordering'],
      Manager: ['ai_forecast', 'food_waste_roi', 'kitchen_board', 'qr_ordering', 'billing_cashier', 'warehouse_stock', 'menu_curator', 'customer_reviews']
    };

    const allowed = currentUser.permissions || defaultPermissions[currentUser.role] || [];
    return allowed.includes(tabId);
  };

  const filteredNavigation = navigationItems.filter(item => hasPermission(item.id));

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', p: 2 }}>
      {/* Brand Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 4, pt: 1, px: 1 }}>
        <Box 
          sx={{ 
            width: 32, 
            height: 32, 
            borderRadius: 1.5, 
            background: 'linear-gradient(45deg, #10B981, #059669)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#000',
            fontWeight: 800,
            fontSize: '14px'
          }}
        >
          G
        </Box>
        <Box>
          <Typography variant="h6" component="div" sx={{ fontWeight: 800, letterSpacing: '-0.02em', leading: 1.1 }}>
            Restaurant Management System
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 700, fontSize: '10px' }}>
            Secure operations workspace
          </Typography>
        </Box>
      </Box>

      <Divider sx={{ mb: 2 }} />

      {/* Navigation List */}
      <List sx={{ flexGrow: 1, px: 0 }}>
        {filteredNavigation.map((item) => {
          const isSelected = activeTab === item.id;
          return (
            <ListItem disablePadding key={item.id} sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen(false);
                }}
                selected={isSelected}
                sx={{
                  borderRadius: 2,
                  bgcolor: isSelected ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                  color: isSelected ? 'primary.main' : 'text.primary',
                  '&.Mui-selected': {
                    bgcolor: 'rgba(16, 185, 129, 0.12)',
                    color: 'primary.main',
                    '&:hover': {
                      bgcolor: 'rgba(16, 185, 129, 0.16)',
                    }
                  }
                }}
              >
                <ListItemIcon sx={{ color: isSelected ? 'primary.main' : 'text.secondary', minWidth: 40 }}>
                  {item.icon}
                </ListItemIcon>
                <ListItemText 
                  primary={
                    <Typography 
                      variant="body2"
                      sx={{ 
                        fontWeight: isSelected ? 700 : 500,
                        fontSize: '13px'
                      }}
                    >
                      {item.label}
                    </Typography>
                  } 
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Divider sx={{ my: 2 }} />

      {/* User Footer Profile in Drawer */}
      {currentUser && (
        <Stack spacing={2} sx={{ p: 1 }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Avatar 
              src={currentUser.avatarUrl || "https://api.dicebear.com/7.x/adventurer/svg?seed=user"} 
              sx={{ width: 40, height: 40, border: '1px solid rgba(16, 185, 129, 0.3)' }}
            />
            <Box sx={{ overflow: 'hidden' }}>
              <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700 }}>
                {currentUser.username}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                {currentUser.role}
              </Typography>
            </Box>
          </Stack>

          <Button
            variant="outlined"
            color="error"
            startIcon={<PowerSettingsNew />}
            onClick={handleLogout}
            fullWidth
            size="small"
            sx={{ borderRadius: 2 }}
          >
            Log Out Session
          </Button>
        </Stack>
      )}
    </Box>
  );

  const tableMatch = window.location.pathname.match(/^\/table\/([^/]+)/);
  const tableFromPath = tableMatch ? tableMatch[1] : null;
  const isDineInRoute = window.location.pathname === '/dine-in' || 
                        window.location.pathname === '/customer-menu' || 
                        tableFromPath !== null || 
                        window.location.search.includes('table=');

  if (isDineInRoute) {
    if (loadingData && menuItems.length === 0) {
      return (
        <ThemeProvider theme={muiTheme}>
          <CssBaseline />
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', bgcolor: '#090b0f', color: '#fff' }}>
            <CircularProgress size={36} sx={{ mb: 2, color: 'primary.main' }} />
            <Typography variant="body2" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
              Loading Digital Menu...
            </Typography>
          </Box>
        </ThemeProvider>
      );
    }

    return (
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        <QRScannerSim 
          menuItems={menuItems} 
          categories={categories} 
          onOrderPlaced={fetchPrimaryState} 
        />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={muiTheme}>
      <CssBaseline />
      
      {/* Root Layout wrapper */}
      <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }} id="app-root">
        
        {/* Responsive Mobile Header */}
        <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
          <Toolbar sx={{ justifyContent: 'space-between', px: { xs: 2, sm: 3 } }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              {currentUser && (
                <IconButton
                  color="inherit"
                  edge="start"
                  onClick={() => setMobileOpen(!mobileOpen)}
                  sx={{ mr: 1, display: { md: 'none' } }}
                >
                  <MenuIcon />
                </IconButton>
              )}
              
              {!currentUser && (
                <Box 
                  sx={{ 
                    width: 28, 
                    height: 28, 
                    borderRadius: 1, 
                    background: 'linear-gradient(45deg, #10B981, #059669)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#000',
                    fontWeight: 800,
                    mr: 1
                  }}
                >
                  G
                </Box>
              )}
              <Typography variant="h6" noWrap component="div" sx={{ fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center' }}>
                Restaurant Management System
                {currentUser?.restaurant?.name && (
                  <span style={{ fontSize: '12px', opacity: 0.8, marginLeft: '12px', fontWeight: 500, paddingLeft: '12px', borderLeft: '1px solid rgba(255,255,255,0.2)' }}>
                    {currentUser.restaurant.name}
                  </span>
                )}
              </Typography>
            </Stack>

             {/* Quick telemetry indicators */}
            <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
              {currentUser && (
                <Stack direction="row" spacing={1.5} sx={{ display: { xs: 'none', lg: 'flex' }, alignItems: 'center' }}>
                  {lowStockWarnings.length > 0 && (
                    <Chip 
                      icon={<Warning />}
                      label={`${lowStockWarnings.length} Stock Outages`} 
                      color="error" 
                      size="small" 
                      sx={{ fontSize: '11px', fontWeight: 600 }}
                    />
                  )}
                </Stack>
              )}

              {/* Theme toggler mode */}
              <Tooltip title={`Switch to ${themeMode === 'light' ? 'Dark' : 'Light'} layout`}>
                <IconButton onClick={handleToggleTheme} color="inherit">
                  {themeMode === 'light' ? <DarkMode /> : <LightMode />}
                </IconButton>
              </Tooltip>

              {!currentUser && (
                <></>
              )}
            </Stack>
          </Toolbar>
        </AppBar>

        {/* Sidebar Nav Drawer container */}
        {currentUser && (
          <Box
            component="nav"
            sx={{ width: { md: DRAWER_WIDTH }, shrink: 0 }}
          >
            {/* Desktop persistent Drawer */}
            <Drawer
              variant="permanent"
              sx={{
                display: { xs: 'none', md: 'block' },
                '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, pt: 8 },
              }}
              open
            >
              {drawerContent}
            </Drawer>

            {/* Mobile dynamic Drawer */}
            <Drawer
              variant="temporary"
              open={mobileOpen}
              onClose={() => setMobileOpen(false)}
              ModalProps={{ keepMounted: true }}
              sx={{
                display: { xs: 'block', md: 'none' },
                '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
              }}
            >
              {drawerContent}
            </Drawer>
          </Box>
        )}

        {/* Main core content area */}
        <Box 
          component="main" 
          sx={{ 
            flexGrow: 1, 
            p: { xs: 2, sm: 4 }, 
            width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
            pt: { xs: 10, sm: 11 },
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <Container maxWidth="xl" sx={{ p: 0, flexGrow: 1 }}>
             {!currentUser ? (
               <Box sx={{ maxWidth: 900, mx: 'auto', py: { xs: 4, sm: 8 } }}>
                 <Box sx={{ textAlign: 'center', mb: 4 }}>
                   <Typography variant="h3" gutterBottom sx={{ fontWeight: 900, lineHeight: 1.1 }}>
                     Restaurant Management System
                   </Typography>
                   <Typography variant="body1" color="text.secondary" sx={{ display: 'block', fontSize: '15px', maxWidth: 620, mx: 'auto' }}>
                     Manage your restaurant operations from one secure workspace.
                   </Typography>
                 </Box>
 
                 <AuthModal onLoginSuccess={handleLoginSuccess} />
               </Box>
             ) : (
              // Core Logged Dashboard Structure
              <Stack spacing={4}>
                {/* Executive dashboard widgets decks */}
                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card>
                      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>
                          Master Revenue Today
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800, mt: 1, fontFamily: 'monospace' }}>
                          ₹{totalTodayRevenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Typography>
                        <Stack direction="row" spacing={0.5} sx={{ mt: 1, alignItems: 'center' }}>
                          <CheckCircle color="success" sx={{ fontSize: '14px' }} />
                          <Typography variant="caption" color="success.main" sx={{ fontWeight: 600 }}>
                            Payments synced successfully
                          </Typography>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card>
                      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>
                          Active Kitchen Workload
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800, mt: 1 }}>
                          {activeOrdersCount} Tickets
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                          Awaiting preparation or service
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>

                   <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                     <Card sx={{ borderLeft: '4px solid #10B981' }}>
                       <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                         <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>
                           Target Food Savings Group
                         </Typography>
                         <Typography variant="h4" sx={{ fontWeight: 800, mt: 1, color: 'primary.main', fontFamily: 'monospace' }}>
                           ₹{estimatedSavingsAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                         </Typography>
                         <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                           Estimated tomorrow savings ({estimatedSavingsPct.toFixed(1)}%)
                         </Typography>
                       </CardContent>
                     </Card>
                   </Grid>

                  <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                    <Card sx={{ borderLeft: lowStockWarnings.length > 0 ? '4px solid #EF4444' : '1px solid' }}>
                      <CardContent sx={{ p: { xs: 2, sm: 2.5 } }}>
                        <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>
                          Critical Stock Shortages
                        </Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800, mt: 1, color: lowStockWarnings.length > 0 ? 'error.main' : 'text.primary' }}>
                          {lowStockWarnings.length} Items
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                          {lowStockWarnings.length > 0 ? 'Urgent procurement requested' : 'Standard levels optimal'}
                        </Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>

                {/* Main Dynamic View Panels */}
                {loadingData ? (
                  <Box sx={{ py: 8, textAlign: 'center' }}>
                    <CircularProgress size={30} sx={{ mb: 2, color: 'primary.main' }} />
                    <Typography variant="body2" color="text.secondary">
                      Loading your restaurant workspace...
                    </Typography>
                  </Box>
                ) : (
                  <Box sx={{ animation: 'fadeIn 0.5s ease-out' }}>
                    {activeTab === 'ai_forecast' && (
                      <AIDashboard 
                        menuItems={menuItems} 
                        ingredients={ingredients} 
                        orders={orders}
                        payments={payments}
                        onRefreshStock={fetchPrimaryState} 
                        onNavigate={(tab) => setActiveTab(tab)}
                      />
                    )}

                    {activeTab === 'food_waste_roi' && (
                      <FoodWasteImpactPanel 
                        ingredients={ingredients} 
                        orders={orders} 
                      />
                    )}

                    {activeTab === 'audit_ledger' && (
                      <AuditLogsPanel />
                    )}

                    {activeTab === 'kitchen_board' && (
                      <KitchenPanel 
                        orders={orders} 
                        onOrderUpdated={fetchPrimaryState} 
                      />
                    )}

                    {activeTab === 'qr_ordering' && (
                      <QRScannerSim 
                        menuItems={menuItems} 
                        categories={categories} 
                        onOrderPlaced={fetchPrimaryState} 
                      />
                    )}

                    {activeTab === 'billing_cashier' && (
                      <BillingPanel 
                        orders={orders} 
                        payments={payments} 
                        onPaymentProcessed={fetchPrimaryState} 
                      />
                    )}

                    {activeTab === 'warehouse_stock' && (
                      <InventoryPanel 
                        ingredients={ingredients} 
                        onRefreshStock={fetchPrimaryState} 
                      />
                    )}

                    {activeTab === 'menu_curator' && (
                      <MenuPanel 
                        menuItems={menuItems} 
                        categories={categories} 
                        onMenuUpdated={fetchPrimaryState} 
                      />
                    )}

                    {activeTab === 'user_management' && (
                      <UserManagementPanel />
                    )}

                    {activeTab === 'customer_reviews' && (
                      <CustomerReviewsPanel />
                    )}


                  </Box>
                )}
              </Stack>
            )}
          </Container>

          {/* SaaS Footer panel */}
          <Box 
            component="footer" 
            sx={{ 
              py: 2.5, 
              borderTop: 1, 
              borderColor: 'divider', 
              mt: 6,
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 1.5
            }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px' }}>
              © 2026 Restaurant Management System
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '12px' }}>
              Secure restaurant operations platform
            </Typography>
          </Box>
        </Box>

        {/* Global notification toaster */}
        <Snackbar
          open={snackbar.open}
          autoHideDuration={4000}
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert 
            onClose={() => setSnackbar({ ...snackbar, open: false })} 
            severity={snackbar.severity} 
            sx={{ width: '100%', borderRadius: 3, boxShadow: 3 }}
          >
            {snackbar.message}
          </Alert>
        </Snackbar>

      </Box>
    </ThemeProvider>
  );
}

// Simple circular loader
function CircularProgress({ size, sx }: { size?: number; sx?: any }) {
  return (
    <Box sx={{ display: 'inline-flex', animation: 'spin 1s linear infinite', ...sx }}>
      <Autorenew sx={{ fontSize: size || 24 }} />
    </Box>
  );
}
