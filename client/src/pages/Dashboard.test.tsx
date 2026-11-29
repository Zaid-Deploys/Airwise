/**
 * AIRWISE — Dashboard Partial-Failure Resilience & Concurrency Regression Tests
 *
 * Verifies:
 * 1. AQI succeeds while Action Plan fails: Live AQI remains visible with non-blocking plan notice.
 * 2. Action Plan succeeds while AQI fails: Key message and action cards remain visible with non-blocking AQI notice.
 * 3. Both requests fail: Full-page error state with retry capability.
 * 4. Both succeed: Complete dashboard renders without warnings or partial-failure notices.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PreferencesProvider } from '../store/preferences.js';
import { Dashboard } from './Dashboard.js';
import { api } from '../services/api.js';
import type { AirQualityData, DailyActionPlan } from '../types/index.js';

const mockPreferences = {
  location: { city: 'New Delhi', latitude: 28.6139, longitude: 77.2090 },
  schedule: { wakeUpTime: '06:30', sleepTime: '22:30' },
  lifestyle: {
    commuteMode: 'metro' as const,
    commuteDurationMinutes: 30,
    exerciseType: 'walking' as const,
    exerciseLocation: 'outdoor' as const,
    exerciseTime: 'morning' as const,
    outdoorActivities: ['walking'],
  },
  home: {
    ventilationType: 'windows_open' as const,
    hasAirPurifier: true,
    hasIndoorPlants: false,
    cookingFuel: 'gas' as const,
    hasExhaust: true,
  },
  sensitivity: {
    hasChildren: false,
    hasElderly: false,
    hasSensitiveMembers: false,
  },
};

const mockAqData: AirQualityData = {
  aqi: 168,
  category: 'Moderate',
  standard: 'CPCB_India',
  prominentPollutant: 'pm25',
  pollutants: [
    { id: 'pm25', name: 'PM2.5', value: 72.4, unit: 'μg/m³', subIndex: 168, averagingPeriod: '24-hour' },
  ],
  location: { latitude: 28.6139, longitude: 77.2090, name: 'New Delhi', country: 'India' },
  metadata: {
    provider: 'Open-Meteo',
    dataType: 'model_estimate',
    observationTime: '2026-11-29T10:00:00Z',
    retrievalTime: '2026-11-29T10:05:00Z',
    freshnessStatus: 'fresh',
    attribution: 'Copernicus CAMS',
  },
};

const mockActionPlan: DailyActionPlan = {
  date: '2026-11-29',
  location: 'New Delhi',
  currentAqi: 168,
  aqiCategory: 'Moderate',
  generatedAt: '2026-11-29T10:05:00Z',
  isAiGenerated: false,
  isFallback: false,
  morning: [
    {
      id: 'rec-test-commute',
      action: 'Metro transit avoids road congestion',
      reason: 'Moderate AQI. Metro rail avoids street-level tailpipe exhaust plumes.',
      context: 'Metro commute in moderate air.',
      expectedBenefit: 'Lower direct exhaust exposure compared to surface road transit.',
      limitation: 'Be mindful of crowded concourses.',
      priority: 'low',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'both',
      isCompleted: false,
    },
  ],
  afternoon: [],
  evening: [],
  night: [],
  summary: 'AQI is Moderate (168). Healthy individuals can proceed with typical routines with reasonable precautions.',
  keyMessage: 'MODERATE AIR: Sensitive individuals should limit prolonged outdoor exertion.',
};

function renderDashboard() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <PreferencesProvider>
        <Dashboard />
      </PreferencesProvider>
    </MemoryRouter>
  );
}

describe('Dashboard Partial-Failure Resilience & Concurrency Tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('airwise_preferences_v1', JSON.stringify(mockPreferences));
  });

  // Scenario 1: AQI succeeds while Action Plan fails
  it('keeps Live AQI visible with a non-blocking error notice when Action Plan fails', async () => {
    vi.spyOn(api, 'getAirQuality').mockResolvedValue(mockAqData);
    vi.spyOn(api, 'getActionPlan').mockRejectedValue(new Error('AI Action Plan service rate limit'));

    renderDashboard();

    // 1. Live AQI must be rendered and visible
    await waitFor(() => {
      expect(screen.getByText('168')).toBeInTheDocument();
      expect(screen.getByText(/New Delhi, India/i)).toBeInTheDocument();
    });

    // 2. Full-page error must NOT be shown
    expect(screen.queryByText(/Could not connect to environmental services/i)).not.toBeInTheDocument();

    // 3. Action plan section shows non-blocking retry notice
    expect(
      screen.getByText(/Personalized daily recommendations could not be generated at this moment/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry Plan Generation/i })).toBeInTheDocument();
  });

  // Scenario 2: Action Plan succeeds while AQI fails
  it('keeps Action Plan visible with a non-blocking AQI notice when AQI request fails', async () => {
    vi.spyOn(api, 'getAirQuality').mockRejectedValue(new Error('Open-Meteo satellite feed timeout'));
    vi.spyOn(api, 'getActionPlan').mockResolvedValue(mockActionPlan);

    renderDashboard();

    // 1. Action Plan key message and actions must be rendered and visible
    await waitFor(() => {
      expect(screen.getByText(/MODERATE AIR: Sensitive individuals should limit prolonged outdoor exertion/i)).toBeInTheDocument();
      expect(screen.getByText('Metro transit avoids road congestion')).toBeInTheDocument();
    });

    // 2. Full-page error must NOT be shown
    expect(screen.queryByText(/Could not connect to environmental services/i)).not.toBeInTheDocument();

    // 3. AQI section displays non-blocking notice with retry button
    expect(screen.getByText(/Live Air Quality Temporarily Unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Open-Meteo satellite feed timeout/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry AQI/i })).toBeInTheDocument();
  });

  // Scenario 3: Both requests fail -> Sensible full-page error state
  it('shows full-page error state with retry button only when BOTH essential requests fail', async () => {
    vi.spyOn(api, 'getAirQuality').mockRejectedValue(new Error('Network offline'));
    vi.spyOn(api, 'getActionPlan').mockRejectedValue(new Error('Server unavailable'));

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('Could not connect to environmental services')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Try Again/i })).toBeInTheDocument();
    });

    // Individual sections should not be rendered
    expect(screen.queryByText('168')).not.toBeInTheDocument();
    expect(screen.queryByText('Metro transit avoids road congestion')).not.toBeInTheDocument();
  });

  // Scenario 4: Both succeed -> Normal full Dashboard renders
  it('renders complete dashboard smoothly when both independent requests succeed', async () => {
    vi.spyOn(api, 'getAirQuality').mockResolvedValue(mockAqData);
    vi.spyOn(api, 'getActionPlan').mockResolvedValue(mockActionPlan);

    renderDashboard();

    await waitFor(() => {
      // Live AQI
      expect(screen.getByText('168')).toBeInTheDocument();
      // Action Plan Banner
      expect(screen.getByText(/MODERATE AIR: Sensitive individuals should limit prolonged outdoor exertion/i)).toBeInTheDocument();
      // Action Card
      expect(screen.getByText('Metro transit avoids road congestion')).toBeInTheDocument();
    });

    // No error notices of any kind
    expect(screen.queryByText(/Could not connect to environmental services/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Live Air Quality Temporarily Unavailable/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Personalized daily recommendations could not be generated/i)).not.toBeInTheDocument();
  });
});
