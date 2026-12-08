export type Config = {
  port: number;
  databaseUrl: string;
  debug: boolean;
  isProduction: boolean;
};

function required(name: string, env: NodeJS.ProcessEnv): string {
  const value = env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}. Copia .env.example a .env y revisa sus valores.`);
  }
  return value;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const isProduction = env.NODE_ENV === 'production';
  return {
    port: Number(env.PORT ?? 3000),
    databaseUrl: required('DATABASE_URL', env),
    debug: !isProduction && env.DEBUG === 'true',
    isProduction,
  };
}
