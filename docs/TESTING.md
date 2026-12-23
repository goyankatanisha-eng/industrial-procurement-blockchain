# Testing and Validation Report

## 1. Procurement Workflow Tests

| Test | Expected Result | Observed Result |
|---|---|---|
| Register equipment as Org1 | Equipment registered | PASS |
| Create purchase order as Org2 | Purchase order created | PASS |
| Dispatch equipment as Org1 | Equipment dispatched | PASS |
| Record inspection as Org3 | Inspection recorded | PASS |
| Complete payment after approval | Payment completed | PASS |
| Transfer ownership after payment | Owner changes to Org2 | PASS |

## 2. Rejected Inspection Tests

| Test | Expected Result | Observed Result |
|---|---|---|
| Record rejected inspection | Inspection marked REJECTED | PASS |
| Attempt payment after rejection | Payment blocked | PASS |
| Attempt ownership transfer before payment | Transfer blocked | PASS |

Test equipment: EQ003.

Final state:
- Inspection: REJECTED
- Payment: UNPAID
- Owner: Org1MSP

## 3. Organization Authorization Tests

| Test | Expected Result | Observed Result |
|---|---|---|
| Org3 registers equipment | Denied | PASS |
| Org1 completes payment | Denied | PASS |
| Org2 records inspection | Denied | PASS |
| Duplicate payment | Denied | PASS |

## 4. Private Data Collection Tests

| Test | Expected Result | Observed Result |
|---|---|---|
| Org1 reads private details | Allowed | PASS |
| Org2 reads private details | Allowed | PASS |
| Org3 reads private details | Denied | PASS |
| Org3 reads historical public equipment record | Allowed | PASS |

Collection: `collectionSupplierPrivateDetails`.

## 5. IndustrialCoin Tests

| Test | Expected Result | Observed Result |
|---|---|---|
| Retrieve token details | Success | PASS |
| Retrieve account balance | Success | PASS |
| Transfer tokens | Success | PASS |
| Mint as Org1 | Allowed | PASS |
| Mint as Org2 | Denied | PASS |
| Mint negative amount | Denied | PASS |
| Transfer above available balance | Denied | PASS |
| Approve token allowance | Success | PASS |
| Transfer using allowance | Success | PASS |
| Burn tokens | Success | PASS |

## 6. Validation Summary

The tests demonstrate:
- Procurement workflow enforcement.
- Inspection-based payment restrictions.
- Organization-based authorization.
- Private data access control.
- IndustrialCoin balance and amount validation.
- Token allowance and delegated transfer functionality.

All listed scenarios were tested against the running Hyperledger Fabric network.