# System Architecture

## 1. Overview

The application uses Hyperledger Fabric with three organizations connected through the `procurement` channel.

The Node.js REST API communicates with the blockchain using Hyperledger Fabric Gateway.

## 2. Organizations

- **Org1 – Supplier:** Registers equipment, dispatches equipment and transfers ownership.
- **Org2 – Manufacturer / Buyer:** Creates purchase orders and completes payments.
- **Org3 – Inspection Agency:** Performs independent quality inspections and records approval or rejection.

## 3. Architecture Diagram

```mermaid
flowchart TB
    API["Node.js / Express REST API"]
    GW["Hyperledger Fabric Gateway"]
    CH["Procurement Channel"]

    API --> GW
    GW --> CH

    CH --> O1["Org1 - Supplier"]
    CH --> O2["Org2 - Manufacturer"]
    CH --> O3["Org3 - Inspection Agency"]

    O1 --> PC["Procurement Chaincode"]
    O2 --> PC
    O3 --> PC

    O1 --> IC["IndustrialCoin Chaincode"]
    O2 --> IC

    PC --> PDC["Private Data Collection"]
    PDC --> P["Org1 and Org2 only"]
```

## 4. Smart Contracts

### Procurement Chaincode

Handles equipment registration, purchase orders, dispatch, inspection, payment, ownership transfer and private commercial details.

### IndustrialCoin Chaincode

Handles IDC initialization, balances, transfers, minting, burning, allowances and delegated transfers.

## 5. Private Data

The `collectionSupplierPrivateDetails` collection stores confidential commercial information.

Its membership policy allows Org1MSP and Org2MSP members. Org3 is not authorized to access this information.

## 6. Procurement Transaction Flow

1. Supplier registers equipment.
2. Manufacturer creates a purchase order.
3. Supplier dispatches equipment.
4. Inspection agency records the quality result.
5. Manufacturer completes payment if approved.
6. Supplier transfers ownership after payment.

Rejected inspections prevent payment and ownership transfer.

## 7. Security

- Organization-based transaction authorization.
- Private data collection membership restrictions.
- Validation of token amounts and balances.
- Prevention of duplicate payment.
- Inspection approval required before payment.