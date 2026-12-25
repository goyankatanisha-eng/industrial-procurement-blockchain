
'use strict';

const express = require('express');
const cors = require('cors');
const { connectToNetwork } = require('./connection');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Connect to Fabric and close the connection after each operation.
async function withContract(chaincode, operation, org = 'org1', user = 'User1') {
    const { gateway, client, contract } =
        await connectToNetwork(chaincode, org, user);

    try {
        return await operation(contract);
    } finally {
        gateway.close();
        client.close();
    }
}

// Convert Fabric response into JSON when possible.
function parseResult(result) {
    const text = Buffer.from(result).toString();

    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

// HEALTH CHECK
app.get('/health', (req, res) => {
    res.json({
        status: 'API is running',
        application: 'Industrial Procurement System'
    });
});

// ================= PROCUREMENT APIs =================

// Register equipment - Org1
app.post('/api/equipment', async (req, res, next) => {
    try {
        const { equipmentId, name, manufacturer, serialNumber, year } = req.body;

        const result = await withContract('procurement', contract =>
            contract.submitTransaction(
                'RegisterEquipment',
                equipmentId,
                name,
                manufacturer,
                serialNumber,
                String(year)
            )
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Get equipment details
app.get('/api/equipment/:id', async (req, res, next) => {
    try {
        const result = await withContract('procurement', contract =>
            contract.evaluateTransaction('GetEquipment', req.params.id)
        );

        res.json({ success: true, data: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Get public equipment transaction history - Org3
app.get('/api/equipment/:id/history', async (req, res, next) => {
    try {
        const result = await withContract(
            'procurement',
            contract => contract.evaluateTransaction(
                'GetEquipmentHistory',
                req.params.id
            ),
            'org3'
        );

        res.json({
            success: true,
            history: parseResult(result)
        });
    } catch (error) {
        next(error);
    }
});

// Create purchase order - Org2
app.post('/api/purchase-orders', async (req, res, next) => {
    try {
        const { poId, equipmentId } = req.body;

        const result = await withContract(
            'procurement',
            contract => contract.submitTransaction(
                'CreatePurchaseOrder',
                poId,
                equipmentId
            ),
            'org2'
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Dispatch equipment - Org1
app.post('/api/equipment/:id/dispatch', async (req, res, next) => {
    try {
        const result = await withContract('procurement', contract =>
            contract.submitTransaction('DispatchEquipment', req.params.id)
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Record inspection - Org3
app.post('/api/equipment/:id/inspection', async (req, res, next) => {
    try {
        const { result: inspectionResult, remarks } = req.body;

        const result = await withContract(
            'procurement',
            contract => contract.submitTransaction(
                'RecordInspection',
                req.params.id,
                inspectionResult,
                remarks
            ),
            'org3'
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Complete payment - Org2 Admin
app.post('/api/equipment/:id/payment', async (req, res, next) => {
    try {
        const result = await withContract(
            'procurement',
            contract => contract.submitTransaction(
                'MarkPaymentCompleted',
                req.params.id
            ),
            'org2',
            'Admin'
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Transfer ownership - Org1
app.post('/api/equipment/:id/transfer', async (req, res, next) => {
    try {
        const result = await withContract('procurement', contract =>
            contract.submitTransaction('TransferOwnership', req.params.id)
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// ================= PRIVATE DATA APIs =================

// Store private purchase order details
app.post('/api/purchase-orders/:id/private-details', async (req, res, next) => {
    try {
        const result = await withContract('procurement', async contract => {
            const tx = contract.createTransaction('StorePrivateDetails');

            tx.setTransient({
                privateDetails: Buffer.from(JSON.stringify(req.body))
            });

            return await tx.submit(req.params.id);
        });

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Read private purchase order details
app.get('/api/purchase-orders/:id/private-details', async (req, res, next) => {
    try {
        const result = await withContract('procurement', contract =>
            contract.evaluateTransaction('GetPrivateDetails', req.params.id)
        );

        res.json({ success: true, data: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// ================= INDUSTRIALCOIN APIs =================

// Get token details
app.get('/api/tokens', async (req, res, next) => {
    try {
        const result = await withContract('industrialcoin', contract =>
            contract.evaluateTransaction('GetTokenDetails')
        );

        res.json({ success: true, data: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Get current user's token balance
app.get('/api/tokens/balance', async (req, res, next) => {
    try {
        const result = await withContract('industrialcoin', contract =>
            contract.evaluateTransaction('GetMyBalance')
        );

        res.json({ success: true, balance: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Get current user's identity
app.get('/api/tokens/identity', async (req, res, next) => {
    try {
        const result = await withContract('industrialcoin', contract =>
            contract.evaluateTransaction('GetMyIdentity')
        );

        res.json({ success: true, identity: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Transfer tokens
app.post('/api/tokens/transfer', async (req, res, next) => {
    try {
        const { recipientId, amount } = req.body;

        const result = await withContract('industrialcoin', contract =>
            contract.submitTransaction(
                'Transfer',
                recipientId === 'Org2_User1'
                    ? 'x509::/C=US/ST=North Carolina/O=Hyperledger/OU=client/CN=user1::/C=UK/ST=Hampshire/L=Hursley/O=org2.example.com/CN=ca.org2.example.com'
                    : recipientId,
                String(amount)
            )
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Mint tokens
app.post('/api/tokens/mint', async (req, res, next) => {
    try {
        const result = await withContract('industrialcoin', contract =>
            contract.submitTransaction('Mint', String(req.body.amount))
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Burn tokens
app.post('/api/tokens/burn', async (req, res, next) => {
    try {
        const result = await withContract('industrialcoin', contract =>
            contract.submitTransaction('Burn', String(req.body.amount))
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Approve delegated token spending
app.post('/api/tokens/approve', async (req, res, next) => {
    try {
        const { spenderId, amount } = req.body;

        const result = await withContract('industrialcoin', contract =>
            contract.submitTransaction('Approve', spenderId, String(amount))
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Get token allowance
app.get('/api/tokens/allowance', async (req, res, next) => {
    try {
        const { ownerId, spenderId } = req.query;

        const result = await withContract('industrialcoin', contract =>
            contract.evaluateTransaction('GetAllowance', ownerId, spenderId)
        );

        res.json({ success: true, allowance: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Delegated token transfer - Org2 Admin
app.post('/api/tokens/transfer-from', async (req, res, next) => {
    try {
        const { ownerId, recipientId, amount } = req.body;

        const result = await withContract(
            'industrialcoin',
            contract => contract.submitTransaction(
                'TransferFrom',
                ownerId,
                recipientId,
                String(amount)
            ),
            'org2',
            'Admin'
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// ================= ERROR HANDLER =================

app.use((error, req, res, next) => {
    console.error('API error details:', error);

    res.status(400).json({
        success: false,
        error: error.message
    });
});

// ================= START SERVER =================

app.listen(PORT, () => {
    console.log(`Industrial Procurement API running on port ${PORT}`);
});
