export interface OnchainCandidate {
  name: string;
  voteCount: bigint;
}

export interface CandidateMetadata {
  imageSrc: string;
  proposal: string;
}

export interface Candidate extends OnchainCandidate, CandidateMetadata {}

const fallbackCandidateMetadata: CandidateMetadata = {
  imageSrc: '/candidates/default.svg',
  proposal: 'Proposta indisponível.',
};

export const candidateMeta: Record<string, CandidateMetadata> = {
  PSD: {
    imageSrc: '/candidates/psd.svg',
    proposal:
      'O PSD propõe uma reforma fiscal progressiva, com foco na redução do IRS e IRC, promoção da inovação e empreendedorismo, e aposta no investimento estrangeiro. Defende ainda uma administração pública mais eficiente e uma maior autonomia regional.',
  },
  PS: {
    imageSrc: '/candidates/ps.svg',
    proposal:
      'O Partido Socialista defende o reforço do Estado Social, com prioridade ao investimento na saúde, educação e habitação acessível. A proposta inclui ainda a transição energética justa, crescimento sustentável e políticas de inclusão social e igualdade de oportunidades.',
  },
  CHEGA: {
    imageSrc: '/candidates/chega.svg',
    proposal:
      'CHEGA propõe o endurecimento do combate à corrupção, o reforço da autoridade do Estado e mudanças constitucionais. Defende políticas restritivas de imigração, revisão dos apoios sociais e prioridade à segurança, ordem e valores tradicionais portugueses.',
  },
  IL: {
    imageSrc: '/candidates/il.svg',
    proposal:
      'A Iniciativa Liberal defende uma redução da carga fiscal, liberalização da economia e diminuição do papel do Estado. Promove a liberdade individual, o empreendedorismo, a concorrência nos serviços públicos e reformas institucionais baseadas na transparência.',
  },
  BE: {
    imageSrc: '/candidates/be.svg',
    proposal:
      'O Bloco de Esquerda defende a justiça social através do reforço dos serviços públicos, igualdade de género, direitos laborais e proteção ambiental. A proposta inclui taxação de grandes fortunas, políticas anti-discriminação e combate à precariedade.',
  },
  PCP: {
    imageSrc: '/candidates/pcp.svg',
    proposal:
      'O Partido Comunista Português propõe a nacionalização de setores estratégicos, valorização dos salários e das pensões, defesa intransigente dos serviços públicos e dos direitos dos trabalhadores. Advoga pela soberania nacional e solidariedade internacional.',
  },
};

export function getCandidateMetadata(name: string): CandidateMetadata {
  return candidateMeta[name] ?? fallbackCandidateMetadata;
}

export function enrichCandidate(candidate: OnchainCandidate): Candidate {
  return {
    ...candidate,
    ...getCandidateMetadata(candidate.name),
  };
}

export function enrichCandidates(candidates: OnchainCandidate[]): Candidate[] {
  return candidates.map(enrichCandidate);
}
