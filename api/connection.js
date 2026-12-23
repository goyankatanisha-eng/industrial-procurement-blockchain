const fs = require('fs');
const path = require('path');
const grpc = require('@grpc/grpc-js');
const crypto = require('crypto');

const {
    connect,
    hash,
    signers
} = require('@hyperledger/fabric-gateway');

const organizations = {
    org1: {
        mspId: 'Org1MSP',
        peerAddress: 'localhost:7051',
        peerName: 'peer0.org1.example.com'
    },
    org2: {
        mspId: 'Org2MSP',
        peerAddress: 'localhost:9051',
        peerName: 'peer0.org2.example.com'
    },
    org3: {
        mspId: 'Org3MSP',
        peerAddress: 'localhost:11051',
        peerName: 'peer0.org3.example.com'
    }
};


async function connectToNetwork(chaincodeName, org = 'org1', user = 'User1') {
    const config = organizations[org.toLowerCase()];

    if (!config) {
        throw new Error(`Unknown organization: ${org}`);
    }

    const orgPath = path.join(
        process.env.HOME,
        'fabric-samples/test-network/organizations/peerOrganizations',
        `${org.toLowerCase()}.example.com`
    );

    const userPath = path.join(
        orgPath,
        `users/${user}@${org.toLowerCase()}.example.com/msp`
    );

    const tlsPath = path.join(
        orgPath,
        `peers/${config.peerName}/tls`
    );

    const certificate = fs.readFileSync(
        path.join(userPath, 'signcerts/cert.pem')
    );

    const keyDirectory = path.join(userPath, 'keystore');
    const keyFile = fs.readdirSync(keyDirectory)[0];

    if (!keyFile) {
        throw new Error(`${org} ${user} private key not found`);
    }

    const privateKey = crypto.createPrivateKey(
        fs.readFileSync(path.join(keyDirectory, keyFile))
    );

    const tlsCertificate = fs.readFileSync(
        path.join(tlsPath, 'ca.crt')
    );

    const client = new grpc.Client(
        config.peerAddress,
        grpc.credentials.createSsl(tlsCertificate),
        {
            'grpc.ssl_target_name_override': config.peerName
        }
    );

    const gateway = connect({
        client,
        identity: {
            mspId: config.mspId,
            credentials: certificate
        },
        signer: signers.newPrivateKeySigner(privateKey),
        hash: hash.sha256
    });

    const network = gateway.getNetwork('procurement');
    const contract = network.getContract(chaincodeName);

    return { gateway, client, contract };
}

module.exports = { connectToNetwork };
