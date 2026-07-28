// Stand-in for the `server-only` / `client-only` marker packages during
// unit tests. Those packages throw on import outside their intended runtime
// (RSC vs browser); in the plain node test environment we neutralize them so
// server modules can be imported and their pure logic exercised directly.
export {}
