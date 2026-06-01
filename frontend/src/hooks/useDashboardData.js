/**
 * useDashboardData.js
 * 
 * Custom hook isolating asynchronous cohort telemetry data aggregation queries.
 * Provides independent loading states, error structures, and retry closures.
 */
import { useState, useEffect, useCallback } from 'react';
import apiClient from '../utils/apiClient';

export function useDashboardData(userId) {
  const [kpis, setKpis] = useState({ data: null, isLoading: true, error: null });
  const [engagement, setEngagement] = useState({ data: null, isLoading: true, error: null });
  const [distribution, setDistribution] = useState({ data: null, isLoading: true, error: null });
  const [sessions, setSessions] = useState({ data: null, isLoading: true, error: null });

  // 1. Query KPI Aggregations
  const fetchKPIs = useCallback(async () => {
    setKpis(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      console.log('[useDashboardData] Fetching pre-aggregated KPIs...');
      const response = await apiClient.get('/api/v1/analytics/kpis');
      setKpis({ data: response.data, isLoading: false, error: null });
    } catch (error) {
      console.error('[useDashboardData] KPIs fetch failed:', error);
      setKpis({ data: null, isLoading: false, error: error.response?.data?.detail || error.message || 'Failed to fetch KPIs.' });
    }
  }, []);

  // 2. Query Cohort Engagement Index Timelines
  const fetchEngagement = useCallback(async (days = 30) => {
    setEngagement(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      console.log(`[useDashboardData] Fetching daily engagement (days=${days})...`);
      const response = await apiClient.get(`/api/v1/analytics/engagement?days=${days}`);
      setEngagement({ data: response.data, isLoading: false, error: null });
    } catch (error) {
      console.error('[useDashboardData] Engagement curves fetch failed:', error);
      setEngagement({ data: null, isLoading: false, error: error.response?.data?.detail || error.message || 'Failed to fetch engagement timeline.' });
    }
  }, []);

  // 3. Query Learning Style Distributions
  const fetchDistribution = useCallback(async () => {
    setDistribution(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      console.log('[useDashboardData] Fetching style distributions...');
      const response = await apiClient.get('/api/v1/analytics/style_distribution');
      setDistribution({ data: response.data, isLoading: false, error: null });
    } catch (error) {
      console.error('[useDashboardData] Style distributions fetch failed:', error);
      setDistribution({ data: null, isLoading: false, error: error.response?.data?.detail || error.message || 'Failed to fetch style distribution.' });
    }
  }, []);

  // 4. Query Student Sessions History (Paginated)
  const fetchSessions = useCallback(async (page = 1, pageSize = 5) => {
    if (!userId) return;
    setSessions(prev => ({ ...prev, isLoading: true, error: null }));
    try {
      console.log(`[useDashboardData] Fetching sessions history for user=${userId} (page=${page})...`);
      const response = await apiClient.get(`/api/v1/sessions/user/${userId}?page=${page}&page_size=${pageSize}`);
      setSessions({ data: response.data, isLoading: false, error: null });
    } catch (error) {
      console.error('[useDashboardData] Sessions fetch failed:', error);
      setSessions({ data: null, isLoading: false, error: error.response?.data?.detail || error.message || 'Failed to fetch user sessions.' });
    }
  }, [userId]);

  // Trigger initial cohort-level queries
  useEffect(() => {
    fetchKPIs();
    fetchEngagement(30);
    fetchDistribution();
  }, [fetchKPIs, fetchEngagement, fetchDistribution]);

  // Trigger user-dependent sessions query
  useEffect(() => {
    if (userId) {
      fetchSessions(1, 5);
    }
  }, [userId, fetchSessions]);

  return {
    kpis,
    engagement,
    distribution,
    sessions,
    retryKPIs: fetchKPIs,
    retryEngagement: () => fetchEngagement(30),
    retryDistribution: fetchDistribution,
    retrySessions: (page, pageSize) => fetchSessions(page, pageSize)
  };
}
