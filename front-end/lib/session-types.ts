export interface AmaCitizen {
  nome: string;
  nif: string;
  nic: string;
  dataNascimento: string;
}

export interface AmaJwtPayload extends AmaCitizen {
  provider: 'amagov';
  iat: number;
  exp: number;
}

export type AppSession =
  | {
      provider: 'amagov';
      user: AmaCitizen;
    }
  | null;