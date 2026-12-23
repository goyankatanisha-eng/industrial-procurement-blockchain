const express = require('express');
const cors = require('cors');
const { connectToNetwork } = require('./connection');

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Connect to Fabric, execute the requested operation, then close.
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



function parseResult(result) {
    const text = Buffer.from(result).toString();
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

// Health check
app.get('/health', (req, res) => {
    res.json({
        status: 'API is running',
        application: 'Industrial Procurement System'
    });
});

// PROCUREMENT APIs

app.post('/api/equipment', async (req, res, next) => {
    try {
        const { equipmentId, name, manufacturer, serialNumber, year } = req.body;

        const result = await withContract('procurement', contract =>
            contract.submitTransaction(
                'RegisterEquipment',
                equipmentId, name, manufacturer, serialNumber, String(year)
            )
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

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

app.post('/api/purchase-orders', async (req, res, next) => {
    try {
        const { poId, equipmentId } = req.body;

        const result = await withContract('procurement', contract =>
            contract.submitTransaction('CreatePurchaseOrder', poId, equipmentId),
            'org2'
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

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

app.post('/api/equipment/:id/inspection', async (req, res, next) => {
    try {
        const { result: inspectionResult, remarks } = req.body;

        const result = await withContract('procurement', contract =>
            contract.submitTransaction(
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

// PRIVATE PURCHASE ORDER DETAILS
// Private information is sent as transient data, not normal transaction arguments.

app.post('/api/purchase-orders/:id/private-details', async (req, res, next) => {
    try {
        const transaction = await withContract('procurement', async contract => {
            const tx = contract.createTransaction('StorePrivateDetails');

            tx.setTransient({
                privateDetails: Buffer.from(JSON.stringify(req.body))
            });

            return await tx.submit(req.params.id);
        });

        res.json({ success: true, result: parseResult(transaction) });
    } catch (error) {
        next(error);
    }
});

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

// INDUSTRIALCOIN APIs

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

app.post('/api/tokens/transfer', async (req, res, next) => {
    try {
        const { recipientId, amount } = req.body;

        const result = await withContract('industrialcoin', contract =>
            contract.submitTransaction('Transfer', recipientId, String(amount))
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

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

app.post('/api/tokens/transfer-from', async (req, res, next) => {
    try {
        const { ownerId, recipientId, amount } = req.body;

        const result = await withContract(
            'industrialcoin',
            contract => contract.submitTransaction(
                'TransferFrom', ownerId, recipientId, String(amount)
            ),
            'org2',
            'Admin'
        );

        res.json({ success: true, result: parseResult(result) });
    } catch (error) {
        next(error);
    }
});

// Error handler
app.use((error, req, res, next) => {
    console.error('API error details:', error);

    res.status(400).json({
        success: false,
        error: error.message
    });
});

app.listen(PORT, () => {
    console.log(`Industrial Procurement API running on port ${PORT}`);
});
