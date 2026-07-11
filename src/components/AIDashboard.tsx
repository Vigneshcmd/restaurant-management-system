import React, { useEffect, useState } from 'react';
import { 
  Box, 
  Typography, 
  Grid, 
  Card, 
  CardContent, 
  Button, 
  Stack, 
  Chip, 
  Paper, 
  List, 
  ListItem, 
  ListItemText,
  useTheme,
  ButtonBase
} from '@mui/material';
import { 
  TrendingUp, 
  CalendarMonth, 
  Sync,
  Lightbulb,
  CloudQueue,
  Speed,
  Spa,
  Warning,
  Kitchen,
  QrCode,
  ReceiptLong,
  Inventory,
  LibraryBooks,
  ArrowForward,
  Assessment
} from '@mui/icons-material';
import { 
  ResponsiveContainer, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell 
} from 'recharts';
import api from '../services/api';
import { MenuItem, Ingredient, Order, Payment } from '../types';

interface AIDashboardProps {
  menuItems: MenuItem[];
  ingredients: Ingredient[];
  orders?: Order[];
  payments?: Payment[];
  onRefreshStock: () => void;
  onNavigate?: (tab: string) => void;
}

export default function AIDashboard({ 
  menuItems, 
  ingredients, 
  orders = [], 
  payments = [], 
  onRefreshStock, 
  onNavigate 
}: AIDashboardProps) {
  const [loading, setLoading] = useState(true);
  const [forecast, setForecast] = useState<any>(null);
  const [error, setError] = useState('');
  const theme = useTheme();

  const fetchForecast = async (force: boolean = false) => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/ai/forecast${force ? '?force=true' : ''}`);
      if (response.data.success) {
        setForecast(response.data);
      }
    } catch (err: any) {
      setError('Could not retrieve AI demand predictions: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForecast(false);
  }, [menuItems, ingredients]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 12, gap: 2 }}>
        <Sync sx={{ animation: 'spin 1.5s linear infinite', fontSize: 36, color: 'primary.main' }} />
        <Typography variant="body1" sx={{ fontWeight: 600 }}>
          Analyzing daily sales trends and demand projections...
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Compiling operations report • Synchronizing inventory levels
        </Typography>
      </Box>
    );
  }

  if (error || !forecast) {
    return (
      <Paper sx={{ p: 4, borderRadius: 3, borderColor: 'error.main', borderWidth: 1, bgcolor: 'background.paper' }}>
        <Typography variant="h6" color="error" sx={{ fontWeight: 'bold', mb: 1 }}>
          Operations Assistant Unavailable
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {error || 'Could not compile tomorrow\'s operations plan.'}
        </Typography>
        <Button variant="contained" color="primary" onClick={() => fetchForecast(true)}>
          Refresh Operations Plan
        </Button>
      </Paper>
    );
  }

  // Formatting Recharts data for Item Demand Forecast
  const demandChartData = Object.entries(forecast.predictions).map(([itemId, predictionValue]) => {
    const item = menuItems.find(m => m.id === itemId);
    return {
      name: item ? item.name.replace('Sourdough ', '').replace('Decadent ', '').replace('Gourmet ', '') : 'Unknown',
      demand: predictionValue,
      price: item ? item.price : 0,
      estimatedRevenue: parseFloat(((item?.price || 0) * (predictionValue as number)).toFixed(2))
    };
  }).filter(x => (x.demand as number) > 0);

  // Formatting Recharts data for Ingredient Forecast vs Current stock (limit to 7)
  const ingredientChartData = Object.entries(forecast.predictedIngredients).map(([ingId, neededWeight]) => {
    const ing = Array.isArray(ingredients) ? ingredients.find(i => i.id === ingId) : undefined;
    return {
      name: ing ? ing.name : 'Unknown',
      required: neededWeight,
      current: ing ? ing.currentStock : 0,
      unit: ing ? ing.unit : '',
    };
  }).slice(0, 7);

  // Formatting Recharts data for Category distribution Pie Chart
  const pieColors = ['#10B981', '#6366F1', '#F59E0B', '#EC4899', '#8B5CF6'];
  const categoryChartData = Object.entries(forecast.predictions).reduce((acc: any[], [itemId, predictionValue]) => {
    const item = menuItems.find(m => m.id === itemId);
    if (!item) return acc;
    const categoryName = item.categoryId === 'cat-1' ? 'Starters' :
                         item.categoryId === 'cat-2' ? 'Signature Mains' :
                         item.categoryId === 'cat-3' ? 'Desserts' : 'Drinks';
                         
    const existing = acc.find(x => x.name === categoryName);
    if (existing) {
      existing.value += predictionValue;
    } else {
      acc.push({ name: categoryName, value: predictionValue });
    }
    return acc;
  }, []);

  const isForecastUnavailable = forecast.forecastUnavailable || !demandChartData.length;
  const totalDemandUnits = Object.values(forecast.predictions).reduce((a: any, b: any) => a + b, 0) as number;
  const lowStockThresholdCount = Array.isArray(ingredients) ? ingredients.filter(i => i.currentStock < i.minimumThreshold).length : 0;

  // Real-time Today metrics
  const totalRevenueToday = payments.reduce((acc, p) => acc + p.total, 0);
  const pendingOrdersToday = orders.filter(o => ['Placed', 'Preparing', 'Ready'].includes(o.status)).length;
  const completedOrdersToday = orders.filter(o => ['Served', 'Paid'].includes(o.status)).length;
  const totalOrdersToday = orders.length;

  const chickenIng = Array.isArray(ingredients) ? ingredients.find(i => i.name.toLowerCase().includes('chicken')) : null;
  const chickenRequired = chickenIng ? (forecast.predictedIngredients?.[chickenIng.id] || 0) : 0;

  const riceIng = Array.isArray(ingredients) ? ingredients.find(i => i.name.toLowerCase().includes('rice')) : null;
  const riceRequired = riceIng ? (forecast.predictedIngredients?.[riceIng.id] || 0) : 0;

  const expectedRevenueVal = Object.entries(forecast.predictions || {}).reduce((acc, [itemId, vol]) => {
    const item = menuItems.find(m => m.id === itemId);
    return acc + (item ? item.price * (vol as number) : 0);
  }, 0);

  const quickActions = [
    { id: 'warehouse_stock', label: 'Inventory', icon: <Inventory sx={{ fontSize: 24, color: '#10B981' }} /> },
    { id: 'kitchen_board', label: 'Kitchen', icon: <Kitchen sx={{ fontSize: 24, color: '#3B82F6' }} /> },
    { id: 'menu_curator', label: 'Menu', icon: <LibraryBooks sx={{ fontSize: 24, color: '#F59E0B' }} /> },
    { id: 'billing_cashier', label: 'Billing', icon: <ReceiptLong sx={{ fontSize: 24, color: '#8B5CF6' }} /> },
    { id: 'qr_ordering', label: 'Orders', icon: <QrCode sx={{ fontSize: 24, color: '#EC4899' }} /> },
  ];

  return (
    <Stack spacing={4} id="executive-dashboard-view">
      
      {/* Primary Dashboard Header Card */}
      <Card 
        sx={{ 
          background: theme.palette.mode === 'dark' 
            ? 'linear-gradient(135deg, #0F1219 0%, #064E3B 100%)' 
            : 'linear-gradient(135deg, #FFFFFF 0%, #D1FAE5 100%)',
          border: '1px solid',
          borderColor: 'divider',
          boxShadow: 2,
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <CardContent sx={{ p: { xs: 3, sm: 4 }, relative: 10 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={4} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' } }}>
            <Stack spacing={1.5}>
              <Typography variant="h4" component="h2" sx={{ fontWeight: 800, letterSpacing: '-0.02em' }}>
                Executive Dashboard
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 650 }}>
                Monitor today's restaurant operations.
              </Typography>
            </Stack>

            <Stack direction="row" spacing={1.5} sx={{ alignSelf: { xs: 'flex-start', md: 'center' } }}>
              <Button
                variant="contained"
                color="primary"
                onClick={() => fetchForecast(true)}
                startIcon={<Sync />}
                sx={{ fontWeight: 'bold', px: 2.5, py: 1.2 }}
              >
                Refresh Forecast
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* QUICK ACTIONS ROUTER */}
      <Box>
        <Grid container spacing={2}>
          {quickActions.map((action) => (
            <Grid size={{ xs: 12, sm: 6, md: 2.4 }} key={action.id}>
              <ButtonBase
                onClick={() => onNavigate && onNavigate(action.id)}
                sx={{
                  width: '100%',
                  textAlign: 'left',
                  display: 'block',
                  borderRadius: 3,
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    transition: 'all 0.2s ease',
                  }
                }}
              >
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2.5,
                    height: '100%',
                    bgcolor: '#0F1219',
                    borderColor: 'slate.800',
                    borderRadius: 3,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 1.5,
                  }}
                >
                  <Box sx={{ p: 1, bgcolor: 'rgba(255,255,255,0.02)', borderRadius: 2, width: 'fit-content' }}>
                    {action.icon}
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'text.primary' }}>
                      {action.label}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'primary.main', mt: 1 }}>
                    <Typography variant="caption" sx={{ fontWeight: 'bold' }}>Launch Panel</Typography>
                    <ArrowForward sx={{ fontSize: 12 }} />
                  </Box>
                </Paper>
              </ButtonBase>
            </Grid>
          ))}
        </Grid>
      </Box>

      {/* SECTION 1: TODAY'S OPERATIONS */}
      <Box>
        <Grid container spacing={3}>
          {/* 1. Today's Revenue */}
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Card sx={{ bgcolor: '#0F1219', borderColor: 'slate.800' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '11px' }}>
                    Today's Revenue
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, fontFamily: 'monospace', mt: 1 }}>
                    ₹{totalRevenueToday.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                  </Typography>
                </Box>
                <Box sx={{ p: 2, bgcolor: 'rgba(16, 185, 129, 0.08)', color: 'primary.main', borderRadius: 3 }}>
                  <TrendingUp />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* 2. Active Orders */}
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Card sx={{ bgcolor: '#0F1219', borderColor: 'slate.800' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '11px' }}>
                    Active Orders
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, mt: 1 }}>
                    {pendingOrdersToday}
                  </Typography>
                </Box>
                <Box sx={{ p: 2, bgcolor: 'rgba(59, 130, 246, 0.08)', color: '#3B82F6', borderRadius: 3 }}>
                  <Kitchen />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* 3. Completed Orders */}
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Card sx={{ bgcolor: '#0F1219', borderColor: 'slate.800' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '11px' }}>
                    Completed Orders
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, mt: 1 }}>
                    {completedOrdersToday}
                  </Typography>
                </Box>
                <Box sx={{ p: 2, bgcolor: 'rgba(139, 92, 246, 0.08)', color: '#8B5CF6', borderRadius: 3 }}>
                  <ReceiptLong />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* 4. Low Stock Items */}
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Card sx={{ bgcolor: '#0F1219', borderColor: lowStockThresholdCount > 0 ? 'error.main' : 'slate.800' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '11px' }}>
                    Low Stock Items
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, mt: 1, color: lowStockThresholdCount > 0 ? 'error.main' : 'text.primary' }}>
                    {lowStockThresholdCount}
                  </Typography>
                </Box>
                <Box sx={{ p: 2, bgcolor: lowStockThresholdCount > 0 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(148, 163, 184, 0.1)', color: lowStockThresholdCount > 0 ? 'error.main' : 'text.secondary', borderRadius: 3 }}>
                  <Warning />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* 5. Tables Occupied */}
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Card sx={{ bgcolor: '#0F1219', borderColor: 'slate.800' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '11px' }}>
                    Tables Occupied
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, mt: 1 }}>
                    {new Set(orders.filter(o => ['Placed', 'Preparing', 'Ready'].includes(o.status)).map(o => o.tableNumber)).size}
                  </Typography>
                </Box>
                <Box sx={{ p: 2, bgcolor: 'rgba(236, 72, 153, 0.08)', color: '#EC4899', borderRadius: 3 }}>
                  <QrCode />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* 6. Pending Bills */}
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <Card sx={{ bgcolor: '#0F1219', borderColor: 'slate.800' }}>
              <CardContent sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 3 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: '11px' }}>
                    Pending Bills
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, mt: 1 }}>
                    {orders.filter(o => o.status !== 'Paid' && o.status !== 'Cancelled').length}
                  </Typography>
                </Box>
                <Box sx={{ p: 2, bgcolor: 'rgba(245, 158, 11, 0.08)', color: '#F59E0B', borderRadius: 3 }}>
                  <ReceiptLong />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>

      {isForecastUnavailable ? (
        <Paper variant="outlined" sx={{ p: 6, textAlign: 'center', borderColor: 'slate.800', borderRadius: 4, bgcolor: '#0F1219' }}>
          <Stack spacing={2.5} sx={{ alignItems: 'center', py: 4 }}>
            <Box sx={{ p: 2, bgcolor: 'rgba(16, 185, 129, 0.04)', color: 'primary.main', borderRadius: '50%' }}>
              <Spa sx={{ fontSize: 44 }} />
            </Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              AI Demand Forecasting & Recommendations
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 520, lineHeight: 1.6 }}>
              Your restaurant does not yet have enough historical sales data.
              <br />
              Complete customer orders to unlock AI demand forecasting.
            </Typography>
          </Stack>
        </Paper>
      ) : (
        <>
          {/* SECTION 2: AI INSIGHTS & RECOMMENDED PURCHASES */}
          <Paper variant="outlined" sx={{ p: 3.5, bgcolor: 'rgba(16, 185, 129, 0.02)', borderColor: 'primary.main', borderRadius: 4 }}>
            <Stack spacing={3}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', pb: 2, borderBottom: 1, borderColor: 'divider' }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Tomorrow's Plan
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Plan tomorrow's inventory.
                  </Typography>
                </Box>
                <Box sx={{ alignSelf: 'flex-start' }}>
                  <Chip icon={<CloudQueue />} label="Demand Forecast" color="primary" variant="outlined" sx={{ fontWeight: 'bold' }} />
                </Box>
              </Stack>

              <Grid container spacing={2.5}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#0F1219', borderColor: 'slate.800', textAlign: 'center' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 'bold', fontSize: '11px', display: 'block', mb: 1, textTransform: 'uppercase' }}>
                      Tomorrow's Expected Orders
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 'black', color: 'text.primary' }}>
                      {totalDemandUnits || 0}
                    </Typography>
                  </Paper>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#0F1219', borderColor: 'slate.800', textAlign: 'center' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 'bold', fontSize: '11px', display: 'block', mb: 1, textTransform: 'uppercase' }}>
                      Recommended Chicken Purchase
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 'black', color: 'text.primary' }}>
                      {chickenRequired ? `${chickenRequired.toFixed(1)} kg` : '0.0 kg'}
                    </Typography>
                  </Paper>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#0f2e21', borderColor: 'primary.main', textAlign: 'center' }}>
                    <Typography variant="caption" color="primary.main" sx={{ fontWeight: 'bold', fontSize: '11px', display: 'block', mb: 1, textTransform: 'uppercase' }}>
                      Expected Savings
                    </Typography>
                    <Typography variant="h5" sx={{ fontWeight: 'black', color: 'primary.main' }}>
                      ₹{forecast.estimatedSavings ? Math.round(forecast.estimatedSavings).toLocaleString('en-IN') : '0'}
                    </Typography>
                  </Paper>
                </Grid>

                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: '#0F1219', borderColor: 'slate.800', textAlign: 'center' }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 'bold', fontSize: '11px', display: 'block', mb: 1, textTransform: 'uppercase' }}>
                      High Demand Items
                    </Typography>
                    <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'text.primary', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {!demandChartData.length ? 'None' : demandChartData.slice(0, 3).map(x => x.name).join(', ')}
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 'extrabold', textTransform: 'uppercase', tracking: '0.05em', color: 'text.secondary', mb: 1.5 }}>
                  Recommended Actions
                </Typography>
                <Grid container spacing={2}>
                  {forecast.recommendations && forecast.recommendations.length > 0 ? (
                    forecast.recommendations.map((rec: string, idx: number) => (
                      <Grid size={{ xs: 12, md: forecast.recommendations.length === 1 ? 12 : forecast.recommendations.length === 2 ? 6 : 4 }} key={idx}>
                        <Paper sx={{ p: 2, display: 'flex', gap: 2, height: '100%', borderColor: 'slate.800', bgcolor: '#0F1219' }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 20, height: 20, bgcolor: 'rgba(16, 185, 129, 0.1)', color: 'primary.main', borderRadius: '50%', shrink: 0, mt: 0.2 }}>
                            •
                          </Box>
                          <Typography variant="body2" sx={{ fontWeight: 550, color: 'text.primary' }}>
                            {rec}
                          </Typography>
                        </Paper>
                      </Grid>
                    ))
                  ) : (
                    <Grid size={12}>
                      <Paper sx={{ p: 2.5, display: 'flex', alignItems: 'center', justifyContent: 'center', borderColor: 'slate.800', bgcolor: '#0F1219', borderStyle: 'dashed', borderRadius: 3 }}>
                        <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                          No active operational recommendations. Record transactions to generate insights.
                        </Typography>
                      </Paper>
                    </Grid>
                  )}
                </Grid>
              </Box>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', pt: 2, borderTop: 1, borderColor: 'divider' }}>
                <Typography variant="caption" color="text.secondary">
                  Reliability: {forecast.confidence?.overallConfidencePct || 94.0}%
                </Typography>
              </Stack>
            </Stack>
          </Paper>

          {/* Grid of Visual Charts */}
          <Grid container spacing={3}>
            {/* Item prediction chart */}
            <Grid size={{ xs: 12, lg: 8 }}>
              <Paper sx={{ p: 3, borderRadius: 4, height: '100%', bgcolor: '#0F1219', border: '1px solid', borderColor: 'slate.800' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3, alignItems: 'center' }}>
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                      Tomorrow's Demand Forecast
                    </Typography>
                  </Box>
                  <Chip label="Sales Volume Units" size="small" variant="outlined" />
                </Box>

                <Box sx={{ width: '100%', minWidth: 0 }}>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={demandChartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme.palette.divider} />
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: theme.palette.text.secondary }} />
                      <YAxis tick={{ fontSize: 10, fill: theme.palette.text.secondary }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#0F1219', 
                          color: '#fff', 
                          border: `1px solid ${theme.palette.divider}`,
                          borderRadius: '8px'
                        }} 
                      />
                      <Bar dataKey="demand" fill="#10B981" radius={[4, 4, 0, 0]} name="Expected Portion Sales" />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Paper>
            </Grid>

            {/* Category distribution */}
            <Grid size={{ xs: 12, lg: 4 }}>
              <Paper sx={{ p: 3, borderRadius: 4, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', bgcolor: '#0F1219', border: '1px solid', borderColor: 'slate.800' }}>
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Sales Share by Category
                  </Typography>
                  
                  <Box sx={{ height: 180, width: '100%', minWidth: 0, my: 2 }}>
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={categoryChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={65}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {categoryChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#0F1219', color: '#fff', borderRadius: 8, border: `1px solid ${theme.palette.divider}` }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                </Box>

                <List dense>
                  {categoryChartData.map((item, index) => (
                    <ListItem key={item.name} sx={{ px: 0, py: 0.5, justifyContent: 'space-between' }}>
                      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: pieColors[index % pieColors.length] }} />
                        <Typography variant="body2" sx={{ fontWeight: 650, fontSize: '12px' }}>{item.name}</Typography>
                      </Stack>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '12px' }}>
                        {item.value} units
                      </Typography>
                    </ListItem>
                  ))}
                </List>
              </Paper>
            </Grid>

            {/* Raw Ingredients forecast vs Current Level */}
            <Grid size={{ xs: 12 }}>
              <Paper sx={{ p: 3, borderRadius: 4, bgcolor: '#0F1219', border: '1px solid', borderColor: 'slate.800' }}>
                <Typography variant="h6" sx={{ fontWeight: 800, mb: 3 }}>
                  Stock Levels vs Tomorrow's Demand
                </Typography>

                <Box sx={{ width: '100%', minWidth: 0 }}>
                  <ResponsiveContainer width="100%" height={320}>
                    <BarChart data={ingredientChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={theme.palette.divider} />
                      <XAxis type="number" tick={{ fill: theme.palette.text.secondary, fontSize: 10 }} />
                      <YAxis dataKey="name" type="category" tick={{ fill: theme.palette.text.secondary, fontSize: 10 }} width={110} />
                      <Tooltip contentStyle={{ backgroundColor: '#0F1219', color: '#fff', border: `1px solid ${theme.palette.divider}`, borderRadius: 8 }} />
                      <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="required" fill="#10B981" name="Required Tomorrow" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="current" fill="#4B5563" name="Current Warehouse Level" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Paper>
            </Grid>
          </Grid>
        </>
      )}

    </Stack>
  );
}
