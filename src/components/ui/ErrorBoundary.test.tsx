import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from './ErrorBoundary';

function Boom({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Test render failure');
  }
  return <div>Healthy content</div>;
}

describe('ErrorBoundary', () => {
  it('renders children when no error occurs', () => {
    render(
      <ErrorBoundary>
        <Boom shouldThrow={false} />
      </ErrorBoundary>
    );

    expect(screen.getByText('Healthy content')).toBeInTheDocument();
  });

  it('catches render errors, shows fallback alert, and recovers on Try Again', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    let shouldThrow = true;

    function Wrapper() {
      return <Boom shouldThrow={shouldThrow} />;
    }

    try {
      render(
        <ErrorBoundary>
          <Wrapper />
        </ErrorBoundary>
      );

      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Something went wrong')).toBeInTheDocument();
      expect(screen.getByText('Test render failure')).toBeInTheDocument();

      shouldThrow = false;
      await user.click(screen.getByRole('button', { name: 'Try Again' }));

      expect(screen.getByText('Healthy content')).toBeInTheDocument();
    } finally {
      errorSpy.mockRestore();
    }
  });
});
