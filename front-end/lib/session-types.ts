export interface AmaAddress {
  morada?: string;
  distrito?: string;
  concelho?: string;
  freguesia?: string;
  abrTipoDeVia?: string;
  tipoDeVia?: string;
  designacaoDaVia?: string;
  abrTipoEdificio?: string;
  tipoEdificio?: string;
  numeroPorta?: string;
  andar?: string;
  lado?: string;
  lugar?: string;
  localidade?: string;
  codigoPostal4?: string;
  codigoPostal3?: string;
  localidadePostal?: string;
}

export interface AmaCitizen extends AmaAddress {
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
