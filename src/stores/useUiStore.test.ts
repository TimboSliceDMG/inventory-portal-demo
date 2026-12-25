import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from './useUiStore';

describe('useUiStore', () => {
  beforeEach(() => {
    useUiStore.setState({
      theme: 'dark',
      activeTab: 'chest_models',
      mobileNavOpen: false,
    });
  });

  it('toggles theme and updates active tab and mobile nav state', () => {
    useUiStore.getState().toggleTheme();
    expect(useUiStore.getState().theme).toBe('light');

    useUiStore.getState().setActiveTab('shipments');
    expect(useUiStore.getState().activeTab).toBe('shipments');

    useUiStore.getState().setMobileNavOpen(true);
    expect(useUiStore.getState().mobileNavOpen).toBe(true);
  });
});
