const AMA_CITIZEN_ATTRIBUTE_PREFIX = 'http://interop.gov.pt/MDC/Cidadao';

export const AMA_ATTRIBUTE_URIS = {
  nome: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/NomeProprio`,
  nif: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/NIF`,
  nic: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/NIC`,
  dataNascimento: `${AMA_CITIZEN_ATTRIBUTE_PREFIX}/DataNascimento`,
} as const;

export type AmaAttributeKey = keyof typeof AMA_ATTRIBUTE_URIS;

export const AMA_REQUIRED_ATTRIBUTE_KEYS = [
  'nome',
  'nif',
  'nic',
  'dataNascimento',
] as const satisfies readonly AmaAttributeKey[];

export const AMA_REQUESTED_ATTRIBUTE_KEYS = AMA_REQUIRED_ATTRIBUTE_KEYS;

export const AMA_REQUESTED_ATTRIBUTE_URIS = AMA_REQUESTED_ATTRIBUTE_KEYS.map(
  (key) => AMA_ATTRIBUTE_URIS[key]
);

export const AMA_OAUTH_SCOPE = AMA_REQUESTED_ATTRIBUTE_URIS.join(' ');
