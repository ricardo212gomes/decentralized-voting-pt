export interface AmaCitizen {
  nome: string;
  nif: string;
  nic: string;
  dataNascimento: string;
}

export interface AppUser extends AmaCitizen {
  nifHash: `0x${string}`;
}

export interface AmaJwtPayload extends AmaCitizen {
  provider: 'amagov';
  nifHash?: `0x${string}`;
  iat: number;
  exp: number;
}

export type AppSession =
  | {
      provider: 'amagov';
      user: AppUser;
    }
  | null;
