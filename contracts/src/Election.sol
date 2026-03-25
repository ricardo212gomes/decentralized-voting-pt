// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.20;

import {ECDSA} from "openzeppelin-contracts/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "openzeppelin-contracts/contracts/utils/cryptography/EIP712.sol";

contract Election is EIP712 {
    bytes32 private constant VOTE_AUTHORIZATION_TYPEHASH =
        keccak256(
            "VoteAuthorization(bytes32 nifHash,uint256 candidateIndex,address voter,uint256 expiry)"
        );

    struct Candidate {
        string name;
        string proposal;
        string imageURL;
        uint256 voteCount;
    }

    // ============ STORAGE ============
    mapping(bytes32 => bool) public hasVoted;
    Candidate[] private candidates;
    uint256 public blankVoteCount;
    uint256 public immutable deadline;

    address public immutable backendSigner;

    // ============ EVENTS ============
    event Voted(bytes32 indexed nifHash, uint256 indexed candidateIndex);

    // ============ CONSTRUCTOR ============
    constructor(address _backendSigner) EIP712("Election", "1") {
        backendSigner = _backendSigner;

        // June 24, 2026 23:59:59 UTC
        deadline = 1782345599;

        candidates.push(Candidate(
            "PSD",
            "O PSD prop\u00F5e uma reforma fiscal progressiva, com foco na redu\u00E7\u00E3o do IRS e IRC, promo\u00E7\u00E3o da inova\u00E7\u00E3o e empreendedorismo, "
            "e aposta no investimento estrangeiro. Defende ainda uma administra\u00E7\u00E3o p\u00FAblica mais eficiente e uma maior autonomia regional.",
            "https://upload.wikimedia.org/wikipedia/commons/8/82/Flag_of_the_Social_Democratic_Party_%28Portugal%29.svg",
            0
        ));

        candidates.push(Candidate(
            "PS",
            "O Partido Socialista defende o refor\u00E7o do Estado Social, com prioridade ao investimento na sa\u00FAde, educa\u00E7\u00E3o e habita\u00E7\u00E3o acess\u00EDvel. "
            "A proposta inclui ainda a transi\u00E7\u00E3o energ\u00E9tica justa, crescimento sustent\u00E1vel e pol\u00EDticas de inclus\u00E3o social e igualdade de oportunidades.",
            "https://upload.wikimedia.org/wikipedia/pt/c/ce/Partido_Socialista_%28Portugal%29.png",
            0
        ));

        candidates.push(Candidate(
            "CHEGA",
            "CHEGA prop\u00F5e o endurecimento do combate \u00E0 corrup\u00E7\u00E3o, o refor\u00E7o da autoridade do Estado e mudan\u00E7as constitucionais. "
            "Defende pol\u00EDticas restritivas de imigra\u00E7\u00E3o, revis\u00E3o dos apoios sociais e prioridade \u00E0 seguran\u00E7a, ordem e valores tradicionais portugueses.",
            "https://upload.wikimedia.org/wikipedia/pt/c/c4/S%C3%ADmbolo_principal_do_CHEGA.png",
            0
        ));

        candidates.push(Candidate(
            "IL",
            "A Iniciativa Liberal defende uma redu\u00E7\u00E3o da carga fiscal, liberaliza\u00E7\u00E3o da economia e diminui\u00E7\u00E3o do papel do Estado. "
            "Promove a liberdade individual, o empreendedorismo, a concorr\u00EAncia nos servi\u00E7os p\u00FAblicos e reformas institucionais baseadas na transpar\u00EAncia.",
            "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Iniciativa_Liberal_logo_1.png/1920px-Iniciativa_Liberal_logo_1.png",
            0
        ));

        candidates.push(Candidate(
            "BE",
            "O Bloco de Esquerda defende a justi\u00E7a social atrav\u00E9s do refor\u00E7o dos servi\u00E7os p\u00FAblicos, igualdade de g\u00E9nero, direitos laborais e prote\u00E7\u00E3o ambiental. "
            "A proposta inclui taxa\u00E7\u00E3o de grandes fortunas, pol\u00EDticas anti-discrimina\u00E7\u00E3o e combate \u00E0 precariedade.",
            "https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/LeftBloc.svg/250px-LeftBloc.svg.png",
            0
        ));

        candidates.push(Candidate(
            "PCP",
            "O Partido Comunista Portugu\u00EAs prop\u00F5e a nacionaliza\u00E7\u00E3o de setores estrat\u00E9gicos, valoriza\u00E7\u00E3o dos sal\u00E1rios e das pens\u00F5es, "
            "defesa intransigente dos servi\u00E7os p\u00FAblicos e dos direitos dos trabalhadores. Advoga pela soberania nacional e solidariedade internacional.",
            "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a8/S%C3%ADmbolo_do_Partido_Comunista_%28Reconstru%C3%ADdo%29.png/800px-S%C3%ADmbolo_do_Partido_Comunista_%28Reconstru%C3%ADdo%29.png",
            0
        ));
    }

    // ============ VIEW FUNCTIONS ============
    function getCandidates() external view returns (Candidate[] memory) {
        return candidates;
    }

    function getBlankVotes() external view returns (uint256) {
        return blankVoteCount;
    }

    function canVote(bytes32 nifHash) external view returns (bool) {
        return !hasVoted[nifHash] && block.timestamp <= deadline;
    }

    function DOMAIN_SEPARATOR() external view returns (bytes32) {
        return _domainSeparatorV4();
    }

    // ============ VOTING LOGIC ============
    /**
     * @param nifHash Hash do NIF do votante
     * @param candidateIndex Índice do candidato ou type(uint256).max para voto em branco
     * @param expiry Timestamp limite para usar a autorização do backend
     * @param backendSig Assinatura EIP-712 do backend sobre os dados do voto
     */
    function vote(
        bytes32 nifHash,
        uint256 candidateIndex,
        uint256 expiry,
        bytes memory backendSig
    ) external {
        require(block.timestamp <= deadline, "Voting ended");
        require(block.timestamp <= expiry, "Authorization expired");
        require(!hasVoted[nifHash], "Already voted");

        // ----- Verifica assinatura do backend -----
        bytes32 structHash = keccak256(
            abi.encode(
                VOTE_AUTHORIZATION_TYPEHASH,
                nifHash,
                candidateIndex,
                msg.sender,
                expiry
            )
        );
        bytes32 digest = _hashTypedDataV4(structHash);
        address signer = ECDSA.recover(digest, backendSig);
        require(signer == backendSigner, "Invalid backend signature");

        // ----- Marca voto -----
        hasVoted[nifHash] = true;

        if (candidateIndex == type(uint256).max) {
            unchecked { blankVoteCount++; }
        } else {
            require(candidateIndex < candidates.length, "Invalid candidate");
            unchecked { candidates[candidateIndex].voteCount++; }
        }

        emit Voted(nifHash, candidateIndex);
    }
}
