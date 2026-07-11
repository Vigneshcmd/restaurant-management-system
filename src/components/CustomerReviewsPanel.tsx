import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Rating,
  List,
  ListItem,
  Divider,
  Stack,
  CircularProgress,
  Chip,
  LinearProgress,
  Alert
} from '@mui/material';
import {
  RateReview,
  Star,
  Restaurant,
  EmojiPeople,
  Feedback,
  CalendarToday
} from '@mui/icons-material';
import api from '../services/api';
import { CustomerFeedback } from '../types';

export default function CustomerReviewsPanel() {
  const [feedbackList, setFeedbackList] = useState<CustomerFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeedback = async () => {
    setLoading(true);
    try {
      const response = await api.get('/feedback');
      if (response.data?.success) {
        setFeedbackList(response.data.feedback || []);
      }
    } catch (err: any) {
      console.error(err);
      setError('Could not retrieve customer feedback streams.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  // Compute aggregated stats
  const totalCount = feedbackList.length;
  const avgOverall = totalCount > 0 ? (feedbackList.reduce((acc, f) => acc + f.rating, 0) / totalCount) : 0;
  const avgFood = totalCount > 0 ? (feedbackList.reduce((acc, f) => acc + f.foodQuality, 0) / totalCount) : 0;
  const avgService = totalCount > 0 ? (feedbackList.reduce((acc, f) => acc + f.serviceQuality, 0) / totalCount) : 0;

  const countRatings = (star: number) => {
    if (totalCount === 0) return 0;
    const count = feedbackList.filter(f => f.rating === star).length;
    return (count / totalCount) * 100;
  };

  return (
    <Box sx={{ animation: 'fadeIn 0.4s ease-out' }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 900, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <RateReview sx={{ color: 'primary.main', fontSize: '32px' }} />
          Customer Experience Monitoring
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Track overall dine-in satisfaction ratings, kitchen culinary evaluations, and checkout services feedback in real-time.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ py: 10, textAlign: 'center' }}>
          <CircularProgress size={30} sx={{ color: 'primary.main', mb: 2 }} />
          <Typography variant="body2" color="text.secondary">
            Syncing customer experience telemetry from PostgreSQL...
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={4}>
          {/* Summary Dashboard Decks */}
          <Grid size={{ xs: 12, md: 4 }}>
            <Stack spacing={3}>
              <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', borderTop: '4px solid #10B981' }}>
                <CardContent sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 'bold' }}>
                    Overall Satisfaction Score
                  </Typography>
                  <Typography variant="h2" sx={{ fontWeight: 900, my: 1.5, color: 'text.primary' }}>
                    {avgOverall > 0 ? avgOverall.toFixed(1) : '—'}
                  </Typography>
                  <Rating value={avgOverall} readOnly precision={0.1} size="large" />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, display: 'block' }}>
                    Based on <strong>{totalCount}</strong> submitted dine-in reviews
                  </Typography>
                </CardContent>
              </Card>

              <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Feedback color="primary" /> Metric Breakdown
                  </Typography>

                  <Stack spacing={3}>
                    <Box>
                      <Box sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Restaurant fontSize="small" sx={{ color: 'text.secondary' }} />
                          Food & Taste Quality
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {avgFood > 0 ? `${avgFood.toFixed(1)} / 5.0` : '—'}
                        </Typography>
                      </Box>
                      <LinearProgress 
                        variant="determinate" 
                        value={avgFood > 0 ? (avgFood / 5) * 100 : 0} 
                        color="success" 
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>

                    <Box>
                      <Box sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: 1 }}>
                          <EmojiPeople fontSize="small" sx={{ color: 'text.secondary' }} />
                          Staff & Counter Service
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {avgService > 0 ? `${avgService.toFixed(1)} / 5.0` : '—'}
                        </Typography>
                      </Box>
                      <LinearProgress 
                        variant="determinate" 
                        value={avgService > 0 ? (avgService / 5) * 100 : 0} 
                        color="primary" 
                        sx={{ height: 6, borderRadius: 3 }}
                      />
                    </Box>
                  </Stack>
                </CardContent>
              </Card>

              {/* Rating Star Distribution */}
              <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 2 }}>
                    Rating Distribution
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {[5, 4, 3, 2, 1].map(stars => (
                      <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 2 }} key={stars}>
                        <Typography variant="caption" sx={{ width: 12, fontWeight: 'bold' }}>{stars}</Typography>
                        <Star sx={{ color: '#FFD700', fontSize: '14px' }} />
                        <Box sx={{ flexGrow: 1 }}>
                          <LinearProgress 
                            variant="determinate" 
                            value={countRatings(stars)} 
                            color="warning" 
                            sx={{ height: 4, borderRadius: 2 }}
                          />
                        </Box>
                        <Typography variant="caption" sx={{ width: 30, textAlign: 'right', color: 'text.secondary' }}>
                          {countRatings(stars).toFixed(0)}%
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Stack>
          </Grid>

          {/* Customer Reviews Feed */}
          <Grid size={{ xs: 12, md: 8 }}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)', minHeight: 400 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 3 }}>
                  Customer Feedback Feed
                </Typography>

                {feedbackList.length === 0 ? (
                  <Box sx={{ py: 10, textAlign: 'center' }}>
                    <Feedback sx={{ fontSize: '48px', color: 'text.secondary', mb: 1 }} />
                    <Typography variant="body1" sx={{ fontWeight: 'bold' }}>No reviews submitted yet</Typography>
                    <Typography variant="body2" color="text.secondary">Completed customer table checkout feedback streams will appear here.</Typography>
                  </Box>
                ) : (
                  <List sx={{ p: 0 }}>
                    {feedbackList.map((fb, idx) => (
                      <React.Fragment key={fb.id}>
                        {idx > 0 && <Divider sx={{ my: 2.5 }} />}
                        <ListItem disableGutters sx={{ alignItems: 'flex-start', flexDirection: 'column' }}>
                          <Box sx={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', mb: 1 }}>
                            <Box sx={{ display: 'flex', flexDirection: 'row', gap: 1, alignItems: 'center' }}>
                              <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                                Dine-In Guest
                              </Typography>
                              {fb.orderId && (
                                <Chip 
                                  label={`Order: #${fb.orderId.substring(fb.orderId.length - 6)}`} 
                                  size="small" 
                                  variant="outlined" 
                                  sx={{ fontSize: '10px', height: 20 }}
                                />
                              )}
                            </Box>
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <CalendarToday sx={{ fontSize: '12px' }} />
                              {new Date(fb.timestamp).toLocaleDateString()} {new Date(fb.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </Typography>
                          </Box>

                          {/* Star evaluations */}
                          <Stack direction="row" spacing={3} sx={{ mb: 1.5 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Typography variant="caption" color="text.secondary">Overall:</Typography>
                              <Rating value={fb.rating} size="small" readOnly />
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Typography variant="caption" color="text.secondary">Food:</Typography>
                              <Rating value={fb.foodQuality} size="small" readOnly />
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                              <Typography variant="caption" color="text.secondary">Service:</Typography>
                              <Rating value={fb.serviceQuality} size="small" readOnly />
                            </Box>
                          </Stack>

                          {fb.comments && (
                            <Typography 
                              variant="body2" 
                              sx={{ 
                                bgcolor: 'action.hover', 
                                p: 2, 
                                borderRadius: 2.5, 
                                width: '100%', 
                                borderLeft: '3px solid',
                                borderColor: 'primary.main',
                                fontStyle: 'italic'
                              }}
                            >
                              "{fb.comments}"
                            </Typography>
                          )}
                        </ListItem>
                      </React.Fragment>
                    ))}
                  </List>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}
    </Box>
  );
}
