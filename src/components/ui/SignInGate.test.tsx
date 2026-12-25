import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SignInGate } from './SignInGate';

describe('SignInGate', () => {
  it('submits trimmed email and password and surfaces auth errors', async () => {
    const user = userEvent.setup();
    const onSignIn = vi.fn().mockResolvedValue({ error: 'Invalid login credentials' });
    const onRequestReset = vi.fn().mockResolvedValue({ error: null });
    const onToggleTheme = vi.fn();

    render(
      <SignInGate
        theme="dark"
        onToggleTheme={onToggleTheme}
        onSignIn={onSignIn}
        onRequestReset={onRequestReset}
      />
    );

    await user.type(screen.getByLabelText('Work Email'), '  alex@example.com  ');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(onSignIn).toHaveBeenCalledWith('alex@example.com', 'secret123');
    expect(await screen.findByText('Invalid login credentials')).toBeInTheDocument();
  });

  it('switches to password reset mode and triggers theme toggle', async () => {
    const user = userEvent.setup();
    const onToggleTheme = vi.fn();
    const onRequestReset = vi.fn().mockResolvedValue({ error: null });

    render(
      <SignInGate
        theme="dark"
        onToggleTheme={onToggleTheme}
        onSignIn={vi.fn()}
        onRequestReset={onRequestReset}
      />
    );

    await user.click(screen.getByRole('button', { name: /light/i }));
    expect(onToggleTheme).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Forgot password?' }));
    expect(screen.getByText('Reset Your Password')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Work Email'), 'alex@example.com');
    await user.click(screen.getByRole('button', { name: 'Send Password Reset Link' }));

    expect(onRequestReset).toHaveBeenCalledWith('alex@example.com');
    expect(await screen.findByText('Reset Link Sent')).toBeInTheDocument();
  });
});
