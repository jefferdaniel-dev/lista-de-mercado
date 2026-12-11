// Usuario de prueba sintético mientras no hay cuentas reales. No protege nada:
// está en el código del navegador y cualquiera puede leerlo.
export const TEST_USER = { email: "prueba@barrigallena.test", password: "prueba1234" } as const;

export const isTestUser = (email: string, password: string): boolean =>
  email.trim().toLowerCase() === TEST_USER.email && password === TEST_USER.password;
