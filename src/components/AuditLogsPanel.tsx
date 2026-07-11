import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, UserCheck, Calendar, FileText, Search, RefreshCw, 
  Trash2, SlidersHorizontal, Download, Terminal, User, ShieldCheck
} from 'lucide-react';
import { 
  Box, Typography, Grid, Stack, Paper, TextField, MenuItem, 
  Select, InputLabel, FormControl, Button, CircularProgress, Chip,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow
} from '@mui/material';
import api from '../services/api';

export default function AuditLogsPanel() {
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [actionCategory, setActionCategory] = useState('All');

  const fetchAuditLogs = async () => {
    setLoading(true);
    try {
      // FIXING AXIOS BASEURL TYPO: calling /auditlogs instead of /api/auditlogs since baseURL is already /api
      const response = await api.get('/auditlogs');
      setLogs(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("Failed to load operations ledger:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
  }, []);

  // Filter logs locally based on allowed business operations and categories
  const filteredLogs = logs.filter(log => {
    const actionLower = log.action.toLowerCase();
    
    // 1. Restrict strictly to User Login, Order Created, Order Completed, Stock Updated, Bill Generated
    const isLogin = actionLower.includes('log') || actionLower.includes('credential') || actionLower.includes('auth');
    const isOrderCreated = actionLower.includes('order created') || actionLower.includes('checkout') || actionLower.includes('placed');
    const isOrderCompleted = actionLower.includes('completed') || actionLower.includes('served') || actionLower.includes('ready') || actionLower.includes('status updated');
    const isStockUpdated = actionLower.includes('stock') || actionLower.includes('restocked') || actionLower.includes('ingredient');
    const isBillGenerated = actionLower.includes('payment') || actionLower.includes('bill') || actionLower.includes('invoice');

    if (!isLogin && !isOrderCreated && !isOrderCompleted && !isStockUpdated && !isBillGenerated) {
      return false; // Skip backend/infrastructure noise logs
    }

    // 2. Apply Text search
    const matchesSearch = 
      log.userName.toLowerCase().includes(search.toLowerCase()) ||
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.userRole.toLowerCase().includes(search.toLowerCase());
    
    // 3. Apply Role filter
    const matchesRole = roleFilter === 'All' || log.userRole === roleFilter;

    // 4. Apply Category filter
    let matchesCategory = true;
    if (actionCategory !== 'All') {
      if (actionCategory === 'Login') matchesCategory = isLogin;
      else if (actionCategory === 'OrderCreated') matchesCategory = isOrderCreated;
      else if (actionCategory === 'OrderCompleted') matchesCategory = isOrderCompleted;
      else if (actionCategory === 'Stock') matchesCategory = isStockUpdated;
      else if (actionCategory === 'Bill') matchesCategory = isBillGenerated;
    }

    return matchesSearch && matchesRole && matchesCategory;
  });

  const getRoleChipColor = (role: string) => {
    if (role === 'Admin') return 'bg-amber-950/40 text-amber-400 border-amber-900/30';
    if (role === 'Chef') return 'bg-blue-950/40 text-blue-400 border-blue-900/30';
    if (role === 'Manager') return 'bg-indigo-950/40 text-indigo-400 border-indigo-900/30';
    if (role === 'Cashier') return 'bg-purple-950/40 text-purple-400 border-purple-900/30';
    return 'bg-slate-900 text-slate-405 border-slate-800';
  };

  const getActionChip = (actionText: string) => {
    const actLower = actionText.toLowerCase();
    if (actLower.includes('log') || actLower.includes('credential')) {
      return <Chip label="User Login" size="small" color="info" variant="outlined" sx={{ fontWeight: 'bold', fontSize: '10px' }} />;
    }
    if (actLower.includes('order created') || actLower.includes('checkout') || actLower.includes('placed')) {
      return <Chip label="Order Created" size="small" color="primary" variant="outlined" sx={{ fontWeight: 'bold', fontSize: '10px' }} />;
    }
    if (actLower.includes('completed') || actLower.includes('served') || actLower.includes('ready')) {
      return <Chip label="Order Completed" size="small" color="success" variant="outlined" sx={{ fontWeight: 'bold', fontSize: '10px' }} />;
    }
    if (actLower.includes('stock') || actLower.includes('restocked') || actLower.includes('ingredient')) {
      return <Chip label="Stock Updated" size="small" color="warning" variant="outlined" sx={{ fontWeight: 'bold', fontSize: '10px' }} />;
    }
    return <Chip label="Bill Generated" size="small" color="secondary" variant="outlined" sx={{ fontWeight: 'bold', fontSize: '10px' }} />;
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '320px', gap: 2 }}>
        <CircularProgress color="success" size={30} />
        <Typography variant="body2" color="text.secondary">Syncing with secure Postgres audit trails...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }} id="audit-logs-view">
      
      {/* Upper header */}
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary' }}>
            System Integrity & Security Audit Ledger
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Secure, un-alterable, chronological activity records mapping essential dining-room operations (Admin Only).
          </Typography>
        </Box>
        <Button
          variant="outlined"
          color="success"
          startIcon={<RefreshCw size={14} />}
          onClick={fetchAuditLogs}
          sx={{ borderRadius: 2.5, fontWeight: 'bold' }}
        >
          Refresh Logs
        </Button>
      </Stack>

      {/* Advanced Filters block */}
      <Paper variant="outlined" sx={{ p: 2.5, bgcolor: '#0F1219', borderColor: 'slate.800', borderRadius: 3 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2.5, color: 'primary.main' }}>
          <SlidersHorizontal size={14} />
          <Typography variant="caption" sx={{ fontWeight: 'extrabold', textTransform: 'uppercase', tracking: '0.05em' }}>
            Auditing Filters
          </Typography>
        </Stack>
        
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              size="small"
              label="Text Search Operator"
              variant="outlined"
              placeholder="Search by operator, details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="role-filter-label">Filter by Role</InputLabel>
              <Select
                labelId="role-filter-label"
                label="Filter by Role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                sx={{ borderRadius: 2.5 }}
              >
                <MenuItem value="All">All Operational Roles</MenuItem>
                <MenuItem value="Admin">Admin Operators</MenuItem>
                <MenuItem value="Manager">Manager Logs</MenuItem>
                <MenuItem value="Chef">Chef Kitchen</MenuItem>
                <MenuItem value="Cashier">Cashier Registers</MenuItem>
                <MenuItem value="Customer">Simulation Guests</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <FormControl fullWidth size="small">
              <InputLabel id="category-filter-label">Audit Category</InputLabel>
              <Select
                labelId="category-filter-label"
                label="Audit Category"
                value={actionCategory}
                onChange={(e) => setActionCategory(e.target.value)}
                sx={{ borderRadius: 2.5 }}
              >
                <MenuItem value="All">All Streamlined Operations</MenuItem>
                <MenuItem value="Login">User Logins Only</MenuItem>
                <MenuItem value="OrderCreated">Order Created Events</MenuItem>
                <MenuItem value="OrderCompleted">Order Completed Events</MenuItem>
                <MenuItem value="Stock">Stockroom Updates</MenuItem>
                <MenuItem value="Bill">Bill Process Settlements</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {/* Main logs table with custom Table */}
      <TableContainer component={Paper} sx={{ bgcolor: '#0F1219', border: '1px solid #1E293B', borderRadius: 4, overflow: 'hidden' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'rgba(15, 18, 25, 0.4)' }}>
            <TableRow sx={{ borderBottom: '1px solid #334155' }}>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase', width: 140 }}>Audit ID</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase', width: 180 }}>Event Time</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase', width: 140 }}>Operator</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase', width: 120 }}>Role Claims</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase', width: 140 }}>Type</TableCell>
              <TableCell sx={{ color: '#fff', fontWeight: 'bold', fontSize: '11px', textTransform: 'uppercase' }}>Logged Operations Ledger</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredLogs.map((row) => (
              <TableRow key={row.id} sx={{ borderBottom: '1px solid #1E293B', '&:hover': { bgcolor: 'rgba(255,255,255,0.01)' } }}>
                {/* ID */}
                <TableCell className="font-mono text-xs text-slate-500">
                  #{row.id.split('-').pop()}
                </TableCell>

                {/* Event Time */}
                <TableCell className="font-mono text-xs text-slate-450">
                  {new Date(row.timestamp).toLocaleDateString()} {new Date(row.timestamp).toLocaleTimeString()}
                </TableCell>

                {/* Operator */}
                <TableCell>
                  <div className="flex items-center gap-1.5 font-bold text-slate-300 text-xs">
                    <User size={12} className="text-slate-500" />
                    {row.userName}
                  </div>
                </TableCell>

                {/* Role */}
                <TableCell>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded border uppercase ${getRoleChipColor(row.userRole)}`}>
                    {row.userRole}
                  </span>
                </TableCell>

                {/* Action Category Chip */}
                <TableCell>
                  {getActionChip(row.action)}
                </TableCell>

                {/* Logged Operations Ledger */}
                <TableCell className="text-slate-200 font-medium text-xs">
                  {row.action}
                </TableCell>
              </TableRow>
            ))}
            {filteredLogs.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-slate-550 py-12 italic font-mono text-xs">
                  No streamlined logs matched selected filters. Try initiating new customer orders or stock updates!
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
