// Antes dos decorators: sem ele, os tipos somem e números não são convertidos.
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';

const localUrl = { require_tld: false, require_protocol: true };

/** Variáveis de ambiente, validadas uma vez na subida da aplicação. */
export class Env {
  @IsInt()
  PORT: number = 3000;

  /** URL pela qual o Mercado Livre baixa as fotos salvas em /uploads. */
  @IsUrl(localUrl)
  API_PUBLIC_URL: string = 'http://localhost:3000';

  @IsUrl(localUrl)
  FRONT_END_URL: string = 'http://localhost:3001';

  @IsString()
  @MinLength(32, {
    message:
      'JWT_SECRET precisa ter ao menos 32 caracteres (gere com: openssl rand -hex 32)',
  })
  JWT_SECRET: string;

  @IsString()
  UPLOADS_DIR: string = 'uploads';

  /** `mock` não faz nenhuma requisição ao Mercado Livre. */
  @IsIn(['mock', 'http'])
  MERCADO_LIVRE_DRIVER: 'mock' | 'http' = 'mock';

  /** Quantos anúncios podem ficar ativos ao mesmo tempo. 0 = sem limite. */
  @IsInt()
  @Min(0)
  MERCADO_LIVRE_MAX_LISTINGS: number = 1;

  @IsString()
  MERCADO_LIVRE_CITY_ID: string = 'BR-SP-56';

  @ValidateIf((env: Env) => env.MERCADO_LIVRE_DRIVER === 'http')
  @IsString()
  @MinLength(1)
  CLIENT_ID: string = '';

  @ValidateIf((env: Env) => env.MERCADO_LIVRE_DRIVER === 'http')
  @IsString()
  @MinLength(1)
  CLIENT_SECRET: string = '';

  @IsOptional()
  @IsUrl(localUrl)
  REDIRECT_URI?: string;

  @IsUrl(localUrl)
  SEND_IN_BLUE_URL: string = 'https://api.brevo.com/v3/smtp/email';

  @IsOptional()
  @IsString()
  SEND_IN_BLUE_KEY?: string;

  @IsOptional()
  @IsString()
  SEND_IN_BLUE_SENDER?: string;

  get redirectUri(): string {
    return (
      this.REDIRECT_URI ?? `${this.FRONT_END_URL}/mercado-livre-integration`
    );
  }
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const defaults = new Env();
  const known = Object.fromEntries(
    Object.entries(source).filter(([key, value]) => {
      const isKnown = key in defaults || key in optionalKeys;
      return isKnown && value !== '';
    }),
  );
  const env = plainToInstance(Env, known, {
    enableImplicitConversion: true,
    exposeDefaultValues: true,
  });
  const errors = validateSync(env);
  if (errors.length) {
    const details = errors
      .flatMap((error) => Object.values(error.constraints ?? {}))
      .join('\n - ');
    throw new Error(`Configuração inválida no .env:\n - ${details}`);
  }
  return env;
}

const optionalKeys: Record<string, true> = {
  JWT_SECRET: true,
  REDIRECT_URI: true,
  SEND_IN_BLUE_KEY: true,
  SEND_IN_BLUE_SENDER: true,
};
