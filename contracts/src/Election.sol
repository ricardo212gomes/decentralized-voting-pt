// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

contract Election {
    struct Candidate {
        string name;
        string proposal;
        string imageURL;
        uint256 voteCount;
    }

    address public immutable backendSigner;
    mapping(bytes32 => bool) public isWhitelisted;
    mapping(bytes32 => bool) public hasVoted;

    Candidate[] private candidates;
    uint256 public blankVoteCount;
    uint256 public immutable votingDeadline;

    constructor(address _backendSigner) {
        backendSigner = _backendSigner;

        // Set deadline: June 24, 2026 23:59:59 UTC = 1782345599
        votingDeadline = 1782345599;

        // Fixed candidates with detailed proposals and real logo URLs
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

    function getCandidates() external view returns (Candidate[] memory) {
        return candidates;
    }

    // Only backend can whitelist a hashed email (via signed message)
    function addToWhitelist(bytes32 emailHash, bytes memory backendSig) public {
        require(block.timestamp <= votingDeadline, "Voting period has ended");
        
        bytes32 messageHash = keccak256(abi.encodePacked(emailHash, "whitelist"));
        bytes32 ethSignedMessageHash = toEthSignedMessageHash(messageHash);
        address signer = recoverSigner(ethSignedMessageHash, backendSig);

        require(signer == backendSigner, "Invalid backend signature");
        isWhitelisted[emailHash] = true;
    }

    // Vote only if email is whitelisted and hasn't voted before
    // candidateIndex == type(uint256).max means blank vote
    function vote(bytes32 emailHash, uint256 candidateIndex) public {
        require(block.timestamp <= votingDeadline, "Voting period has ended");
        require(isWhitelisted[emailHash], "Not whitelisted");
        require(!hasVoted[emailHash], "Already voted");

        if (candidateIndex == type(uint256).max) {
            blankVoteCount += 1;
        } else {
            require(candidateIndex < candidates.length, "Invalid candidate index");

            candidates[candidateIndex].voteCount += 1;
        }

        hasVoted[emailHash] = true;
    }

    function isEmailWhitelisted(bytes32 emailHash) external view returns (bool) {
        return isWhitelisted[emailHash];
    }

    function canVote(bytes32 emailHash) public view returns (bool) {
        return isWhitelisted[emailHash] && !hasVoted[emailHash];
    }

    function getBlankVotes() external view returns (uint256) {
        return blankVoteCount;
    }

    // ============ Helper methods for ECDSA ============

    function toEthSignedMessageHash(bytes32 hash) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", hash));
    }

    function recoverSigner(bytes32 ethSignedMessageHash, bytes memory signature) internal pure returns (address) {
        require(signature.length == 65, "Invalid signature length");

        bytes32 r;
        bytes32 s;
        uint8 v;

        assembly {
            r := mload(add(signature, 32))
            s := mload(add(signature, 64))
            v := byte(0, mload(add(signature, 96)))
        }

        return ecrecover(ethSignedMessageHash, v, r, s);
    }
}
