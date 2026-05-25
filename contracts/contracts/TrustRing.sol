// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TrustRing {
    struct Endorsement {
        address from;
        address to;
        string skill;
        string comment;
        uint8 strength; // 1-5
        uint256 timestamp;
    }

    Endorsement[] public endorsements;
    mapping(address => uint256[]) private given;
    mapping(address => uint256[]) private received;
    mapping(address => mapping(address => bool)) public hasEndorsed;
    mapping(address => mapping(string => uint256)) public skillScore;
    mapping(address => string[]) private skills;

    function endorse(address to, string calldata skill, string calldata comment, uint8 strength) external {
        require(to != msg.sender, "Self endorse");
        require(strength >= 1 && strength <= 5, "Strength 1-5");
        require(!hasEndorsed[msg.sender][to], "Already endorsed");
        hasEndorsed[msg.sender][to] = true;
        uint256 id = endorsements.length;
        endorsements.push(Endorsement(msg.sender, to, skill, comment, strength, block.timestamp));
        given[msg.sender].push(id);
        received[to].push(id);
        if (skillScore[to][skill] == 0) skills[to].push(skill);
        skillScore[to][skill] += strength;
    }

    function getEndorsement(uint256 id) external view returns (Endorsement memory) { return endorsements[id]; }
    function getMyGiven() external view returns (uint256[] memory) { return given[msg.sender]; }
    function getMyReceived() external view returns (uint256[] memory) { return received[msg.sender]; }
    function getReceivedFor(address addr) external view returns (uint256[] memory) { return received[addr]; }
    function getSkills(address addr) external view returns (string[] memory) { return skills[addr]; }
    function totalEndorsements() external view returns (uint256) { return endorsements.length; }
}
