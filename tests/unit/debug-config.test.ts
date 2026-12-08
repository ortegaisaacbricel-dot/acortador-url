import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../src/shared/config.ts';
import { isDebugEnabled, logger } from '../../src/shared/logger.ts';

const originalNodeEnv = process.env.NODE_ENV;
const originalDebug = process.env.DEBUG;

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
  process.env.DEBUG = originalDebug;
  vi.restoreAllMocks();
});

describe('Configuración por entorno y modo DEBUG', () => {
  it('activa debug solo cuando NODE_ENV !== production y DEBUG === true', () => {
    const dev = loadConfig({
      DATABASE_URL: 'postgres://app:app@localhost:5433/app',
      NODE_ENV: 'development',
      DEBUG: 'true',
    });
    expect(dev.debug).toBe(true);
    expect(dev.isProduction).toBe(false);

    const prod = loadConfig({
      DATABASE_URL: 'postgres://app:app@localhost:5433/app',
      NODE_ENV: 'production',
      DEBUG: 'true',
    });
    expect(prod.debug).toBe(false);
    expect(prod.isProduction).toBe(true);
  });

  it('lanza error si falta DATABASE_URL', () => {
    expect(() => loadConfig({ NODE_ENV: 'development' })).toThrow('DATABASE_URL');
  });

  it('logger.debug no registra nada en producción aunque DEBUG sea true', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});

    process.env.NODE_ENV = 'production';
    process.env.DEBUG = 'true';
    expect(isDebugEnabled()).toBe(false);
    logger.debug('mensaje oculto en producción');
    expect(spy).not.toHaveBeenCalled();

    process.env.NODE_ENV = 'development';
    process.env.DEBUG = 'false';
    expect(isDebugEnabled()).toBe(false);
    logger.debug('mensaje oculto con DEBUG=false');
    expect(spy).not.toHaveBeenCalled();

    process.env.NODE_ENV = 'development';
    process.env.DEBUG = 'true';
    expect(isDebugEnabled()).toBe(true);
    logger.debug('mensaje visible en desarrollo');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0]?.[0]).toContain('DEBUG mensaje visible en desarrollo');
  });
});
