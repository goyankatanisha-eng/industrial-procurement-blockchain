# REST API Documentation

Base URL: `http://localhost:3000`

The REST API uses Node.js, Express and Hyperledger Fabric Gateway.

## 1. Health

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check API status |

## 2. Equipment and Procurement

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/equipment` | Register equipment |
| GET | `/api/equipment/:id` | Retrieve equipment |
| POST | `/api/purchase-orders` | Create purchase order |
| POST | `/api/equipment/:id/dispatch` | Dispatch equipment |
| POST | `/api/equipment/:id/inspection` | Record inspection result |
| POST | `/api/equipment/:id/payment` | Complete payment |
| POST | `/api/equipment/:id/transfer` | Transfer ownership |

## 3. Private Commercial Details

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/purchase-orders/:id/private-details` | Store private details |
| GET | `/api/purchase-orders/:id/private-details` | Retrieve private details |

Access is restricted to Org1 and Org2.

## 4. IndustrialCoin

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/tokens` | Retrieve token details |
| GET | `/api/tokens/balance` | Retrieve caller balance |
| GET | `/api/tokens/identity` | Retrieve caller identity |
| GET | `/api/tokens/allowance` | Retrieve token allowance |
| POST | `/api/tokens/transfer` | Transfer tokens |
| POST | `/api/tokens/mint` | Mint tokens |
| POST | `/api/tokens/burn` | Burn tokens |
| POST | `/api/tokens/approve` | Approve token allowance |
| POST | `/api/tokens/transfer-from` | Execute delegated transfer |

## 5. Example Requests

### Health check

```bash
curl http://localhost:3000/health
```

### Retrieve equipment

```bash
curl http://localhost:3000/api/equipment/EQ002
```

### Retrieve token details

```bash
curl http://localhost:3000/api/tokens
```

### Retrieve token balance

```bash
curl http://localhost:3000/api/tokens/balance
```

### Register equipment

```bash
curl -X POST http://localhost:3000/api/equipment \
-H "Content-Type: application/json" \
-d '{"equipmentId":"EQ004","name":"Industrial Pump","manufacturer":"ABC Industries","serialNumber":"SN4004","year":"2026"}'
```

Use unique equipment IDs when testing new registrations.

## 6. Response Format

Successful operations generally return a JSON response containing `success` and `result` or `data`.

Errors return an error response describing the failed operation.