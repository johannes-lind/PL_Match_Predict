/** @file Runs before each frontend test file. */
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Remove rendered components between tests.
afterEach(cleanup);
