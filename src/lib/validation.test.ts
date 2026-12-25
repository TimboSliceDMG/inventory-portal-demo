import { describe, expect, it } from 'vitest';
import { contactPayloadSchema, parseEmailList } from './validation';

describe('parseEmailList', () => {
  it('splits, lowercases, deduplicates, and filters invalid emails', () => {
    const result = parseEmailList(' Alice@Example.com, bad-email; alice@example.com\nBob@Example.com ');
    expect(result).toEqual(['alice@example.com', 'bob@example.com']);
  });

  it('handles array input and empty input', () => {
    expect(parseEmailList(undefined)).toEqual([]);
    expect(parseEmailList(['TEAM@CORESYNC.DEMO', 'not-an-email', 'team@coresync.demo'])).toEqual([
      'team@coresync.demo',
    ]);
  });
});

describe('contactPayloadSchema', () => {
  it('accepts and normalizes a valid payload', () => {
    const parsed = contactPayloadSchema.safeParse({
      senderName: '  Jane Doe  ',
      senderEmail: '  jane@example.com ',
      message: '  Checking kit availability for Friday.  ',
      ccEmails: 'manager@example.com',
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.senderName).toBe('Jane Doe');
      expect(parsed.data.senderEmail).toBe('jane@example.com');
      expect(parsed.data.organizationName).toBe('NovaMed Devices');
      expect(parsed.data.subject).toBe('');
      expect(parsed.data.itemRef).toBe('');
      expect(parsed.data.message).toBe('Checking kit availability for Friday.');
    }
  });

  it('rejects missing name, invalid email, and short messages', () => {
    const missingName = contactPayloadSchema.safeParse({
      senderName: '   ',
      senderEmail: 'jane@example.com',
      message: 'Hello team',
    });
    expect(missingName.success).toBe(false);
    if (!missingName.success) {
      expect(missingName.error.issues[0]?.message).toBe('Please enter your name.');
    }

    const badEmail = contactPayloadSchema.safeParse({
      senderName: 'Jane',
      senderEmail: 'not-an-email',
      message: 'Hello team',
    });
    expect(badEmail.success).toBe(false);
    if (!badEmail.success) {
      expect(badEmail.error.issues[0]?.message).toBe('Please enter a valid email address.');
    }

    const shortMessage = contactPayloadSchema.safeParse({
      senderName: 'Jane',
      senderEmail: 'jane@example.com',
      message: 'Hi',
    });
    expect(shortMessage.success).toBe(false);
    if (!shortMessage.success) {
      expect(shortMessage.error.issues[0]?.message).toBe('Please enter a message.');
    }
  });
});
