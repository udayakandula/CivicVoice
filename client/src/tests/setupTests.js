import '@testing-library/jest-dom';
import React from 'react';
import { vi } from 'vitest';

// Mock Leaflet cleanly in jsdom without JSX syntax inside .js
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => React.createElement('div', { 'data-testid': 'mock-map' }, children),
  TileLayer: () => null,
  Marker: ({ children }) => React.createElement('div', { 'data-testid': 'mock-marker' }, children),
  Popup: ({ children }) => React.createElement('div', null, children),
  useMapEvents: () => null,
}));
