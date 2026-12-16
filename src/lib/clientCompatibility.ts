import { CLIENT_UPGRADE_REQUIRED_CODE } from './clientVersion';

export type ClientCompatibilityError = {
  message: string;
  code?: string;
  clientUpgradeRequired: true;
};

export function isClientUpgradeRequired(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;

  const candidate = error as {
    code?: string;
    clientUpgradeRequired?: boolean;
  };

  return candidate.clientUpgradeRequired === true
    || candidate.code === CLIENT_UPGRADE_REQUIRED_CODE
    || candidate.code === '426';
}

export function createClientUpgradeRequiredError(message: string): ClientCompatibilityError {
  return {
    message,
    code: CLIENT_UPGRADE_REQUIRED_CODE,
    clientUpgradeRequired: true,
  };
}
