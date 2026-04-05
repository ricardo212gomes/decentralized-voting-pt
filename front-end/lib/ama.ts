const AMA_CITIZEN_ATTRIBUTE_PREFIX = 'http://interop.gov.pt/MDC/Cidadao';

export const AMA_ATTRIBUTE_URIS = {
  nome: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/NomeProprio`,
  nif: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/NIF`,
  nic: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/NIC`,
  dataNascimento: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/DataNascimento`,
  morada: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/Morada`,
  distrito: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/Distrito`,
  concelho: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/Concelho`,
  freguesia: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/Freguesia`,
  abrTipoDeVia: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/AbrTipoDeVia`,
  tipoDeVia: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/TipoDeVia`,
  designacaoDaVia: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/DesignacaoDaVia`,
  abrTipoEdificio: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/AbrTipoEdificio`,
  tipoEdificio: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/TipoEdificio`,
  numeroPorta: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/NumeroPorta`,
  andar: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/Andar`,
  lado: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/Lado`,
  lugar: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/Lugar`,
  localidade: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/Localidade`,
  codigoPostal4: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/CodigoPostal4`,
  codigoPostal3: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/CodigoPostal3`,
  localidadePostal: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/LocalidadePostal`,
} as const;

export type AmaAttributeKey = keyof typeof AMA_ATTRIBUTE_URIS;

export const AMA_REQUIRED_ATTRIBUTE_KEYS = [
  'nome',
  'nif',
  'nic',
  'dataNascimento',
] as const satisfies readonly AmaAttributeKey[];

export const AMA_ADDRESS_ATTRIBUTE_KEYS = [
  'morada',
  'distrito',
  'concelho',
  'freguesia',
  'abrTipoDeVia',
  'tipoDeVia',
  'designacaoDaVia',
  'abrTipoEdificio',
  'tipoEdificio',
  'numeroPorta',
  'andar',
  'lado',
  'lugar',
  'localidade',
  'codigoPostal4',
  'codigoPostal3',
  'localidadePostal',
] as const satisfies readonly AmaAttributeKey[];

export const AMA_REQUESTED_ATTRIBUTE_KEYS = [
  ...AMA_REQUIRED_ATTRIBUTE_KEYS,
  ...AMA_ADDRESS_ATTRIBUTE_KEYS,
] as const satisfies readonly AmaAttributeKey[];

export const AMA_REQUESTED_ATTRIBUTE_URIS = AMA_REQUESTED_ATTRIBUTE_KEYS.map(
  (key) => AMA_ATTRIBUTE_URIS[key]
);

export const AMA_OAUTH_SCOPE = AMA_REQUESTED_ATTRIBUTE_URIS.join(' ');
