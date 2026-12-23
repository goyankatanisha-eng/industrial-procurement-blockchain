# Industrial Equipment Procurement and Payment System

A blockchain-based industrial procurement and payment application built using Hyperledger Fabric 2.5.16.

## 1. Organizations

| Organization | Role | Responsibilities |
|---|---|---|
| Org1 | Supplier | Register, dispatch and transfer equipment |
| Org2 | Manufacturer / Buyer | Create purchase orders and complete payments |
| Org3 | Independent Inspection Agency | Inspect equipment and record inspection results |

## 2. Technology Stack

- Hyperledger Fabric 2.5.16
- Fabric CA 1.5.17
- JavaScript chaincode
- Node.js and Express
- Hyperledger Fabric Gateway
- gRPC
- Fabric Private Data Collections

## 3. Features

- Equipment registration and purchase order management.
- Equipment dispatch and quality inspection.
- Payment permitted only after approved inspection.
- Ownership transfer after successful payment.
- Private commercial details using Fabric Private Data Collections.
- IndustrialCoin (IDC) token operations:
  - Initialization and total supply
  - Balance queries
  - Transfers
  - Minting and burning
  - Approvals and delegated transfers
- Organization-based authorization and transaction validation.

## 4. Procurement Workflow

1. Org1 registers equipment.
2. Org2 creates a purchase order.
3. Org1 dispatches the equipment.
4. Org3 records an APPROVED or REJECTED inspection.
5. Org2 completes payment only after approval.
6. Org1 transfers ownership to Org2 after payment.

Rejected inspections block payment and ownership transfer.

## 5. Private Data

Collection: `collectionSupplierPrivateDetails`

Policy:

`OR('Org1MSP.member','Org2MSP.member')`

Only Org1 and Org2 members can access private commercial details. Org3 is denied access.

Public equipment and procurement information remains available according to the chaincode access rules.

## 6. IndustrialCoin

IndustrialCoin (IDC) is a demonstration ERC-20-style token implemented on Hyperledger Fabric.

The implementation supports initialization, minting, balances, transfers, allowances, delegated transfers and burning.

The token assumes:

**1 IDC = INR 1**

Unauthorized minting, invalid amounts and insufficient balances are rejected.

## 7. Project Structure

```text
industrial-procurement/
├── api/
│   ├── index.js
│   ├── connection.js
│   ├── package.json
│   └── package-lock.json
├── chaincode/
│   ├── procurement/
│   └── industrialcoin/
├── collections/
│   └── collections_config.json
├── docs/
│   ├── API.md
│   ├── architecture.md
│   └── TESTING.md
├── test/
│   └── evidence/
├── .gitignore
└── README.md
```

## 8. Prerequisites

- macOS or Linux
- Docker
- Node.js and npm
- Hyperledger Fabric binaries and samples
- Fabric CA binaries

The Fabric network, procurement channel and required chaincodes must be running before starting the REST API.

## 9. Running the REST API

Navigate to the API directory:

```bash
cd api
```

Install dependencies:

```bash
npm install
```

Start the API:

```bash
node index.js
```

The API runs on:

`http://localhost:3000`

Check API health:

```bash
curl http://localhost:3000/health
```

## 10. API Documentation

The REST API supports equipment management, purchase orders, inspections, payments, ownership transfers, private data access and IndustrialCoin operations.

Refer to:

`docs/API.md`

## 11. Architecture

The architecture diagram and component interactions are documented in:

`docs/architecture.md`

## 12. Testing and Evidence

The project includes successful procurement and token transactions, rejected procurement scenarios, private data access restrictions and organization-level authorization tests.

Refer to:

- `docs/TESTING.md`
- `test/evidence/`

The evidence folder contains screenshots of the executed tests.

## 13. Design Decisions

- **Role-based authorization:** Business permissions are enforced inside chaincode, not only in the REST API.
- **Private Data Collections:** Confidential commercial information is restricted to Org1 and Org2.
- **Procurement validation:** Payment and ownership transfer require successful inspection and payment respectively.
- **Token controls:** IndustrialCoin validates permissions, amounts and balances before executing token operations.
- **Organization-specific identities:** Fabric Gateway connects using identities belonging to the relevant organization.

## 14. Security

- Do not commit private keys, wallet credentials, enrollment secrets or environment secrets.
- Sensitive files and dependencies are excluded using `.gitignore`.
- Chaincode validates organization permissions before executing restricted operations.

## 15. Further Technical Considerations

This is a demonstration implementation. Production deployment would require additional high-availability planning, monitoring, secure credential management and privacy-preserving settlement design.
