/** The client address behind the rate-limit key: trusted headers only, spoofed entries ignored, raw IPs never kept. */
import { describe, expect, it } from 'vitest';
import { UNKNOWN_CLIENT, clientAddress, clientKey } from './guard.js';

const headers = (values: Record<string, string>) => new Headers(values);
const request = (values: Record<string, string>) => new Request('https://antariksh.test/api/chat', { headers: values });

describe('clientAddress', () => {
  it("prefers x-real-ip, which Vercel's edge sets and overwrites", () => {
    expect(clientAddress(headers({ 'x-real-ip': '203.0.113.9', 'x-forwarded-for': '198.51.100.1' }))).toBe('203.0.113.9');
  });

  it('uses the last x-forwarded-for entry, never the client-supplied first one', () => {
    expect(clientAddress(headers({ 'x-forwarded-for': '1.2.3.4, 198.51.100.7' }))).toBe('198.51.100.7');
  });

  it('puts requests with no address in one shared bucket', () => {
    expect(clientAddress(headers({}))).toBe(UNKNOWN_CLIENT);
    expect(clientAddress(headers({ 'x-real-ip': ' ', 'x-forwarded-for': '' }))).toBe(UNKNOWN_CLIENT);
  });
});

describe('clientKey', () => {
  it('is a salted hash: stable per client, different per salt, never the raw IP', () => {
    const one = clientKey(request({ 'x-real-ip': '203.0.113.9' }), 'salt-a');
    expect(one).toMatch(/^[0-9a-f]{32}$/u);
    expect(one).not.toContain('203.0.113.9');
    expect(clientKey(request({ 'x-real-ip': '203.0.113.9' }), 'salt-a')).toBe(one);
    expect(clientKey(request({ 'x-real-ip': '203.0.113.9' }), 'salt-b')).not.toBe(one);
  });

  it('cannot be reset by adding a fake first x-forwarded-for entry', () => {
    const honest = clientKey(request({ 'x-forwarded-for': '198.51.100.7' }), 's');
    const spoofed = clientKey(request({ 'x-forwarded-for': '10.9.8.7, 198.51.100.7' }), 's');
    expect(spoofed).toBe(honest);
  });
});
