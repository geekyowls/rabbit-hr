import { ConfigService } from '@nestjs/config';

const LOCAL_FRONTEND_URL = 'http://localhost:3000';

export function getFrontendUrl(configService: ConfigService): string {
  const url = configService.get<string>('FRONTEND_URL')?.trim();
  return (url || LOCAL_FRONTEND_URL).replace(/\/+$/, '');
}
