import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem as MuiMenuItem,
  Select,
  FormControl,
  InputLabel,
  Switch,
  FormControlLabel,
  Stack,
  IconButton,
  Chip,
  InputAdornment,
  Grid,
  Alert,
  Tooltip,
  Avatar,
  Divider
} from '@mui/material';
import {
  PersonAdd,
  Edit,
  Delete,
  Search,
  Refresh,
  Lock,
  LockOpen,
  Security,
  AccountCircle
} from '@mui/icons-material';
import api from '../services/api';
import { User, UserRole } from '../types';

export default function UserManagementPanel() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Dialog states
  const [openDialog, setOpenDialog] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<{ id: string, name: string } | null>(null);

  // Form states
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('Chef');
  const [isActive, setIsActive] = useState(true);
  const [permissions, setPermissions] = useState<string[]>([]);

  const AVAILABLE_PERMISSIONS = [
    { id: 'ai_forecast', label: 'Executive Dashboard', desc: 'Forecast demand patterns & planning suggestions' },
    { id: 'ai_performance', label: 'Technical AI Audit Dashboard', desc: 'Monitor ML models, error rates & system health' },
    { id: 'kitchen_board', label: 'Kitchen KDS Monitor', desc: 'Display active food preparation orders in kitchen' },
    { id: 'warehouse_stock', label: 'Stockroom Inventory', desc: 'Track ingredient stock levels, low thresholds, & reorders' },
    { id: 'billing_cashier', label: 'Transactional Bills', desc: 'Handle cashiering, bill processing, & invoice tracking' },
    { id: 'menu_curator', label: 'Menu Recipe Curator', desc: 'Configure recipe linkages and edit menu item details' },
    { id: 'food_waste_roi', label: 'AI Savings & Food Waste ROI', desc: 'Analyze historical food waste, ROI, and margins' },
    { id: 'customer_reviews', label: 'Customer Experience', desc: 'Review submitted customer reviews, guest feedback & ratings' },
    { id: 'audit_ledger', label: 'Operational Audit Logs', desc: 'Audit system actions, admin logs, & security operations' },
    { id: 'user_management', label: 'Employee Control Hub', desc: 'Modify employee accounts, roles, & access lists' },
  ];

  const handleRoleChange = (newRole: UserRole) => {
    setRole(newRole);
    // Suggested default presets
    const defaultPermissions: Record<string, string[]> = {
      Chef: ['kitchen_board', 'warehouse_stock', 'ai_performance', 'ai_forecast'],
      Cashier: ['billing_cashier', 'qr_ordering'],
      Manager: ['ai_forecast', 'ai_performance', 'food_waste_roi', 'kitchen_board', 'qr_ordering', 'billing_cashier', 'warehouse_stock', 'menu_curator', 'customer_reviews']
    };
    setPermissions(defaultPermissions[newRole] || []);
  };

  // Status alerts
  const [alert, setAlert] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get('/users');
      if (response.data?.success) {
        setUsers(response.data.users);
      }
    } catch (err: any) {
      console.error(err);
      setAlert({ message: err.response?.data?.message || 'Failed to load system users.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenCreate = () => {
    setDialogMode('create');
    setSelectedUser(null);
    setUsername('');
    setEmail('');
    setPassword('');
    setRole('Chef');
    setIsActive(true);
    setPermissions(['kitchen_board', 'warehouse_stock', 'ai_performance', 'ai_forecast']);
    setOpenDialog(true);
  };

  const handleOpenEdit = (user: User) => {
    setDialogMode('edit');
    setSelectedUser(user);
    setUsername(user.username);
    setEmail(user.email || '');
    setPassword(''); // Empty unless changing
    setRole(user.role);
    setIsActive(user.isActive);
    setPermissions(user.permissions || []);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setAlert({ message: 'Username is required.', severity: 'error' });
      return;
    }

    try {
      if (dialogMode === 'create') {
        const payload = { username, email, password, role, isActive, permissions };
        const response = await api.post('/users', payload);
        if (response.data?.success) {
          setAlert({ message: `Successfully registered ${username} as ${role}.`, severity: 'success' });
          fetchUsers();
          setOpenDialog(false);
        }
      } else if (dialogMode === 'edit' && selectedUser) {
        const payload: any = { username, email, role, isActive, permissions };
        if (password.trim()) {
          payload.password = password;
        }
        const response = await api.put(`/users/${selectedUser.id}`, payload);
        if (response.data?.success) {
          setAlert({ message: `Updated configuration for employee ${username}.`, severity: 'success' });
          fetchUsers();
          setOpenDialog(false);
        }
      }
    } catch (err: any) {
      console.error(err);
      setAlert({ message: err.response?.data?.message || 'Transaction processing failed.', severity: 'error' });
    }
  };

  const handleToggleStatus = async (user: User) => {
    try {
      const response = await api.put(`/users/${user.id}`, { isActive: !user.isActive });
      if (response.data?.success) {
        setAlert({ message: `User status set to ${!user.isActive ? 'Active' : 'Inactive'}.`, severity: 'success' });
        fetchUsers();
      }
    } catch (err: any) {
      console.error(err);
      setAlert({ message: err.response?.data?.message || 'Status adjustment failed.', severity: 'error' });
    }
  };

  const handleDeleteUser = (id: string, name: string) => {
    setUserToDelete({ id, name });
    setDeleteConfirmOpen(true);
  };

  const confirmDeleteUser = async () => {
    if (!userToDelete) return;
    try {
      const response = await api.delete(`/users/${userToDelete.id}`);
      if (response.data?.success) {
        setAlert({ message: `Employee account "${userToDelete.name}" has been removed.`, severity: 'success' });
        fetchUsers();
      }
    } catch (err: any) {
      console.error(err);
      setAlert({ message: err.response?.data?.message || 'Removal failed.', severity: 'error' });
    } finally {
      setDeleteConfirmOpen(false);
      setUserToDelete(null);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.username.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (user.email && user.email.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'ALL' || 
                          (statusFilter === 'ACTIVE' && user.isActive) || 
                          (statusFilter === 'INACTIVE' && !user.isActive);
    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <Box sx={{ animation: 'fadeIn 0.4s ease-out' }}>
      <Box sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Security sx={{ color: 'primary.main', fontSize: '32px' }} />
            Staff Authorization Hub
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage corporate staff permissions, register new restaurant employees, and monitor active operational roles.
          </Typography>
        </Box>
        <Button
          variant="contained"
          color="primary"
          startIcon={<PersonAdd />}
          onClick={handleOpenCreate}
          sx={{ borderRadius: 2.5, fontWeight: 'bold', px: 3, textTransform: 'none' }}
          id="btn-add-staff"
        >
          Add New Employee
        </Button>
      </Box>

      {alert && (
        <Alert 
          severity={alert.severity} 
          onClose={() => setAlert(null)}
          sx={{ mb: 3, borderRadius: 3 }}
        >
          {alert.message}
        </Alert>
      )}

      {/* Filters and Search Bar */}
      <Card sx={{ mb: 4, borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <CardContent sx={{ p: 3 }}>
          <Grid container spacing={2} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <TextField
                fullWidth
                placeholder="Search staff by username or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search sx={{ color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  }
                }}
                sx={{
                  '& .MuiOutlinedInput-root': { borderRadius: 2.5 }
                }}
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth>
                <InputLabel id="role-filter-label">Filter by Role</InputLabel>
                <Select
                  labelId="role-filter-label"
                  label="Filter by Role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  sx={{ borderRadius: 2.5 }}
                >
                  <MuiMenuItem value="ALL">All Roles</MuiMenuItem>
                  <MuiMenuItem value="Admin">Administrator</MuiMenuItem>
                  <MuiMenuItem value="Manager">Operations Manager</MuiMenuItem>
                  <MuiMenuItem value="Chef">Head Chef / Baker</MuiMenuItem>
                  <MuiMenuItem value="Cashier">Finance Cashier</MuiMenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth>
                <InputLabel id="status-filter-label">Status Filter</InputLabel>
                <Select
                  labelId="status-filter-label"
                  label="Status Filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  sx={{ borderRadius: 2.5 }}
                >
                  <MuiMenuItem value="ALL">All Statuses</MuiMenuItem>
                  <MuiMenuItem value="ACTIVE">Active Staff Only</MuiMenuItem>
                  <MuiMenuItem value="INACTIVE">Deactivated Staff Only</MuiMenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, md: 1 }} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Tooltip title="Reload Staff Directory">
                <IconButton 
                  onClick={fetchUsers} 
                  sx={{ 
                    bgcolor: 'action.hover', 
                    p: 1.5,
                    borderRadius: 2.5,
                    '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.1)' }
                  }}
                >
                  <Refresh sx={{ color: 'primary.main' }} />
                </IconButton>
              </Tooltip>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Main Staff Directory Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', mb: 4 }}>
        <Table id="staff-directory-table">
          <TableHead sx={{ bgcolor: 'action.hover' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Employee Profile</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Email Endpoint</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Assigned Role</TableCell>
              <TableCell sx={{ fontWeight: 'bold' }}>Active Status</TableCell>
              <TableCell align="right" sx={{ fontWeight: 'bold', pr: 3 }}>Operational Controls</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <Typography variant="body2" color="text.secondary">
                    Decrypting and loading system authorization records...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 8 }}>
                  <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 1 }}>No employees found</Typography>
                  <Typography variant="body2" color="text.secondary">Try adjusting your filters or add a new team member.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                  <TableCell>
                    <Box sx={{ display: 'flex', flexDirection: 'row', gap: 2, alignItems: 'center' }}>
                      <Avatar 
                        src={user.avatarUrl} 
                        sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}
                      >
                        <AccountCircle />
                      </Avatar>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 800 }}>
                          {user.username}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                          ID: {user.id}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ color: 'text.secondary', fontFamily: 'monospace' }}>
                      {user.email || '—'}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={user.role} 
                      size="small"
                      color={
                        user.role === 'Admin' ? 'error' :
                        user.role === 'Manager' ? 'warning' :
                        user.role === 'Chef' ? 'primary' : 'success'
                      }
                      sx={{ fontWeight: 'bold', borderRadius: 1.5 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={user.isActive ? "ACTIVE" : "DISABLED"} 
                      size="small"
                      color={user.isActive ? "success" : "default"}
                      sx={{ fontWeight: 'bold', borderRadius: 1.5 }}
                    />
                  </TableCell>
                  <TableCell align="right" sx={{ pr: 3 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'row', gap: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
                      <Tooltip title={user.isActive ? "Deactivate Account" : "Activate Account"}>
                        <FormControlLabel
                          control={
                            <Switch 
                              checked={user.isActive} 
                              onChange={() => handleToggleStatus(user)}
                              color="success"
                              size="small"
                            />
                          }
                          label=""
                          sx={{ m: 0 }}
                        />
                      </Tooltip>

                      <Tooltip title="Modify Employee Parameters">
                        <IconButton 
                          color="primary" 
                          size="small" 
                          onClick={() => handleOpenEdit(user)}
                          sx={{ bgcolor: 'action.hover', p: 1 }}
                        >
                          <Edit fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Tooltip title="Permanently Remove Account">
                        <IconButton 
                          color="error" 
                          size="small" 
                          onClick={() => handleDeleteUser(user.id, user.username)}
                          disabled={user.username === 'admin'}
                          sx={{ bgcolor: 'action.hover', p: 1 }}
                        >
                          <Delete fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Create / Edit Dialog Modal */}
      <Dialog 
        open={openDialog} 
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: { sx: { borderRadius: 4, p: 1 } }
        }}
      >
        <form onSubmit={handleSave}>
          <DialogTitle sx={{ fontWeight: 900, pb: 1 }}>
            {dialogMode === 'create' ? 'Register New Staff Member' : 'Modify Staff Configuration'}
          </DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Enter staff specifications below. Registered users can log in immediately with their respective operational parameters.
            </Typography>

            <Stack spacing={2.5}>
              <TextField
                fullWidth
                label="Username (Login Handle)"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={dialogMode === 'edit'}
                required
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <AccountCircle sx={{ color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  }
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
              />

              <TextField
                fullWidth
                label="Email Endpoint"
                type="email"
                placeholder="employee@grillai.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
              />

              <TextField
                fullWidth
                label={dialogMode === 'create' ? "Access Password" : "Reset Password (leave empty to keep current)"}
                type="password"
                placeholder={dialogMode === 'create' ? "••••••••" : "Enter new secure credentials"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required={dialogMode === 'create'}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Lock sx={{ color: 'text.secondary' }} />
                      </InputAdornment>
                    ),
                  }
                }}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2.5 } }}
              />

              <FormControl fullWidth>
                <InputLabel id="role-select-label">Operational Role</InputLabel>
                <Select
                  labelId="role-select-label"
                  label="Operational Role"
                  value={role}
                  onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                  sx={{ borderRadius: 2.5 }}
                >
                  <MuiMenuItem value="Admin">Administrator</MuiMenuItem>
                  <MuiMenuItem value="Manager">Operations Manager</MuiMenuItem>
                  <MuiMenuItem value="Chef">Head Chef / Baker</MuiMenuItem>
                  <MuiMenuItem value="Cashier">Finance Cashier</MuiMenuItem>
                </Select>
              </FormControl>

              <FormControlLabel
                control={
                  <Switch 
                    checked={isActive} 
                    onChange={(e) => setIsActive(e.target.checked)} 
                    color="success" 
                  />
                }
                label="Permit Server Authentication (Account Active)"
                sx={{ mt: 1 }}
              />

              <Divider sx={{ my: 1.5 }} />

              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                  <Security sx={{ fontSize: '18px', color: 'primary.main' }} />
                  Granular Dashboard Access Permissions
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
                  Assign specific views and permissions below. Leaving all off falls back to role defaults.
                </Typography>

                <Grid container spacing={2}>
                  {AVAILABLE_PERMISSIONS.map((perm) => {
                    const isChecked = permissions.includes(perm.id);
                    const handleTogglePerm = () => {
                      if (isChecked) {
                        setPermissions(permissions.filter(id => id !== perm.id));
                      } else {
                        setPermissions([...permissions, perm.id]);
                      }
                    };
                    return (
                      <Grid size={{ xs: 12, sm: 6 }} key={perm.id}>
                        <Card variant="outlined" sx={{ p: 1.5, borderRadius: 2, height: '100%', display: 'flex', alignItems: 'flex-start' }}>
                          <FormControlLabel
                            control={
                              <Switch 
                                checked={isChecked} 
                                onChange={handleTogglePerm} 
                                color="primary"
                                size="small"
                              />
                            }
                            label={
                              <Box sx={{ ml: 0.5 }}>
                                <Typography variant="body2" sx={{ fontWeight: 'bold', fontSize: '12px' }}>
                                  {perm.label}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontSize: '10px', leading: 1.2 }}>
                                  {perm.desc}
                                </Typography>
                              </Box>
                            }
                            sx={{ m: 0, alignItems: 'flex-start' }}
                          />
                        </Card>
                      </Grid>
                    );
                  })}
                </Grid>
              </Box>
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5 }}>
            <Button 
              type="button"
              onClick={handleCloseDialog} 
              color="inherit" 
              sx={{ borderRadius: 2, fontWeight: 'bold', textTransform: 'none' }}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="contained" 
              color="primary" 
              sx={{ borderRadius: 2, fontWeight: 'bold', textTransform: 'none', px: 3 }}
            >
              Save Credentials
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        sx={{
          '& .MuiDialog-paper': {
            borderRadius: 3,
            bgcolor: 'background.paper',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            p: 1
          }
        }}
      >
        <DialogTitle sx={{ fontWeight: 900 }}>Confirm Employee Removal</DialogTitle>
        <DialogContent>
          <Typography variant="body1">
            Are you absolutely sure you want to remove employee account <strong>"{userToDelete?.name}"</strong>? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            type="button"
            onClick={() => setDeleteConfirmOpen(false)}
            color="inherit"
            sx={{ borderRadius: 2, fontWeight: 'bold', textTransform: 'none' }}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={confirmDeleteUser}
            variant="contained"
            color="error"
            sx={{ borderRadius: 2, fontWeight: 'bold', textTransform: 'none', px: 3 }}
          >
            Remove Account
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
