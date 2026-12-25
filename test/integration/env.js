/** @file Finds the test database and refuses anything that doesn't look like one. */
export function testDatabaseUrl() {
  try {
    process.loadEnvFile();
  } catch {
    // No .env file: rely on variables already set.
  }
  const url = process.env.TEST_DATABASE_URL;
  // The tests delete all data, so the name must end in _test.
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('Set TEST_DATABASE_URL to a database whose name ends in _test');
  }
  return url;
}
